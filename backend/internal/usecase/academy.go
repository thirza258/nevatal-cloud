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
	"github.com/nevatal/cloud/internal/config"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/repository"
)

// AcademyUsecase serves the course catalog, enrollment, lesson progress,
// learning paths and the learner dashboard.
type AcademyUsecase struct {
	repo  repository.AcademyRepository
	users repository.UserRepository
	audit *AuditUsecase
	cfg   *config.Config
	tx    repository.Transactor
}

func NewAcademyUsecase(repo repository.AcademyRepository, users repository.UserRepository, audit *AuditUsecase, cfg *config.Config, tx repository.Transactor) *AcademyUsecase {
	return &AcademyUsecase{repo: repo, users: users, audit: audit, cfg: cfg, tx: tx}
}

// ---- Views ----

type SchoolView struct {
	models.AcademySchool
	CourseCount    int64 `json:"course_count"`
	EnrolledCount  int   `json:"enrolled_count"`
	CompletedCount int   `json:"completed_count"`
}

type CourseCard struct {
	ID              uuid.UUID `json:"id"`
	Slug            string    `json:"slug"`
	Title           string    `json:"title"`
	Summary         string    `json:"summary"`
	Difficulty      string    `json:"difficulty"`
	Technology      string    `json:"technology"`
	SchoolSlug      string    `json:"school_slug"`
	SchoolName      string    `json:"school_name"`
	EstimatedHours  float64   `json:"estimated_hours"`
	Practical       bool      `json:"practical"`
	Capstone        bool      `json:"capstone"`
	Rating          float64   `json:"rating"`
	RatingCount     int       `json:"rating_count"`
	EnrollmentCount int       `json:"enrollment_count"`
	CompletionCount int       `json:"completion_count"`
	LessonCount     int64     `json:"lesson_count"`
	LabCount        int64     `json:"lab_count"`
	Enrolled        bool      `json:"enrolled"`
	Completed       bool      `json:"completed"`
	Progress        float64   `json:"progress"`
	Prerequisites   []string  `json:"prerequisites"`
}

type CourseCatalogPage struct {
	Courses  []CourseCard `json:"courses"`
	Total    int64        `json:"total"`
	Page     int          `json:"page"`
	PageSize int          `json:"page_size"`
}

type PathView struct {
	models.LearningPath
	Courses  []CourseCard `json:"courses"`
	Progress float64      `json:"progress"`
}

type LessonCard struct {
	ID               uuid.UUID  `json:"id"`
	Slug             string     `json:"slug"`
	Title            string     `json:"title"`
	Summary          string     `json:"summary"`
	EstimatedMinutes int        `json:"estimated_minutes"`
	Position         int        `json:"position"`
	ContentType      string     `json:"content_type"`
	Completed        bool       `json:"completed"`
	LabDefinitionID  *uuid.UUID `json:"lab_definition_id,omitempty"`
}

type ModuleView struct {
	ID       uuid.UUID    `json:"id"`
	Title    string       `json:"title"`
	Summary  string       `json:"summary"`
	Position int          `json:"position"`
	Lessons  []LessonCard `json:"lessons"`
}

type LabSummary struct {
	ID              uuid.UUID `json:"id"`
	Slug            string    `json:"slug"`
	Title           string    `json:"title"`
	Summary         string    `json:"summary"`
	Difficulty      string    `json:"difficulty"`
	LabType         string    `json:"lab_type"`
	Environment     string    `json:"environment"`
	Mode            string    `json:"mode"`
	Provider        string    `json:"provider"`
	DurationMinutes int       `json:"duration_minutes"`
	CPU             int       `json:"cpu"`
	MemoryMB        int       `json:"memory_mb"`
	DiskGB          int       `json:"disk_gb"`
	TasksCount      int       `json:"tasks_count"`
	BestScore       float64   `json:"best_score"`
	Passed          bool      `json:"passed"`
	SessionsCount   int       `json:"sessions_count"`
}

type AssessmentSummary struct {
	ID             uuid.UUID  `json:"id"`
	CourseID       *uuid.UUID `json:"course_id,omitempty"`
	CourseSlug     string     `json:"course_slug,omitempty"`
	Title          string     `json:"title"`
	Description    string     `json:"description"`
	AssessmentType string     `json:"assessment_type"`
	PassScore      float64    `json:"pass_score"`
	Practical      bool       `json:"practical"`
	QuestionCount  int        `json:"question_count"`
	BestScore      float64    `json:"best_score"`
	Passed         bool       `json:"passed"`
	Attempts       int        `json:"attempts"`
}

