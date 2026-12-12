package usecase

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/config"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/repository"
)

// AcademyTutorUsecase is the context-aware AI infrastructure tutor. It can
// read authorized lesson, lab and diagnostic context; it never executes
// commands and never mutates infrastructure.
type AcademyTutorUsecase struct {
	repo       repository.AcademyRepository
	cfg        *config.Config
	httpClient *http.Client
}

func NewAcademyTutorUsecase(repo repository.AcademyRepository, cfg *config.Config) *AcademyTutorUsecase {
	return &AcademyTutorUsecase{repo: repo, cfg: cfg, httpClient: &http.Client{Timeout: 45 * time.Second}}
}

type TutorMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type TutorChatInput struct {
	Mode      string         `json:"mode"`
	Message   string         `json:"message"`
	CourseID  string         `json:"course_id"`
	LessonID  *uuid.UUID     `json:"lesson_id"`
	LabID     string         `json:"lab_id"`
	SessionID *uuid.UUID     `json:"session_id"`
	History   []TutorMessage `json:"history"`
	// Language is the UI locale (en, id, zh, es, hi) for the answer.
	Language string `json:"language"`
}

type TutorContextSummary struct {
	School          string  `json:"school,omitempty"`
	Course          string  `json:"course,omitempty"`
	CourseSlug      string  `json:"course_slug,omitempty"`
	Module          string  `json:"module,omitempty"`
	Lesson          string  `json:"lesson,omitempty"`
	Lab             string  `json:"lab,omitempty"`
	LabSlug         string  `json:"lab_slug,omitempty"`
	ProgressPercent float64 `json:"progress_percent"`
	SkillLevel      string  `json:"skill_level"`
	TasksTotal      int     `json:"tasks_total"`
	TasksPassed     int     `json:"tasks_passed"`
	Diagnostics     int     `json:"diagnostics"`
}

type TutorResponse struct {
	Answer            string                      `json:"answer"`
	Mode              string                      `json:"mode"`
	Model             string                      `json:"model"`
	Fallback          bool                        `json:"fallback"`
	Context           TutorContextSummary         `json:"context"`
	SuggestedCommands []academy.ClassifiedCommand `json:"suggested_commands"`
	MaxRisk           string                      `json:"max_risk"`
	Diagnostics       []academy.Diagnostic        `json:"diagnostics,omitempty"`
	SafetyNotice      string                      `json:"safety_notice"`
}

const tutorSafetyNotice = "The tutor never executes commands. Suggested commands are classified by risk; infrastructure mutations must go through the Nevatal orchestrator's validation and approval flow. Destructive operations are never run automatically."

func (s *AcademyTutorUsecase) Chat(ctx context.Context, userID uuid.UUID, input TutorChatInput) (*TutorResponse, error) {
	mode := strings.TrimSpace(input.Mode)
	if mode == "" {
		mode = academy.TutorGeneral
	}
	if !academy.ValidTutorMode(mode) {
		return nil, ValidationError("mode", "Unknown tutor mode")
	}
	message := strings.TrimSpace(input.Message)
	if len(message) > 8000 {
		return nil, ValidationError("message", "Message is too long")
	}
	if message == "" && mode == academy.TutorGeneral {
		return nil, ValidationError("message", "Message is required")
	}
	tc, diagnostics, err := s.buildContext(ctx, userID, input)
	if err != nil {
		return nil, err
	}
	if diagnostics == nil {
		diagnostics = []academy.Diagnostic{}
	}
	response := &TutorResponse{
		Mode: mode, SafetyNotice: tutorSafetyNotice, Diagnostics: diagnostics,
		SuggestedCommands: []academy.ClassifiedCommand{},
	}
	response.Context = summarizeTutorContext(tc, diagnostics)
	answer, model, fallback := s.generate(ctx, tc, mode, message, input.Language, input.History)
	response.Answer = answer
	response.Model = model
	response.Fallback = fallback
	if commands := academy.ExtractCommands(answer); commands != nil {
		response.SuggestedCommands = commands
	}
	response.MaxRisk = academy.MaxRisk(response.SuggestedCommands)
	return response, nil
}

