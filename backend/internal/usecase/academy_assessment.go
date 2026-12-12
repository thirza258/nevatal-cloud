package usecase

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/repository"
)

// AcademyAssessmentUsecase grades quizzes and practical examinations and
// issues professional certificates.
type AcademyAssessmentUsecase struct {
	repo  repository.AcademyRepository
	users repository.UserRepository
	audit *AuditUsecase
}

func NewAcademyAssessmentUsecase(repo repository.AcademyRepository, users repository.UserRepository, audit *AuditUsecase) *AcademyAssessmentUsecase {
	return &AcademyAssessmentUsecase{repo: repo, users: users, audit: audit}
}

type AssessmentQuestionView struct {
	ID           uuid.UUID `json:"id"`
	QuestionType string    `json:"question_type"`
	Prompt       string    `json:"prompt"`
	Options      []string  `json:"options"`
	Points       int       `json:"points"`
	Position     int       `json:"position"`
}

type AssessmentView struct {
	ID               uuid.UUID                `json:"id"`
	CourseID         *uuid.UUID               `json:"course_id,omitempty"`
	CourseSlug       string                   `json:"course_slug,omitempty"`
	Title            string                   `json:"title"`
	Description      string                   `json:"description"`
	AssessmentType   string                   `json:"assessment_type"`
	PassScore        float64                  `json:"pass_score"`
	TimeLimitMinutes int                      `json:"time_limit_minutes"`
	Practical        bool                     `json:"practical"`
	LabDefinitionID  *uuid.UUID               `json:"lab_definition_id,omitempty"`
	LabSlug          string                   `json:"lab_slug,omitempty"`
	Questions        []AssessmentQuestionView `json:"questions"`
	Attempts         int                      `json:"attempts"`
	BestScore        float64                  `json:"best_score"`
	Passed           bool                     `json:"passed"`
}

type AssessmentSubmissionView struct {
	Submission models.AssessmentSubmission `json:"submission"`
	Results    []academy.QuestionResult    `json:"results"`
}

type SubmitAssessmentInput struct {
	Answers      map[string]any `json:"answers"`
	LabSessionID *uuid.UUID     `json:"lab_session_id"`
	StartedAt    *time.Time     `json:"started_at"`
}

type CertificationView struct {
	models.Certification
	Requirements academy.CertificationRequirements `json:"requirements"`
	Evaluation   academy.CertificationEvaluation   `json:"evaluation"`
	Certificate  *models.UserCertification         `json:"certificate,omitempty"`
}

type CertificateVerification struct {
	CertificateNumber string               `json:"certificate_number"`
	VerificationCode  string               `json:"verification_code"`
	Status            string               `json:"status"`
	IssuedAt          time.Time            `json:"issued_at"`
	ExpiresAt         *time.Time           `json:"expires_at,omitempty"`
	RevokedAt         *time.Time           `json:"revoked_at,omitempty"`
	Certification     models.Certification `json:"certification"`
	HolderName        string               `json:"holder_name"`
}

// ---- Assessments ----

func (s *AcademyAssessmentUsecase) ListAssessments(ctx context.Context, userID uuid.UUID, courseIDOrSlug string) ([]AssessmentView, error) {
	var courseID *uuid.UUID
	if courseIDOrSlug != "" {
		var course *models.Course
		var err error
		if id, parseErr := uuid.Parse(courseIDOrSlug); parseErr == nil {
			course, err = s.repo.GetCourseDetail(ctx, id)
		} else {
			course, err = s.repo.GetCourseBySlug(ctx, courseIDOrSlug)
		}
		if err != nil {
			return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
		}
		courseID = &course.ID
	}
	var assessments []models.Assessment
	var err error
	if courseID != nil {
		assessments, err = s.repo.ListAssessmentsByCourse(ctx, *courseID)
	} else {
		assessments, _, err = s.repo.ListAssessments(ctx, 100, 0)
	}
	if err != nil {
		return nil, err
	}
	out := make([]AssessmentView, 0, len(assessments))
	for _, assessment := range assessments {
		view, err := s.assessmentView(ctx, userID, assessment)
		if err != nil {
			continue
		}
		out = append(out, *view)
	}
	return out, nil
}

