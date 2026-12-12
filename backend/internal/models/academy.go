package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Academy learning lifecycle constants.
const (
	AcademyEnrollmentActive    = "active"
	AcademyEnrollmentCompleted = "completed"
	AcademyEnrollmentDropped   = "dropped"

	AcademyProgressNotStarted = "not_started"
	AcademyProgressInProgress = "in_progress"
	AcademyProgressCompleted  = "completed"

	AcademyLabProvisioning = "provisioning"
	AcademyLabReady        = "ready"
	AcademyLabRunning      = "running"
	AcademyLabSuspended    = "suspended"
	AcademyLabSubmitted    = "submitted"
	AcademyLabPassed       = "passed"
	AcademyLabFailed       = "failed"
	AcademyLabStopped      = "stopped"
	AcademyLabExpired      = "expired"
	AcademyLabError        = "error"

	AcademyModeSharedSimulation = "shared_simulation"
	AcademyModeDisposable       = "disposable"
	AcademyModePersistent       = "persistent"

	AcademyCertIssued  = "issued"
	AcademyCertRevoked = "revoked"
	AcademyCertExpired = "expired"
)

// AcademySchool is one of the eight learning schools (Linux, Proxmox, ...).
type AcademySchool struct {
	ID          uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	Slug        string    `gorm:"type:varchar(120);uniqueIndex;not null" json:"slug"`
	Name        string    `gorm:"type:varchar(200);not null" json:"name"`
	Subject     string    `gorm:"type:varchar(200);not null;default:''" json:"subject"`
	Description string    `gorm:"type:text;not null;default:''" json:"description"`
	Icon        string    `gorm:"type:varchar(64);not null;default:'book'" json:"icon"`
	Color       string    `gorm:"type:varchar(32);not null;default:'blue'" json:"color"`
	Position    int       `gorm:"not null;default:0" json:"position"`
	Published   bool      `gorm:"not null;default:true" json:"published"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (s *AcademySchool) BeforeCreate(tx *gorm.DB) error {
	if s.ID == uuid.Nil {
		s.ID = uuid.New()
	}
	return nil
}

func (AcademySchool) TableName() string { return "academy_schools" }

// LearningPath is an ordered, optional professional path within a school.
type LearningPath struct {
	ID             uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	SchoolID       uuid.UUID `gorm:"type:uuid;not null;index" json:"school_id"`
	Slug           string    `gorm:"type:varchar(140);uniqueIndex;not null" json:"slug"`
	Name           string    `gorm:"type:varchar(200);not null" json:"name"`
	Description    string    `gorm:"type:text;not null;default:''" json:"description"`
	Difficulty     string    `gorm:"type:varchar(32);not null;default:'intermediate'" json:"difficulty"`
	EstimatedHours float64   `gorm:"type:numeric(6,1);not null;default:0" json:"estimated_hours"`
	Position       int       `gorm:"not null;default:0" json:"position"`
	Published      bool      `gorm:"not null;default:true" json:"published"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`

	School  *AcademySchool `gorm:"foreignKey:SchoolID" json:"school,omitempty"`
	Courses []Course       `gorm:"foreignKey:LearningPathID" json:"courses,omitempty"`
}

func (p *LearningPath) BeforeCreate(tx *gorm.DB) error {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return nil
}

func (LearningPath) TableName() string { return "learning_paths" }

// Course is a structured course inside a school.
type Course struct {
	ID              uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	SchoolID        uuid.UUID  `gorm:"type:uuid;not null;index" json:"school_id"`
	LearningPathID  *uuid.UUID `gorm:"type:uuid;index" json:"learning_path_id,omitempty"`
	Slug            string     `gorm:"type:varchar(140);uniqueIndex;not null" json:"slug"`
	Title           string     `gorm:"type:varchar(240);not null" json:"title"`
	Summary         string     `gorm:"type:text;not null;default:''" json:"summary"`
	Description     string     `gorm:"type:text;not null;default:''" json:"description"`
	Difficulty      string     `gorm:"type:varchar(32);not null;default:'intermediate'" json:"difficulty"`
	Technology      string     `gorm:"type:varchar(64);not null;default:'linux'" json:"technology"`
	EstimatedHours  float64    `gorm:"type:numeric(6,1);not null;default:0" json:"estimated_hours"`
	Practical       bool       `gorm:"not null;default:true" json:"practical"`
	Capstone        bool       `gorm:"not null;default:false" json:"capstone"`
	Published       bool       `gorm:"not null;default:true" json:"published"`
	Position        int        `gorm:"not null;default:0" json:"position"`
	Rating          float64    `gorm:"type:numeric(3,2);not null;default:0" json:"rating"`
	RatingCount     int        `gorm:"not null;default:0" json:"rating_count"`
	EnrollmentCount int        `gorm:"not null;default:0" json:"enrollment_count"`
	CompletionCount int        `gorm:"not null;default:0" json:"completion_count"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`

	School        *AcademySchool       `gorm:"foreignKey:SchoolID" json:"school,omitempty"`
	LearningPath  *LearningPath        `gorm:"foreignKey:LearningPathID" json:"learning_path,omitempty"`
	Modules       []CourseModule       `gorm:"foreignKey:CourseID" json:"modules,omitempty"`
	Prerequisites []CoursePrerequisite `gorm:"foreignKey:CourseID" json:"prerequisites,omitempty"`
}

func (c *Course) BeforeCreate(tx *gorm.DB) error {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return nil
}

func (Course) TableName() string { return "courses" }

// CoursePrerequisite requires another course to be completed first.
type CoursePrerequisite struct {
	ID                   uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	CourseID             uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	PrerequisiteCourseID uuid.UUID `gorm:"type:uuid;not null;index" json:"prerequisite_course_id"`
	CreatedAt            time.Time `json:"created_at"`

	Prerequisite *Course `gorm:"foreignKey:PrerequisiteCourseID" json:"prerequisite,omitempty"`
}

func (p *CoursePrerequisite) BeforeCreate(tx *gorm.DB) error {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return nil
}

func (CoursePrerequisite) TableName() string { return "course_prerequisites" }

// CourseModule groups lessons inside a course.
type CourseModule struct {
	ID        uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	CourseID  uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	Title     string    `gorm:"type:varchar(240);not null" json:"title"`
	Summary   string    `gorm:"type:text;not null;default:''" json:"summary"`
	Position  int       `gorm:"not null;default:0" json:"position"`
	Published bool      `gorm:"not null;default:true" json:"published"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	Lessons []Lesson `gorm:"foreignKey:ModuleID" json:"lessons,omitempty"`
}

