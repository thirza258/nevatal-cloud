package repository

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/models"
	"gorm.io/gorm"
)

// CourseFilter narrows the course catalog.
type CourseFilter struct {
	Query         string
	SchoolSlug    string
	Difficulty    string
	Technology    string
	PublishedOnly bool
	Limit         int
	Offset        int
}

// LabFilter narrows the lab catalog.
type LabFilter struct {
	Query         string
	SchoolSlug    string
	CourseID      *uuid.UUID
	LabType       string
	Difficulty    string
	PublishedOnly bool
	Limit         int
	Offset        int
}

// AcademyRepository persists the academy domain.
type AcademyRepository interface {
	// Schools
	CreateSchool(ctx context.Context, school *models.AcademySchool) error
	ListSchools(ctx context.Context, publishedOnly bool) ([]models.AcademySchool, error)
	GetSchoolByID(ctx context.Context, id uuid.UUID) (*models.AcademySchool, error)
	GetSchoolBySlug(ctx context.Context, slug string) (*models.AcademySchool, error)
	UpdateSchool(ctx context.Context, school *models.AcademySchool) error
	DeleteSchool(ctx context.Context, id uuid.UUID) error

	// Learning paths
	CreateLearningPath(ctx context.Context, path *models.LearningPath) error
	ListLearningPaths(ctx context.Context, schoolID *uuid.UUID, publishedOnly bool) ([]models.LearningPath, error)
	GetLearningPath(ctx context.Context, idOrSlug string) (*models.LearningPath, error)
	UpdateLearningPath(ctx context.Context, path *models.LearningPath) error
	DeleteLearningPath(ctx context.Context, id uuid.UUID) error

	// Courses
	CreateCourse(ctx context.Context, course *models.Course) error
	ListCourses(ctx context.Context, filter CourseFilter) ([]models.Course, int64, error)
	GetCourseDetail(ctx context.Context, id uuid.UUID) (*models.Course, error)
	GetCourseBySlug(ctx context.Context, slug string) (*models.Course, error)
	UpdateCourse(ctx context.Context, course *models.Course) error
	DeleteCourse(ctx context.Context, id uuid.UUID) error
	IncrementCourseEnrollment(ctx context.Context, courseID uuid.UUID) error
	IncrementCourseCompletion(ctx context.Context, courseID uuid.UUID) error

	// Prerequisites
	AddPrerequisite(ctx context.Context, prereq *models.CoursePrerequisite) error
	DeletePrerequisite(ctx context.Context, courseID, prerequisiteCourseID uuid.UUID) error
	ListPrerequisites(ctx context.Context, courseID uuid.UUID) ([]models.CoursePrerequisite, error)

	// Modules and lessons
	CreateModule(ctx context.Context, module *models.CourseModule) error
	GetModule(ctx context.Context, id uuid.UUID) (*models.CourseModule, error)
	UpdateModule(ctx context.Context, module *models.CourseModule) error
	DeleteModule(ctx context.Context, id uuid.UUID) error
	ListModules(ctx context.Context, courseID uuid.UUID) ([]models.CourseModule, error)
	CreateLesson(ctx context.Context, lesson *models.Lesson) error
	GetLesson(ctx context.Context, id uuid.UUID) (*models.Lesson, error)
	UpdateLesson(ctx context.Context, lesson *models.Lesson) error
	DeleteLesson(ctx context.Context, id uuid.UUID) error
	ListLessonsByCourse(ctx context.Context, courseID uuid.UUID) ([]models.Lesson, error)
	CountLessons(ctx context.Context, courseID uuid.UUID) (int64, error)
	LessonCounts(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]int64, error)
	LabCounts(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]int64, error)
	CreateContentBlock(ctx context.Context, block *models.LessonContentBlock) error
	DeleteContentBlock(ctx context.Context, id uuid.UUID) error

	// Enrollment and progress
	UpsertEnrollment(ctx context.Context, enrollment *models.CourseEnrollment) error
	GetEnrollment(ctx context.Context, userID, courseID uuid.UUID) (*models.CourseEnrollment, error)
	ListEnrollments(ctx context.Context, userID uuid.UUID) ([]models.CourseEnrollment, error)
	ListCourseEnrollments(ctx context.Context, courseID uuid.UUID) ([]models.CourseEnrollment, error)
	UpdateEnrollment(ctx context.Context, enrollment *models.CourseEnrollment) error

	UpsertProgress(ctx context.Context, progress *models.LearningProgress) error
	GetProgress(ctx context.Context, userID uuid.UUID, itemType string, itemID uuid.UUID) (*models.LearningProgress, error)
	ListProgressByCourse(ctx context.Context, userID, courseID uuid.UUID) ([]models.LearningProgress, error)
	ListProgressByUser(ctx context.Context, userID uuid.UUID, limit int) ([]models.LearningProgress, error)
	ListRecentProgress(ctx context.Context, userID uuid.UUID, limit int) ([]models.LearningProgress, error)

	// Lab definitions
	CreateLab(ctx context.Context, lab *models.LabDefinition) error
	ListLabs(ctx context.Context, filter LabFilter) ([]models.LabDefinition, int64, error)
	GetLab(ctx context.Context, id uuid.UUID) (*models.LabDefinition, error)
	GetLabBySlug(ctx context.Context, slug string) (*models.LabDefinition, error)
	UpdateLab(ctx context.Context, lab *models.LabDefinition) error
	DeleteLab(ctx context.Context, id uuid.UUID) error
	CreateLabTask(ctx context.Context, task *models.LabTask) error
	UpdateLabTask(ctx context.Context, task *models.LabTask) error
	DeleteLabTask(ctx context.Context, id uuid.UUID) error

	// Lab sessions, resources, submissions
	CreateLabSession(ctx context.Context, session *models.LabSession) error
	GetLabSession(ctx context.Context, id uuid.UUID) (*models.LabSession, error)
	GetLabSessionForUser(ctx context.Context, id, userID uuid.UUID) (*models.LabSession, error)
	ListLabSessionsByUser(ctx context.Context, userID uuid.UUID, limit int) ([]models.LabSession, error)
	ListActiveLabSessions(ctx context.Context, userID uuid.UUID) ([]models.LabSession, error)
	ListAllLabSessions(ctx context.Context, status string, limit, offset int) ([]models.LabSession, int64, error)
	ListExpiredLabSessions(ctx context.Context, now time.Time) ([]models.LabSession, error)
	ListIdleLabSessions(ctx context.Context, now time.Time) ([]models.LabSession, error)
	UpdateLabSession(ctx context.Context, session *models.LabSession) error

	CreateLabResource(ctx context.Context, resource *models.LabResource) error
	ListLabResources(ctx context.Context, sessionID uuid.UUID) ([]models.LabResource, error)
	UpdateLabResource(ctx context.Context, resource *models.LabResource) error
	DeleteLabResources(ctx context.Context, sessionID uuid.UUID) error

	CreateLabCheckpoint(ctx context.Context, checkpoint *models.LabCheckpoint) error
	ListLabCheckpoints(ctx context.Context, sessionID uuid.UUID) ([]models.LabCheckpoint, error)
	GetLabCheckpoint(ctx context.Context, id, sessionID uuid.UUID) (*models.LabCheckpoint, error)
	DeleteLabCheckpoint(ctx context.Context, id, sessionID uuid.UUID) error

	CreateLabSubmission(ctx context.Context, submission *models.LabSubmission) error
	ListLabSubmissionsBySession(ctx context.Context, sessionID uuid.UUID) ([]models.LabSubmission, error)
	ListLabSubmissionsByUser(ctx context.Context, userID uuid.UUID, labID *uuid.UUID, limit int) ([]models.LabSubmission, error)
	ListAllLabSubmissions(ctx context.Context, limit, offset int) ([]models.LabSubmission, int64, error)
	CreateLabAssessment(ctx context.Context, assessment *models.LabAssessment) error

	// Assessments
	CreateAssessment(ctx context.Context, assessment *models.Assessment) error
	GetAssessment(ctx context.Context, id uuid.UUID) (*models.Assessment, error)
	ListAssessmentsByCourse(ctx context.Context, courseID uuid.UUID) ([]models.Assessment, error)
	ListAssessments(ctx context.Context, limit, offset int) ([]models.Assessment, int64, error)
	UpdateAssessment(ctx context.Context, assessment *models.Assessment) error
	DeleteAssessment(ctx context.Context, id uuid.UUID) error
	CreateAssessmentQuestion(ctx context.Context, question *models.AssessmentQuestion) error
	UpdateAssessmentQuestion(ctx context.Context, question *models.AssessmentQuestion) error
	DeleteAssessmentQuestion(ctx context.Context, id uuid.UUID) error

	CreateAssessmentSubmission(ctx context.Context, submission *models.AssessmentSubmission) error
	ListAssessmentSubmissions(ctx context.Context, userID uuid.UUID, assessmentID *uuid.UUID) ([]models.AssessmentSubmission, error)
	ListAllAssessmentSubmissions(ctx context.Context, limit, offset int) ([]models.AssessmentSubmission, int64, error)
	LatestPassedAssessmentSubmissions(ctx context.Context, userID uuid.UUID) ([]models.AssessmentSubmission, error)

	// Certifications
	CreateCertification(ctx context.Context, cert *models.Certification) error
	GetCertification(ctx context.Context, idOrSlug string) (*models.Certification, error)
	ListCertifications(ctx context.Context, publishedOnly bool) ([]models.Certification, error)
	UpdateCertification(ctx context.Context, cert *models.Certification) error
	DeleteCertification(ctx context.Context, id uuid.UUID) error
	CreateUserCertification(ctx context.Context, cert *models.UserCertification) error
	GetUserCertification(ctx context.Context, id uuid.UUID) (*models.UserCertification, error)
	GetUserCertificationForCertification(ctx context.Context, userID, certificationID uuid.UUID) (*models.UserCertification, error)
	ListUserCertifications(ctx context.Context, userID uuid.UUID) ([]models.UserCertification, error)
	ListAllUserCertifications(ctx context.Context, limit, offset int) ([]models.UserCertification, int64, error)
	GetCertificateByVerification(ctx context.Context, code string) (*models.UserCertification, error)
	UpdateUserCertification(ctx context.Context, cert *models.UserCertification) error

	// Instructors and quotas
	CreateInstructor(ctx context.Context, instructor *models.AcademyInstructor) error
	GetInstructorByUser(ctx context.Context, userID uuid.UUID) (*models.AcademyInstructor, error)
	ListInstructors(ctx context.Context) ([]models.AcademyInstructor, error)
	UpdateInstructor(ctx context.Context, instructor *models.AcademyInstructor) error
	DeleteInstructor(ctx context.Context, id uuid.UUID) error

	GetLabQuota(ctx context.Context, userID uuid.UUID) (*models.AcademyLabQuota, error)
	UpsertLabQuota(ctx context.Context, quota *models.AcademyLabQuota) error
	ListLabQuotas(ctx context.Context) ([]models.AcademyLabQuota, error)

	CreateUsage(ctx context.Context, usage *models.AcademyLabUsage) error
	ListUsageByUser(ctx context.Context, userID uuid.UUID, limit int) ([]models.AcademyLabUsage, error)
	ListUsageSince(ctx context.Context, since time.Time) ([]models.AcademyLabUsage, error)
	SumActiveUsage(ctx context.Context, userID uuid.UUID) (cpu, memoryMB, diskGB int, err error)

	// Aggregate statistics for the academy dashboard/admin.
	AcademyStats(ctx context.Context) (map[string]int64, error)
	ListCourseLeaderboard(ctx context.Context, limit int) ([]models.Course, error)
}