type PrerequisiteStatus struct {
	CourseID uuid.UUID `json:"course_id"`
	Slug     string    `json:"slug"`
	Title    string    `json:"title"`
	Met      bool      `json:"met"`
}

type CourseDetailView struct {
	Course           models.Course            `json:"course"`
	Modules          []ModuleView             `json:"modules"`
	Labs             []LabSummary             `json:"labs"`
	Assessments      []AssessmentSummary      `json:"assessments"`
	Prerequisites    []PrerequisiteStatus     `json:"prerequisites"`
	Enrolled         bool                     `json:"enrolled"`
	Enrollment       *models.CourseEnrollment `json:"enrollment,omitempty"`
	CompletedLessons int64                    `json:"completed_lessons"`
	TotalLessons     int64                    `json:"total_lessons"`
	Progress         float64                  `json:"progress"`
	NextLessonID     *uuid.UUID               `json:"next_lesson_id,omitempty"`
}

type LessonView struct {
	Lesson       models.Lesson            `json:"lesson"`
	Course       models.Course            `json:"course"`
	Progress     *models.LearningProgress `json:"progress,omitempty"`
	Completed    bool                     `json:"completed"`
	NextLessonID *uuid.UUID               `json:"next_lesson_id,omitempty"`
	PrevLessonID *uuid.UUID               `json:"prev_lesson_id,omitempty"`
	Lab          *models.LabDefinition    `json:"lab,omitempty"`
}

type ProgressView struct {
	CourseID         uuid.UUID `json:"course_id"`
	CourseSlug       string    `json:"course_slug"`
	CompletedLessons int64     `json:"completed_lessons"`
	TotalLessons     int64     `json:"total_lessons"`
	Progress         float64   `json:"progress"`
	Completed        bool      `json:"completed"`
	EnrollmentStatus string    `json:"enrollment_status"`
}

type EnrollmentProgress struct {
	Course     CourseCard `json:"course"`
	EnrolledAt time.Time  `json:"enrolled_at"`
	Status     string     `json:"status"`
}

type AcademyDashboard struct {
	Stats          AcademyDashboardStats      `json:"stats"`
	Enrollments    []EnrollmentProgress       `json:"enrollments"`
	RecentLabs     []models.LabSession        `json:"recent_labs"`
	Certificates   []models.UserCertification `json:"certificates"`
	Recommended    []CourseCard               `json:"recommended"`
	Upcoming       []AssessmentSummary        `json:"upcoming_assessments"`
	RecentProgress []models.LearningProgress  `json:"recent_progress"`
}

type AcademyDashboardStats struct {
	EnrolledCourses  int   `json:"enrolled_courses"`
	CompletedCourses int   `json:"completed_courses"`
	LessonsCompleted int64 `json:"lessons_completed"`
	LabsPassed       int64 `json:"labs_passed"`
	Certificates     int   `json:"certificates"`
	LearningMinutes  int64 `json:"learning_minutes"`
}

type CreateCourseRatingInput struct {
	Rating int `json:"rating"`
}

// ---- Schools and paths ----

func (s *AcademyUsecase) ListSchools(ctx context.Context, userID uuid.UUID) ([]SchoolView, error) {
	schools, err := s.repo.ListSchools(ctx, true)
	if err != nil {
		return nil, err
	}
	courses, _, err := s.repo.ListCourses(ctx, repository.CourseFilter{PublishedOnly: true, Limit: 500})
	if err != nil {
		return nil, err
	}
	enrollments, err := s.repo.ListEnrollments(ctx, userID)
	if err != nil {
		return nil, err
	}
	enrolled := map[uuid.UUID]bool{}
	completed := map[uuid.UUID]bool{}
	for _, e := range enrollments {
		enrolled[e.CourseID] = true
		if e.Status == models.AcademyEnrollmentCompleted {
			completed[e.CourseID] = true
		}
	}
	schoolCourses := map[uuid.UUID][]models.Course{}
	for _, c := range courses {
		schoolCourses[c.SchoolID] = append(schoolCourses[c.SchoolID], c)
	}
	out := make([]SchoolView, 0, len(schools))
	for _, school := range schools {
		view := SchoolView{AcademySchool: school, CourseCount: int64(len(schoolCourses[school.ID]))}
		for _, c := range schoolCourses[school.ID] {
			if enrolled[c.ID] {
				view.EnrolledCount++
			}
			if completed[c.ID] {
				view.CompletedCount++
			}
		}
		out = append(out, view)
	}
	return out, nil
}

