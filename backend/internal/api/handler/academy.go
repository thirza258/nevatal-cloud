package handler

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/api/middleware"
	"github.com/nevatal/cloud/internal/api/response"
	"github.com/nevatal/cloud/internal/config"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/repository"
	"github.com/nevatal/cloud/internal/usecase"
)

// AcademyHandler serves the Advanced Infrastructure Academy API.
type AcademyHandler struct {
	courses     *usecase.AcademyUsecase
	labs        *usecase.AcademyLabsUsecase
	assessments *usecase.AcademyAssessmentUsecase
	tutor       *usecase.AcademyTutorUsecase
	admin       *usecase.AcademyAdminUsecase
	cfg         *config.Config
}

func NewAcademyHandler(
	courses *usecase.AcademyUsecase,
	labs *usecase.AcademyLabsUsecase,
	assessments *usecase.AcademyAssessmentUsecase,
	tutor *usecase.AcademyTutorUsecase,
	admin *usecase.AcademyAdminUsecase,
	cfg *config.Config,
) *AcademyHandler {
	return &AcademyHandler{courses: courses, labs: labs, assessments: assessments, tutor: tutor, admin: admin, cfg: cfg}
}

func (h *AcademyHandler) userID(c *gin.Context) uuid.UUID {
	return middleware.GetCurrentUserID(c)
}

func (h *AcademyHandler) page(c *gin.Context) (int, int) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "24"))
	return page, pageSize
}

// ---- Catalog ----

func (h *AcademyHandler) ListSchools(c *gin.Context) {
	schools, err := h.courses.ListSchools(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, schools)
}

func (h *AcademyHandler) ListLearningPaths(c *gin.Context) {
	paths, err := h.courses.ListLearningPaths(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, paths)
}

func (h *AcademyHandler) ListCourses(c *gin.Context) {
	page, pageSize := h.page(c)
	filter := repository.CourseFilter{
		Query:      strings.TrimSpace(c.Query("q")),
		SchoolSlug: c.Query("school"),
		Difficulty: c.Query("difficulty"),
		Technology: c.Query("technology"),
	}
	result, err := h.courses.ListCourses(c.Request.Context(), h.userID(c), filter, page, pageSize)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, result)
}

func (h *AcademyHandler) GetCourse(c *gin.Context) {
	course, err := h.courses.GetCourse(c.Request.Context(), h.userID(c), c.Param("id"))
	if err != nil {
		writeError(c, err, http.StatusNotFound, "COURSE_NOT_FOUND")
		return
	}
	response.OK(c, course)
}