type academyRepository struct {
	base
}

func NewAcademyRepository(db *gorm.DB) AcademyRepository {
	return &academyRepository{base{db: db}}
}

// ---- Schools ----

func (r *academyRepository) CreateSchool(ctx context.Context, school *models.AcademySchool) error {
	return r.conn(ctx).Create(school).Error
}

func (r *academyRepository) ListSchools(ctx context.Context, publishedOnly bool) ([]models.AcademySchool, error) {
	var schools []models.AcademySchool
	q := r.conn(ctx).Order("position ASC, name ASC")
	if publishedOnly {
		q = q.Where("published = ?", true)
	}
	err := q.Find(&schools).Error
	return schools, err
}

func (r *academyRepository) GetSchoolByID(ctx context.Context, id uuid.UUID) (*models.AcademySchool, error) {
	var school models.AcademySchool
	if err := r.conn(ctx).Where("id = ?", id).First(&school).Error; err != nil {
		return nil, mapErr(err)
	}
	return &school, nil
}

func (r *academyRepository) GetSchoolBySlug(ctx context.Context, slug string) (*models.AcademySchool, error) {
	var school models.AcademySchool
	if err := r.conn(ctx).Where("slug = ?", slug).First(&school).Error; err != nil {
		return nil, mapErr(err)
	}
	return &school, nil
}