func (s *AcademyUsecase) ListLearningPaths(ctx context.Context, userID uuid.UUID) ([]PathView, error) {
	paths, err := s.repo.ListLearningPaths(ctx, nil, true)
	if err != nil {
		return nil, err
	}
	enrollments, err := s.repo.ListEnrollments(ctx, userID)
	if err != nil {
		return nil, err
	}
	progress, err := s.repo.ListProgressByUser(ctx, userID, 1000)
	if err != nil {
		return nil, err
	}
	completedCourses := map[uuid.UUID]bool{}
	for _, e := range enrollments {
		if e.Status == models.AcademyEnrollmentCompleted {
			completedCourses[e.CourseID] = true
		}
	}
	enrolledMap := map[uuid.UUID]bool{}
	for _, e := range enrollments {
		enrolledMap[e.CourseID] = true
	}
	allCourseIDs := make([]uuid.UUID, 0)
	for _, p := range paths {
		for _, c := range p.Courses {
			allCourseIDs = append(allCourseIDs, c.ID)
		}
	}
	lessonCounts, _ := s.repo.LessonCounts(ctx, allCourseIDs)
	labCounts, _ := s.repo.LabCounts(ctx, allCourseIDs)
	completedByCourse := map[uuid.UUID]int64{}
	for _, row := range progress {
		if row.ItemType == "lesson" && row.Status == models.AcademyProgressCompleted {
			completedByCourse[row.CourseID]++
		}
	}
	out := make([]PathView, 0, len(paths))
	for _, path := range paths {
		view := PathView{LearningPath: path, Courses: []CourseCard{}}
		var sum float64
		for _, c := range path.Courses {
			card := s.cardFor(c, enrolledMap[c.ID], completedCourses[c.ID], completedByCourse[c.ID], lessonCounts[c.ID], labCounts[c.ID])
			view.Courses = append(view.Courses, card)
			sum += card.Progress
		}
		if len(path.Courses) > 0 {
			view.Progress = round1(sum / float64(len(path.Courses)))
		}
		out = append(out, view)
	}
	return out, nil
}

// ---- Catalog ----

func (s *AcademyUsecase) ListCourses(ctx context.Context, userID uuid.UUID, filter repository.CourseFilter, page, pageSize int) (*CourseCatalogPage, error) {
	return s.listCourses(ctx, userID, filter, page, pageSize, true)
}

// ListCoursesAdmin includes unpublished courses for the course builder.
func (s *AcademyUsecase) ListCoursesAdmin(ctx context.Context, userID uuid.UUID, filter repository.CourseFilter, page, pageSize int) (*CourseCatalogPage, error) {
	return s.listCourses(ctx, userID, filter, page, pageSize, false)
}

func (s *AcademyUsecase) listCourses(ctx context.Context, userID uuid.UUID, filter repository.CourseFilter, page, pageSize int, publishedOnly bool) (*CourseCatalogPage, error) {
	if page < 1 {
		page = 1
	}
	if pageSize <= 0 || pageSize > 100 {
		pageSize = 24
	}
	filter.PublishedOnly = publishedOnly
	filter.Limit = pageSize
	filter.Offset = (page - 1) * pageSize
	courses, total, err := s.repo.ListCourses(ctx, filter)
	if err != nil {
		return nil, err
	}
	ids := make([]uuid.UUID, 0, len(courses))
	for _, c := range courses {
		ids = append(ids, c.ID)
	}
	lessonCounts, _ := s.repo.LessonCounts(ctx, ids)
	labCounts, _ := s.repo.LabCounts(ctx, ids)
	enrollments, err := s.repo.ListEnrollments(ctx, userID)
	if err != nil {
		return nil, err
	}
	enrolled := map[uuid.UUID]bool{}
	completed := map[uuid.UUID]bool{}
	for _, e := range enrollments {
		enrolled[e.CourseID] = true
		if e.Status == models.AcademyEnrollmentCompleted {
			completed[e.CourseID] = true
		}
	}
	progress, _ := s.repo.ListProgressByUser(ctx, userID, 1000)
	completedByCourse := map[uuid.UUID]int64{}
	for _, row := range progress {
		if row.ItemType == "lesson" && row.Status == models.AcademyProgressCompleted {
			completedByCourse[row.CourseID]++
		}
	}
	cards := make([]CourseCard, 0, len(courses))
	for _, course := range courses {
		cards = append(cards, s.cardFor(course, enrolled[course.ID], completed[course.ID], completedByCourse[course.ID], lessonCounts[course.ID], labCounts[course.ID]))
	}
	return &CourseCatalogPage{Courses: cards, Total: total, Page: page, PageSize: pageSize}, nil
}