func (m *CourseModule) BeforeCreate(tx *gorm.DB) error {
	if m.ID == uuid.Nil {
		m.ID = uuid.New()
	}
	return nil
}

func (CourseModule) TableName() string { return "course_modules" }

// Lesson is a teachable unit inside a module. A lesson may attach a lab.
type Lesson struct {
	ID               uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	CourseID         uuid.UUID  `gorm:"type:uuid;not null;index" json:"course_id"`
	ModuleID         uuid.UUID  `gorm:"type:uuid;not null;index" json:"module_id"`
	LabDefinitionID  *uuid.UUID `gorm:"type:uuid;index" json:"lab_definition_id,omitempty"`
	Slug             string     `gorm:"type:varchar(160);not null" json:"slug"`
	Title            string     `gorm:"type:varchar(240);not null" json:"title"`
	Summary          string     `gorm:"type:text;not null;default:''" json:"summary"`
	EstimatedMinutes int        `gorm:"not null;default:15" json:"estimated_minutes"`
	Position         int        `gorm:"not null;default:0" json:"position"`
	ContentType      string     `gorm:"type:varchar(32);not null;default:'lesson'" json:"content_type"`
	Published        bool       `gorm:"not null;default:true" json:"published"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`

	Blocks []LessonContentBlock `gorm:"foreignKey:LessonID" json:"blocks,omitempty"`
	Lab    *LabDefinition       `gorm:"foreignKey:LabDefinitionID" json:"lab,omitempty"`
}

func (l *Lesson) BeforeCreate(tx *gorm.DB) error {
	if l.ID == uuid.Nil {
		l.ID = uuid.New()
	}
	return nil
}

func (Lesson) TableName() string { return "lessons" }