func (r *academyRepository) UpdateSchool(ctx context.Context, school *models.AcademySchool) error {
	return r.conn(ctx).Save(school).Error
}

func (r *academyRepository) DeleteSchool(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.AcademySchool{}).Error
}

// ---- Learning paths ----

func (r *academyRepository) CreateLearningPath(ctx context.Context, path *models.LearningPath) error {
	return r.conn(ctx).Create(path).Error
}

func (r *academyRepository) ListLearningPaths(ctx context.Context, schoolID *uuid.UUID, publishedOnly bool) ([]models.LearningPath, error) {
	var paths []models.LearningPath
	q := r.conn(ctx).Preload("School").Preload("Courses", func(db *gorm.DB) *gorm.DB {
		return db.Order("position ASC")
	}).Order("position ASC, name ASC")
	if schoolID != nil {
		q = q.Where("school_id = ?", *schoolID)
	}
	if publishedOnly {
		q = q.Where("published = ?", true)
	}
	err := q.Find(&paths).Error
	return paths, err
}

func (r *academyRepository) GetLearningPath(ctx context.Context, idOrSlug string) (*models.LearningPath, error) {
	var path models.LearningPath
	q := r.conn(ctx).Preload("School").Preload("Courses", func(db *gorm.DB) *gorm.DB {
		return db.Order("position ASC").Preload("School")
	})
	if id, err := uuid.Parse(idOrSlug); err == nil {
		q = q.Where("id = ?", id)
	} else {
		q = q.Where("slug = ?", idOrSlug)
	}
	if err := q.First(&path).Error; err != nil {
		return nil, mapErr(err)
	}
	return &path, nil
}

func (r *academyRepository) UpdateLearningPath(ctx context.Context, path *models.LearningPath) error {
	return r.conn(ctx).Omit("School", "Courses").Save(path).Error
}

func (r *academyRepository) DeleteLearningPath(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.LearningPath{}).Error
}

// ---- Courses ----

func (r *academyRepository) CreateCourse(ctx context.Context, course *models.Course) error {
	return r.conn(ctx).Create(course).Error
}