func (s *AcademyUsecase) cardFor(course models.Course, enrolled, completed bool, doneLessons, lessonCount, labCount int64) CourseCard {
	card := CourseCard{
		ID: course.ID, Slug: course.Slug, Title: course.Title, Summary: course.Summary,
		Difficulty: course.Difficulty, Technology: course.Technology,
		EstimatedHours: course.EstimatedHours, Practical: course.Practical, Capstone: course.Capstone,
		Rating: course.Rating, RatingCount: course.RatingCount,
		EnrollmentCount: course.EnrollmentCount, CompletionCount: course.CompletionCount,
		LessonCount: lessonCount, LabCount: labCount, Enrolled: enrolled, Completed: completed,
	}
	if course.School != nil {
		card.SchoolSlug = course.School.Slug
		card.SchoolName = course.School.Name
	}
	if lessonCount > 0 {
		card.Progress = round1(float64(doneLessons) / float64(lessonCount) * 100)
	}
	for _, prereq := range course.Prerequisites {
		if prereq.Prerequisite != nil {
			card.Prerequisites = append(card.Prerequisites, prereq.Prerequisite.Slug)
		}
	}
	return card
}

func (s *AcademyUsecase) findCourse(ctx context.Context, idOrSlug string) (*models.Course, error) {
	if id, err := uuid.Parse(idOrSlug); err == nil {
		return s.repo.GetCourseDetail(ctx, id)
	}
	return s.repo.GetCourseBySlug(ctx, idOrSlug)
}

func (s *AcademyUsecase) GetCourse(ctx context.Context, userID uuid.UUID, idOrSlug string) (*CourseDetailView, error) {
	course, err := s.findCourse(ctx, idOrSlug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
		}
		return nil, err
	}
	if !course.Published {
		return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course is not published")
	}
	return s.courseView(ctx, userID, course)
}

func (s *AcademyUsecase) courseView(ctx context.Context, userID uuid.UUID, course *models.Course) (*CourseDetailView, error) {
	view := &CourseDetailView{
		Course: *course, Modules: []ModuleView{}, Labs: []LabSummary{},
		Assessments: []AssessmentSummary{}, Prerequisites: []PrerequisiteStatus{},
	}
	enrollment, err := s.repo.GetEnrollment(ctx, userID, course.ID)
	if err == nil {
		view.Enrolled = true
		view.Enrollment = enrollment
	} else if !errors.Is(err, repository.ErrNotFound) {
		return nil, err
	}
	progress, err := s.repo.ListProgressByCourse(ctx, userID, course.ID)
	if err != nil {
		return nil, err
	}
	completedLessons := map[uuid.UUID]bool{}
	for _, row := range progress {
		if row.ItemType == "lesson" && row.Status == models.AcademyProgressCompleted {
			completedLessons[row.ItemID] = true
			view.CompletedLessons++
		}
	}
	total, err := s.repo.CountLessons(ctx, course.ID)
	if err != nil {
		return nil, err
	}
	view.TotalLessons = total
	if total > 0 {
		view.Progress = round1(float64(view.CompletedLessons) / float64(total) * 100)
	}
	for _, module := range course.Modules {
		mv := ModuleView{ID: module.ID, Title: module.Title, Summary: module.Summary, Position: module.Position, Lessons: []LessonCard{}}
		for _, lesson := range module.Lessons {
			done := completedLessons[lesson.ID]
			mv.Lessons = append(mv.Lessons, LessonCard{
				ID: lesson.ID, Slug: lesson.Slug, Title: lesson.Title, Summary: lesson.Summary,
				EstimatedMinutes: lesson.EstimatedMinutes, Position: lesson.Position,
				ContentType: lesson.ContentType, Completed: done, LabDefinitionID: lesson.LabDefinitionID,
			})
			if !done && view.NextLessonID == nil {
				id := lesson.ID
				view.NextLessonID = &id
			}
		}
		view.Modules = append(view.Modules, mv)
	}
	labs, _, err := s.repo.ListLabs(ctx, repository.LabFilter{CourseID: &course.ID, PublishedOnly: true, Limit: 100})
	if err != nil {
		return nil, err
	}
	sessions, _ := s.repo.ListLabSessionsByUser(ctx, userID, 200)
	sessionCount := map[uuid.UUID]int{}
	bestScore := map[uuid.UUID]float64{}
	passed := map[uuid.UUID]bool{}
	for _, session := range sessions {
		sessionCount[session.LabDefinitionID]++
		if session.Score > bestScore[session.LabDefinitionID] {
			bestScore[session.LabDefinitionID] = session.Score
		}
		if session.Passed {
			passed[session.LabDefinitionID] = true
		}
	}
	for _, lab := range labs {
		view.Labs = append(view.Labs, labSummary(lab, sessionCount[lab.ID], bestScore[lab.ID], passed[lab.ID]))
	}
	assessments, err := s.repo.ListAssessmentsByCourse(ctx, course.ID)
	if err != nil {
		return nil, err
	}
	for _, assessment := range assessments {
		subs, _ := s.repo.ListAssessmentSubmissions(ctx, userID, &assessment.ID)
		view.Assessments = append(view.Assessments, assessmentSummary(assessment, subs))
	}
	for _, prereq := range course.Prerequisites {
		status := PrerequisiteStatus{CourseID: prereq.PrerequisiteCourseID}
		if prereq.Prerequisite != nil {
			status.Slug = prereq.Prerequisite.Slug
			status.Title = prereq.Prerequisite.Title
		}
		if enrollment, err := s.repo.GetEnrollment(ctx, userID, prereq.PrerequisiteCourseID); err == nil && enrollment.Status == models.AcademyEnrollmentCompleted {
			status.Met = true
		}
		view.Prerequisites = append(view.Prerequisites, status)
	}
	return view, nil
}