func (s *AcademyAssessmentUsecase) GetAssessment(ctx context.Context, userID uuid.UUID, assessmentID uuid.UUID) (*AssessmentView, error) {
	assessment, err := s.repo.GetAssessment(ctx, assessmentID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "ASSESSMENT_NOT_FOUND", "Assessment not found")
		}
		return nil, err
	}
	if !assessment.Published {
		return nil, newError(KindNotFound, "ASSESSMENT_NOT_FOUND", "Assessment is not published")
	}
	if assessment.CourseID != nil {
		if _, err := s.requireEnrollment(ctx, userID, *assessment.CourseID); err != nil {
			return nil, err
		}
	}
	return s.assessmentView(ctx, userID, *assessment)
}

func (s *AcademyAssessmentUsecase) requireEnrollment(ctx context.Context, userID, courseID uuid.UUID) (*models.CourseEnrollment, error) {
	enrollment, err := s.repo.GetEnrollment(ctx, userID, courseID)
	if err != nil || enrollment.Status == models.AcademyEnrollmentDropped {
		return nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the related course first"}
	}
	return enrollment, nil
}

func (s *AcademyAssessmentUsecase) assessmentView(ctx context.Context, userID uuid.UUID, assessment models.Assessment) (*AssessmentView, error) {
	view := &AssessmentView{
		Questions: []AssessmentQuestionView{},
		ID:        assessment.ID, CourseID: assessment.CourseID, Title: assessment.Title,
		Description: assessment.Description, AssessmentType: assessment.AssessmentType,
		PassScore: assessment.PassScore, TimeLimitMinutes: assessment.TimeLimitMinutes,
		Practical: assessment.Practical, LabDefinitionID: assessment.LabDefinitionID,
	}
	if assessment.Course != nil {
		view.CourseSlug = assessment.Course.Slug
	}
	if assessment.LabDefinitionID != nil {
		if lab, err := s.repo.GetLab(ctx, *assessment.LabDefinitionID); err == nil {
			view.LabSlug = lab.Slug
		}
	}
	for _, question := range assessment.Questions {
		q := AssessmentQuestionView{
			ID: question.ID, QuestionType: question.QuestionType, Prompt: question.Prompt,
			Points: question.Points, Position: question.Position,
		}
		_ = json.Unmarshal([]byte(question.Options), &q.Options)
		view.Questions = append(view.Questions, q)
	}
	subs, _ := s.repo.ListAssessmentSubmissions(ctx, userID, &assessment.ID)
	view.Attempts = len(subs)
	for _, sub := range subs {
		if sub.Score > view.BestScore {
			view.BestScore = sub.Score
		}
		if sub.Passed {
			view.Passed = true
		}
	}
	return view, nil
}

func (s *AcademyAssessmentUsecase) SubmitAssessment(ctx context.Context, userID, assessmentID uuid.UUID, input SubmitAssessmentInput, clientIP string) (*AssessmentSubmissionView, error) {
	assessment, err := s.repo.GetAssessment(ctx, assessmentID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "ASSESSMENT_NOT_FOUND", "Assessment not found")
		}
		return nil, err
	}
	if !assessment.Published {
		return nil, newError(KindNotFound, "ASSESSMENT_NOT_FOUND", "Assessment is not published")
	}
	if assessment.CourseID != nil {
		if _, err := s.requireEnrollment(ctx, userID, *assessment.CourseID); err != nil {
			return nil, err
		}
	}
	if assessment.TimeLimitMinutes > 0 && input.StartedAt != nil {
		if time.Since(*input.StartedAt) > time.Duration(assessment.TimeLimitMinutes)*time.Minute+time.Minute {
			return nil, &Error{Kind: KindConflict, Code: "ASSESSMENT_TIME_EXPIRED", Message: "The assessment time limit has elapsed"}
		}
	}
	now := time.Now().UTC()
	var grade academy.AssessmentGrade
	if assessment.Practical {
		if input.LabSessionID == nil {
			return nil, &Error{Kind: KindInvalid, Code: "LAB_SESSION_REQUIRED", Message: "A passed laboratory session is required for this practical examination"}
		}
		session, err := s.repo.GetLabSessionForUser(ctx, *input.LabSessionID, userID)
		if err != nil {
			return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found or not owned by you")
		}
		if assessment.LabDefinitionID != nil && session.LabDefinitionID != *assessment.LabDefinitionID {
			return nil, &Error{Kind: KindInvalid, Code: "WRONG_LAB", Message: "This session belongs to a different laboratory"}
		}
		passed := session.Passed && session.Score >= assessment.PassScore
		score := 0.0
		if passed {
			score = 100
		}
		grade = academy.AssessmentGrade{
			Score: score, Passed: passed, GradedAt: now, Total: 1, Answered: 1,
			Results: []academy.QuestionResult{{
				QuestionID: "practical", Prompt: "Practical laboratory result", Correct: passed,
				Points: 100, Earned: int(score),
				Explanation: fmt.Sprintf("Lab session scored %.1f%% (pass mark %.0f%%).", session.Score, assessment.PassScore),
			}},
		}
	} else {
		grade = academy.GradeAssessment(*assessment, assessment.Questions, input.Answers)
	}
	answers, _ := json.Marshal(input.Answers)
	results, _ := json.Marshal(grade.Results)
	submission := &models.AssessmentSubmission{
		AssessmentID: assessment.ID, UserID: userID, Answers: string(answers),
		Score: grade.Score, Passed: grade.Passed, Results: string(results),
		StartedAt: input.StartedAt, SubmittedAt: now, GradedAt: &now,
	}
	if err := s.repo.CreateAssessmentSubmission(ctx, submission); err != nil {
		return nil, err
	}
	status := models.AcademyProgressInProgress
	var completedAt *time.Time
	if grade.Passed {
		status = models.AcademyProgressCompleted
		completedAt = &now
	}
	if assessment.CourseID != nil {
		progress := &models.LearningProgress{
			UserID: userID, CourseID: *assessment.CourseID, ItemType: "assessment",
			ItemID: assessment.ID, Status: status, Score: grade.Score, Attempts: 1,
			CompletedAt: completedAt,
		}
		if existing, err := s.repo.GetProgress(ctx, userID, "assessment", assessment.ID); err == nil {
			progress.Attempts = existing.Attempts + 1
			if existing.Score > grade.Score {
				progress.Score = existing.Score
			}
			if existing.Status == models.AcademyProgressCompleted {
				progress.Status = models.AcademyProgressCompleted
				progress.CompletedAt = existing.CompletedAt
			}
		}
		_ = s.repo.UpsertProgress(ctx, progress)
	}
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.assessment.submit", "assessment", &assessment.ID, "success", clientIP, map[string]any{"score": grade.Score, "passed": grade.Passed})
	}
	return &AssessmentSubmissionView{Submission: *submission, Results: grade.Results}, nil
}