func (r *academyRepository) ListCourses(ctx context.Context, filter CourseFilter) ([]models.Course, int64, error) {
	q := r.conn(ctx).Model(&models.Course{})
	if filter.PublishedOnly {
		q = q.Where("courses.published = ?", true)
	}
	if filter.Query != "" {
		like := "%" + filter.Query + "%"
		q = q.Where("(courses.title ILIKE ? OR courses.summary ILIKE ? OR courses.technology ILIKE ?)", like, like, like)
	}
	if filter.SchoolSlug != "" {
		q = q.Joins("JOIN academy_schools ON academy_schools.id = courses.school_id").
			Where("academy_schools.slug = ?", filter.SchoolSlug)
	}
	if filter.Difficulty != "" {
		q = q.Where("courses.difficulty = ?", filter.Difficulty)
	}
	if filter.Technology != "" {
		q = q.Where("courses.technology = ?", filter.Technology)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if filter.Limit <= 0 || filter.Limit > 200 {
		filter.Limit = 50
	}
	var courses []models.Course
	err := q.Preload("School").
		Preload("Prerequisites").
		Order("courses.position ASC, courses.title ASC").
		Limit(filter.Limit).Offset(filter.Offset).Find(&courses).Error
	return courses, total, err
}

func (r *academyRepository) GetCourseDetail(ctx context.Context, id uuid.UUID) (*models.Course, error) {
	var course models.Course
	err := r.conn(ctx).
		Preload("School").
		Preload("LearningPath").
		Preload("Prerequisites.Prerequisite").
		Preload("Modules", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Preload("Modules.Lessons", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Where("id = ?", id).
		First(&course).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &course, nil
}

func (r *academyRepository) GetCourseBySlug(ctx context.Context, slug string) (*models.Course, error) {
	var course models.Course
	err := r.conn(ctx).
		Preload("School").
		Preload("LearningPath").
		Preload("Prerequisites.Prerequisite").
		Preload("Modules", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Preload("Modules.Lessons", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Where("slug = ?", slug).
		First(&course).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &course, nil
}

func (r *academyRepository) UpdateCourse(ctx context.Context, course *models.Course) error {
	return r.conn(ctx).Omit("School", "LearningPath", "Modules", "Prerequisites").Save(course).Error
}

func (r *academyRepository) DeleteCourse(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.Course{}).Error
}

func (r *academyRepository) IncrementCourseEnrollment(ctx context.Context, courseID uuid.UUID) error {
	return r.conn(ctx).Model(&models.Course{}).Where("id = ?", courseID).
		UpdateColumn("enrollment_count", gorm.Expr("enrollment_count + 1")).Error
}

func (r *academyRepository) IncrementCourseCompletion(ctx context.Context, courseID uuid.UUID) error {
	return r.conn(ctx).Model(&models.Course{}).Where("id = ?", courseID).
		UpdateColumn("completion_count", gorm.Expr("completion_count + 1")).Error
}

// ---- Prerequisites ----

func (r *academyRepository) AddPrerequisite(ctx context.Context, prereq *models.CoursePrerequisite) error {
	return r.conn(ctx).Create(prereq).Error
}

func (r *academyRepository) DeletePrerequisite(ctx context.Context, courseID, prerequisiteCourseID uuid.UUID) error {
	return r.conn(ctx).Where("course_id = ? AND prerequisite_course_id = ?", courseID, prerequisiteCourseID).
		Delete(&models.CoursePrerequisite{}).Error
}

func (r *academyRepository) ListPrerequisites(ctx context.Context, courseID uuid.UUID) ([]models.CoursePrerequisite, error) {
	var prereqs []models.CoursePrerequisite
	err := r.conn(ctx).Where("course_id = ?", courseID).Preload("Prerequisite").Find(&prereqs).Error
	return prereqs, err
}

// ---- Modules and lessons ----

func (r *academyRepository) CreateModule(ctx context.Context, module *models.CourseModule) error {
	return r.conn(ctx).Create(module).Error
}

func (r *academyRepository) GetModule(ctx context.Context, id uuid.UUID) (*models.CourseModule, error) {
	var module models.CourseModule
	if err := r.conn(ctx).Where("id = ?", id).First(&module).Error; err != nil {
		return nil, mapErr(err)
	}
	return &module, nil
}

func (r *academyRepository) UpdateModule(ctx context.Context, module *models.CourseModule) error {
	return r.conn(ctx).Save(module).Error
}

func (r *academyRepository) DeleteModule(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.CourseModule{}).Error
}

func (r *academyRepository) ListModules(ctx context.Context, courseID uuid.UUID) ([]models.CourseModule, error) {
	var modules []models.CourseModule
	err := r.conn(ctx).Where("course_id = ?", courseID).
		Preload("Lessons", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Order("position ASC").Find(&modules).Error
	return modules, err
}

func (r *academyRepository) CreateLesson(ctx context.Context, lesson *models.Lesson) error {
	return r.conn(ctx).Create(lesson).Error
}

func (r *academyRepository) GetLesson(ctx context.Context, id uuid.UUID) (*models.Lesson, error) {
	var lesson models.Lesson
	err := r.conn(ctx).
		Preload("Blocks", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Preload("Lab").
		Preload("Lab.Tasks", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Where("id = ?", id).First(&lesson).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &lesson, nil
}

func (r *academyRepository) UpdateLesson(ctx context.Context, lesson *models.Lesson) error {
	return r.conn(ctx).Omit("Blocks", "Lab").Save(lesson).Error
}

func (r *academyRepository) DeleteLesson(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.Lesson{}).Error
}

func (r *academyRepository) ListLessonsByCourse(ctx context.Context, courseID uuid.UUID) ([]models.Lesson, error) {
	var lessons []models.Lesson
	err := r.conn(ctx).Where("course_id = ?", courseID).Order("position ASC").Find(&lessons).Error
	return lessons, err
}

func (r *academyRepository) CountLessons(ctx context.Context, courseID uuid.UUID) (int64, error) {
	var count int64
	err := r.conn(ctx).Model(&models.Lesson{}).Where("course_id = ?", courseID).Count(&count).Error
	return count, err
}

func (r *academyRepository) LessonCounts(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]int64, error) {
	out := map[uuid.UUID]int64{}
	if len(courseIDs) == 0 {
		return out, nil
	}
	type row struct {
		CourseID uuid.UUID
		Total    int64
	}
	var rows []row
	err := r.conn(ctx).Model(&models.Lesson{}).
		Select("course_id, COUNT(*) AS total").
		Where("course_id IN ?", courseIDs).
		Group("course_id").Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		out[row.CourseID] = row.Total
	}
	return out, nil
}

func (r *academyRepository) LabCounts(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]int64, error) {
	out := map[uuid.UUID]int64{}
	if len(courseIDs) == 0 {
		return out, nil
	}
	type row struct {
		CourseID uuid.UUID
		Total    int64
	}
	var rows []row
	err := r.conn(ctx).Model(&models.LabDefinition{}).
		Select("course_id, COUNT(*) AS total").
		Where("course_id IN ?", courseIDs).
		Group("course_id").Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		out[row.CourseID] = row.Total
	}
	return out, nil
}

func (r *academyRepository) CreateContentBlock(ctx context.Context, block *models.LessonContentBlock) error {
	return r.conn(ctx).Create(block).Error
}

func (r *academyRepository) DeleteContentBlock(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.LessonContentBlock{}).Error
}

// ---- Enrollment and progress ----

func (r *academyRepository) UpsertEnrollment(ctx context.Context, enrollment *models.CourseEnrollment) error {
	existing, err := r.GetEnrollment(ctx, enrollment.UserID, enrollment.CourseID)
	if err == nil {
		enrollment.ID = existing.ID
		enrollment.CreatedAt = existing.CreatedAt
		return r.conn(ctx).Save(enrollment).Error
	}
	if err != ErrNotFound {
		return err
	}
	return r.conn(ctx).Create(enrollment).Error
}

func (r *academyRepository) GetEnrollment(ctx context.Context, userID, courseID uuid.UUID) (*models.CourseEnrollment, error) {
	var enrollment models.CourseEnrollment
	err := r.conn(ctx).Where("user_id = ? AND course_id = ?", userID, courseID).First(&enrollment).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &enrollment, nil
}

func (r *academyRepository) ListEnrollments(ctx context.Context, userID uuid.UUID) ([]models.CourseEnrollment, error) {
	var enrollments []models.CourseEnrollment
	err := r.conn(ctx).Where("user_id = ?", userID).
		Preload("Course").Preload("Course.School").
		Order("last_accessed_at DESC NULLS LAST, enrolled_at DESC").
		Find(&enrollments).Error
	return enrollments, err
}

func (r *academyRepository) ListCourseEnrollments(ctx context.Context, courseID uuid.UUID) ([]models.CourseEnrollment, error) {
	var enrollments []models.CourseEnrollment
	err := r.conn(ctx).Where("course_id = ?", courseID).Order("enrolled_at DESC").Find(&enrollments).Error
	return enrollments, err
}