// GetCourseForAdmin returns a course regardless of publication state.
func (s *AcademyUsecase) GetCourseForAdmin(ctx context.Context, idOrSlug string) (*CourseDetailView, error) {
	course, err := s.findCourse(ctx, idOrSlug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
		}
		return nil, err
	}
	return s.courseView(ctx, uuid.Nil, course)
}

func labSummary(lab models.LabDefinition, sessions int, bestScore float64, passed bool) LabSummary {
	return LabSummary{
		ID: lab.ID, Slug: lab.Slug, Title: lab.Title, Summary: lab.Summary,
		Difficulty: lab.Difficulty, LabType: lab.LabType, Environment: lab.Environment,
		Mode: lab.Mode, Provider: lab.Provider, DurationMinutes: lab.DurationMinutes,
		CPU: lab.CPU, MemoryMB: lab.MemoryMB, DiskGB: lab.DiskGB,
		TasksCount: len(lab.Tasks), BestScore: bestScore, Passed: passed, SessionsCount: sessions,
	}
}

func assessmentSummary(assessment models.Assessment, subs []models.AssessmentSubmission) AssessmentSummary {
	summary := AssessmentSummary{
		ID: assessment.ID, CourseID: assessment.CourseID, Title: assessment.Title,
		Description: assessment.Description, AssessmentType: assessment.AssessmentType,
		PassScore: assessment.PassScore, Practical: assessment.Practical,
		QuestionCount: len(assessment.Questions), Attempts: len(subs),
	}
	for _, sub := range subs {
		if sub.Score > summary.BestScore {
			summary.BestScore = sub.Score
		}
		if sub.Passed {
			summary.Passed = true
		}
	}
	return summary
}

func (s *AcademyUsecase) Enroll(ctx context.Context, userID uuid.UUID, idOrSlug, clientIP string) (*models.CourseEnrollment, error) {
	course, err := s.findCourse(ctx, idOrSlug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
		}
		return nil, err
	}
	if !course.Published {
		return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course is not published")
	}
	if existing, err := s.repo.GetEnrollment(ctx, userID, course.ID); err == nil {
		now := time.Now().UTC()
		existing.LastAccessedAt = &now
		_ = s.repo.UpdateEnrollment(ctx, existing)
		return existing, nil
	}
	for _, prereq := range course.Prerequisites {
		enrollment, err := s.repo.GetEnrollment(ctx, userID, prereq.PrerequisiteCourseID)
		if err != nil || enrollment.Status != models.AcademyEnrollmentCompleted {
			title := prereq.PrerequisiteCourseID.String()
			if prereq.Prerequisite != nil {
				title = prereq.Prerequisite.Title
			}
			return nil, &Error{Kind: KindConflict, Code: "PREREQUISITE_REQUIRED",
				Message: fmt.Sprintf("Complete the prerequisite course first: %s", title)}
		}
	}
	now := time.Now().UTC()
	enrollment := &models.CourseEnrollment{
		UserID: userID, CourseID: course.ID, Status: models.AcademyEnrollmentActive,
		EnrolledAt: now, LastAccessedAt: &now,
	}
	if err := s.repo.UpsertEnrollment(ctx, enrollment); err != nil {
		return nil, err
	}
	_ = s.repo.IncrementCourseEnrollment(ctx, course.ID)
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.course.enroll", "course", &course.ID, "success", clientIP, map[string]any{"slug": course.Slug})
	}
	return enrollment, nil
}