// LessonContentBlock is one typed content unit of a lesson.
type LessonContentBlock struct {
	ID        uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	LessonID  uuid.UUID `gorm:"type:uuid;not null;index" json:"lesson_id"`
	BlockType string    `gorm:"type:varchar(32);not null;default:'markdown'" json:"block_type"`
	Title     string    `gorm:"type:varchar(200);not null;default:''" json:"title"`
	Body      string    `gorm:"type:text;not null;default:''" json:"body"`
	Language  string    `gorm:"type:varchar(32);not null;default:''" json:"language"`
	Position  int       `gorm:"not null;default:0" json:"position"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

func (b *LessonContentBlock) BeforeCreate(tx *gorm.DB) error {
	if b.ID == uuid.Nil {
		b.ID = uuid.New()
	}
	return nil
}

func (LessonContentBlock) TableName() string { return "lesson_content_blocks" }

// CourseEnrollment links a user to a course.
type CourseEnrollment struct {
	ID             uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID         uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	CourseID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"course_id"`
	Status         string     `gorm:"type:varchar(32);not null;default:'active'" json:"status"`
	EnrolledAt     time.Time  `json:"enrolled_at"`
	CompletedAt    *time.Time `json:"completed_at,omitempty"`
	LastAccessedAt *time.Time `json:"last_accessed_at,omitempty"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`

	Course *Course `gorm:"foreignKey:CourseID" json:"course,omitempty"`
}

func (e *CourseEnrollment) BeforeCreate(tx *gorm.DB) error {
	if e.ID == uuid.Nil {
		e.ID = uuid.New()
	}
	return nil
}

func (CourseEnrollment) TableName() string { return "course_enrollments" }

// LearningProgress is the per-user state of one lesson or lab.
type LearningProgress struct {
	ID               uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID           uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	CourseID         uuid.UUID  `gorm:"type:uuid;not null;index" json:"course_id"`
	LessonID         *uuid.UUID `gorm:"type:uuid;index" json:"lesson_id,omitempty"`
	LabDefinitionID  *uuid.UUID `gorm:"type:uuid;index" json:"lab_definition_id,omitempty"`
	ItemType         string     `gorm:"type:varchar(32);not null;default:'lesson'" json:"item_type"`
	ItemID           uuid.UUID  `gorm:"type:uuid;not null" json:"item_id"`
	Status           string     `gorm:"type:varchar(32);not null;default:'in_progress'" json:"status"`
	Score            float64    `gorm:"type:numeric(5,2);not null;default:0" json:"score"`
	Attempts         int        `gorm:"not null;default:0" json:"attempts"`
	TimeSpentSeconds int        `gorm:"not null;default:0" json:"time_spent_seconds"`
	CompletedAt      *time.Time `json:"completed_at,omitempty"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`
}

func (p *LearningProgress) BeforeCreate(tx *gorm.DB) error {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return nil
}

func (LearningProgress) TableName() string { return "learning_progress" }

// LabDefinition is a reusable practical laboratory.
type LabDefinition struct {
	ID                 uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	CourseID           *uuid.UUID `gorm:"type:uuid;index" json:"course_id,omitempty"`
	ModuleID           *uuid.UUID `gorm:"type:uuid;index" json:"module_id,omitempty"`
	LessonID           *uuid.UUID `gorm:"type:uuid;index" json:"lesson_id,omitempty"`
	SchoolSlug         string     `gorm:"type:varchar(120);not null;default:''" json:"school_slug"`
	Slug               string     `gorm:"type:varchar(160);uniqueIndex;not null" json:"slug"`
	Title              string     `gorm:"type:varchar(240);not null" json:"title"`
	Summary            string     `gorm:"type:text;not null;default:''" json:"summary"`
	Description        string     `gorm:"type:text;not null;default:''" json:"description"`
	Difficulty         string     `gorm:"type:varchar(32);not null;default:'intermediate'" json:"difficulty"`
	LabType            string     `gorm:"type:varchar(32);not null;default:'linux'" json:"lab_type"`
	Environment        string     `gorm:"type:varchar(48);not null;default:'ubuntu'" json:"environment"`
	Provider           string     `gorm:"type:varchar(32);not null;default:'simulation'" json:"provider"`
	Mode               string     `gorm:"type:varchar(32);not null;default:'shared_simulation'" json:"mode"`
	Template           string     `gorm:"type:varchar(120);not null;default:''" json:"template,omitempty"`
	CPU                int        `gorm:"not null;default:1" json:"cpu"`
	MemoryMB           int        `gorm:"not null;default:1024" json:"memory_mb"`
	DiskGB             int        `gorm:"not null;default:10" json:"disk_gb"`
	DurationMinutes    int        `gorm:"not null;default:120" json:"duration_minutes"`
	IdleTimeoutMinutes int        `gorm:"not null;default:20" json:"idle_timeout_minutes"`
	Instructions       string     `gorm:"type:text;not null;default:''" json:"instructions"`
	Hints              string     `gorm:"type:text;not null;default:'[]'" json:"-"`
	GradingRules       string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	InitScript         string     `gorm:"type:text;not null;default:''" json:"init_script,omitempty"`
	NetworkPolicy      string     `gorm:"type:varchar(64);not null;default:'lab-isolated'" json:"network_policy"`
	Published          bool       `gorm:"not null;default:true" json:"published"`
	Position           int        `gorm:"not null;default:0" json:"position"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`

	Course *Course   `gorm:"foreignKey:CourseID" json:"course,omitempty"`
	Tasks  []LabTask `gorm:"foreignKey:LabDefinitionID" json:"tasks,omitempty"`
}