func summarizeTutorContext(tc academy.TutorContext, diagnostics []academy.Diagnostic) TutorContextSummary {
	summary := TutorContextSummary{
		School: tc.School, Course: tc.Course, CourseSlug: tc.CourseSlug,
		Module: tc.Module, Lesson: tc.Lesson, Lab: tc.Lab,
		ProgressPercent: tc.ProgressPercent, SkillLevel: tc.SkillLevel,
		Diagnostics: len(diagnostics),
	}
	for _, task := range tc.Tasks {
		summary.TasksTotal++
		if task.Passed {
			summary.TasksPassed++
		}
	}
	return summary
}

func (s *AcademyTutorUsecase) buildContext(ctx context.Context, userID uuid.UUID, input TutorChatInput) (academy.TutorContext, []academy.Diagnostic, error) {
	tc := academy.TutorContext{SkillLevel: "intermediate"}
	var diagnostics []academy.Diagnostic
	var course *models.Course
	var lesson *models.Lesson
	var lab *models.LabDefinition

	if input.CourseID != "" {
		var err error
		if id, parseErr := uuid.Parse(input.CourseID); parseErr == nil {
			course, err = s.repo.GetCourseDetail(ctx, id)
		} else {
			course, err = s.repo.GetCourseBySlug(ctx, input.CourseID)
		}
		if err != nil {
			if errors.Is(err, repository.ErrNotFound) {
				return tc, nil, newError(KindNotFound, "COURSE_NOT_FOUND", "Course not found")
			}
			return tc, nil, err
		}
	}
	if input.LessonID != nil {
		loaded, err := s.repo.GetLesson(ctx, *input.LessonID)
		if err != nil {
			return tc, nil, newError(KindNotFound, "LESSON_NOT_FOUND", "Lesson not found")
		}
		lesson = loaded
		if course == nil {
			course, _ = s.repo.GetCourseDetail(ctx, lesson.CourseID)
		}
		if course != nil && course.ID != lesson.CourseID {
			return tc, nil, ValidationError("lesson_id", "Lesson does not belong to the supplied course")
		}
	}
	if input.LabID != "" {
		var err error
		if id, parseErr := uuid.Parse(input.LabID); parseErr == nil {
			lab, err = s.repo.GetLab(ctx, id)
		} else {
			lab, err = s.repo.GetLabBySlug(ctx, input.LabID)
		}
		if err != nil {
			return tc, nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
		}
		if course == nil && lab.CourseID != nil {
			course, _ = s.repo.GetCourseDetail(ctx, *lab.CourseID)
		}
	}
	if course != nil {
		// Only enrolled learners can receive course-scoped context.
		if _, err := s.repo.GetEnrollment(ctx, userID, course.ID); err != nil {
			return tc, nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the course to use the course tutor"}
		}
		tc.Course = course.Title
		tc.CourseSlug = course.Slug
		if course.School != nil {
			tc.School = course.School.Name
		}
		progress, _ := s.repo.ListProgressByCourse(ctx, userID, course.ID)
		completed := map[uuid.UUID]bool{}
		for _, row := range progress {
			if row.ItemType == "lesson" && row.Status == models.AcademyProgressCompleted {
				completed[row.ItemID] = true
			}
		}
		lessons, _ := s.repo.ListLessonsByCourse(ctx, course.ID)
		if len(lessons) > 0 {
			done := 0
			for _, l := range lessons {
				if completed[l.ID] {
					done++
				} else if tc.NextLesson == "" {
					tc.NextLesson = l.Title
				}
			}
			tc.ProgressPercent = round1(float64(done) / float64(len(lessons)) * 100)
		}
		assessments, _ := s.repo.ListAssessmentsByCourse(ctx, course.ID)
		for _, assessment := range assessments {
			subs, _ := s.repo.ListAssessmentSubmissions(ctx, userID, &assessment.ID)
			if len(subs) > 0 {
				best := subs[0]
				for _, sub := range subs {
					if sub.Score > best.Score {
						best = sub
					}
				}
				tc.AssessmentResults = append(tc.AssessmentResults, fmt.Sprintf("%s: %.0f%% (%s)", assessment.Title, best.Score, passLabel(best.Passed)))
			}
		}
		if tc.ProgressPercent >= 70 {
			tc.SkillLevel = "advanced"
		}
	}
	if lesson != nil {
		tc.Lesson = lesson.Title
		tc.LessonSummary = lesson.Summary
		if lesson.ModuleID != uuid.Nil {
			if modules, err := s.repo.ListModules(ctx, lesson.CourseID); err == nil {
				for _, module := range modules {
					if module.ID == lesson.ModuleID {
						tc.Module = module.Title
					}
				}
			}
		}
	}
	if lab != nil {
		tc.Lab = lab.Title
		tc.LabInstructions = lab.Instructions
		for _, task := range lab.Tasks {
			tc.Tasks = append(tc.Tasks, academy.TutorTask{Title: task.Title, Instructions: task.Instructions, Hint: task.Hint})
		}
	}
	if input.SessionID != nil {
		session, err := s.repo.GetLabSessionForUser(ctx, *input.SessionID, userID)
		if err != nil {
			return tc, nil, &Error{Kind: KindForbidden, Code: "LAB_SESSION_FORBIDDEN", Message: "You can only inspect your own laboratory session"}
		}
		if lab == nil {
			lab, _ = s.repo.GetLab(ctx, session.LabDefinitionID)
			if lab != nil {
				if lab.CourseID != nil {
					if _, err := s.repo.GetEnrollment(ctx, userID, *lab.CourseID); err != nil {
						return tc, nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the related course to use this laboratory's tutor context"}
					}
				}
				tc.Lab = lab.Title
				tc.LabInstructions = lab.Instructions
				for _, task := range lab.Tasks {
					tc.Tasks = append(tc.Tasks, academy.TutorTask{Title: task.Title, Instructions: task.Instructions, Hint: task.Hint})
				}
			}
		}
		if session.Provider != "proxmox" {
			diagnostics = academy.Diagnostics(academy.UnmarshalState(session.State))
		} else {
			diagnostics = []academy.Diagnostic{{Category: "system", Severity: "info", Summary: "Live VM diagnostics are available from the lab terminal; the tutor only receives read-only summaries."}}
		}
		tc.Diagnostics = diagnostics
		if session.TaskResults != "" && session.TaskResults != "[]" {
			var results []academy.TaskResult
			if json.Unmarshal([]byte(session.TaskResults), &results) == nil {
				passed := map[string]bool{}
				for _, r := range results {
					passed[r.Slug] = r.Passed
				}
				for i := range tc.Tasks {
					if ok, exists := passed[taskSlugForTitle(results, tc.Tasks[i].Title)]; exists {
						tc.Tasks[i].Passed = ok
					}
				}
				tc.Diagnostics = append(tc.Diagnostics, academy.Diagnostic{Category: "grading", Severity: "info", Summary: fmt.Sprintf("Latest submission scored %.1f%%", session.Score)})
			}
		}
	}
	if tc.SkillLevel == "" {
		tc.SkillLevel = "intermediate"
	}
	return tc, diagnostics, nil
}