// ---- Lessons and progress ----

func (s *AcademyUsecase) GetLesson(ctx context.Context, userID uuid.UUID, lessonID uuid.UUID) (*LessonView, error) {
	lesson, err := s.repo.GetLesson(ctx, lessonID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LESSON_NOT_FOUND", "Lesson not found")
		}
		return nil, err
	}
	if !lesson.Published {
		return nil, newError(KindNotFound, "LESSON_NOT_FOUND", "Lesson is not published")
	}
	enrollment, err := s.repo.GetEnrollment(ctx, userID, lesson.CourseID)
	if err != nil || enrollment.Status == models.AcademyEnrollmentDropped {
		return nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the course to open its lessons"}
	}
	lessons, err := s.repo.ListLessonsByCourse(ctx, lesson.CourseID)
	if err != nil {
		return nil, err
	}
	view := &LessonView{Lesson: *lesson, Lab: lesson.Lab, Completed: false}
	course, err := s.repo.GetCourseDetail(ctx, lesson.CourseID)
	if err == nil {
		view.Course = *course
	}
	for i, item := range lessons {
		if item.ID == lesson.ID {
			if i > 0 {
				id := lessons[i-1].ID
				view.PrevLessonID = &id
			}
			if i+1 < len(lessons) {
				id := lessons[i+1].ID
				view.NextLessonID = &id
			}
		}
	}
	progress, err := s.repo.GetProgress(ctx, userID, "lesson", lesson.ID)
	if err == nil {
		view.Progress = progress
		view.Completed = progress.Status == models.AcademyProgressCompleted
	} else if !errors.Is(err, repository.ErrNotFound) {
		return nil, err
	}
	return view, nil
}

func (s *AcademyUsecase) CompleteLesson(ctx context.Context, userID uuid.UUID, lessonID uuid.UUID, secondsSpent int) (*ProgressView, error) {
	lesson, err := s.repo.GetLesson(ctx, lessonID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LESSON_NOT_FOUND", "Lesson not found")
		}
		return nil, err
	}
	enrollment, err := s.repo.GetEnrollment(ctx, userID, lesson.CourseID)
	if err != nil {
		return nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the course first"}
	}
	course, courseErr := s.repo.GetCourseDetail(ctx, lesson.CourseID)
	now := time.Now().UTC()
	progress := &models.LearningProgress{
		UserID: userID, CourseID: lesson.CourseID, LessonID: &lesson.ID,
		ItemType: "lesson", ItemID: lesson.ID, Status: models.AcademyProgressCompleted,
		Attempts: 1, CompletedAt: &now,
		TimeSpentSeconds: secondsSpent,
	}
	if existing, err := s.repo.GetProgress(ctx, userID, "lesson", lesson.ID); err == nil {
		progress.Attempts = existing.Attempts + 1
		progress.TimeSpentSeconds = existing.TimeSpentSeconds + secondsSpent
	} else if !errors.Is(err, repository.ErrNotFound) {
		return nil, err
	}
	if err := s.repo.UpsertProgress(ctx, progress); err != nil {
		return nil, err
	}
	enrollment.LastAccessedAt = &now
	if err := s.repo.UpdateEnrollment(ctx, enrollment); err != nil {
		return nil, err
	}
	completed, total, percent, err := s.courseCompletion(ctx, userID, lesson.CourseID)
	if err != nil {
		return nil, err
	}
	if total > 0 && completed >= total && enrollment.Status != models.AcademyEnrollmentCompleted {
		enrollment.Status = models.AcademyEnrollmentCompleted
		enrollment.CompletedAt = &now
		if err := s.repo.UpdateEnrollment(ctx, enrollment); err == nil {
			_ = s.repo.IncrementCourseCompletion(ctx, lesson.CourseID)
		}
	}
	courseSlug := ""
	if courseErr == nil {
		courseSlug = course.Slug
	}
	return &ProgressView{
		CourseID: lesson.CourseID, CourseSlug: courseSlug,
		CompletedLessons: completed, TotalLessons: total, Progress: percent,
		Completed:        enrollment.Status == models.AcademyEnrollmentCompleted,
		EnrollmentStatus: enrollment.Status,
	}, nil
}