func (s *AcademyAssessmentUsecase) Results(ctx context.Context, userID, assessmentID uuid.UUID) ([]AssessmentSubmissionView, error) {
	assessment, err := s.repo.GetAssessment(ctx, assessmentID)
	if err != nil {
		return nil, newError(KindNotFound, "ASSESSMENT_NOT_FOUND", "Assessment not found")
	}
	if assessment.CourseID != nil {
		if _, err := s.requireEnrollment(ctx, userID, *assessment.CourseID); err != nil {
			return nil, err
		}
	}
	subs, err := s.repo.ListAssessmentSubmissions(ctx, userID, &assessmentID)
	if err != nil {
		return nil, err
	}
	out := make([]AssessmentSubmissionView, 0, len(subs))
	for _, sub := range subs {
		var results []academy.QuestionResult
		_ = json.Unmarshal([]byte(sub.Results), &results)
		out = append(out, AssessmentSubmissionView{Submission: sub, Results: results})
	}
	return out, nil
}

// ---- Certifications ----

func (s *AcademyAssessmentUsecase) ListCertifications(ctx context.Context, userID uuid.UUID) ([]CertificationView, error) {
	certs, err := s.repo.ListCertifications(ctx, true)
	if err != nil {
		return nil, err
	}
	out := make([]CertificationView, 0, len(certs))
	for _, cert := range certs {
		view, err := s.certificationView(ctx, userID, cert)
		if err != nil {
			return nil, err
		}
		out = append(out, *view)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Level < out[j].Level })
	return out, nil
}

func (s *AcademyAssessmentUsecase) GetCertification(ctx context.Context, userID uuid.UUID, idOrSlug string) (*CertificationView, error) {
	cert, err := s.repo.GetCertification(ctx, idOrSlug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "CERTIFICATION_NOT_FOUND", "Certification not found")
		}
		return nil, err
	}
	return s.certificationView(ctx, userID, *cert)
}

func (s *AcademyAssessmentUsecase) certificationView(ctx context.Context, userID uuid.UUID, cert models.Certification) (*CertificationView, error) {
	requirements := academy.ParseCertificationRequirements(cert.Requirements)
	evidence, err := s.buildEvidence(ctx, userID, requirements)
	if err != nil {
		return nil, err
	}
	evaluation := academy.EvaluateCertification(requirements, evidence)
	view := &CertificationView{Certification: cert, Requirements: requirements, Evaluation: evaluation}
	if issued, err := s.repo.GetUserCertificationForCertification(ctx, userID, cert.ID); err == nil {
		view.Certificate = issued
	}
	return view, nil
}