func (h *AcademyHandler) CreateCourseRating(c *gin.Context) {
	var input struct {
		Rating int `json:"rating"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	course, err := h.courses.RateCourse(c.Request.Context(), h.userID(c), c.Param("id"), input.Rating)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "RATING_FAILED")
		return
	}
	response.OK(c, course)
}

func (h *AcademyHandler) Enroll(c *gin.Context) {
	enrollment, err := h.courses.Enroll(c.Request.Context(), h.userID(c), c.Param("id"), c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "ENROLLMENT_FAILED")
		return
	}
	response.Created(c, enrollment)
}

func (h *AcademyHandler) CourseProgress(c *gin.Context) {
	progress, err := h.courses.CourseProgress(c.Request.Context(), h.userID(c), c.Param("id"))
	if err != nil {
		writeError(c, err, http.StatusNotFound, "COURSE_NOT_FOUND")
		return
	}
	response.OK(c, progress)
}

func (h *AcademyHandler) Dashboard(c *gin.Context) {
	dashboard, err := h.courses.Dashboard(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, dashboard)
}

// ---- Lessons ----

func (h *AcademyHandler) GetLesson(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid lesson id")
		return
	}
	lesson, err := h.courses.GetLesson(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "LESSON_NOT_FOUND")
		return
	}
	response.OK(c, lesson)
}

func (h *AcademyHandler) CompleteLesson(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid lesson id")
		return
	}
	var input struct {
		SecondsSpent int `json:"seconds_spent"`
	}
	_ = c.ShouldBindJSON(&input)
	progress, err := h.courses.CompleteLesson(c.Request.Context(), h.userID(c), id, input.SecondsSpent)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LESSON_COMPLETION_FAILED")
		return
	}
	response.OK(c, progress)
}

// ---- Laboratories ----

func (h *AcademyHandler) ListLabs(c *gin.Context) {
	page, pageSize := h.page(c)
	filter := repository.LabFilter{
		Query:      strings.TrimSpace(c.Query("q")),
		SchoolSlug: c.Query("school"),
		LabType:    c.Query("type"),
		Difficulty: c.Query("difficulty"),
	}
	if course := c.Query("course"); course != "" {
		if id, err := uuid.Parse(course); err == nil {
			filter.CourseID = &id
		}
	}
	labs, total, err := h.labs.ListLabs(c.Request.Context(), h.userID(c), filter, page, pageSize)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"labs": labs, "total": total, "page": page, "page_size": pageSize})
}

func (h *AcademyHandler) GetLab(c *gin.Context) {
	includeHints := c.Query("hints") == "true" || c.Query("hints") == "1"
	lab, err := h.labs.GetLab(c.Request.Context(), h.userID(c), c.Param("id"), includeHints)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "LAB_NOT_FOUND")
		return
	}
	response.OK(c, lab)
}

func (h *AcademyHandler) StartLab(c *gin.Context) {
	session, err := h.labs.StartLab(c.Request.Context(), h.userID(c), c.Param("id"), c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadGateway, "LAB_START_FAILED")
		return
	}
	response.Created(c, session)
}

func (h *AcademyHandler) ListLabSessions(c *gin.Context) {
	sessions, err := h.labs.ListSessions(c.Request.Context(), h.userID(c), 50)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, sessions)
}

func (h *AcademyHandler) GetLabSession(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	session, err := h.labs.GetSession(c.Request.Context(), h.userID(c), id, false)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "LAB_SESSION_NOT_FOUND")
		return
	}
	response.OK(c, session)
}

func (h *AcademyHandler) SubmitLab(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	var input usecase.SubmitLabInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	result, err := h.labs.SubmitLab(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_SUBMISSION_FAILED")
		return
	}
	response.OK(c, result)
}

func (h *AcademyHandler) ResetLab(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	session, err := h.labs.ResetLab(c.Request.Context(), h.userID(c), id, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_RESET_FAILED")
		return
	}
	response.OK(c, session)
}

func (h *AcademyHandler) StopLab(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	session, err := h.labs.StopLab(c.Request.Context(), h.userID(c), id, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_STOP_FAILED")
		return
	}
	response.OK(c, session)
}

func (h *AcademyHandler) TerminalInfo(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	info, err := h.labs.TerminalInfo(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusConflict, "TERMINAL_UNAVAILABLE")
		return
	}
	response.OK(c, info)
}

func (h *AcademyHandler) LabDiagnostics(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	diagnostics, err := h.labs.Diagnostics(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "DIAGNOSTICS_UNAVAILABLE")
		return
	}
	response.OK(c, diagnostics)
}

func (h *AcademyHandler) LabQuota(c *gin.Context) {
	quota, err := h.labs.Quota(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, quota)
}

func (h *AcademyHandler) LabUsage(c *gin.Context) {
	usage, err := h.labs.UsageHistory(c.Request.Context(), h.userID(c), 100)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, usage)
}

// ---- Assessments ----

func (h *AcademyHandler) ListAssessments(c *gin.Context) {
	assessments, err := h.assessments.ListAssessments(c.Request.Context(), h.userID(c), c.Query("course"))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, assessments)
}

func (h *AcademyHandler) GetAssessment(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid assessment id")
		return
	}
	assessment, err := h.assessments.GetAssessment(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "ASSESSMENT_NOT_FOUND")
		return
	}
	response.OK(c, assessment)
}

func (h *AcademyHandler) SubmitAssessment(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid assessment id")
		return
	}
	var input usecase.SubmitAssessmentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	result, err := h.assessments.SubmitAssessment(c.Request.Context(), h.userID(c), id, input, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "ASSESSMENT_SUBMISSION_FAILED")
		return
	}
	response.OK(c, result)
}

func (h *AcademyHandler) AssessmentResults(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid assessment id")
		return
	}
	results, err := h.assessments.Results(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "ASSESSMENT_NOT_FOUND")
		return
	}
	response.OK(c, results)
}

// ---- Certifications ----

func (h *AcademyHandler) ListCertifications(c *gin.Context) {
	certs, err := h.assessments.ListCertifications(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, certs)
}

func (h *AcademyHandler) GetCertification(c *gin.Context) {
	cert, err := h.assessments.GetCertification(c.Request.Context(), h.userID(c), c.Param("id"))
	if err != nil {
		writeError(c, err, http.StatusNotFound, "CERTIFICATION_NOT_FOUND")
		return
	}
	response.OK(c, cert)
}

func (h *AcademyHandler) ClaimCertificate(c *gin.Context) {
	cert, err := h.assessments.ClaimCertificate(c.Request.Context(), h.userID(c), c.Param("id"), c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusConflict, "CERTIFICATE_CLAIM_FAILED")
		return
	}
	response.Created(c, cert)
}

func (h *AcademyHandler) MyCertificates(c *gin.Context) {
	certs, err := h.assessments.MyCertificates(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, certs)
}

func (h *AcademyHandler) VerifyCertificate(c *gin.Context) {
	cert, err := h.assessments.VerifyCertificate(c.Request.Context(), c.Query("code"))
	if err != nil {
		writeError(c, err, http.StatusNotFound, "CERTIFICATE_NOT_FOUND")
		return
	}
	response.OK(c, cert)
}

// ---- AI tutor ----

func (h *AcademyHandler) TutorChat(c *gin.Context) {
	var input usecase.TutorChatInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	result, err := h.tutor.Chat(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "TUTOR_FAILED")
		return
	}
	response.OK(c, result)
}

func (h *AcademyHandler) TutorContext(c *gin.Context) {
	var input usecase.TutorChatInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	contextSummary, err := h.tutor.PreviewContext(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "TUTOR_CONTEXT_FAILED")
		return
	}
	response.OK(c, contextSummary)
}

func (h *AcademyHandler) TutorHints(c *gin.Context) {
	var sessionID *uuid.UUID
	if raw := c.Query("session_id"); raw != "" {
		if id, err := uuid.Parse(raw); err == nil {
			sessionID = &id
		}
	}
	hints, err := h.tutor.Hints(c.Request.Context(), h.userID(c), c.Query("lab"), sessionID)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "LAB_NOT_FOUND")
		return
	}
	response.OK(c, hints)
}

func (h *AcademyHandler) ClassifyCommand(c *gin.Context) {
	var input struct {
		Command string `json:"command"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	response.OK(c, h.tutor.ClassifyCommand(input.Command))
}

// =====================================================================
// Administrator / instructor endpoints
// =====================================================================

func (h *AcademyHandler) AdminListSchools(c *gin.Context) {
	schools, err := h.courses.ListSchools(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, schools)
}

func (h *AcademyHandler) AdminCreateSchool(c *gin.Context) {
	var input usecase.SchoolInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	school, err := h.admin.CreateSchool(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "SCHOOL_CREATE_FAILED")
		return
	}
	response.Created(c, school)
}