func (s *AcademyUsecase) courseCompletion(ctx context.Context, userID, courseID uuid.UUID) (int64, int64, float64, error) {
	total, err := s.repo.CountLessons(ctx, courseID)
	if err != nil {
		return 0, 0, 0, err
	}
	progress, err := s.repo.ListProgressByCourse(ctx, userID, courseID)
	if err != nil {
		return 0, 0, 0, err
	}
	var completed int64
	for _, row := range progress {
		if row.ItemType == "lesson" && row.Status == models.AcademyProgressCompleted {
			completed++
		}
	}
	percent := 0.0
	if total > 0 {
		percent = round1(float64(completed) / float64(total) * 100)
	}
	return completed, total, percent, nil
}

func (s *AcademyUsecase) CourseProgress(ctx context.Context, userID uuid.UUID, idOrSlug string) (*ProgressView, error) {
	course, err := s.findCourse(ctx, idOrSlug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
		}
		return nil, err
	}
	completed, total, percent, err := s.courseCompletion(ctx, userID, course.ID)
	if err != nil {
		return nil, err
	}
	enrollment, err := s.repo.GetEnrollment(ctx, userID, course.ID)
	status := ""
	if err == nil {
		status = enrollment.Status
	}
	return &ProgressView{CourseID: course.ID, CourseSlug: course.Slug, CompletedLessons: completed,
		TotalLessons: total, Progress: percent, Completed: status == models.AcademyEnrollmentCompleted,
		EnrollmentStatus: status}, nil
}

// ---- Dashboard ----

func (s *AcademyUsecase) Dashboard(ctx context.Context, userID uuid.UUID) (*AcademyDashboard, error) {
	enrollments, err := s.repo.ListEnrollments(ctx, userID)
	if err != nil {
		return nil, err
	}
	allCourses, _, err := s.repo.ListCourses(ctx, repository.CourseFilter{PublishedOnly: true, Limit: 500})
	if err != nil {
		return nil, err
	}
	byID := map[uuid.UUID]models.Course{}
	for _, c := range allCourses {
		byID[c.ID] = c
	}
	ids := make([]uuid.UUID, 0, len(allCourses))
	for _, c := range allCourses {
		ids = append(ids, c.ID)
	}
	lessonCounts, _ := s.repo.LessonCounts(ctx, ids)
	labCounts, _ := s.repo.LabCounts(ctx, ids)
	progress, err := s.repo.ListProgressByUser(ctx, userID, 2000)
	if err != nil {
		return nil, err
	}
	completedByCourse := map[uuid.UUID]int64{}
	var lessonsCompleted, learningMinutes int64
	for _, row := range progress {
		if row.ItemType == "lesson" && row.Status == models.AcademyProgressCompleted {
			completedByCourse[row.CourseID]++
			lessonsCompleted++
		}
		learningMinutes += int64(row.TimeSpentSeconds / 60)
	}
	dashboard := &AcademyDashboard{
		Enrollments: []EnrollmentProgress{}, RecentLabs: []models.LabSession{},
		Certificates: []models.UserCertification{}, Recommended: []CourseCard{},
		Upcoming: []AssessmentSummary{}, RecentProgress: firstProgress(progress, 8),
	}
	for _, enrollment := range enrollments {
		course, ok := byID[enrollment.CourseID]
		if !ok {
			continue
		}
		card := s.cardFor(course, true, enrollment.Status == models.AcademyEnrollmentCompleted,
			completedByCourse[course.ID], lessonCounts[course.ID], labCounts[course.ID])
		dashboard.Enrollments = append(dashboard.Enrollments, EnrollmentProgress{
			Course: card, EnrolledAt: enrollment.EnrolledAt, Status: enrollment.Status,
		})
		dashboard.Stats.EnrolledCourses++
		if enrollment.Status == models.AcademyEnrollmentCompleted {
			dashboard.Stats.CompletedCourses++
		}
	}
	dashboard.Stats.LessonsCompleted = lessonsCompleted
	dashboard.Stats.LearningMinutes = learningMinutes
	sessions, _ := s.repo.ListLabSessionsByUser(ctx, userID, 6)
	if sessions != nil {
		dashboard.RecentLabs = sessions
	}
	for _, row := range progress {
		if row.ItemType == "lab" && row.Status == models.AcademyProgressCompleted {
			dashboard.Stats.LabsPassed++
		}
	}
	certs, _ := s.repo.ListUserCertifications(ctx, userID)
	for _, cert := range certs {
		if cert.Status == models.AcademyCertIssued {
			dashboard.Stats.Certificates++
		}
	}
	if certs != nil {
		dashboard.Certificates = certs
	}
	enrolledIDs := map[uuid.UUID]bool{}
	for _, e := range enrollments {
		enrolledIDs[e.CourseID] = true
	}
	for _, c := range allCourses {
		if len(dashboard.Recommended) >= 4 {
			break
		}
		if enrolledIDs[c.ID] || c.Capstone {
			continue
		}
		dashboard.Recommended = append(dashboard.Recommended, s.cardFor(c, false, false, 0, lessonCounts[c.ID], labCounts[c.ID]))
	}
	upcoming, err := s.upcomingAssessments(ctx, userID, enrollments)
	if err == nil && upcoming != nil {
		dashboard.Upcoming = upcoming
	}
	return dashboard, nil
}