func (r *academyRepository) UpdateEnrollment(ctx context.Context, enrollment *models.CourseEnrollment) error {
	return r.conn(ctx).Save(enrollment).Error
}

func (r *academyRepository) UpsertProgress(ctx context.Context, progress *models.LearningProgress) error {
	existing, err := r.GetProgress(ctx, progress.UserID, progress.ItemType, progress.ItemID)
	if err == nil {
		progress.ID = existing.ID
		progress.CreatedAt = existing.CreatedAt
		return r.conn(ctx).Save(progress).Error
	}
	if err != ErrNotFound {
		return err
	}
	return r.conn(ctx).Create(progress).Error
}

func (r *academyRepository) GetProgress(ctx context.Context, userID uuid.UUID, itemType string, itemID uuid.UUID) (*models.LearningProgress, error) {
	var progress models.LearningProgress
	err := r.conn(ctx).Where("user_id = ? AND item_type = ? AND item_id = ?", userID, itemType, itemID).
		First(&progress).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &progress, nil
}

func (r *academyRepository) ListProgressByCourse(ctx context.Context, userID, courseID uuid.UUID) ([]models.LearningProgress, error) {
	var progress []models.LearningProgress
	err := r.conn(ctx).Where("user_id = ? AND course_id = ?", userID, courseID).
		Order("updated_at DESC").Find(&progress).Error
	return progress, err
}

func (r *academyRepository) ListProgressByUser(ctx context.Context, userID uuid.UUID, limit int) ([]models.LearningProgress, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	var progress []models.LearningProgress
	err := r.conn(ctx).Where("user_id = ?", userID).Order("updated_at DESC").Limit(limit).Find(&progress).Error
	return progress, err
}

func (r *academyRepository) ListRecentProgress(ctx context.Context, userID uuid.UUID, limit int) ([]models.LearningProgress, error) {
	return r.ListProgressByUser(ctx, userID, limit)
}

// ---- Lab definitions ----

func (r *academyRepository) CreateLab(ctx context.Context, lab *models.LabDefinition) error {
	return r.conn(ctx).Create(lab).Error
}