func (s *AcademyAssessmentUsecase) buildEvidence(ctx context.Context, userID uuid.UUID, req academy.CertificationRequirements) (academy.CertificationEvidence, error) {
	evidence := academy.CertificationEvidence{
		CompletedCourses:  map[string]bool{},
		PassedLabs:        map[string]float64{},
		PassedAssessments: map[string]float64{},
		PassedPractical:   map[string]float64{},
	}
	for _, slug := range req.CourseSlugs {
		course, err := s.repo.GetCourseBySlug(ctx, slug)
		if err != nil {
			continue
		}
		if enrollment, err := s.repo.GetEnrollment(ctx, userID, course.ID); err == nil && enrollment.Status == models.AcademyEnrollmentCompleted {
			evidence.CompletedCourses[slug] = true
			if course.Capstone {
				evidence.CompletedCapstone = true
			}
		}
		assessments, err := s.repo.ListAssessmentsByCourse(ctx, course.ID)
		if err != nil {
			continue
		}
		for _, assessment := range assessments {
			subs, _ := s.repo.ListAssessmentSubmissions(ctx, userID, &assessment.ID)
			for _, sub := range subs {
				if assessment.Practical {
					if sub.Passed && sub.Score > evidence.PassedPractical[slug] {
						evidence.PassedPractical[slug] = sub.Score
					}
				} else if sub.Passed && sub.Score > evidence.PassedAssessments[slug] {
					evidence.PassedAssessments[slug] = sub.Score
				}
			}
		}
	}
	for _, slug := range req.LabSlugs {
		lab, err := s.repo.GetLabBySlug(ctx, slug)
		if err != nil {
			continue
		}
		subs, _ := s.repo.ListLabSubmissionsByUser(ctx, userID, &lab.ID, 100)
		for _, sub := range subs {
			if sub.Passed && sub.Score > evidence.PassedLabs[slug] {
				evidence.PassedLabs[slug] = sub.Score
			}
		}
		if lab.CourseID != nil {
			if course, err := s.repo.GetCourseDetail(ctx, *lab.CourseID); err == nil && course.Capstone && evidence.PassedLabs[slug] > 0 {
				evidence.CompletedCapstone = true
			}
		}
	}
	return evidence, nil
}

func (s *AcademyAssessmentUsecase) ClaimCertificate(ctx context.Context, userID uuid.UUID, idOrSlug, clientIP string) (*models.UserCertification, error) {
	cert, err := s.repo.GetCertification(ctx, idOrSlug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "CERTIFICATION_NOT_FOUND", "Certification not found")
		}
		return nil, err
	}
	if existing, err := s.repo.GetUserCertificationForCertification(ctx, userID, cert.ID); err == nil {
		if existing.Status == models.AcademyCertIssued {
			return existing, nil
		}
		return nil, &Error{Kind: KindConflict, Code: "CERTIFICATE_REVOKED", Message: "A revoked certificate cannot be reissued automatically; contact an administrator"}
	}
	requirements := academy.ParseCertificationRequirements(cert.Requirements)
	evidence, err := s.buildEvidence(ctx, userID, requirements)
	if err != nil {
		return nil, err
	}
	evaluation := academy.EvaluateCertification(requirements, evidence)
	if !evaluation.Eligible {
		return nil, &Error{Kind: KindConflict, Code: "CERTIFICATION_NOT_ELIGIBLE",
			Message: "The certification requirements are not yet met", Details: map[string]any{"missing": evaluation.Missing, "checks": evaluation.Checks}}
	}
	now := time.Now().UTC()
	metadata, _ := json.Marshal(map[string]any{"evaluation": evaluation, "issued_by": "automated", "issuer": "Nevatal Infrastructure Academy"})
	issued := &models.UserCertification{
		UserID: userID, CertificationID: cert.ID,
		CertificateNumber: academy.NewCertificateNumber(cert.Level, now),
		VerificationCode:  academy.NewVerificationCode(),
		Status:            models.AcademyCertIssued, IssuedAt: now, Metadata: string(metadata),
	}
	if err := s.repo.CreateUserCertification(ctx, issued); err != nil {
		return nil, err
	}
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.certificate.issue", "user_certification", &issued.ID, "success", clientIP, map[string]any{"certification": cert.Slug})
	}
	return s.repo.GetUserCertification(ctx, issued.ID)
}