func (s *AcademyUsecase) upcomingAssessments(ctx context.Context, userID uuid.UUID, enrollments []models.CourseEnrollment) ([]AssessmentSummary, error) {
	out := make([]AssessmentSummary, 0)
	for _, enrollment := range enrollments {
		assessments, err := s.repo.ListAssessmentsByCourse(ctx, enrollment.CourseID)
		if err != nil {
			continue
		}
		course := enrollment.Course
		for _, assessment := range assessments {
			subs, _ := s.repo.ListAssessmentSubmissions(ctx, userID, &assessment.ID)
			summary := assessmentSummary(assessment, subs)
			if course != nil {
				summary.CourseSlug = course.Slug
			}
			if !summary.Passed {
				out = append(out, summary)
			}
		}
		if len(out) >= 6 {
			break
		}
	}
	return out, nil
}

func firstProgress(rows []models.LearningProgress, n int) []models.LearningProgress {
	if rows == nil {
		return []models.LearningProgress{}
	}
	if len(rows) > n {
		return rows[:n]
	}
	return rows
}

// RateCourse records a learner rating for a completed/active course.
func (s *AcademyUsecase) RateCourse(ctx context.Context, userID uuid.UUID, idOrSlug string, rating int) (*models.Course, error) {
	if rating < 1 || rating > 5 {
		return nil, ValidationError("rating", "Rating must be between 1 and 5")
	}
	course, err := s.findCourse(ctx, idOrSlug)
	if err != nil {
		return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
	}
	if _, err := s.repo.GetEnrollment(ctx, userID, course.ID); err != nil {
		return nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll before rating the course"}
	}
	total := course.Rating*float64(course.RatingCount) + float64(rating)
	course.RatingCount++
	course.Rating = round2(total / float64(course.RatingCount))
	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		return nil, err
	}
	return course, nil
}

// CanManageAcademy reports whether the caller may use the course builder.
// Admins always may; instructors need an active academy_instructors record
// with the matching permission.
func (s *AcademyUsecase) CanManageAcademy(ctx context.Context, userID uuid.UUID, isAdmin bool, permission string) bool {
	if isAdmin {
		return true
	}
	instructor, err := s.repo.GetInstructorByUser(ctx, userID)
	if err != nil || instructor.Status != "active" {
		return false
	}
	if permission == "" {
		return true
	}
	var permissions []string
	_ = json.Unmarshal([]byte(instructor.Permissions), &permissions)
	for _, p := range permissions {
		if p == permission || p == "*" {
			return true
		}
	}
	return false
}

// SeedCatalog installs or refreshes the seeded academy content.
func (s *AcademyUsecase) SeedCatalog(ctx context.Context) error {
	if !s.cfg.AcademyEnabled {
		return nil
	}
	return s.seedCatalog(ctx, academy.Catalog())
}

func round2(f float64) float64 { return float64(int(f*100+0.5)) / 100 }

func slugify(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	var b strings.Builder
	lastDash := false
	for _, r := range value {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
			lastDash = false
		case r == ' ' || r == '-' || r == '_' || r == '/' || r == '(' || r == ')' || r == '.':
			if !lastDash && b.Len() > 0 {
				b.WriteByte('-')
				lastDash = true
			}
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		return "item"
	}
	if len(out) > 150 {
		out = out[:150]
	}
	return out
}

func sortedUnique(values []string) []string {
	seen := map[string]bool{}
	out := make([]string, 0, len(values))
	for _, v := range values {
		if v != "" && !seen[v] {
			seen[v] = true
			out = append(out, v)
		}
	}
	sort.Strings(out)
	return out
}