func (h *AcademyHandler) AdminUpdateSchool(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid school id")
		return
	}
	var input usecase.SchoolInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	school, err := h.admin.UpdateSchool(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "SCHOOL_UPDATE_FAILED")
		return
	}
	response.OK(c, school)
}

func (h *AcademyHandler) AdminDeleteSchool(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid school id")
		return
	}
	if err := h.admin.DeleteSchool(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "SCHOOL_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminListPaths(c *gin.Context) {
	paths, err := h.courses.ListLearningPaths(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, paths)
}

func (h *AcademyHandler) AdminCreatePath(c *gin.Context) {
	var input usecase.PathInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	path, err := h.admin.CreatePath(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "PATH_CREATE_FAILED")
		return
	}
	response.Created(c, path)
}

func (h *AcademyHandler) AdminUpdatePath(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid path id")
		return
	}
	var input usecase.PathInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	path, err := h.admin.UpdatePath(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "PATH_UPDATE_FAILED")
		return
	}
	response.OK(c, path)
}

func (h *AcademyHandler) AdminDeletePath(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid path id")
		return
	}
	if err := h.admin.DeletePath(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "PATH_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminListCourses(c *gin.Context) {
	page, pageSize := h.page(c)
	filter := repository.CourseFilter{
		Query:      strings.TrimSpace(c.Query("q")),
		SchoolSlug: c.Query("school"),
		Difficulty: c.Query("difficulty"),
		Technology: c.Query("technology"),
	}
	result, err := h.courses.ListCoursesAdmin(c.Request.Context(), h.userID(c), filter, page, pageSize)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, result)
}