func (r *academyRepository) ListLabs(ctx context.Context, filter LabFilter) ([]models.LabDefinition, int64, error) {
	q := r.conn(ctx).Model(&models.LabDefinition{}).Preload("Tasks", func(db *gorm.DB) *gorm.DB {
		return db.Order("position ASC")
	})
	if filter.PublishedOnly {
		q = q.Where("published = ?", true)
	}
	if filter.Query != "" {
		like := "%" + filter.Query + "%"
		q = q.Where("(title ILIKE ? OR summary ILIKE ? OR lab_type ILIKE ?)", like, like, like)
	}
	if filter.SchoolSlug != "" {
		q = q.Where("school_slug = ?", filter.SchoolSlug)
	}
	if filter.CourseID != nil {
		q = q.Where("course_id = ?", *filter.CourseID)
	}
	if filter.LabType != "" {
		q = q.Where("lab_type = ?", filter.LabType)
	}
	if filter.Difficulty != "" {
		q = q.Where("difficulty = ?", filter.Difficulty)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if filter.Limit <= 0 || filter.Limit > 200 {
		filter.Limit = 50
	}
	var labs []models.LabDefinition
	err := q.Order("position ASC, title ASC").Limit(filter.Limit).Offset(filter.Offset).Find(&labs).Error
	return labs, total, err
}

func (r *academyRepository) GetLab(ctx context.Context, id uuid.UUID) (*models.LabDefinition, error) {
	var lab models.LabDefinition
	err := r.conn(ctx).Preload("Tasks", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Preload("Course").Where("id = ?", id).First(&lab).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &lab, nil
}

func (r *academyRepository) GetLabBySlug(ctx context.Context, slug string) (*models.LabDefinition, error) {
	var lab models.LabDefinition
	err := r.conn(ctx).Preload("Tasks", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Preload("Course").Where("slug = ?", slug).First(&lab).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &lab, nil
}

func (r *academyRepository) UpdateLab(ctx context.Context, lab *models.LabDefinition) error {
	return r.conn(ctx).Omit("Course", "Tasks").Save(lab).Error
}

func (r *academyRepository) DeleteLab(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.LabDefinition{}).Error
}

func (r *academyRepository) CreateLabTask(ctx context.Context, task *models.LabTask) error {
	return r.conn(ctx).Create(task).Error
}

func (r *academyRepository) UpdateLabTask(ctx context.Context, task *models.LabTask) error {
	return r.conn(ctx).Save(task).Error
}

func (r *academyRepository) DeleteLabTask(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.LabTask{}).Error
}

// ---- Lab sessions, resources, submissions ----

func (r *academyRepository) CreateLabSession(ctx context.Context, session *models.LabSession) error {
	return r.conn(ctx).Create(session).Error
}

func (r *academyRepository) GetLabSession(ctx context.Context, id uuid.UUID) (*models.LabSession, error) {
	var session models.LabSession
	err := r.conn(ctx).Preload("Lab").Preload("Lab.Tasks", func(db *gorm.DB) *gorm.DB {
		return db.Order("position ASC")
	}).Where("id = ?", id).First(&session).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &session, nil
}

func (r *academyRepository) GetLabSessionForUser(ctx context.Context, id, userID uuid.UUID) (*models.LabSession, error) {
	var session models.LabSession
	err := r.conn(ctx).Preload("Lab").Preload("Lab.Tasks", func(db *gorm.DB) *gorm.DB {
		return db.Order("position ASC")
	}).Where("id = ? AND user_id = ?", id, userID).First(&session).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &session, nil
}

func (r *academyRepository) ListLabSessionsByUser(ctx context.Context, userID uuid.UUID, limit int) ([]models.LabSession, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	var sessions []models.LabSession
	err := r.conn(ctx).Where("user_id = ?", userID).Preload("Lab").
		Order("created_at DESC").Limit(limit).Find(&sessions).Error
	return sessions, err
}

func (r *academyRepository) ListActiveLabSessions(ctx context.Context, userID uuid.UUID) ([]models.LabSession, error) {
	var sessions []models.LabSession
	err := r.conn(ctx).Where("user_id = ? AND status IN ?", userID,
		[]string{models.AcademyLabProvisioning, models.AcademyLabReady, models.AcademyLabRunning, models.AcademyLabSuspended}).
		Find(&sessions).Error
	return sessions, err
}

func (r *academyRepository) ListAllLabSessions(ctx context.Context, status string, limit, offset int) ([]models.LabSession, int64, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	q := r.conn(ctx).Model(&models.LabSession{})
	if status != "" {
		q = q.Where("status = ?", status)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var sessions []models.LabSession
	err := q.Preload("Lab").Order("created_at DESC").Limit(limit).Offset(offset).Find(&sessions).Error
	return sessions, total, err
}

func (r *academyRepository) ListExpiredLabSessions(ctx context.Context, now time.Time) ([]models.LabSession, error) {
	var sessions []models.LabSession
	err := r.conn(ctx).Where("status IN ? AND expires_at <= ?",
		[]string{models.AcademyLabProvisioning, models.AcademyLabReady, models.AcademyLabRunning, models.AcademyLabSuspended}, now).
		Find(&sessions).Error
	return sessions, err
}

func (r *academyRepository) ListIdleLabSessions(ctx context.Context, now time.Time) ([]models.LabSession, error) {
	var sessions []models.LabSession
	err := r.conn(ctx).Where("status IN ? AND idle_timeout_at IS NOT NULL AND idle_timeout_at <= ?",
		[]string{models.AcademyLabReady, models.AcademyLabRunning}, now).
		Find(&sessions).Error
	return sessions, err
}

func (r *academyRepository) UpdateLabSession(ctx context.Context, session *models.LabSession) error {
	return r.conn(ctx).Omit("Lab").Save(session).Error
}

func (r *academyRepository) CreateLabResource(ctx context.Context, resource *models.LabResource) error {
	return r.conn(ctx).Create(resource).Error
}

func (r *academyRepository) ListLabResources(ctx context.Context, sessionID uuid.UUID) ([]models.LabResource, error) {
	var resources []models.LabResource
	err := r.conn(ctx).Where("session_id = ?", sessionID).Find(&resources).Error
	return resources, err
}

func (r *academyRepository) UpdateLabResource(ctx context.Context, resource *models.LabResource) error {
	return r.conn(ctx).Save(resource).Error
}

func (r *academyRepository) DeleteLabResources(ctx context.Context, sessionID uuid.UUID) error {
	return r.conn(ctx).Where("session_id = ?", sessionID).Delete(&models.LabResource{}).Error
}

func (r *academyRepository) CreateLabCheckpoint(ctx context.Context, checkpoint *models.LabCheckpoint) error {
	return r.conn(ctx).Create(checkpoint).Error
}

func (r *academyRepository) ListLabCheckpoints(ctx context.Context, sessionID uuid.UUID) ([]models.LabCheckpoint, error) {
	var checkpoints []models.LabCheckpoint
	err := r.conn(ctx).Where("session_id = ?", sessionID).Order("created_at DESC").Find(&checkpoints).Error
	return checkpoints, err
}

func (r *academyRepository) GetLabCheckpoint(ctx context.Context, id, sessionID uuid.UUID) (*models.LabCheckpoint, error) {
	var checkpoint models.LabCheckpoint
	if err := r.conn(ctx).Where("id = ? AND session_id = ?", id, sessionID).First(&checkpoint).Error; err != nil {
		return nil, mapErr(err)
	}
	return &checkpoint, nil
}

func (r *academyRepository) DeleteLabCheckpoint(ctx context.Context, id, sessionID uuid.UUID) error {
	return r.conn(ctx).Where("id = ? AND session_id = ?", id, sessionID).Delete(&models.LabCheckpoint{}).Error
}

func (r *academyRepository) CreateLabSubmission(ctx context.Context, submission *models.LabSubmission) error {
	return r.conn(ctx).Create(submission).Error
}

func (r *academyRepository) ListLabSubmissionsBySession(ctx context.Context, sessionID uuid.UUID) ([]models.LabSubmission, error) {
	var submissions []models.LabSubmission
	err := r.conn(ctx).Where("session_id = ?", sessionID).Order("submitted_at DESC").Find(&submissions).Error
	return submissions, err
}

func (r *academyRepository) ListLabSubmissionsByUser(ctx context.Context, userID uuid.UUID, labID *uuid.UUID, limit int) ([]models.LabSubmission, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	q := r.conn(ctx).Where("user_id = ?", userID)
	if labID != nil {
		q = q.Where("lab_definition_id = ?", *labID)
	}
	var submissions []models.LabSubmission
	err := q.Order("submitted_at DESC").Limit(limit).Find(&submissions).Error
	return submissions, err
}

func (r *academyRepository) ListAllLabSubmissions(ctx context.Context, limit, offset int) ([]models.LabSubmission, int64, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	q := r.conn(ctx).Model(&models.LabSubmission{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var submissions []models.LabSubmission
	err := q.Order("submitted_at DESC").Limit(limit).Offset(offset).Find(&submissions).Error
	return submissions, total, err
}

func (r *academyRepository) CreateLabAssessment(ctx context.Context, assessment *models.LabAssessment) error {
	return r.conn(ctx).Create(assessment).Error
}

// ---- Assessments ----

func (r *academyRepository) CreateAssessment(ctx context.Context, assessment *models.Assessment) error {
	return r.conn(ctx).Create(assessment).Error
}

func (r *academyRepository) GetAssessment(ctx context.Context, id uuid.UUID) (*models.Assessment, error) {
	var assessment models.Assessment
	err := r.conn(ctx).Preload("Questions", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Preload("Course").Where("id = ?", id).First(&assessment).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &assessment, nil
}

func (r *academyRepository) ListAssessmentsByCourse(ctx context.Context, courseID uuid.UUID) ([]models.Assessment, error) {
	var assessments []models.Assessment
	err := r.conn(ctx).Where("course_id = ? AND published = ?", courseID, true).
		Preload("Questions", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Order("created_at ASC").Find(&assessments).Error
	return assessments, err
}

func (r *academyRepository) ListAssessments(ctx context.Context, limit, offset int) ([]models.Assessment, int64, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	q := r.conn(ctx).Model(&models.Assessment{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var assessments []models.Assessment
	err := q.Preload("Questions", func(db *gorm.DB) *gorm.DB { return db.Order("position ASC") }).
		Order("created_at DESC").Limit(limit).Offset(offset).Find(&assessments).Error
	return assessments, total, err
}

func (r *academyRepository) UpdateAssessment(ctx context.Context, assessment *models.Assessment) error {
	return r.conn(ctx).Omit("Course", "Questions").Save(assessment).Error
}

func (r *academyRepository) DeleteAssessment(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.Assessment{}).Error
}

func (r *academyRepository) CreateAssessmentQuestion(ctx context.Context, question *models.AssessmentQuestion) error {
	return r.conn(ctx).Create(question).Error
}

func (r *academyRepository) UpdateAssessmentQuestion(ctx context.Context, question *models.AssessmentQuestion) error {
	return r.conn(ctx).Save(question).Error
}

func (r *academyRepository) DeleteAssessmentQuestion(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.AssessmentQuestion{}).Error
}

func (r *academyRepository) CreateAssessmentSubmission(ctx context.Context, submission *models.AssessmentSubmission) error {
	return r.conn(ctx).Create(submission).Error
}

func (r *academyRepository) ListAssessmentSubmissions(ctx context.Context, userID uuid.UUID, assessmentID *uuid.UUID) ([]models.AssessmentSubmission, error) {
	q := r.conn(ctx).Where("user_id = ?", userID)
	if assessmentID != nil {
		q = q.Where("assessment_id = ?", *assessmentID)
	}
	var submissions []models.AssessmentSubmission
	err := q.Order("submitted_at DESC").Find(&submissions).Error
	return submissions, err
}

func (r *academyRepository) ListAllAssessmentSubmissions(ctx context.Context, limit, offset int) ([]models.AssessmentSubmission, int64, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	q := r.conn(ctx).Model(&models.AssessmentSubmission{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var submissions []models.AssessmentSubmission
	err := q.Order("submitted_at DESC").Limit(limit).Offset(offset).Find(&submissions).Error
	return submissions, total, err
}

func (r *academyRepository) LatestPassedAssessmentSubmissions(ctx context.Context, userID uuid.UUID) ([]models.AssessmentSubmission, error) {
	var submissions []models.AssessmentSubmission
	err := r.conn(ctx).Where("user_id = ? AND passed = ?", userID, true).
		Order("submitted_at DESC").Find(&submissions).Error
	return submissions, err
}

// ---- Certifications ----

func (r *academyRepository) CreateCertification(ctx context.Context, cert *models.Certification) error {
	return r.conn(ctx).Create(cert).Error
}

func (r *academyRepository) GetCertification(ctx context.Context, idOrSlug string) (*models.Certification, error) {
	var cert models.Certification
	q := r.conn(ctx)
	if id, err := uuid.Parse(idOrSlug); err == nil {
		q = q.Where("id = ?", id)
	} else {
		q = q.Where("slug = ?", idOrSlug)
	}
	if err := q.First(&cert).Error; err != nil {
		return nil, mapErr(err)
	}
	return &cert, nil
}

func (r *academyRepository) ListCertifications(ctx context.Context, publishedOnly bool) ([]models.Certification, error) {
	var certs []models.Certification
	q := r.conn(ctx).Order("level ASC")
	if publishedOnly {
		q = q.Where("published = ?", true)
	}
	err := q.Find(&certs).Error
	return certs, err
}

func (r *academyRepository) UpdateCertification(ctx context.Context, cert *models.Certification) error {
	return r.conn(ctx).Save(cert).Error
}

func (r *academyRepository) DeleteCertification(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.Certification{}).Error
}

func (r *academyRepository) CreateUserCertification(ctx context.Context, cert *models.UserCertification) error {
	return r.conn(ctx).Create(cert).Error
}

func (r *academyRepository) GetUserCertification(ctx context.Context, id uuid.UUID) (*models.UserCertification, error) {
	var cert models.UserCertification
	err := r.conn(ctx).Preload("Certification").Preload("User").Where("id = ?", id).First(&cert).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &cert, nil
}

func (r *academyRepository) GetUserCertificationForCertification(ctx context.Context, userID, certificationID uuid.UUID) (*models.UserCertification, error) {
	var cert models.UserCertification
	err := r.conn(ctx).Preload("Certification").Where("user_id = ? AND certification_id = ?", userID, certificationID).
		First(&cert).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &cert, nil
}

func (r *academyRepository) ListUserCertifications(ctx context.Context, userID uuid.UUID) ([]models.UserCertification, error) {
	var certs []models.UserCertification
	err := r.conn(ctx).Where("user_id = ?", userID).Preload("Certification").
		Order("issued_at DESC").Find(&certs).Error
	return certs, err
}

func (r *academyRepository) ListAllUserCertifications(ctx context.Context, limit, offset int) ([]models.UserCertification, int64, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	q := r.conn(ctx).Model(&models.UserCertification{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var certs []models.UserCertification
	err := q.Preload("Certification").Preload("User").Order("issued_at DESC").
		Limit(limit).Offset(offset).Find(&certs).Error
	return certs, total, err
}

func (r *academyRepository) GetCertificateByVerification(ctx context.Context, code string) (*models.UserCertification, error) {
	var cert models.UserCertification
	err := r.conn(ctx).Preload("Certification").Preload("User").
		Where("verification_code = ? OR certificate_number = ?", code, code).First(&cert).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &cert, nil
}

func (r *academyRepository) UpdateUserCertification(ctx context.Context, cert *models.UserCertification) error {
	return r.conn(ctx).Omit("Certification", "User").Save(cert).Error
}

// ---- Instructors and quotas ----

func (r *academyRepository) CreateInstructor(ctx context.Context, instructor *models.AcademyInstructor) error {
	return r.conn(ctx).Create(instructor).Error
}

func (r *academyRepository) GetInstructorByUser(ctx context.Context, userID uuid.UUID) (*models.AcademyInstructor, error) {
	var instructor models.AcademyInstructor
	err := r.conn(ctx).Preload("School").Where("user_id = ? AND status = 'active'", userID).
		First(&instructor).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &instructor, nil
}

func (r *academyRepository) ListInstructors(ctx context.Context) ([]models.AcademyInstructor, error) {
	var instructors []models.AcademyInstructor
	err := r.conn(ctx).Preload("User").Preload("School").Order("created_at DESC").Find(&instructors).Error
	return instructors, err
}

func (r *academyRepository) UpdateInstructor(ctx context.Context, instructor *models.AcademyInstructor) error {
	return r.conn(ctx).Omit("User", "School").Save(instructor).Error
}

func (r *academyRepository) DeleteInstructor(ctx context.Context, id uuid.UUID) error {
	return r.conn(ctx).Where("id = ?", id).Delete(&models.AcademyInstructor{}).Error
}

func (r *academyRepository) GetLabQuota(ctx context.Context, userID uuid.UUID) (*models.AcademyLabQuota, error) {
	var quota models.AcademyLabQuota
	err := r.conn(ctx).Where("user_id = ?", userID).First(&quota).Error
	if err != nil {
		return nil, mapErr(err)
	}
	return &quota, nil
}

func (r *academyRepository) UpsertLabQuota(ctx context.Context, quota *models.AcademyLabQuota) error {
	existing, err := r.GetLabQuota(ctx, quota.UserID)
	if err == nil {
		quota.ID = existing.ID
		quota.CreatedAt = existing.CreatedAt
		return r.conn(ctx).Save(quota).Error
	}
	if err != ErrNotFound {
		return err
	}
	return r.conn(ctx).Create(quota).Error
}

func (r *academyRepository) ListLabQuotas(ctx context.Context) ([]models.AcademyLabQuota, error) {
	var quotas []models.AcademyLabQuota
	err := r.conn(ctx).Order("created_at DESC").Find(&quotas).Error
	return quotas, err
}

func (r *academyRepository) CreateUsage(ctx context.Context, usage *models.AcademyLabUsage) error {
	return r.conn(ctx).Create(usage).Error
}

func (r *academyRepository) ListUsageByUser(ctx context.Context, userID uuid.UUID, limit int) ([]models.AcademyLabUsage, error) {
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	var usage []models.AcademyLabUsage
	err := r.conn(ctx).Where("user_id = ?", userID).Order("created_at DESC").Limit(limit).Find(&usage).Error
	return usage, err
}

func (r *academyRepository) ListUsageSince(ctx context.Context, since time.Time) ([]models.AcademyLabUsage, error) {
	var usage []models.AcademyLabUsage
	err := r.conn(ctx).Where("created_at >= ?", since).Order("created_at DESC").Find(&usage).Error
	return usage, err
}

func (r *academyRepository) SumActiveUsage(ctx context.Context, userID uuid.UUID) (int, int, int, error) {
	type row struct {
		CPU      int
		MemoryMB int
		DiskGB   int
	}
	var result row
	err := r.conn(ctx).Model(&models.LabResource{}).
		Select("COALESCE(SUM(cpu),0) AS cpu, COALESCE(SUM(memory_mb),0) AS memory_mb, COALESCE(SUM(disk_gb),0) AS disk_gb").
		Joins("JOIN lab_sessions ON lab_sessions.id = lab_resources.session_id").
		Where("lab_sessions.user_id = ? AND lab_sessions.status IN ? AND lab_resources.status = ?", userID,
			[]string{models.AcademyLabProvisioning, models.AcademyLabReady, models.AcademyLabRunning, models.AcademyLabSuspended}, "active").
		Scan(&result).Error
	return result.CPU, result.MemoryMB, result.DiskGB, err
}

func (r *academyRepository) AcademyStats(ctx context.Context) (map[string]int64, error) {
	stats := map[string]int64{}
	tables := map[string]string{
		"schools":             "academy_schools",
		"learning_paths":      "learning_paths",
		"courses":             "courses",
		"modules":             "course_modules",
		"lessons":             "lessons",
		"labs":                "lab_definitions",
		"enrollments":         "course_enrollments",
		"completed_courses":   "course_enrollments",
		"lab_sessions":        "lab_sessions",
		"failed_lab_sessions": "lab_sessions",
		"active_lab_sessions": "lab_sessions",
		"lab_submissions":     "lab_submissions",
		"passed_labs":         "lab_sessions",
		"assessments":         "assessments",
		"assessment_passes":   "assessment_submissions",
		"certificates":        "user_certifications",
		"active_certificates": "user_certifications",
		"instructors":         "academy_instructors",
	}
	for key, table := range tables {
		var count int64
		q := r.conn(ctx).Table(table)
		switch key {
		case "completed_courses":
			q = q.Where("status = ?", models.AcademyEnrollmentCompleted)
		case "active_lab_sessions":
			q = q.Where("status IN ?", []string{models.AcademyLabProvisioning, models.AcademyLabReady, models.AcademyLabRunning, models.AcademyLabSuspended})
		case "failed_lab_sessions":
			q = q.Where("status = ?", models.AcademyLabError)
		case "passed_labs":
			q = q.Where("passed = ?", true)
		case "assessment_passes":
			q = q.Where("passed = ?", true)
		case "active_certificates":
			q = q.Where("status = ?", models.AcademyCertIssued)
		}
		if err := q.Count(&count).Error; err != nil {
			return nil, err
		}
		stats[key] = count
	}
	return stats, nil
}

func (r *academyRepository) ListCourseLeaderboard(ctx context.Context, limit int) ([]models.Course, error) {
	if limit <= 0 || limit > 50 {
		limit = 10
	}
	var courses []models.Course
	err := r.conn(ctx).Where("published = ?", true).
		Order("enrollment_count DESC, rating DESC").Limit(limit).Find(&courses).Error
	return courses, err
}
