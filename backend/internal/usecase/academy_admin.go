package usecase

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/repository"
)

// AcademyAdminUsecase manages curriculum, laboratories, assessments,
// instructors, certificates and academy analytics.
type AcademyAdminUsecase struct {
	repo  repository.AcademyRepository
	users repository.UserRepository
	audit *AuditUsecase
}

func NewAcademyAdminUsecase(repo repository.AcademyRepository, users repository.UserRepository, audit *AuditUsecase) *AcademyAdminUsecase {
	return &AcademyAdminUsecase{repo: repo, users: users, audit: audit}
}

type SchoolInput struct {
	Slug        string `json:"slug"`
	Name        string `json:"name"`
	Subject     string `json:"subject"`
	Description string `json:"description"`
	Icon        string `json:"icon"`
	Color       string `json:"color"`
	Position    int    `json:"position"`
	Published   bool   `json:"published"`
}

type PathInput struct {
	SchoolID       uuid.UUID `json:"school_id"`
	Slug           string    `json:"slug"`
	Name           string    `json:"name"`
	Description    string    `json:"description"`
	Difficulty     string    `json:"difficulty"`
	EstimatedHours float64   `json:"estimated_hours"`
	Position       int       `json:"position"`
	Published      bool      `json:"published"`
}

type CourseInput struct {
	SchoolID       uuid.UUID  `json:"school_id"`
	LearningPathID *uuid.UUID `json:"learning_path_id"`
	Slug           string     `json:"slug"`
	Title          string     `json:"title"`
	Summary        string     `json:"summary"`
	Description    string     `json:"description"`
	Difficulty     string     `json:"difficulty"`
	Technology     string     `json:"technology"`
	EstimatedHours float64    `json:"estimated_hours"`
	Practical      bool       `json:"practical"`
	Capstone       bool       `json:"capstone"`
	Published      bool       `json:"published"`
	Position       int        `json:"position"`
}

type ModuleInput struct {
	CourseID  uuid.UUID `json:"course_id"`
	Title     string    `json:"title"`
	Summary   string    `json:"summary"`
	Position  int       `json:"position"`
	Published bool      `json:"published"`
}

type BlockInput struct {
	BlockType string `json:"block_type"`
	Title     string `json:"title"`
	Body      string `json:"body"`
	Language  string `json:"language"`
	Position  int    `json:"position"`
}

type LessonInput struct {
	CourseID         uuid.UUID    `json:"course_id"`
	ModuleID         uuid.UUID    `json:"module_id"`
	LabDefinitionID  *uuid.UUID   `json:"lab_definition_id"`
	Slug             string       `json:"slug"`
	Title            string       `json:"title"`
	Summary          string       `json:"summary"`
	EstimatedMinutes int          `json:"estimated_minutes"`
	Position         int          `json:"position"`
	ContentType      string       `json:"content_type"`
	Published        bool         `json:"published"`
	Blocks           []BlockInput `json:"blocks"`
}

type LabInput struct {
	CourseID           *uuid.UUID `json:"course_id"`
	ModuleID           *uuid.UUID `json:"module_id"`
	SchoolSlug         string     `json:"school_slug"`
	Slug               string     `json:"slug"`
	Title              string     `json:"title"`
	Summary            string     `json:"summary"`
	Description        string     `json:"description"`
	Difficulty         string     `json:"difficulty"`
	LabType            string     `json:"lab_type"`
	Environment        string     `json:"environment"`
	Provider           string     `json:"provider"`
	Mode               string     `json:"mode"`
	Template           string     `json:"template"`
	CPU                int        `json:"cpu"`
	MemoryMB           int        `json:"memory_mb"`
	DiskGB             int        `json:"disk_gb"`
	DurationMinutes    int        `json:"duration_minutes"`
	IdleTimeoutMinutes int        `json:"idle_timeout_minutes"`
	Instructions       string     `json:"instructions"`
	Hints              []string   `json:"hints"`
	InitScript         string     `json:"init_script"`
	NetworkPolicy      string     `json:"network_policy"`
	Published          bool       `json:"published"`
	Position           int        `json:"position"`
}

type LabTaskInput struct {
	LabDefinitionID  uuid.UUID      `json:"lab_definition_id"`
	Slug             string         `json:"slug"`
	Title            string         `json:"title"`
	Instructions     string         `json:"instructions"`
	VerificationType string         `json:"verification_type"`
	Expected         map[string]any `json:"expected"`
	Points           int            `json:"points"`
	Position         int            `json:"position"`
	Hint             string         `json:"hint"`
}

