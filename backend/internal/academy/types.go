// Package academy holds the domain rules of the Nevatal Infrastructure
// Academy: the seeded catalog, lab simulation/grading, certification
// requirements, terminal session tokens and AI tutor safety policy.
//
// It has no database or HTTP dependencies; use cases compose it.
package academy

import (
	"encoding/json"
	"time"
)

// Lab provisioning step names shown in the UI.
type ProvisioningStep struct {
	Name      string    `json:"name"`
	Status    string    `json:"status"` // pending, running, done, failed
	Message   string    `json:"message,omitempty"`
	UpdatedAt time.Time `json:"updated_at"`
}

// TaskResult is one graded objective of a lab attempt.
type TaskResult struct {
	TaskID   string `json:"task_id"`
	Slug     string `json:"slug"`
	Title    string `json:"title"`
	Passed   bool   `json:"passed"`
	Pending  bool   `json:"pending,omitempty"`
	Points   int    `json:"points"`
	Earned   int    `json:"earned"`
	Feedback string `json:"feedback"`
}

// LabGrade is the outcome of grading one submission.
type LabGrade struct {
	Results    []TaskResult `json:"results"`
	Score      float64      `json:"score"`
	Passed     bool         `json:"passed"`
	Feedback   string       `json:"feedback"`
	GradedAt   time.Time    `json:"graded_at"`
	HasPending bool         `json:"has_pending"`
}

// QuestionResult is one graded assessment question.
type QuestionResult struct {
	QuestionID    string   `json:"question_id"`
	Prompt        string   `json:"prompt"`
	Correct       bool     `json:"correct"`
	Points        int      `json:"points"`
	Earned        int      `json:"earned"`
	Given         []string `json:"given"`
	CorrectAnswer []string `json:"correct_answer"`
	Explanation   string   `json:"explanation"`
}

// AssessmentGrade is the outcome of grading an assessment attempt.
type AssessmentGrade struct {
	Results  []QuestionResult `json:"results"`
	Score    float64          `json:"score"`
	Passed   bool             `json:"passed"`
	GradedAt time.Time        `json:"graded_at"`
	Answered int              `json:"answered"`
	Total    int              `json:"total"`
	Correct  int              `json:"correct"`
}

// CertificationRequirements is the JSON stored in certifications.requirements.
type CertificationRequirements struct {
	CourseSlugs          []string `json:"course_slugs"`
	LabSlugs             []string `json:"lab_slugs"`
	MinLabScore          float64  `json:"min_lab_score"`
	MinQuizScore         float64  `json:"min_quiz_score"`
	MinCourses           int      `json:"min_courses"`
	RequiresPractical    bool     `json:"requires_practical"`
	PracticalCourseSlugs []string `json:"practical_course_slugs"`
	RequiresCapstone     bool     `json:"requires_capstone"`
}

// ParseCertificationRequirements decodes a stored requirement document.
func ParseCertificationRequirements(raw string) CertificationRequirements {
	var req CertificationRequirements
	if raw != "" {
		_ = json.Unmarshal([]byte(raw), &req)
	}
	if req.MinLabScore <= 0 {
		req.MinLabScore = 70
	}
	if req.MinQuizScore <= 0 {
		req.MinQuizScore = 70
	}
	if req.MinCourses <= 0 {
		req.MinCourses = len(req.CourseSlugs)
	}
	return req
}

// CertificationEvidence is the learner's state used to decide eligibility.
type CertificationEvidence struct {
	CompletedCourses  map[string]bool    `json:"completed_courses"`
	PassedLabs        map[string]float64 `json:"passed_labs"`        // lab slug -> best score
	PassedAssessments map[string]float64 `json:"passed_assessments"` // course slug -> best score
	PassedPractical   map[string]float64 `json:"passed_practical"`   // course slug -> best practical score
	CompletedCapstone bool               `json:"completed_capstone"`
}

// RequirementCheck is one unmet or met certification requirement.
type RequirementCheck struct {
	Kind     string `json:"kind"` // course, lab, assessment, capstone
	Target   string `json:"target"`
	Label    string `json:"label"`
	Required bool   `json:"required"`
	Met      bool   `json:"met"`
	Detail   string `json:"detail,omitempty"`
}

// CertificationEvaluation reports eligibility and the per-item evidence.
type CertificationEvaluation struct {
	Eligible  bool               `json:"eligible"`
	Checks    []RequirementCheck `json:"checks"`
	Missing   []string           `json:"missing"`
	Completed int                `json:"completed"`
	Total     int                `json:"total"`
	Progress  float64            `json:"progress"`
}

// Command risk levels used by the AI tutor and lab safety policy.
const (
	RiskReadOnly          = "read_only"
	RiskReversible        = "reversible"
	RiskResourceIntensive = "resource_intensive"
	RiskDestructive       = "destructive"
)

// ClassifiedCommand is a command extracted from tutor output with its risk.
type ClassifiedCommand struct {
	Command string `json:"command"`
	Risk    string `json:"risk"`
	Reason  string `json:"reason"`
}