func taskSlugForTitle(results []academy.TaskResult, title string) string {
	for _, r := range results {
		if r.Title == title {
			return r.Slug
		}
	}
	return ""
}

func passLabel(passed bool) string {
	if passed {
		return "passed"
	}
	return "not passed"
}

func (s *AcademyTutorUsecase) generate(ctx context.Context, tc academy.TutorContext, mode, message, language string, history []TutorMessage) (string, string, bool) {
	fallbackAnswer := academy.FallbackTutorAnswer(tc, mode, message)
	if strings.TrimSpace(s.cfg.OpenRouterAPIKey) == "" {
		return fallbackAnswer, "nevatal-offline-tutor", true
	}
	model := s.cfg.OpenRouterModel
	if model == "" {
		model = "openai/gpt-4o-mini"
	}
	messages := []openRouterMessage{
		{Role: "system", Content: academy.TutorSystemPrompt()},
		{Role: "system", Content: languageInstruction(language)},
	}
	for _, item := range history {
		if item.Role != "user" && item.Role != "assistant" {
			continue
		}
		content := strings.TrimSpace(item.Content)
		if content == "" {
			continue
		}
		if len(content) > 4000 {
			content = content[:4000]
		}
		messages = append(messages, openRouterMessage{Role: item.Role, Content: content})
		if len(messages) >= 12 {
			break
		}
	}
	messages = append(messages, openRouterMessage{Role: "user", Content: academy.BuildTutorPrompt(tc, mode, message)})
	body, _ := json.Marshal(openRouterChatRequest{Model: model, Messages: messages, Temperature: 0.2, MaxTokens: 1800})
	baseURL := s.cfg.OpenRouterBaseURL
	if baseURL == "" {
		baseURL = "https://openrouter.ai/api/v1"
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, strings.TrimRight(baseURL, "/")+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return fallbackAnswer, "nevatal-offline-tutor", true
	}
	req.Header.Set("Authorization", "Bearer "+s.cfg.OpenRouterAPIKey)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("HTTP-Referer", s.cfg.AppBaseURL)
	req.Header.Set("X-Title", "Nevatal Infrastructure Academy Tutor")
	resp, err := s.httpClient.Do(req)
	if err != nil {
		log.Printf("academy tutor: openrouter request: %v", err)
		return fallbackAnswer, "nevatal-offline-tutor", true
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil || resp.StatusCode != http.StatusOK {
		log.Printf("academy tutor: openrouter HTTP %d", resp.StatusCode)
		return fallbackAnswer, "nevatal-offline-tutor", true
	}
	var parsed openRouterChatResponse
	if err := json.Unmarshal(raw, &parsed); err != nil || len(parsed.Choices) == 0 {
		return fallbackAnswer, "nevatal-offline-tutor", true
	}
	answer := strings.TrimSpace(parsed.Choices[0].Message.Content)
	if answer == "" {
		return fallbackAnswer, "nevatal-offline-tutor", true
	}
	return answer, model, false
}

// PreviewContext returns the authorized context summary without calling the model.
func (s *AcademyTutorUsecase) PreviewContext(ctx context.Context, userID uuid.UUID, input TutorChatInput) (*TutorContextSummary, error) {
	tc, diagnostics, err := s.buildContext(ctx, userID, input)
	if err != nil {
		return nil, err
	}
	summary := summarizeTutorContext(tc, diagnostics)
	return &summary, nil
}

// Hints returns progressive lab hints. It never executes anything.
func (s *AcademyTutorUsecase) Hints(ctx context.Context, userID uuid.UUID, labIDOrSlug string, sessionID *uuid.UUID) (map[string]any, error) {
	var lab *models.LabDefinition
	var err error
	if id, parseErr := uuid.Parse(labIDOrSlug); parseErr == nil {
		lab, err = s.repo.GetLab(ctx, id)
	} else {
		lab, err = s.repo.GetLabBySlug(ctx, labIDOrSlug)
	}
	if err != nil {
		return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
	}
	if lab.CourseID != nil {
		if _, err := s.repo.GetEnrollment(ctx, userID, *lab.CourseID); err != nil {
			return nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the related course to use laboratory hints"}
		}
	}
	var hints []string
	if err := json.Unmarshal([]byte(lab.Hints), &hints); err != nil || len(hints) == 0 {
		hints = []string{"Inspect the current state with read-only commands before changing anything.", "Apply the smallest reversible change, then verify it with the task's probe."}
	}
	tasks := make([]map[string]any, 0, len(lab.Tasks))
	passed := map[string]bool{}
	if sessionID != nil {
		if session, err := s.repo.GetLabSessionForUser(ctx, *sessionID, userID); err == nil && session.LabDefinitionID == lab.ID {
			var results []academy.TaskResult
			_ = json.Unmarshal([]byte(session.TaskResults), &results)
			for _, r := range results {
				passed[r.Slug] = r.Passed
			}
		}
	}
	for _, task := range lab.Tasks {
		tasks = append(tasks, map[string]any{
			"slug": task.Slug, "title": task.Title, "hint": task.Hint,
			"points": task.Points, "passed": passed[task.Slug],
		})
	}
	return map[string]any{"lab": lab.Slug, "title": lab.Title, "hints": hints, "tasks": tasks}, nil
}

// ClassifyCommand exposes the AI safety policy for any command.
func (s *AcademyTutorUsecase) ClassifyCommand(command string) map[string]string {
	risk, reason := academy.ClassifyCommand(command)
	return map[string]string{"command": command, "risk": risk, "reason": reason}
}