type QuestionInput struct {
	QuestionType  string   `json:"question_type"`
	Prompt        string   `json:"prompt"`
	Options       []string `json:"options"`
	CorrectAnswer []string `json:"correct_answer"`
	Explanation   string   `json:"explanation"`
	Points        int      `json:"points"`
	Position      int      `json:"position"`
}

type AssessmentInput struct {
	CourseID         *uuid.UUID      `json:"course_id"`
	LabDefinitionID  *uuid.UUID      `json:"lab_definition_id"`
	Title            string          `json:"title"`
	Description      string          `json:"description"`
	AssessmentType   string          `json:"assessment_type"`
	PassScore        float64         `json:"pass_score"`
	TimeLimitMinutes int             `json:"time_limit_minutes"`
	Practical        bool            `json:"practical"`
	Published        bool            `json:"published"`
	Questions        []QuestionInput `json:"questions"`
}

type CertificationInput struct {
	Slug         string                            `json:"slug"`
	Name         string                            `json:"name"`
	Level        int                               `json:"level"`
	Description  string                            `json:"description"`
	Requirements academy.CertificationRequirements `json:"requirements"`
	Published    bool                              `json:"published"`
}

type InstructorInput struct {
	UserID      *uuid.UUID `json:"user_id"`
	Email       string     `json:"email"`
	SchoolID    *uuid.UUID `json:"school_id"`
	Bio         string     `json:"bio"`
	Permissions []string   `json:"permissions"`
	Status      string     `json:"status"`
}

type AcademyAnalytics struct {
	Stats               map[string]int64         `json:"stats"`
	LabPassRate         float64                  `json:"lab_pass_rate"`
	LabProvisioningRate float64                  `json:"lab_provisioning_rate"`
	AssessmentPassRate  float64                  `json:"assessment_pass_rate"`
	UsageLast30Days     []models.AcademyLabUsage `json:"usage_last_30_days"`
	CourseLeaderboard   []models.Course          `json:"course_leaderboard"`
	RecentSessions      []models.LabSession      `json:"recent_sessions"`
	TopLabs             map[string]int64         `json:"top_labs"`
}

func slugOr(value, fallback string) string {
	if strings.TrimSpace(value) == "" {
		return slugify(fallback)
	}
	return slugify(value)
}

func mapWriteError(err error) error {
	if err == nil {
		return nil
	}
	msg := strings.ToLower(err.Error())
	if strings.Contains(msg, "duplicate key") || strings.Contains(msg, "unique constraint") {
		return &Error{Kind: KindConflict, Code: "ACADEMY_CONFLICT", Message: "A record with that slug already exists"}
	}
	return err
}

// ---- Schools ----

func (s *AcademyAdminUsecase) CreateSchool(ctx context.Context, actorID uuid.UUID, input SchoolInput) (*models.AcademySchool, error) {
	if strings.TrimSpace(input.Name) == "" {
		return nil, ValidationError("name", "School name is required")
	}
	school := &models.AcademySchool{
		Slug: slugOr(input.Slug, input.Name), Name: input.Name, Subject: input.Subject,
		Description: input.Description, Icon: input.Icon, Color: input.Color,
		Position: input.Position, Published: input.Published,
	}
	if err := s.repo.CreateSchool(ctx, school); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.school.create", "academy_school", school.ID)
	return school, nil
}

func (s *AcademyAdminUsecase) UpdateSchool(ctx context.Context, actorID uuid.UUID, id uuid.UUID, input SchoolInput) (*models.AcademySchool, error) {
	school, err := s.repo.GetSchoolByID(ctx, id)
	if err != nil {
		return nil, newError(KindNotFound, "SCHOOL_NOT_FOUND", "School not found")
	}
	if strings.TrimSpace(input.Name) != "" {
		school.Name = input.Name
	}
	if strings.TrimSpace(input.Slug) != "" {
		school.Slug = slugify(input.Slug)
	}
	school.Subject = input.Subject
	school.Description = input.Description
	if input.Icon != "" {
		school.Icon = input.Icon
	}
	if input.Color != "" {
		school.Color = input.Color
	}
	school.Position = input.Position
	school.Published = input.Published
	if err := s.repo.UpdateSchool(ctx, school); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.school.update", "academy_school", school.ID)
	return school, nil
}