func (l *LabDefinition) BeforeCreate(tx *gorm.DB) error {
	if l.ID == uuid.Nil {
		l.ID = uuid.New()
	}
	return nil
}

func (LabDefinition) TableName() string { return "lab_definitions" }

// LabTask is one verifiable objective of a laboratory.
type LabTask struct {
	ID               uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	LabDefinitionID  uuid.UUID `gorm:"type:uuid;not null;index" json:"lab_definition_id"`
	Slug             string    `gorm:"type:varchar(120);not null" json:"slug"`
	Title            string    `gorm:"type:varchar(240);not null" json:"title"`
	Instructions     string    `gorm:"type:text;not null;default:''" json:"instructions"`
	VerificationType string    `gorm:"type:varchar(32);not null;default:'state'" json:"verification_type"`
	Expected         string    `gorm:"type:text;not null;default:'{}'" json:"-"`
	Points           int       `gorm:"not null;default:10" json:"points"`
	Position         int       `gorm:"not null;default:0" json:"position"`
	Hint             string    `gorm:"type:text;not null;default:''" json:"hint"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

func (t *LabTask) BeforeCreate(tx *gorm.DB) error {
	if t.ID == uuid.Nil {
		t.ID = uuid.New()
	}
	return nil
}

func (LabTask) TableName() string { return "lab_tasks" }

// LabSession is one user's running laboratory environment.
type LabSession struct {
	ID                      uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID                  uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	LabDefinitionID         uuid.UUID  `gorm:"type:uuid;not null;index" json:"lab_definition_id"`
	CourseID                *uuid.UUID `gorm:"type:uuid;index" json:"course_id,omitempty"`
	Status                  string     `gorm:"type:varchar(32);not null;default:'provisioning'" json:"status"`
	Provider                string     `gorm:"type:varchar(32);not null;default:'simulation'" json:"provider"`
	Mode                    string     `gorm:"type:varchar(32);not null;default:'shared_simulation'" json:"mode"`
	InstanceID              *uuid.UUID `gorm:"type:uuid" json:"instance_id,omitempty"`
	State                   string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	ProvisioningState       string     `gorm:"type:text;not null;default:'[]'" json:"-"`
	TerminalTokenHash       string     `gorm:"type:varchar(128);not null;default:''" json:"-"`
	TerminalAccessExpiresAt *time.Time `json:"-"`
	StartedAt               time.Time  `json:"started_at"`
	ReadyAt                 *time.Time `json:"ready_at,omitempty"`
	ExpiresAt               time.Time  `json:"expires_at"`
	IdleTimeoutAt           *time.Time `json:"idle_timeout_at,omitempty"`
	LastActivityAt          time.Time  `json:"last_activity_at"`
	SubmittedAt             *time.Time `json:"submitted_at,omitempty"`
	StoppedAt               *time.Time `json:"stopped_at,omitempty"`
	GradedAt                *time.Time `json:"graded_at,omitempty"`
	Score                   float64    `gorm:"type:numeric(5,2);not null;default:0" json:"score"`
	Passed                  bool       `gorm:"not null;default:false" json:"passed"`
	TaskResults             string     `gorm:"type:text;not null;default:'[]'" json:"-"`
	ErrorMessage            string     `gorm:"type:text;not null;default:''" json:"error_message,omitempty"`
	ConvertedAt             *time.Time `json:"converted_at,omitempty"`
	CreatedAt               time.Time  `json:"created_at"`
	UpdatedAt               time.Time  `json:"updated_at"`

	Lab *LabDefinition `gorm:"foreignKey:LabDefinitionID" json:"lab,omitempty"`
}

func (s *LabSession) BeforeCreate(tx *gorm.DB) error {
	if s.ID == uuid.Nil {
		s.ID = uuid.New()
	}
	return nil
}

func (LabSession) TableName() string { return "lab_sessions" }

// LabResource is a hypervisor or simulation resource owned by a session.
type LabResource struct {
	ID                 uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	SessionID          uuid.UUID `gorm:"type:uuid;not null;index" json:"session_id"`
	ResourceType       string    `gorm:"type:varchar(32);not null;default:'vm'" json:"resource_type"`
	ProviderResourceID string    `gorm:"type:varchar(120);not null;default:''" json:"provider_resource_id"`
	Name               string    `gorm:"type:varchar(160);not null;default:''" json:"name"`
	Status             string    `gorm:"type:varchar(32);not null;default:'active'" json:"status"`
	CPU                int       `gorm:"not null;default:0" json:"cpu"`
	MemoryMB           int       `gorm:"not null;default:0" json:"memory_mb"`
	DiskGB             int       `gorm:"not null;default:0" json:"disk_gb"`
	Metadata           string    `gorm:"type:text;not null;default:'{}'" json:"-"`
	CreatedAt          time.Time `json:"created_at"`
	UpdatedAt          time.Time `json:"updated_at"`
}

func (r *LabResource) BeforeCreate(tx *gorm.DB) error {
	if r.ID == uuid.Nil {
		r.ID = uuid.New()
	}
	return nil
}

func (LabResource) TableName() string { return "lab_resources" }

// LabCheckpoint is a saved point-in-time copy of a simulated lab state.
type LabCheckpoint struct {
	ID        uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	SessionID uuid.UUID `gorm:"type:uuid;not null;index" json:"session_id"`
	UserID    uuid.UUID `gorm:"type:uuid;not null;index" json:"user_id"`
	Name      string    `gorm:"type:varchar(120);not null" json:"name"`
	State     string    `gorm:"type:text;not null;default:'{}'" json:"-"`
	CreatedAt time.Time `json:"created_at"`
}

func (c *LabCheckpoint) BeforeCreate(tx *gorm.DB) error {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return nil
}

func (LabCheckpoint) TableName() string { return "lab_checkpoints" }

// LabSubmission is a graded lab attempt.
type LabSubmission struct {
	ID              uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	SessionID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"session_id"`
	UserID          uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	LabDefinitionID uuid.UUID  `gorm:"type:uuid;not null;index" json:"lab_definition_id"`
	SubmittedState  string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	TaskResults     string     `gorm:"type:text;not null;default:'[]'" json:"-"`
	Score           float64    `gorm:"type:numeric(5,2);not null;default:0" json:"score"`
	Passed          bool       `gorm:"not null;default:false" json:"passed"`
	Feedback        string     `gorm:"type:text;not null;default:''" json:"feedback"`
	SubmittedAt     time.Time  `json:"submitted_at"`
	GradedAt        *time.Time `json:"graded_at,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
}

func (s *LabSubmission) BeforeCreate(tx *gorm.DB) error {
	if s.ID == uuid.Nil {
		s.ID = uuid.New()
	}
	return nil
}

func (LabSubmission) TableName() string { return "lab_submissions" }

// LabAssessment is the grading record attached to a lab session.
type LabAssessment struct {
	ID              uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	LabDefinitionID uuid.UUID  `gorm:"type:uuid;not null" json:"lab_definition_id"`
	SessionID       *uuid.UUID `gorm:"type:uuid" json:"session_id,omitempty"`
	UserID          uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	Rubric          string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	Score           float64    `gorm:"type:numeric(5,2);not null;default:0" json:"score"`
	Passed          bool       `gorm:"not null;default:false" json:"passed"`
	Grader          string     `gorm:"type:varchar(32);not null;default:'automated'" json:"grader"`
	Details         string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	CreatedAt       time.Time  `json:"created_at"`
}

func (a *LabAssessment) BeforeCreate(tx *gorm.DB) error {
	if a.ID == uuid.Nil {
		a.ID = uuid.New()
	}
	return nil
}

func (LabAssessment) TableName() string { return "lab_assessments" }

// Assessment is a quiz or practical examination for a course.
type Assessment struct {
	ID               uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	CourseID         *uuid.UUID `gorm:"type:uuid;index" json:"course_id,omitempty"`
	LabDefinitionID  *uuid.UUID `gorm:"type:uuid" json:"lab_definition_id,omitempty"`
	Title            string     `gorm:"type:varchar(240);not null" json:"title"`
	Description      string     `gorm:"type:text;not null;default:''" json:"description"`
	AssessmentType   string     `gorm:"type:varchar(32);not null;default:'quiz'" json:"assessment_type"`
	PassScore        float64    `gorm:"type:numeric(5,2);not null;default:70" json:"pass_score"`
	TimeLimitMinutes int        `gorm:"not null;default:0" json:"time_limit_minutes"`
	Practical        bool       `gorm:"not null;default:false" json:"practical"`
	Published        bool       `gorm:"not null;default:true" json:"published"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`

	Course    *Course              `gorm:"foreignKey:CourseID" json:"course,omitempty"`
	Questions []AssessmentQuestion `gorm:"foreignKey:AssessmentID" json:"questions,omitempty"`
}

func (a *Assessment) BeforeCreate(tx *gorm.DB) error {
	if a.ID == uuid.Nil {
		a.ID = uuid.New()
	}
	return nil
}

func (Assessment) TableName() string { return "assessments" }

// AssessmentQuestion is one graded question.
type AssessmentQuestion struct {
	ID            uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	AssessmentID  uuid.UUID `gorm:"type:uuid;not null;index" json:"assessment_id"`
	QuestionType  string    `gorm:"type:varchar(32);not null;default:'single_choice'" json:"question_type"`
	Prompt        string    `gorm:"type:text;not null" json:"prompt"`
	Options       string    `gorm:"type:text;not null;default:'[]'" json:"-"`
	CorrectAnswer string    `gorm:"type:text;not null;default:'[]'" json:"-"`
	Explanation   string    `gorm:"type:text;not null;default:''" json:"explanation"`
	Points        int       `gorm:"not null;default:10" json:"points"`
	Position      int       `gorm:"not null;default:0" json:"position"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

func (q *AssessmentQuestion) BeforeCreate(tx *gorm.DB) error {
	if q.ID == uuid.Nil {
		q.ID = uuid.New()
	}
	return nil
}

func (AssessmentQuestion) TableName() string { return "assessment_questions" }

// AssessmentSubmission is a user's graded attempt.
type AssessmentSubmission struct {
	ID           uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	AssessmentID uuid.UUID  `gorm:"type:uuid;not null;index" json:"assessment_id"`
	UserID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	Answers      string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	Score        float64    `gorm:"type:numeric(5,2);not null;default:0" json:"score"`
	Passed       bool       `gorm:"not null;default:false" json:"passed"`
	Results      string     `gorm:"type:text;not null;default:'[]'" json:"-"`
	StartedAt    *time.Time `json:"started_at,omitempty"`
	SubmittedAt  time.Time  `json:"submitted_at"`
	GradedAt     *time.Time `json:"graded_at,omitempty"`
	CreatedAt    time.Time  `json:"created_at"`
}

func (s *AssessmentSubmission) BeforeCreate(tx *gorm.DB) error {
	if s.ID == uuid.Nil {
		s.ID = uuid.New()
	}
	return nil
}

func (AssessmentSubmission) TableName() string { return "assessment_submissions" }

// Certification defines a professional certification level.
type Certification struct {
	ID           uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	Slug         string    `gorm:"type:varchar(140);uniqueIndex;not null" json:"slug"`
	Name         string    `gorm:"type:varchar(200);not null" json:"name"`
	Level        int       `gorm:"not null;default:1" json:"level"`
	Description  string    `gorm:"type:text;not null;default:''" json:"description"`
	Requirements string    `gorm:"type:text;not null;default:'{}'" json:"-"`
	Published    bool      `gorm:"not null;default:true" json:"published"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

func (c *Certification) BeforeCreate(tx *gorm.DB) error {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return nil
}

func (Certification) TableName() string { return "certifications" }

// UserCertification is an issued (or revoked) certificate.
type UserCertification struct {
	ID                uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID            uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	CertificationID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"certification_id"`
	CertificateNumber string     `gorm:"type:varchar(80);uniqueIndex;not null" json:"certificate_number"`
	VerificationCode  string     `gorm:"type:varchar(80);uniqueIndex;not null" json:"verification_code"`
	Status            string     `gorm:"type:varchar(32);not null;default:'issued'" json:"status"`
	IssuedAt          time.Time  `json:"issued_at"`
	ExpiresAt         *time.Time `json:"expires_at,omitempty"`
	RevokedAt         *time.Time `json:"revoked_at,omitempty"`
	RevokedReason     string     `gorm:"type:text;not null;default:''" json:"revoked_reason,omitempty"`
	Metadata          string     `gorm:"type:text;not null;default:'{}'" json:"-"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`

	Certification *Certification `gorm:"foreignKey:CertificationID" json:"certification,omitempty"`
	User          *User          `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

func (c *UserCertification) BeforeCreate(tx *gorm.DB) error {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return nil
}

func (UserCertification) TableName() string { return "user_certifications" }

// AcademyInstructor grants course-building permissions to a user.
type AcademyInstructor struct {
	ID          uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID      uuid.UUID  `gorm:"type:uuid;not null;uniqueIndex" json:"user_id"`
	SchoolID    *uuid.UUID `gorm:"type:uuid;index" json:"school_id,omitempty"`
	Bio         string     `gorm:"type:text;not null;default:''" json:"bio"`
	Permissions string     `gorm:"type:text;not null;default:'[]'" json:"-"`
	Status      string     `gorm:"type:varchar(32);not null;default:'active'" json:"status"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	User   *User          `gorm:"foreignKey:UserID" json:"user,omitempty"`
	School *AcademySchool `gorm:"foreignKey:SchoolID" json:"school,omitempty"`
}

func (i *AcademyInstructor) BeforeCreate(tx *gorm.DB) error {
	if i.ID == uuid.Nil {
		i.ID = uuid.New()
	}
	return nil
}

func (AcademyInstructor) TableName() string { return "academy_instructors" }

// AcademyLabQuota is the per-user lab resource budget.
type AcademyLabQuota struct {
	ID                uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID            uuid.UUID `gorm:"type:uuid;not null;uniqueIndex" json:"user_id"`
	MaxConcurrentLabs int       `gorm:"not null;default:2" json:"max_concurrent_labs"`
	MaxCPU            int       `gorm:"not null;default:4" json:"max_cpu"`
	MaxMemoryMB       int       `gorm:"not null;default:8192" json:"max_memory_mb"`
	MaxDiskGB         int       `gorm:"not null;default:40" json:"max_disk_gb"`
	MaxSessionHours   int       `gorm:"not null;default:4" json:"max_session_hours"`
	MaxStorageGB      int       `gorm:"not null;default:50" json:"max_storage_gb"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

func (q *AcademyLabQuota) BeforeCreate(tx *gorm.DB) error {
	if q.ID == uuid.Nil {
		q.ID = uuid.New()
	}
	return nil
}

func (AcademyLabQuota) TableName() string { return "academy_lab_quotas" }

// AcademyLabUsage is an append-only lab resource consumption record.
type AcademyLabUsage struct {
	ID              uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	UserID          uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	SessionID       *uuid.UUID `gorm:"type:uuid" json:"session_id,omitempty"`
	LabDefinitionID *uuid.UUID `gorm:"type:uuid" json:"lab_definition_id,omitempty"`
	CourseID        *uuid.UUID `gorm:"type:uuid" json:"course_id,omitempty"`
	Event           string     `gorm:"type:varchar(32);not null;default:'provisioned'" json:"event"`
	CPU             int        `gorm:"not null;default:0" json:"cpu"`
	MemoryMB        int        `gorm:"not null;default:0" json:"memory_mb"`
	DiskGB          int        `gorm:"not null;default:0" json:"disk_gb"`
	DurationSeconds int        `gorm:"not null;default:0" json:"duration_seconds"`
	CreatedAt       time.Time  `json:"created_at"`
}

func (u *AcademyLabUsage) BeforeCreate(tx *gorm.DB) error {
	if u.ID == uuid.Nil {
		u.ID = uuid.New()
	}
	return nil
}

func (AcademyLabUsage) TableName() string { return "academy_lab_usage" }