func (h *AcademyHandler) AdminGetCourse(c *gin.Context) {
	course, err := h.courses.GetCourseForAdmin(c.Request.Context(), c.Param("id"))
	if err != nil {
		writeError(c, err, http.StatusNotFound, "COURSE_NOT_FOUND")
		return
	}
	response.OK(c, course)
}

func (h *AcademyHandler) AdminCreateCourse(c *gin.Context) {
	var input usecase.CourseInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	course, err := h.admin.CreateCourse(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "COURSE_CREATE_FAILED")
		return
	}
	response.Created(c, course)
}

func (h *AcademyHandler) AdminUpdateCourse(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid course id")
		return
	}
	var input usecase.CourseInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	course, err := h.admin.UpdateCourse(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "COURSE_UPDATE_FAILED")
		return
	}
	response.OK(c, course)
}

func (h *AcademyHandler) AdminDeleteCourse(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid course id")
		return
	}
	if err := h.admin.DeleteCourse(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "COURSE_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminAddPrerequisite(c *gin.Context) {
	courseID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid course id")
		return
	}
	var input struct {
		PrerequisiteCourseID uuid.UUID `json:"prerequisite_course_id" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	if err := h.admin.AddPrerequisite(c.Request.Context(), h.userID(c), courseID, input.PrerequisiteCourseID); err != nil {
		writeError(c, err, http.StatusBadRequest, "PREREQUISITE_CREATE_FAILED")
		return
	}
	response.Created(c, gin.H{"status": "created"})
}

func (h *AcademyHandler) AdminRemovePrerequisite(c *gin.Context) {
	courseID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid course id")
		return
	}
	prereqID, err := uuid.Parse(c.Param("prerequisite_id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid prerequisite id")
		return
	}
	if err := h.admin.RemovePrerequisite(c.Request.Context(), h.userID(c), courseID, prereqID); err != nil {
		writeError(c, err, http.StatusBadRequest, "PREREQUISITE_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminCreateModule(c *gin.Context) {
	var input usecase.ModuleInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	module, err := h.admin.CreateModule(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "MODULE_CREATE_FAILED")
		return
	}
	response.Created(c, module)
}

func (h *AcademyHandler) AdminUpdateModule(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid module id")
		return
	}
	var input usecase.ModuleInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	module, err := h.admin.UpdateModule(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "MODULE_UPDATE_FAILED")
		return
	}
	response.OK(c, module)
}

func (h *AcademyHandler) AdminDeleteModule(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid module id")
		return
	}
	if err := h.admin.DeleteModule(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "MODULE_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminCreateLesson(c *gin.Context) {
	var input usecase.LessonInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	lesson, err := h.admin.CreateLesson(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LESSON_CREATE_FAILED")
		return
	}
	response.Created(c, lesson)
}

func (h *AcademyHandler) AdminUpdateLesson(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid lesson id")
		return
	}
	var input usecase.LessonInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	lesson, err := h.admin.UpdateLesson(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LESSON_UPDATE_FAILED")
		return
	}
	response.OK(c, lesson)
}

func (h *AcademyHandler) AdminDeleteLesson(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid lesson id")
		return
	}
	if err := h.admin.DeleteLesson(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "LESSON_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminListLabs(c *gin.Context) {
	page, pageSize := h.page(c)
	filter := repository.LabFilter{
		Query:      strings.TrimSpace(c.Query("q")),
		SchoolSlug: c.Query("school"),
		LabType:    c.Query("type"),
	}
	labs, total, err := h.labs.ListLabsAdmin(c.Request.Context(), h.userID(c), filter, page, pageSize)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"labs": labs, "total": total, "page": page, "page_size": pageSize})
}

func (h *AcademyHandler) AdminGetLab(c *gin.Context) {
	lab, err := h.labs.GetLabAdmin(c.Request.Context(), h.userID(c), c.Param("id"), true)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "LAB_NOT_FOUND")
		return
	}
	response.OK(c, lab)
}

func (h *AcademyHandler) AdminCreateLab(c *gin.Context) {
	var input usecase.LabInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	lab, err := h.admin.CreateLab(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_CREATE_FAILED")
		return
	}
	response.Created(c, lab)
}

func (h *AcademyHandler) AdminUpdateLab(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid lab id")
		return
	}
	var input usecase.LabInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	lab, err := h.admin.UpdateLab(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_UPDATE_FAILED")
		return
	}
	response.OK(c, lab)
}

func (h *AcademyHandler) AdminDeleteLab(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid lab id")
		return
	}
	if err := h.admin.DeleteLab(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminCreateLabTask(c *gin.Context) {
	var input usecase.LabTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	task, err := h.admin.CreateLabTask(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_TASK_CREATE_FAILED")
		return
	}
	response.Created(c, task)
}

func (h *AcademyHandler) AdminUpdateLabTask(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid task id")
		return
	}
	var input usecase.LabTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	task, err := h.admin.UpdateLabTask(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_TASK_UPDATE_FAILED")
		return
	}
	response.OK(c, task)
}

func (h *AcademyHandler) AdminDeleteLabTask(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid task id")
		return
	}
	if err := h.admin.DeleteLabTask(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "LAB_TASK_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminListAssessments(c *gin.Context) {
	assessments, err := h.assessments.ListAssessments(c.Request.Context(), h.userID(c), c.Query("course"))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, assessments)
}

func (h *AcademyHandler) AdminCreateAssessment(c *gin.Context) {
	var input usecase.AssessmentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	assessment, err := h.admin.CreateAssessment(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "ASSESSMENT_CREATE_FAILED")
		return
	}
	response.Created(c, assessment)
}

func (h *AcademyHandler) AdminUpdateAssessment(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid assessment id")
		return
	}
	var input usecase.AssessmentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	assessment, err := h.admin.UpdateAssessment(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "ASSESSMENT_UPDATE_FAILED")
		return
	}
	response.OK(c, assessment)
}

func (h *AcademyHandler) AdminDeleteAssessment(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid assessment id")
		return
	}
	if err := h.admin.DeleteAssessment(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "ASSESSMENT_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminCreateCertification(c *gin.Context) {
	var input usecase.CertificationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	cert, err := h.admin.CreateCertification(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "CERTIFICATION_CREATE_FAILED")
		return
	}
	response.Created(c, cert)
}

func (h *AcademyHandler) AdminUpdateCertification(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid certification id")
		return
	}
	var input usecase.CertificationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	cert, err := h.admin.UpdateCertification(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "CERTIFICATION_UPDATE_FAILED")
		return
	}
	response.OK(c, cert)
}

func (h *AcademyHandler) AdminDeleteCertification(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid certification id")
		return
	}
	if err := h.admin.DeleteCertification(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "CERTIFICATION_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminListInstructors(c *gin.Context) {
	instructors, err := h.admin.ListInstructors(c.Request.Context())
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, instructors)
}

func (h *AcademyHandler) AdminCreateInstructor(c *gin.Context) {
	var input usecase.InstructorInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	instructor, err := h.admin.CreateInstructor(c.Request.Context(), h.userID(c), input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "INSTRUCTOR_CREATE_FAILED")
		return
	}
	response.Created(c, instructor)
}

func (h *AcademyHandler) AdminUpdateInstructor(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid instructor id")
		return
	}
	var input usecase.InstructorInput
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	instructor, err := h.admin.UpdateInstructor(c.Request.Context(), h.userID(c), id, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "INSTRUCTOR_UPDATE_FAILED")
		return
	}
	response.OK(c, instructor)
}

func (h *AcademyHandler) AdminDeleteInstructor(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid instructor id")
		return
	}
	if err := h.admin.DeleteInstructor(c.Request.Context(), h.userID(c), id); err != nil {
		writeError(c, err, http.StatusBadRequest, "INSTRUCTOR_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

func (h *AcademyHandler) AdminListEnrollments(c *gin.Context) {
	courseID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid course id")
		return
	}
	enrollments, err := h.admin.ListEnrollments(c.Request.Context(), courseID)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, enrollments)
}

func (h *AcademyHandler) AdminListSessions(c *gin.Context) {
	page, pageSize := h.page(c)
	offset := (page - 1) * pageSize
	sessions, total, err := h.admin.ListSessions(c.Request.Context(), c.Query("status"), pageSize, offset)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"sessions": sessions, "total": total, "page": page, "page_size": pageSize})
}

func (h *AcademyHandler) AdminListLabSubmissions(c *gin.Context) {
	page, pageSize := h.page(c)
	offset := (page - 1) * pageSize
	submissions, total, err := h.admin.ListLabSubmissions(c.Request.Context(), pageSize, offset)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"submissions": submissions, "total": total, "page": page, "page_size": pageSize})
}

func (h *AcademyHandler) AdminListAssessmentSubmissions(c *gin.Context) {
	page, pageSize := h.page(c)
	offset := (page - 1) * pageSize
	submissions, total, err := h.assessments.AdminListSubmissions(c.Request.Context(), pageSize, offset)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"submissions": submissions, "total": total, "page": page, "page_size": pageSize})
}

func (h *AcademyHandler) AdminListCertificates(c *gin.Context) {
	page, pageSize := h.page(c)
	offset := (page - 1) * pageSize
	certs, total, err := h.assessments.AdminListCertificates(c.Request.Context(), pageSize, offset)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"certificates": certs, "total": total, "page": page, "page_size": pageSize})
}

func (h *AcademyHandler) AdminIssueCertificate(c *gin.Context) {
	var input struct {
		UserID          uuid.UUID `json:"user_id" binding:"required"`
		CertificationID uuid.UUID `json:"certification_id" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	cert, err := h.assessments.AdminIssueCertificate(c.Request.Context(), h.userID(c), input.UserID, input.CertificationID, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "CERTIFICATE_ISSUE_FAILED")
		return
	}
	response.Created(c, cert)
}