func (s *AcademyAdminUsecase) DeleteSchool(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteSchool(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.school.delete", "academy_school", id)
	return nil
}

// ---- Learning paths ----

func (s *AcademyAdminUsecase) CreatePath(ctx context.Context, actorID uuid.UUID, input PathInput) (*models.LearningPath, error) {
	if input.SchoolID == uuid.Nil || strings.TrimSpace(input.Name) == "" {
		return nil, ValidationError("name", "School and path name are required")
	}
	path := &models.LearningPath{
		SchoolID: input.SchoolID, Slug: slugOr(input.Slug, input.Name), Name: input.Name,
		Description: input.Description, Difficulty: input.Difficulty,
		EstimatedHours: input.EstimatedHours, Position: input.Position, Published: input.Published,
	}
	if err := s.repo.CreateLearningPath(ctx, path); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.path.create", "learning_path", path.ID)
	return path, nil
}

func (s *AcademyAdminUsecase) UpdatePath(ctx context.Context, actorID uuid.UUID, id uuid.UUID, input PathInput) (*models.LearningPath, error) {
	path, err := s.repo.GetLearningPath(ctx, id.String())
	if err != nil {
		return nil, newError(KindNotFound, "PATH_NOT_FOUND", "Learning path not found")
	}
	if input.SchoolID != uuid.Nil {
		path.SchoolID = input.SchoolID
	}
	if strings.TrimSpace(input.Name) != "" {
		path.Name = input.Name
	}
	if strings.TrimSpace(input.Slug) != "" {
		path.Slug = slugify(input.Slug)
	}
	path.Description = input.Description
	if input.Difficulty != "" {
		path.Difficulty = input.Difficulty
	}
	path.EstimatedHours = input.EstimatedHours
	path.Position = input.Position
	path.Published = input.Published
	if err := s.repo.UpdateLearningPath(ctx, path); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.path.update", "learning_path", path.ID)
	return path, nil
}

func (s *AcademyAdminUsecase) DeletePath(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteLearningPath(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.path.delete", "learning_path", id)
	return nil
}

// ---- Courses ----

func (s *AcademyAdminUsecase) CreateCourse(ctx context.Context, actorID uuid.UUID, input CourseInput) (*models.Course, error) {
	if input.SchoolID == uuid.Nil || strings.TrimSpace(input.Title) == "" {
		return nil, ValidationError("title", "School and course title are required")
	}
	course := &models.Course{
		SchoolID: input.SchoolID, LearningPathID: input.LearningPathID,
		Slug: slugOr(input.Slug, input.Title), Title: input.Title, Summary: input.Summary,
		Description: input.Description, Difficulty: defaultString(input.Difficulty, "intermediate"),
		Technology: defaultString(input.Technology, "linux"), EstimatedHours: input.EstimatedHours,
		Practical: input.Practical, Capstone: input.Capstone, Published: input.Published,
		Position: input.Position,
	}
	if err := s.repo.CreateCourse(ctx, course); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.course.create", "course", course.ID)
	return course, nil
}

func (s *AcademyAdminUsecase) UpdateCourse(ctx context.Context, actorID, id uuid.UUID, input CourseInput) (*models.Course, error) {
	course, err := s.repo.GetCourseDetail(ctx, id)
	if err != nil {
		return nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
	}
	if input.SchoolID != uuid.Nil {
		course.SchoolID = input.SchoolID
	}
	course.LearningPathID = input.LearningPathID
	if strings.TrimSpace(input.Title) != "" {
		course.Title = input.Title
	}
	if strings.TrimSpace(input.Slug) != "" {
		course.Slug = slugify(input.Slug)
	}
	course.Summary = input.Summary
	course.Description = input.Description
	if input.Difficulty != "" {
		course.Difficulty = input.Difficulty
	}
	if input.Technology != "" {
		course.Technology = input.Technology
	}
	course.EstimatedHours = input.EstimatedHours
	course.Practical = input.Practical
	course.Capstone = input.Capstone
	course.Published = input.Published
	course.Position = input.Position
	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.course.update", "course", course.ID)
	return course, nil
}

func (s *AcademyAdminUsecase) DeleteCourse(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteCourse(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.course.delete", "course", id)
	return nil
}

func (s *AcademyAdminUsecase) AddPrerequisite(ctx context.Context, actorID, courseID, prerequisiteID uuid.UUID) error {
	if courseID == prerequisiteID {
		return ValidationError("prerequisite_course_id", "A course cannot be its own prerequisite")
	}
	if _, err := s.repo.GetCourseDetail(ctx, prerequisiteID); err != nil {
		return newError(KindNotFound, "COURSE_NOT_FOUND", "Prerequisite course not found")
	}
	err := s.repo.AddPrerequisite(ctx, &models.CoursePrerequisite{CourseID: courseID, PrerequisiteCourseID: prerequisiteID})
	if err != nil {
		return mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.course.prerequisite.add", "course", courseID)
	return nil
}

func (s *AcademyAdminUsecase) RemovePrerequisite(ctx context.Context, actorID, courseID, prerequisiteID uuid.UUID) error {
	if err := s.repo.DeletePrerequisite(ctx, courseID, prerequisiteID); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.course.prerequisite.remove", "course", courseID)
	return nil
}

// ---- Modules and lessons ----

func (s *AcademyAdminUsecase) CreateModule(ctx context.Context, actorID uuid.UUID, input ModuleInput) (*models.CourseModule, error) {
	if input.CourseID == uuid.Nil || strings.TrimSpace(input.Title) == "" {
		return nil, ValidationError("title", "Course and module title are required")
	}
	module := &models.CourseModule{
		CourseID: input.CourseID, Title: input.Title, Summary: input.Summary,
		Position: input.Position, Published: input.Published,
	}
	if err := s.repo.CreateModule(ctx, module); err != nil {
		return nil, err
	}
	s.log(ctx, actorID, "academy.module.create", "course_module", module.ID)
	return module, nil
}

func (s *AcademyAdminUsecase) UpdateModule(ctx context.Context, actorID, id uuid.UUID, input ModuleInput) (*models.CourseModule, error) {
	module, err := s.repo.GetModule(ctx, id)
	if err != nil {
		return nil, newError(KindNotFound, "MODULE_NOT_FOUND", "Module not found")
	}
	if strings.TrimSpace(input.Title) != "" {
		module.Title = input.Title
	}
	module.Summary = input.Summary
	module.Position = input.Position
	module.Published = input.Published
	if err := s.repo.UpdateModule(ctx, module); err != nil {
		return nil, err
	}
	s.log(ctx, actorID, "academy.module.update", "course_module", module.ID)
	return module, nil
}

func (s *AcademyAdminUsecase) DeleteModule(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteModule(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.module.delete", "course_module", id)
	return nil
}

func (s *AcademyAdminUsecase) CreateLesson(ctx context.Context, actorID uuid.UUID, input LessonInput) (*models.Lesson, error) {
	if input.CourseID == uuid.Nil || input.ModuleID == uuid.Nil || strings.TrimSpace(input.Title) == "" {
		return nil, ValidationError("title", "Course, module and lesson title are required")
	}
	lesson := &models.Lesson{
		CourseID: input.CourseID, ModuleID: input.ModuleID, LabDefinitionID: input.LabDefinitionID,
		Slug: slugOr(input.Slug, input.Title), Title: input.Title, Summary: input.Summary,
		EstimatedMinutes: input.EstimatedMinutes, Position: input.Position,
		ContentType: defaultString(input.ContentType, "lesson"), Published: input.Published,
	}
	if err := s.repo.CreateLesson(ctx, lesson); err != nil {
		return nil, mapWriteError(err)
	}
	for i, block := range input.Blocks {
		blockModel := &models.LessonContentBlock{
			LessonID: lesson.ID, BlockType: defaultString(block.BlockType, "markdown"),
			Title: block.Title, Body: block.Body, Language: block.Language,
			Position: block.Position,
		}
		if blockModel.Position == 0 {
			blockModel.Position = i + 1
		}
		if err := s.repo.CreateContentBlock(ctx, blockModel); err != nil {
			return nil, err
		}
	}
	s.log(ctx, actorID, "academy.lesson.create", "lesson", lesson.ID)
	full, err := s.repo.GetLesson(ctx, lesson.ID)
	if err == nil {
		return full, nil
	}
	return lesson, nil
}

func (s *AcademyAdminUsecase) UpdateLesson(ctx context.Context, actorID, id uuid.UUID, input LessonInput) (*models.Lesson, error) {
	lesson, err := s.repo.GetLesson(ctx, id)
	if err != nil {
		return nil, newError(KindNotFound, "LESSON_NOT_FOUND", "Lesson not found")
	}
	if input.ModuleID != uuid.Nil {
		lesson.ModuleID = input.ModuleID
	}
	lesson.LabDefinitionID = input.LabDefinitionID
	if strings.TrimSpace(input.Title) != "" {
		lesson.Title = input.Title
	}
	if strings.TrimSpace(input.Slug) != "" {
		lesson.Slug = slugify(input.Slug)
	}
	lesson.Summary = input.Summary
	lesson.EstimatedMinutes = input.EstimatedMinutes
	lesson.Position = input.Position
	if input.ContentType != "" {
		lesson.ContentType = input.ContentType
	}
	lesson.Published = input.Published
	if err := s.repo.UpdateLesson(ctx, lesson); err != nil {
		return nil, mapWriteError(err)
	}
	for i, block := range input.Blocks {
		blockModel := &models.LessonContentBlock{
			LessonID: lesson.ID, BlockType: defaultString(block.BlockType, "markdown"),
			Title: block.Title, Body: block.Body, Language: block.Language,
			Position: block.Position,
		}
		if blockModel.Position == 0 {
			blockModel.Position = i + 1
		}
		if err := s.repo.CreateContentBlock(ctx, blockModel); err != nil {
			return nil, err
		}
	}
	s.log(ctx, actorID, "academy.lesson.update", "lesson", lesson.ID)
	return s.repo.GetLesson(ctx, lesson.ID)
}

func (s *AcademyAdminUsecase) DeleteLesson(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteLesson(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.lesson.delete", "lesson", id)
	return nil
}

// ---- Laboratories ----

func (s *AcademyAdminUsecase) CreateLab(ctx context.Context, actorID uuid.UUID, input LabInput) (*models.LabDefinition, error) {
	if strings.TrimSpace(input.Title) == "" {
		return nil, ValidationError("title", "Laboratory title is required")
	}
	hints, _ := json.Marshal(input.Hints)
	lab := &models.LabDefinition{
		CourseID: input.CourseID, ModuleID: input.ModuleID, SchoolSlug: input.SchoolSlug,
		Slug: slugOr(input.Slug, input.Title), Title: input.Title, Summary: input.Summary,
		Description: input.Description, Difficulty: defaultString(input.Difficulty, "intermediate"),
		LabType: defaultString(input.LabType, "linux"), Environment: defaultString(input.Environment, "ubuntu"),
		Provider: defaultString(input.Provider, "simulation"), Mode: defaultString(input.Mode, models.AcademyModeSharedSimulation),
		Template: input.Template, CPU: defaultInt(input.CPU, 1), MemoryMB: defaultInt(input.MemoryMB, 1024),
		DiskGB: defaultInt(input.DiskGB, 10), DurationMinutes: defaultInt(input.DurationMinutes, 120),
		IdleTimeoutMinutes: defaultInt(input.IdleTimeoutMinutes, 20), Instructions: input.Instructions,
		Hints: string(hints), GradingRules: `{"pass_score":70,"accept_alternative_implementations":true}`,
		InitScript: input.InitScript, NetworkPolicy: defaultString(input.NetworkPolicy, "lab-isolated"),
		Published: input.Published, Position: input.Position,
	}
	if err := s.repo.CreateLab(ctx, lab); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.lab.create", "lab_definition", lab.ID)
	return s.repo.GetLab(ctx, lab.ID)
}

func (s *AcademyAdminUsecase) UpdateLab(ctx context.Context, actorID, id uuid.UUID, input LabInput) (*models.LabDefinition, error) {
	lab, err := s.repo.GetLab(ctx, id)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
	}
	if strings.TrimSpace(input.Title) != "" {
		lab.Title = input.Title
	}
	if strings.TrimSpace(input.Slug) != "" {
		lab.Slug = slugify(input.Slug)
	}
	lab.CourseID = input.CourseID
	lab.ModuleID = input.ModuleID
	lab.SchoolSlug = input.SchoolSlug
	lab.Summary = input.Summary
	lab.Description = input.Description
	if input.Difficulty != "" {
		lab.Difficulty = input.Difficulty
	}
	if input.LabType != "" {
		lab.LabType = input.LabType
	}
	if input.Environment != "" {
		lab.Environment = input.Environment
	}
	if input.Provider != "" {
		lab.Provider = input.Provider
	}
	if input.Mode != "" {
		lab.Mode = input.Mode
	}
	lab.Template = input.Template
	if input.CPU > 0 {
		lab.CPU = input.CPU
	}
	if input.MemoryMB > 0 {
		lab.MemoryMB = input.MemoryMB
	}
	if input.DiskGB > 0 {
		lab.DiskGB = input.DiskGB
	}
	if input.DurationMinutes > 0 {
		lab.DurationMinutes = input.DurationMinutes
	}
	if input.IdleTimeoutMinutes > 0 {
		lab.IdleTimeoutMinutes = input.IdleTimeoutMinutes
	}
	lab.Instructions = input.Instructions
	hints, _ := json.Marshal(input.Hints)
	lab.Hints = string(hints)
	lab.InitScript = input.InitScript
	if input.NetworkPolicy != "" {
		lab.NetworkPolicy = input.NetworkPolicy
	}
	lab.Published = input.Published
	lab.Position = input.Position
	if err := s.repo.UpdateLab(ctx, lab); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.lab.update", "lab_definition", lab.ID)
	return s.repo.GetLab(ctx, lab.ID)
}

func (s *AcademyAdminUsecase) DeleteLab(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteLab(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.lab.delete", "lab_definition", id)
	return nil
}

func (s *AcademyAdminUsecase) CreateLabTask(ctx context.Context, actorID uuid.UUID, input LabTaskInput) (*models.LabTask, error) {
	if input.LabDefinitionID == uuid.Nil || strings.TrimSpace(input.Title) == "" {
		return nil, ValidationError("title", "Laboratory and task title are required")
	}
	if _, err := s.repo.GetLab(ctx, input.LabDefinitionID); err != nil {
		return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
	}
	expected, _ := json.Marshal(input.Expected)
	task := &models.LabTask{
		LabDefinitionID: input.LabDefinitionID, Slug: slugOr(input.Slug, input.Title),
		Title: input.Title, Instructions: input.Instructions,
		VerificationType: defaultString(input.VerificationType, "state"),
		Expected:         string(expected), Points: defaultInt(input.Points, 10),
		Position: input.Position, Hint: input.Hint,
	}
	if err := s.repo.CreateLabTask(ctx, task); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.lab.task.create", "lab_task", task.ID)
	return task, nil
}

func (s *AcademyAdminUsecase) UpdateLabTask(ctx context.Context, actorID, id uuid.UUID, input LabTaskInput) (*models.LabTask, error) {
	lab, err := s.repo.GetLab(ctx, input.LabDefinitionID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
	}
	var existing *models.LabTask
	for i := range lab.Tasks {
		if lab.Tasks[i].ID == id {
			existing = &lab.Tasks[i]
			break
		}
	}
	if existing == nil {
		return nil, newError(KindNotFound, "LAB_TASK_NOT_FOUND", "Laboratory task not found")
	}
	if strings.TrimSpace(input.Title) != "" {
		existing.Title = input.Title
	}
	if strings.TrimSpace(input.Slug) != "" {
		existing.Slug = slugify(input.Slug)
	}
	existing.Instructions = input.Instructions
	if input.VerificationType != "" {
		existing.VerificationType = input.VerificationType
	}
	expected, _ := json.Marshal(input.Expected)
	existing.Expected = string(expected)
	if input.Points > 0 {
		existing.Points = input.Points
	}
	existing.Position = input.Position
	existing.Hint = input.Hint
	if err := s.repo.UpdateLabTask(ctx, existing); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.lab.task.update", "lab_task", existing.ID)
	return existing, nil
}

func (s *AcademyAdminUsecase) DeleteLabTask(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteLabTask(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.lab.task.delete", "lab_task", id)
	return nil
}

// ---- Assessments ----

func (s *AcademyAdminUsecase) CreateAssessment(ctx context.Context, actorID uuid.UUID, input AssessmentInput) (*models.Assessment, error) {
	if strings.TrimSpace(input.Title) == "" {
		return nil, ValidationError("title", "Assessment title is required")
	}
	assessment := &models.Assessment{
		CourseID: input.CourseID, LabDefinitionID: input.LabDefinitionID,
		Title: input.Title, Description: input.Description,
		AssessmentType: defaultString(input.AssessmentType, "quiz"),
		PassScore:      defaultFloat(input.PassScore, 70), TimeLimitMinutes: input.TimeLimitMinutes,
		Practical: input.Practical, Published: input.Published,
	}
	if err := s.repo.CreateAssessment(ctx, assessment); err != nil {
		return nil, err
	}
	if err := s.createQuestions(ctx, assessment.ID, input.Questions); err != nil {
		return nil, err
	}
	s.log(ctx, actorID, "academy.assessment.create", "assessment", assessment.ID)
	return s.repo.GetAssessment(ctx, assessment.ID)
}

func (s *AcademyAdminUsecase) UpdateAssessment(ctx context.Context, actorID, id uuid.UUID, input AssessmentInput) (*models.Assessment, error) {
	assessment, err := s.repo.GetAssessment(ctx, id)
	if err != nil {
		return nil, newError(KindNotFound, "ASSESSMENT_NOT_FOUND", "Assessment not found")
	}
	if strings.TrimSpace(input.Title) != "" {
		assessment.Title = input.Title
	}
	assessment.CourseID = input.CourseID
	assessment.LabDefinitionID = input.LabDefinitionID
	assessment.Description = input.Description
	if input.AssessmentType != "" {
		assessment.AssessmentType = input.AssessmentType
	}
	if input.PassScore > 0 {
		assessment.PassScore = input.PassScore
	}
	assessment.TimeLimitMinutes = input.TimeLimitMinutes
	assessment.Practical = input.Practical
	assessment.Published = input.Published
	if err := s.repo.UpdateAssessment(ctx, assessment); err != nil {
		return nil, err
	}
	if len(input.Questions) > 0 {
		for _, question := range assessment.Questions {
			_ = s.repo.DeleteAssessmentQuestion(ctx, question.ID)
		}
		if err := s.createQuestions(ctx, assessment.ID, input.Questions); err != nil {
			return nil, err
		}
	}
	s.log(ctx, actorID, "academy.assessment.update", "assessment", assessment.ID)
	return s.repo.GetAssessment(ctx, assessment.ID)
}

func (s *AcademyAdminUsecase) DeleteAssessment(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteAssessment(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.assessment.delete", "assessment", id)
	return nil
}

func (s *AcademyAdminUsecase) createQuestions(ctx context.Context, assessmentID uuid.UUID, questions []QuestionInput) error {
	for i, q := range questions {
		options, _ := json.Marshal(q.Options)
		correct, _ := json.Marshal(q.CorrectAnswer)
		position := q.Position
		if position == 0 {
			position = i + 1
		}
		question := &models.AssessmentQuestion{
			AssessmentID: assessmentID, QuestionType: defaultString(q.QuestionType, "single_choice"),
			Prompt: q.Prompt, Options: string(options), CorrectAnswer: string(correct),
			Explanation: q.Explanation, Points: defaultInt(q.Points, 10), Position: position,
		}
		if err := s.repo.CreateAssessmentQuestion(ctx, question); err != nil {
			return err
		}
	}
	return nil
}

// ---- Certifications ----

func (s *AcademyAdminUsecase) CreateCertification(ctx context.Context, actorID uuid.UUID, input CertificationInput) (*models.Certification, error) {
	if strings.TrimSpace(input.Name) == "" {
		return nil, ValidationError("name", "Certification name is required")
	}
	requirements, _ := json.Marshal(input.Requirements)
	cert := &models.Certification{
		Slug: slugOr(input.Slug, input.Name), Name: input.Name, Level: input.Level,
		Description: input.Description, Requirements: string(requirements), Published: input.Published,
	}
	if err := s.repo.CreateCertification(ctx, cert); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.certification.create", "certification", cert.ID)
	return cert, nil
}

func (s *AcademyAdminUsecase) UpdateCertification(ctx context.Context, actorID, id uuid.UUID, input CertificationInput) (*models.Certification, error) {
	cert, err := s.repo.GetCertification(ctx, id.String())
	if err != nil {
		return nil, newError(KindNotFound, "CERTIFICATION_NOT_FOUND", "Certification not found")
	}
	if strings.TrimSpace(input.Name) != "" {
		cert.Name = input.Name
	}
	if strings.TrimSpace(input.Slug) != "" {
		cert.Slug = slugify(input.Slug)
	}
	cert.Level = input.Level
	cert.Description = input.Description
	requirements, _ := json.Marshal(input.Requirements)
	cert.Requirements = string(requirements)
	cert.Published = input.Published
	if err := s.repo.UpdateCertification(ctx, cert); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.certification.update", "certification", cert.ID)
	return cert, nil
}

func (s *AcademyAdminUsecase) DeleteCertification(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteCertification(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.certification.delete", "certification", id)
	return nil
}

// ---- Instructors ----

func (s *AcademyAdminUsecase) CreateInstructor(ctx context.Context, actorID uuid.UUID, input InstructorInput) (*models.AcademyInstructor, error) {
	var userID uuid.UUID
	if input.UserID != nil {
		userID = *input.UserID
	} else if strings.TrimSpace(input.Email) != "" {
		user, err := s.users.FindByEmail(ctx, strings.TrimSpace(input.Email))
		if err != nil {
			return nil, newError(KindNotFound, "USER_NOT_FOUND", "No user with that email")
		}
		userID = user.ID
	}
	if userID == uuid.Nil {
		return nil, ValidationError("email", "A user id or email is required")
	}
	permissions, _ := json.Marshal(input.Permissions)
	if len(input.Permissions) == 0 {
		permissions = []byte(`["courses","labs","assessments"]`)
	}
	instructor := &models.AcademyInstructor{
		UserID: userID, SchoolID: input.SchoolID, Bio: input.Bio,
		Permissions: string(permissions), Status: defaultString(input.Status, "active"),
	}
	if err := s.repo.CreateInstructor(ctx, instructor); err != nil {
		return nil, mapWriteError(err)
	}
	s.log(ctx, actorID, "academy.instructor.create", "academy_instructor", instructor.ID)
	return instructor, nil
}

func (s *AcademyAdminUsecase) UpdateInstructor(ctx context.Context, actorID, id uuid.UUID, input InstructorInput) (*models.AcademyInstructor, error) {
	instructors, err := s.repo.ListInstructors(ctx)
	if err != nil {
		return nil, err
	}
	var instructor *models.AcademyInstructor
	for i := range instructors {
		if instructors[i].ID == id {
			instructor = &instructors[i]
			break
		}
	}
	if instructor == nil {
		return nil, newError(KindNotFound, "INSTRUCTOR_NOT_FOUND", "Instructor not found")
	}
	instructor.SchoolID = input.SchoolID
	instructor.Bio = input.Bio
	if len(input.Permissions) > 0 {
		permissions, _ := json.Marshal(input.Permissions)
		instructor.Permissions = string(permissions)
	}
	if input.Status != "" {
		instructor.Status = input.Status
	}
	if err := s.repo.UpdateInstructor(ctx, instructor); err != nil {
		return nil, err
	}
	s.log(ctx, actorID, "academy.instructor.update", "academy_instructor", instructor.ID)
	return instructor, nil
}

func (s *AcademyAdminUsecase) DeleteInstructor(ctx context.Context, actorID, id uuid.UUID) error {
	if err := s.repo.DeleteInstructor(ctx, id); err != nil {
		return err
	}
	s.log(ctx, actorID, "academy.instructor.delete", "academy_instructor", id)
	return nil
}

func (s *AcademyAdminUsecase) ListInstructors(ctx context.Context) ([]models.AcademyInstructor, error) {
	instructors, err := s.repo.ListInstructors(ctx)
	if instructors == nil {
		instructors = []models.AcademyInstructor{}
	}
	return instructors, err
}

// ---- Monitoring and analytics ----

func (s *AcademyAdminUsecase) ListSessions(ctx context.Context, status string, limit, offset int) ([]models.LabSession, int64, error) {
	sessions, total, err := s.repo.ListAllLabSessions(ctx, status, limit, offset)
	if sessions == nil {
		sessions = []models.LabSession{}
	}
	return sessions, total, err
}

func (s *AcademyAdminUsecase) ListLabSubmissions(ctx context.Context, limit, offset int) ([]models.LabSubmission, int64, error) {
	subs, total, err := s.repo.ListAllLabSubmissions(ctx, limit, offset)
	if subs == nil {
		subs = []models.LabSubmission{}
	}
	return subs, total, err
}

func (s *AcademyAdminUsecase) ListEnrollments(ctx context.Context, courseID uuid.UUID) ([]models.CourseEnrollment, error) {
	enrollments, err := s.repo.ListCourseEnrollments(ctx, courseID)
	if enrollments == nil {
		enrollments = []models.CourseEnrollment{}
	}
	return enrollments, err
}

func (s *AcademyAdminUsecase) Analytics(ctx context.Context) (*AcademyAnalytics, error) {
	stats, err := s.repo.AcademyStats(ctx)
	if err != nil {
		return nil, err
	}
	analytics := &AcademyAnalytics{
		Stats: stats, TopLabs: map[string]int64{}, UsageLast30Days: []models.AcademyLabUsage{},
		CourseLeaderboard: []models.Course{}, RecentSessions: []models.LabSession{},
	}
	if sessions := stats["lab_sessions"]; sessions > 0 {
		analytics.LabPassRate = round1(float64(stats["passed_labs"]) / float64(sessions) * 100)
		analytics.LabProvisioningRate = round1(float64(sessions-stats["failed_lab_sessions"]) / float64(sessions) * 100)
	}
	if assessments := stats["assessment_passes"]; assessments > 0 {
		analytics.AssessmentPassRate = round1(float64(stats["assessment_passes"]) / float64(assessments) * 100)
	}
	usage, _ := s.repo.ListUsageSince(ctx, time.Now().UTC().AddDate(0, 0, -30))
	if len(usage) > 200 {
		usage = usage[:200]
	}
	if usage != nil {
		analytics.UsageLast30Days = usage
	}
	if leaderboard, _ := s.repo.ListCourseLeaderboard(ctx, 10); leaderboard != nil {
		analytics.CourseLeaderboard = leaderboard
	}
	if recent, _, _ := s.repo.ListAllLabSessions(ctx, "", 10, 0); recent != nil {
		analytics.RecentSessions = recent
	}
	for _, session := range analytics.RecentSessions {
		analytics.TopLabs[session.LabDefinitionID.String()]++
	}
	return analytics, nil
}

func (s *AcademyAdminUsecase) log(ctx context.Context, actorID uuid.UUID, action, resourceType string, resourceID uuid.UUID) {
	if s.audit == nil {
		return
	}
	s.audit.Log(ctx, &actorID, action, resourceType, &resourceID, "success", "", nil)
}

func defaultString(value, fallback string) string {
	if strings.TrimSpace(value) == "" {
		return fallback
	}
	return value
}

func defaultInt(value, fallback int) int {
	if value == 0 {
		return fallback
	}
	return value
}

func defaultFloat(value, fallback float64) float64 {
	if value == 0 {
		return fallback
	}
	return value
}