func (s *AcademyAssessmentUsecase) MyCertificates(ctx context.Context, userID uuid.UUID) ([]models.UserCertification, error) {
	certs, err := s.repo.ListUserCertifications(ctx, userID)
	if certs == nil {
		certs = []models.UserCertification{}
	}
	return certs, err
}

func (s *AcademyAssessmentUsecase) VerifyCertificate(ctx context.Context, code string) (*CertificateVerification, error) {
	code = strings.TrimSpace(code)
	if code == "" {
		return nil, ValidationError("code", "Certificate number or verification code is required")
	}
	cert, err := s.repo.GetCertificateByVerification(ctx, code)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "CERTIFICATE_NOT_FOUND", "No certificate matches that number or code")
		}
		return nil, err
	}
	verification := &CertificateVerification{
		CertificateNumber: cert.CertificateNumber, VerificationCode: cert.VerificationCode,
		Status: cert.Status, IssuedAt: cert.IssuedAt, ExpiresAt: cert.ExpiresAt, RevokedAt: cert.RevokedAt,
	}
	if cert.Certification != nil {
		verification.Certification = *cert.Certification
	}
	if cert.User != nil {
		verification.HolderName = cert.User.DisplayName
	}
	return verification, nil
}

// Admin-only certificate management.

func (s *AcademyAssessmentUsecase) AdminIssueCertificate(ctx context.Context, adminID, userID, certificationID uuid.UUID, clientIP string) (*models.UserCertification, error) {
	if _, err := s.users.FindByID(ctx, userID); err != nil {
		return nil, newError(KindNotFound, "USER_NOT_FOUND", "User not found")
	}
	cert, err := s.repo.GetCertification(ctx, certificationID.String())
	if err != nil {
		return nil, newError(KindNotFound, "CERTIFICATION_NOT_FOUND", "Certification not found")
	}
	if existing, err := s.repo.GetUserCertificationForCertification(ctx, userID, cert.ID); err == nil {
		if existing.Status == models.AcademyCertIssued {
			return existing, nil
		}
		return nil, &Error{Kind: KindConflict, Code: "CERTIFICATE_EXISTS", Message: "The user already has a revoked certificate for this certification"}
	}
	now := time.Now().UTC()
	issued := &models.UserCertification{
		UserID: userID, CertificationID: cert.ID,
		CertificateNumber: academy.NewCertificateNumber(cert.Level, now),
		VerificationCode:  academy.NewVerificationCode(),
		Status:            models.AcademyCertIssued, IssuedAt: now,
		Metadata: `{"issued_by":"administrator"}`,
	}
	if err := s.repo.CreateUserCertification(ctx, issued); err != nil {
		return nil, err
	}
	if s.audit != nil {
		s.audit.Log(ctx, &adminID, "academy.certificate.admin_issue", "user_certification", &issued.ID, "success", clientIP, map[string]any{"user_id": userID, "certification": cert.Slug})
	}
	return s.repo.GetUserCertification(ctx, issued.ID)
}

func (s *AcademyAssessmentUsecase) AdminRevokeCertificate(ctx context.Context, adminID, certificateID uuid.UUID, reason, clientIP string) (*models.UserCertification, error) {
	cert, err := s.repo.GetUserCertification(ctx, certificateID)
	if err != nil {
		return nil, newError(KindNotFound, "CERTIFICATE_NOT_FOUND", "Certificate not found")
	}
	if cert.Status == models.AcademyCertRevoked {
		return cert, nil
	}
	now := time.Now().UTC()
	cert.Status = models.AcademyCertRevoked
	cert.RevokedAt = &now
	cert.RevokedReason = reason
	if err := s.repo.UpdateUserCertification(ctx, cert); err != nil {
		return nil, err
	}
	if s.audit != nil {
		s.audit.Log(ctx, &adminID, "academy.certificate.revoke", "user_certification", &cert.ID, "success", clientIP, map[string]any{"reason": reason})
	}
	return cert, nil
}

func (s *AcademyAssessmentUsecase) AdminListCertificates(ctx context.Context, limit, offset int) ([]models.UserCertification, int64, error) {
	certs, total, err := s.repo.ListAllUserCertifications(ctx, limit, offset)
	if certs == nil {
		certs = []models.UserCertification{}
	}
	return certs, total, err
}

func (s *AcademyAssessmentUsecase) AdminListSubmissions(ctx context.Context, limit, offset int) ([]models.AssessmentSubmission, int64, error) {
	subs, total, err := s.repo.ListAllAssessmentSubmissions(ctx, limit, offset)
	if subs == nil {
		subs = []models.AssessmentSubmission{}
	}
	return subs, total, err
}