func (h *AcademyHandler) AdminRevokeCertificate(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid certificate id")
		return
	}
	var input struct {
		Reason string `json:"reason"`
	}
	_ = c.ShouldBindJSON(&input)
	cert, err := h.assessments.AdminRevokeCertificate(c.Request.Context(), h.userID(c), id, input.Reason, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "CERTIFICATE_REVOKE_FAILED")
		return
	}
	response.OK(c, cert)
}

func (h *AcademyHandler) AdminQuotas(c *gin.Context) {
	quotas, err := h.labs.AdminQuotas(c.Request.Context())
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, quotas)
}

func (h *AcademyHandler) AdminUpdateQuota(c *gin.Context) {
	userID, err := uuid.Parse(c.Param("user_id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid user id")
		return
	}
	var input models.AcademyLabQuota
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	quota, err := h.labs.UpdateQuota(c.Request.Context(), userID, input)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "QUOTA_UPDATE_FAILED")
		return
	}
	response.OK(c, quota)
}

func (h *AcademyHandler) AdminAnalytics(c *gin.Context) {
	analytics, err := h.admin.Analytics(c.Request.Context())
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, analytics)
}

func (h *AcademyHandler) AdminReseed(c *gin.Context) {
	if err := h.courses.SeedCatalog(c.Request.Context()); err != nil {
		writeError(c, err, http.StatusInternalServerError, "SEED_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "seeded"})
}

// ---- My Learning Environments (addendum) ----

func (h *AcademyHandler) MyEnvironments(c *gin.Context) {
	sessions, err := h.labs.ListSessions(c.Request.Context(), h.userID(c), 100)
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, sessions)
}

func (h *AcademyHandler) GetMyEnvironment(c *gin.Context) {
	h.GetLabSession(c)
}

func (h *AcademyHandler) ExtendEnvironment(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid environment id")
		return
	}
	var input struct {
		Hours int `json:"hours"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", err.Error())
		return
	}
	session, err := h.labs.ExtendLab(c.Request.Context(), h.userID(c), id, input.Hours, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "ENVIRONMENT_EXTEND_FAILED")
		return
	}
	response.OK(c, session)
}

func (h *AcademyHandler) RestartEnvironment(c *gin.Context) {
	h.ResetLab(c)
}

func (h *AcademyHandler) TerminateEnvironment(c *gin.Context) {
	h.StopLab(c)
}

func (h *AcademyHandler) ConvertEnvironment(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid environment id")
		return
	}
	instance, err := h.labs.ConvertToCloud(c.Request.Context(), h.userID(c), id, c.ClientIP())
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "ENVIRONMENT_CONVERSION_FAILED")
		return
	}
	response.Created(c, instance)
}

func (h *AcademyHandler) ListCheckpoints(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	checkpoints, err := h.labs.ListCheckpoints(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "CHECKPOINTS_UNAVAILABLE")
		return
	}
	response.OK(c, checkpoints)
}

func (h *AcademyHandler) CreateCheckpoint(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	var input struct {
		Name string `json:"name"`
	}
	_ = c.ShouldBindJSON(&input)
	checkpoint, err := h.labs.SaveCheckpoint(c.Request.Context(), h.userID(c), id, input.Name)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "CHECKPOINT_CREATE_FAILED")
		return
	}
	response.Created(c, checkpoint)
}

func (h *AcademyHandler) RestoreCheckpoint(c *gin.Context) {
	sessionID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	checkpointID, err := uuid.Parse(c.Param("checkpoint_id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid checkpoint id")
		return
	}
	session, err := h.labs.RestoreCheckpoint(c.Request.Context(), h.userID(c), sessionID, checkpointID)
	if err != nil {
		writeError(c, err, http.StatusBadRequest, "CHECKPOINT_RESTORE_FAILED")
		return
	}
	response.OK(c, session)
}

func (h *AcademyHandler) DeleteCheckpoint(c *gin.Context) {
	sessionID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid session id")
		return
	}
	checkpointID, err := uuid.Parse(c.Param("checkpoint_id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid checkpoint id")
		return
	}
	if err := h.labs.DeleteCheckpoint(c.Request.Context(), h.userID(c), sessionID, checkpointID); err != nil {
		writeError(c, err, http.StatusBadRequest, "CHECKPOINT_DELETE_FAILED")
		return
	}
	response.OK(c, gin.H{"status": "deleted"})
}

// MyEnrollments and MyProgress satisfy the addendum's compact learning APIs.

func (h *AcademyHandler) MyEnrollments(c *gin.Context) {
	dashboard, err := h.courses.Dashboard(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, dashboard.Enrollments)
}

func (h *AcademyHandler) MyProgress(c *gin.Context) {
	if course := c.Query("course"); course != "" {
		progress, err := h.courses.CourseProgress(c.Request.Context(), h.userID(c), course)
		if err != nil {
			writeError(c, err, http.StatusNotFound, "COURSE_NOT_FOUND")
			return
		}
		response.OK(c, progress)
		return
	}
	dashboard, err := h.courses.Dashboard(c.Request.Context(), h.userID(c))
	if err != nil {
		writeError(c, err, http.StatusInternalServerError, "INTERNAL_ERROR")
		return
	}
	response.OK(c, gin.H{"enrollments": dashboard.Enrollments, "stats": dashboard.Stats, "recent_progress": dashboard.RecentProgress})
}

func (h *AcademyHandler) EnvironmentMetrics(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "BAD_REQUEST", "invalid environment id")
		return
	}
	metrics, err := h.labs.EnvironmentMetrics(c.Request.Context(), h.userID(c), id)
	if err != nil {
		writeError(c, err, http.StatusNotFound, "METRICS_UNAVAILABLE")
		return
	}
	response.OK(c, metrics)
}

func (h *AcademyHandler) CourseLessons(c *gin.Context) {
	course, err := h.courses.GetCourse(c.Request.Context(), h.userID(c), c.Param("id"))
	if err != nil {
		writeError(c, err, http.StatusNotFound, "COURSE_NOT_FOUND")
		return
	}
	response.OK(c, gin.H{"course": course.Course, "modules": course.Modules, "progress": course.Progress})
}
