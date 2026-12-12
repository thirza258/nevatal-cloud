package usecase

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/config"
	"github.com/nevatal/cloud/internal/labprovisioner"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/proxmox"
	"github.com/nevatal/cloud/internal/repository"
)

// AcademyLabsUsecase owns laboratory sessions, provisioning, terminal access,
// automated grading, per-user quotas and cleanup.
type AcademyLabsUsecase struct {
	repo       repository.AcademyRepository
	cfg        *config.Config
	audit      *AuditUsecase
	simulation *labprovisioner.Simulation
	proxmox    *labprovisioner.Proxmox
	secret     string

	instances repository.InstanceRepository
	nodes     repository.NodeRepository
	templates repository.TemplateRepository

	mu      sync.Mutex
	windows map[uuid.UUID][]time.Time
}

func NewAcademyLabsUsecase(repo repository.AcademyRepository, cfg *config.Config, audit *AuditUsecase, pve proxmox.ProxmoxClient) *AcademyLabsUsecase {
	uc := &AcademyLabsUsecase{
		repo:       repo,
		cfg:        cfg,
		audit:      audit,
		simulation: labprovisioner.NewSimulation(),
		secret:     cfg.JWTSecret,
		windows:    map[uuid.UUID][]time.Time{},
	}
	if cfg.AcademyUsesProxmox() && pve != nil {
		uc.proxmox = labprovisioner.NewProxmox(pve, cfg.AcademyNode, cfg.AcademyTemplateVMID, cfg.AcademyStorage)
	}
	return uc
}

// ---- Views ----

type LabTaskView struct {
	ID               uuid.UUID `json:"id"`
	Slug             string    `json:"slug"`
	Title            string    `json:"title"`
	Instructions     string    `json:"instructions"`
	VerificationType string    `json:"verification_type"`
	Points           int       `json:"points"`
	Position         int       `json:"position"`
	Hint             string    `json:"hint,omitempty"`
}

type LabView struct {
	ID                 uuid.UUID       `json:"id"`
	Slug               string          `json:"slug"`
	Title              string          `json:"title"`
	Summary            string          `json:"summary"`
	Description        string          `json:"description"`
	Difficulty         string          `json:"difficulty"`
	LabType            string          `json:"lab_type"`
	Environment        string          `json:"environment"`
	Provider           string          `json:"provider"`
	Mode               string          `json:"mode"`
	Template           string          `json:"template,omitempty"`
	CPU                int             `json:"cpu"`
	MemoryMB           int             `json:"memory_mb"`
	DiskGB             int             `json:"disk_gb"`
	DurationMinutes    int             `json:"duration_minutes"`
	IdleTimeoutMinutes int             `json:"idle_timeout_minutes"`
	Instructions       string          `json:"instructions"`
	NetworkPolicy      string          `json:"network_policy"`
	CourseID           *uuid.UUID      `json:"course_id,omitempty"`
	CourseSlug         string          `json:"course_slug,omitempty"`
	SchoolSlug         string          `json:"school_slug"`
	Tasks              []LabTaskView   `json:"tasks"`
	Hints              []string        `json:"hints"`
	TasksCount         int             `json:"tasks_count"`
	BestScore          float64         `json:"best_score"`
	Passed             bool            `json:"passed"`
	SessionsCount      int             `json:"sessions_count"`
	LatestSession      *LabSessionView `json:"latest_session,omitempty"`
	Quota              *LabQuotaView   `json:"quota,omitempty"`
}

type LabSessionView struct {
	ID                uuid.UUID                  `json:"id"`
	LabDefinitionID   uuid.UUID                  `json:"lab_definition_id"`
	LabSlug           string                     `json:"lab_slug,omitempty"`
	LabTitle          string                     `json:"lab_title,omitempty"`
	CourseID          *uuid.UUID                 `json:"course_id,omitempty"`
	Status            string                     `json:"status"`
	Provider          string                     `json:"provider"`
	Mode              string                     `json:"mode"`
	InstanceID        *uuid.UUID                 `json:"instance_id,omitempty"`
	ProvisioningSteps []academy.ProvisioningStep `json:"provisioning_steps"`
	StartedAt         time.Time                  `json:"started_at"`
	ReadyAt           *time.Time                 `json:"ready_at,omitempty"`
	ExpiresAt         time.Time                  `json:"expires_at"`
	IdleTimeoutAt     *time.Time                 `json:"idle_timeout_at,omitempty"`
	LastActivityAt    time.Time                  `json:"last_activity_at"`
	SubmittedAt       *time.Time                 `json:"submitted_at,omitempty"`
	StoppedAt         *time.Time                 `json:"stopped_at,omitempty"`
	GradedAt          *time.Time                 `json:"graded_at,omitempty"`
	ConvertedAt       *time.Time                 `json:"converted_at,omitempty"`
	Score             float64                    `json:"score"`
	Passed            bool                       `json:"passed"`
	TaskResults       []academy.TaskResult       `json:"task_results"`
	ErrorMessage      string                     `json:"error_message,omitempty"`
	RemainingSeconds  int64                      `json:"remaining_seconds"`
	TerminalAvailable bool                       `json:"terminal_available"`
	TerminalKind      string                     `json:"terminal_kind"`
	TerminalNote      string                     `json:"terminal_note"`
	Resources         []LabResourceView          `json:"resources"`
}

type LabResourceView struct {
	ID           uuid.UUID `json:"id"`
	ResourceType string    `json:"resource_type"`
	Name         string    `json:"name"`
	Status       string    `json:"status"`
	CPU          int       `json:"cpu"`
	MemoryMB     int       `json:"memory_mb"`
	DiskGB       int       `json:"disk_gb"`
}

type LabQuotaView struct {
	MaxConcurrentLabs int `json:"max_concurrent_labs"`
	MaxCPU            int `json:"max_cpu"`
	MaxMemoryMB       int `json:"max_memory_mb"`
	MaxDiskGB         int `json:"max_disk_gb"`
	MaxSessionHours   int `json:"max_session_hours"`
	ActiveSessions    int `json:"active_sessions"`
	UsedCPU           int `json:"used_cpu"`
	UsedMemoryMB      int `json:"used_memory_mb"`
	UsedDiskGB        int `json:"used_disk_gb"`
}

type LabSubmissionView struct {
	Submission models.LabSubmission `json:"submission"`
	Grade      academy.LabGrade     `json:"grade"`
	Session    LabSessionView       `json:"session"`
}

type TerminalInfoView struct {
	SessionID uuid.UUID `json:"session_id"`
	Path      string    `json:"path"`
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expires_at"`
	Provider  string    `json:"provider"`
	Kind      string    `json:"kind"`
	Note      string    `json:"note"`
}

type SubmitLabInput struct {
	Answers map[string]string `json:"answers"`
}

// SetCloudIntegration wires the shared Nevatal Cloud resource inventory so a
// persistent lab can be converted into a regular instance resource.
func (s *AcademyLabsUsecase) SetCloudIntegration(instances repository.InstanceRepository, nodes repository.NodeRepository, templates repository.TemplateRepository) {
	s.instances = instances
	s.nodes = nodes
	s.templates = templates
}

type CheckpointView struct {
	ID        uuid.UUID `json:"id"`
	SessionID uuid.UUID `json:"session_id"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
}

// ---- Lab catalog ----

func (s *AcademyLabsUsecase) ListLabs(ctx context.Context, userID uuid.UUID, filter repository.LabFilter, page, pageSize int) ([]LabView, int64, error) {
	return s.listLabs(ctx, userID, filter, page, pageSize, true)
}

// ListLabsAdmin includes unpublished laboratories for the course builder.
func (s *AcademyLabsUsecase) ListLabsAdmin(ctx context.Context, userID uuid.UUID, filter repository.LabFilter, page, pageSize int) ([]LabView, int64, error) {
	return s.listLabs(ctx, userID, filter, page, pageSize, false)
}

func (s *AcademyLabsUsecase) listLabs(ctx context.Context, userID uuid.UUID, filter repository.LabFilter, page, pageSize int, publishedOnly bool) ([]LabView, int64, error) {
	if page < 1 {
		page = 1
	}
	if pageSize <= 0 || pageSize > 100 {
		pageSize = 24
	}
	filter.PublishedOnly = publishedOnly
	filter.Limit = pageSize
	filter.Offset = (page - 1) * pageSize
	labs, total, err := s.repo.ListLabs(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	sessions, _ := s.repo.ListLabSessionsByUser(ctx, userID, 500)
	best := map[uuid.UUID]float64{}
	passed := map[uuid.UUID]bool{}
	counts := map[uuid.UUID]int{}
	latest := map[uuid.UUID]*models.LabSession{}
	for i := range sessions {
		session := sessions[i]
		counts[session.LabDefinitionID]++
		if session.Score > best[session.LabDefinitionID] {
			best[session.LabDefinitionID] = session.Score
		}
		if session.Passed {
			passed[session.LabDefinitionID] = true
		}
		if _, ok := latest[session.LabDefinitionID]; !ok {
			latest[session.LabDefinitionID] = &session
		}
	}
	out := make([]LabView, 0, len(labs))
	for _, lab := range labs {
		view := s.labView(lab, best[lab.ID], passed[lab.ID], counts[lab.ID], false)
		if session := latest[lab.ID]; session != nil {
			sv := s.sessionView(*session, &lab)
			view.LatestSession = &sv
		}
		out = append(out, view)
	}
	return out, total, nil
}

// GetLabAdmin returns a laboratory regardless of publication state.
func (s *AcademyLabsUsecase) GetLabAdmin(ctx context.Context, userID uuid.UUID, idOrSlug string, includeHints bool) (*LabView, error) {
	lab, err := s.findLabAny(ctx, idOrSlug)
	if err != nil {
		return nil, err
	}
	return s.labDetail(ctx, userID, lab, includeHints)
}

func (s *AcademyLabsUsecase) findLabAny(ctx context.Context, idOrSlug string) (*models.LabDefinition, error) {
	var lab *models.LabDefinition
	var err error
	if id, parseErr := uuid.Parse(idOrSlug); parseErr == nil {
		lab, err = s.repo.GetLab(ctx, id)
	} else {
		lab, err = s.repo.GetLabBySlug(ctx, idOrSlug)
	}
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
		}
		return nil, err
	}
	return lab, nil
}

func (s *AcademyLabsUsecase) GetLab(ctx context.Context, userID uuid.UUID, idOrSlug string, includeHints bool) (*LabView, error) {
	lab, err := s.findLab(ctx, idOrSlug, includeHints)
	if err != nil {
		return nil, err
	}
	return s.labDetail(ctx, userID, lab, includeHints)
}

func (s *AcademyLabsUsecase) labDetail(ctx context.Context, userID uuid.UUID, lab *models.LabDefinition, includeHints bool) (*LabView, error) {
	sessions, _ := s.repo.ListLabSessionsByUser(ctx, userID, 500)
	var best float64
	passed := false
	count := 0
	var latest *models.LabSession
	for i := range sessions {
		session := sessions[i]
		if session.LabDefinitionID != lab.ID {
			continue
		}
		count++
		if session.Score > best {
			best = session.Score
		}
		if session.Passed {
			passed = true
		}
		if latest == nil {
			latest = &session
		}
	}
	view := s.labView(*lab, best, passed, count, includeHints)
	if latest != nil {
		sv := s.sessionView(*latest, lab)
		view.LatestSession = &sv
	}
	quota, err := s.ensureQuota(ctx, userID)
	if err == nil {
		qv, _ := s.quotaView(ctx, userID, quota)
		view.Quota = qv
	}
	return &view, nil
}

func (s *AcademyLabsUsecase) findLab(ctx context.Context, idOrSlug string, includeTasks bool) (*models.LabDefinition, error) {
	var lab *models.LabDefinition
	var err error
	if id, parseErr := uuid.Parse(idOrSlug); parseErr == nil {
		lab, err = s.repo.GetLab(ctx, id)
	} else {
		lab, err = s.repo.GetLabBySlug(ctx, idOrSlug)
	}
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory not found")
		}
		return nil, err
	}
	if !lab.Published {
		return nil, newError(KindNotFound, "LAB_NOT_FOUND", "Laboratory is not published")
	}
	return lab, nil
}

func (s *AcademyLabsUsecase) labView(lab models.LabDefinition, best float64, passed bool, sessions int, includeHints bool) LabView {
	view := LabView{
		Tasks: []LabTaskView{}, Hints: []string{},
		ID: lab.ID, Slug: lab.Slug, Title: lab.Title, Summary: lab.Summary, Description: lab.Description,
		Difficulty: lab.Difficulty, LabType: lab.LabType, Environment: lab.Environment,
		Provider: lab.Provider, Mode: lab.Mode, Template: lab.Template,
		CPU: lab.CPU, MemoryMB: lab.MemoryMB, DiskGB: lab.DiskGB,
		DurationMinutes: lab.DurationMinutes, IdleTimeoutMinutes: lab.IdleTimeoutMinutes, Instructions: lab.Instructions,
		NetworkPolicy: lab.NetworkPolicy, CourseID: lab.CourseID, SchoolSlug: lab.SchoolSlug,
		TasksCount: len(lab.Tasks), BestScore: best, Passed: passed, SessionsCount: sessions,
	}
	if lab.Course != nil {
		view.CourseSlug = lab.Course.Slug
	}
	hints := []string{}
	_ = json.Unmarshal([]byte(lab.Hints), &hints)
	if hints != nil {
		view.Hints = hints
	}
	for _, task := range lab.Tasks {
		tv := LabTaskView{
			ID: task.ID, Slug: task.Slug, Title: task.Title, Instructions: task.Instructions,
			VerificationType: task.VerificationType, Points: task.Points, Position: task.Position,
		}
		if includeHints {
			tv.Hint = task.Hint
		}
		view.Tasks = append(view.Tasks, tv)
	}
	return view
}

// ---- Sessions ----

func (s *AcademyLabsUsecase) StartLab(ctx context.Context, userID uuid.UUID, idOrSlug, clientIP string) (*LabSessionView, error) {
	if !s.cfg.AcademyEnabled {
		return nil, newError(KindUnavailable, "ACADEMY_DISABLED", "The academy is disabled")
	}
	lab, err := s.findLab(ctx, idOrSlug, true)
	if err != nil {
		return nil, err
	}
	if lab.CourseID != nil {
		enrollment, err := s.repo.GetEnrollment(ctx, userID, *lab.CourseID)
		if err != nil || enrollment.Status == models.AcademyEnrollmentDropped {
			return nil, &Error{Kind: KindForbidden, Code: "ENROLLMENT_REQUIRED", Message: "Enroll in the related course before starting this lab"}
		}
	}
	// Idempotency: reuse an active session for the same lab.
	if active, err := s.repo.ListActiveLabSessions(ctx, userID); err == nil {
		for i := range active {
			if active[i].LabDefinitionID == lab.ID {
				if active[i].Status == models.AcademyLabSuspended {
					resumed, err := s.resumeSession(ctx, &active[i])
					if err == nil {
						return resumed, nil
					}
				}
				view := s.sessionView(active[i], lab)
				return &view, nil
			}
		}
	}
	quota, err := s.ensureQuota(ctx, userID)
	if err != nil {
		return nil, err
	}
	if err := s.checkQuota(ctx, userID, quota, lab); err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	duration := time.Duration(lab.DurationMinutes) * time.Minute
	if duration <= 0 {
		duration = 2 * time.Hour
	}
	maxDuration := time.Duration(quota.MaxSessionHours) * time.Hour
	if maxDuration > 0 && duration > maxDuration {
		duration = maxDuration
	}
	idleMinutes := lab.IdleTimeoutMinutes
	if idleMinutes <= 0 {
		idleMinutes = s.cfg.AcademyIdleMinutes
	}
	idleAt := now.Add(time.Duration(idleMinutes) * time.Minute)

	provider := s.provisionerFor(lab)
	session := &models.LabSession{
		UserID: userID, LabDefinitionID: lab.ID, CourseID: lab.CourseID,
		Status: models.AcademyLabProvisioning, Provider: provider.Name(), Mode: lab.Mode,
		State: "{}", ProvisioningState: "[]", StartedAt: now,
		ExpiresAt: now.Add(duration), IdleTimeoutAt: &idleAt, LastActivityAt: now,
	}
	if err := s.repo.CreateLabSession(ctx, session); err != nil {
		return nil, err
	}
	if session.Provider == "proxmox" && s.proxmox != nil {
		// Real VM provisioning is asynchronous: the API returns the
		// provisioning session immediately and the terminal page polls it.
		session.Lab = lab
		view := s.sessionView(*session, lab)
		go s.provisionAsync(session.ID, userID, *lab, clientIP)
		return &view, nil
	}
	provisionCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Minute)
	defer cancel()
	result, provErr := provider.Provision(provisionCtx, labprovisioner.ProvisionRequest{
		SessionID: session.ID, UserID: userID, Lab: *lab, Mode: lab.Mode,
	})
	if provErr != nil {
		s.markProvisionFailure(ctx, session, result, provErr, userID, clientIP)
		return nil, &Error{Kind: KindUnavailable, Code: "LAB_PROVISIONING_FAILED",
			Message: "The laboratory environment could not be provisioned", Details: map[string]any{"session_id": session.ID, "reason": provErr.Error()}}
	}
	if err := s.applyProvisionResult(ctx, session, result); err != nil {
		return nil, err
	}
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.start", "lab_session", &session.ID, "success", clientIP, map[string]any{"lab": lab.Slug, "provider": result.Provider})
	}
	session.Lab = lab
	view := s.sessionView(*session, lab)
	return &view, nil
}

func (s *AcademyLabsUsecase) provisionAsync(sessionID, userID uuid.UUID, lab models.LabDefinition, clientIP string) {
	ctx, cancel := context.WithTimeout(context.Background(), 6*time.Minute)
	defer cancel()
	session, err := s.repo.GetLabSession(ctx, sessionID)
	if err != nil {
		log.Printf("academy: async provisioning could not load session %s: %v", sessionID, err)
		return
	}
	result, err := s.provisionerFor(&lab).Provision(ctx, labprovisioner.ProvisionRequest{
		SessionID: session.ID, UserID: userID, Lab: lab, Mode: lab.Mode,
	})
	if err != nil {
		s.markProvisionFailure(ctx, session, result, err, userID, clientIP)
		return
	}
	if err := s.applyProvisionResult(ctx, session, result); err != nil {
		log.Printf("academy: async provisioning result for %s: %v", sessionID, err)
		return
	}
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.start", "lab_session", &session.ID, "success", clientIP, map[string]any{"lab": lab.Slug, "provider": result.Provider})
	}
}

func (s *AcademyLabsUsecase) markProvisionFailure(ctx context.Context, session *models.LabSession, result *labprovisioner.ProvisionResult, failure error, userID uuid.UUID, clientIP string) {
	session.Status = models.AcademyLabError
	session.ErrorMessage = failure.Error()
	if result != nil {
		session.ProvisioningState = mustJSON(result.Steps)
	}
	_ = s.repo.UpdateLabSession(ctx, session)
	_ = s.recordUsage(ctx, session, "provision_failed")
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.start", "lab_session", &session.ID, "failed", clientIP, map[string]any{"lab_session": session.ID.String(), "error": failure.Error()})
	}
}

func (s *AcademyLabsUsecase) applyProvisionResult(ctx context.Context, session *models.LabSession, result *labprovisioner.ProvisionResult) error {
	session.Status = models.AcademyLabReady
	session.Provider = result.Provider
	session.ErrorMessage = ""
	session.ProvisioningState = mustJSON(result.Steps)
	session.State = academy.MarshalState(result.State)
	readyAt := time.Now().UTC()
	session.ReadyAt = &readyAt
	session.LastActivityAt = readyAt
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return err
	}
	for _, spec := range result.Resources {
		metadata, _ := json.Marshal(spec.Metadata)
		resource := &models.LabResource{
			SessionID: session.ID, ResourceType: spec.Type, ProviderResourceID: spec.ProviderResourceID,
			Name: spec.Name, Status: "active", CPU: spec.CPU, MemoryMB: spec.MemoryMB,
			DiskGB: spec.DiskGB, Metadata: string(metadata),
		}
		if err := s.repo.CreateLabResource(ctx, resource); err != nil {
			log.Printf("academy: record lab resource: %v", err)
		}
	}
	_ = s.recordUsage(ctx, session, "provisioned")
	return nil
}

func (s *AcademyLabsUsecase) provisionerFor(lab *models.LabDefinition) labprovisioner.Provisioner {
	if lab.Provider == "proxmox" && s.proxmox != nil {
		return s.proxmox
	}
	return s.simulation
}

func (s *AcademyLabsUsecase) GetSession(ctx context.Context, userID, sessionID uuid.UUID, isAdmin bool) (*LabSessionView, error) {
	var session *models.LabSession
	var err error
	if isAdmin {
		session, err = s.repo.GetLabSession(ctx, sessionID)
	} else {
		session, err = s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	}
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
		}
		return nil, err
	}
	view := s.sessionView(*session, session.Lab)
	return &view, nil
}

func (s *AcademyLabsUsecase) ListSessions(ctx context.Context, userID uuid.UUID, limit int) ([]LabSessionView, error) {
	sessions, err := s.repo.ListLabSessionsByUser(ctx, userID, limit)
	if err != nil {
		return nil, err
	}
	out := make([]LabSessionView, 0, len(sessions))
	for i := range sessions {
		out = append(out, s.sessionView(sessions[i], sessions[i].Lab))
	}
	return out, nil
}

func (s *AcademyLabsUsecase) sessionView(session models.LabSession, lab *models.LabDefinition) LabSessionView {
	view := LabSessionView{
		ProvisioningSteps: []academy.ProvisioningStep{}, TaskResults: []academy.TaskResult{}, Resources: []LabResourceView{},
		ID: session.ID, LabDefinitionID: session.LabDefinitionID, CourseID: session.CourseID,
		Status: session.Status, Provider: session.Provider, Mode: session.Mode,
		InstanceID: session.InstanceID, StartedAt: session.StartedAt, ReadyAt: session.ReadyAt,
		ExpiresAt: session.ExpiresAt, IdleTimeoutAt: session.IdleTimeoutAt,
		LastActivityAt: session.LastActivityAt, SubmittedAt: session.SubmittedAt,
		StoppedAt: session.StoppedAt, GradedAt: session.GradedAt, ConvertedAt: session.ConvertedAt,
		Score: session.Score, Passed: session.Passed, ErrorMessage: session.ErrorMessage,
	}
	if lab != nil {
		view.LabSlug = lab.Slug
		view.LabTitle = lab.Title
	}
	_ = json.Unmarshal([]byte(session.ProvisioningState), &view.ProvisioningSteps)
	_ = json.Unmarshal([]byte(session.TaskResults), &view.TaskResults)
	if view.ProvisioningSteps == nil {
		view.ProvisioningSteps = []academy.ProvisioningStep{}
	}
	if view.TaskResults == nil {
		view.TaskResults = []academy.TaskResult{}
	}
	remaining := int64(time.Until(session.ExpiresAt).Seconds())
	if remaining < 0 {
		remaining = 0
	}
	view.RemainingSeconds = remaining
	view.TerminalAvailable = terminalStatus(session.Status) && remaining > 0
	switch session.Provider {
	case "proxmox":
		view.TerminalKind = "guest_agent"
		view.TerminalNote = "Commands run only inside your lab VM through the QEMU guest agent. The hypervisor and production cluster are never exposed."
	default:
		view.TerminalKind = "simulation"
		view.TerminalNote = "Isolated academy simulation: commands mutate only this session's private state. No host, hypervisor or tenant network is reachable."
	}
	resources, _ := s.repo.ListLabResources(context.Background(), session.ID)
	for _, r := range resources {
		view.Resources = append(view.Resources, LabResourceView{
			ID: r.ID, ResourceType: r.ResourceType, Name: r.Name, Status: r.Status,
			CPU: r.CPU, MemoryMB: r.MemoryMB, DiskGB: r.DiskGB,
		})
	}
	return view
}

func terminalStatus(status string) bool {
	switch status {
	case models.AcademyLabReady, models.AcademyLabRunning, models.AcademyLabSuspended, models.AcademyLabPassed:
		return true
	}
	return false
}

func (s *AcademyLabsUsecase) SubmitLab(ctx context.Context, userID, sessionID uuid.UUID, input SubmitLabInput) (*LabSubmissionView, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
		}
		return nil, err
	}
	if !terminalStatus(session.Status) {
		return nil, &Error{Kind: KindConflict, Code: "LAB_SESSION_INACTIVE", Message: "This lab session is not ready for submission"}
	}
	lab := session.Lab
	if lab == nil {
		lab, err = s.repo.GetLab(ctx, session.LabDefinitionID)
		if err != nil {
			return nil, err
		}
	}
	grade, err := s.gradeSession(ctx, session, input.Answers)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	resultsJSON := mustJSON(grade.Results)
	submission := &models.LabSubmission{
		SessionID: session.ID, UserID: userID, LabDefinitionID: lab.ID,
		SubmittedState: session.State, TaskResults: resultsJSON,
		Score: grade.Score, Passed: grade.Passed, Feedback: grade.Feedback,
		SubmittedAt: now, GradedAt: &now,
	}
	if err := s.repo.CreateLabSubmission(ctx, submission); err != nil {
		return nil, err
	}
	labAssessment := &models.LabAssessment{
		LabDefinitionID: lab.ID, SessionID: &session.ID, UserID: userID,
		Rubric: lab.GradingRules, Score: grade.Score, Passed: grade.Passed,
		Grader: "automated", Details: resultsJSON, CreatedAt: now,
	}
	if err := s.repo.CreateLabAssessment(ctx, labAssessment); err != nil {
		log.Printf("academy: record lab assessment: %v", err)
	}
	session.Score = grade.Score
	session.Passed = grade.Passed
	session.TaskResults = resultsJSON
	session.SubmittedAt = &now
	session.GradedAt = &now
	session.LastActivityAt = now
	if grade.Passed {
		session.Status = models.AcademyLabPassed
	} else {
		session.Status = models.AcademyLabReady
	}
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	// Persist progress.
	status := models.AcademyProgressInProgress
	var completedAt *time.Time
	if grade.Passed {
		status = models.AcademyProgressCompleted
		completedAt = &now
	}
	progress := &models.LearningProgress{
		UserID: userID, CourseID: courseIDValue(session.CourseID), LabDefinitionID: &lab.ID,
		ItemType: "lab", ItemID: lab.ID, Status: status, Score: grade.Score,
		Attempts: 1, TimeSpentSeconds: int(now.Sub(session.StartedAt).Seconds()), CompletedAt: completedAt,
	}
	if existing, err := s.repo.GetProgress(ctx, userID, "lab", lab.ID); err == nil {
		progress.Attempts = existing.Attempts + 1
		if existing.Score > grade.Score {
			progress.Score = existing.Score
		}
		if existing.Status == models.AcademyProgressCompleted {
			progress.Status = models.AcademyProgressCompleted
			progress.CompletedAt = existing.CompletedAt
		}
		progress.TimeSpentSeconds += existing.TimeSpentSeconds
	}
	if session.CourseID != nil {
		if err := s.repo.UpsertProgress(ctx, progress); err != nil {
			log.Printf("academy: record lab progress: %v", err)
		}
	} else {
		_ = progress
	}
	_ = s.recordUsage(ctx, session, "graded")
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.submit", "lab_session", &session.ID, "success", "", map[string]any{"lab": lab.Slug, "score": grade.Score, "passed": grade.Passed})
	}
	view := s.sessionView(*session, lab)
	return &LabSubmissionView{Submission: *submission, Grade: grade, Session: view}, nil
}

func (s *AcademyLabsUsecase) gradeSession(ctx context.Context, session *models.LabSession, answers map[string]string) (academy.LabGrade, error) {
	lab := session.Lab
	if lab == nil {
		var err error
		lab, err = s.repo.GetLab(ctx, session.LabDefinitionID)
		if err != nil {
			return academy.LabGrade{}, err
		}
	}
	var state academy.SimState
	if session.Provider == "proxmox" && s.proxmox != nil {
		resources, _ := s.repo.ListLabResources(ctx, session.ID)
		state = s.remoteState(ctx, *session, resources, lab.Tasks)
	} else {
		state = academy.UnmarshalState(session.State)
	}
	tasks := lab.Tasks
	if len(tasks) == 0 {
		full, err := s.repo.GetLab(ctx, lab.ID)
		if err == nil {
			tasks = full.Tasks
		}
	}
	passScore := 70.0
	rules := academy.ParseJSONMap(lab.GradingRules)
	if raw, ok := rules["pass_score"].(float64); ok && raw > 0 {
		passScore = raw
	}
	return academy.GradeLab(tasks, state, answers, passScore), nil
}

// remoteState builds the state document required by the grading rules by
// running read-only probes inside the lab VM. It never exposes host data.
func (s *AcademyLabsUsecase) remoteState(ctx context.Context, session models.LabSession, resources []models.LabResource, tasks []models.LabTask) academy.SimState {
	state := academy.NewSimState("")
	probeCtx, cancel := context.WithTimeout(ctx, 45*time.Second)
	defer cancel()
	probe := func(command string) string {
		out, err := s.proxmox.Probe(probeCtx, session, resources, command)
		if err != nil {
			return ""
		}
		return out
	}
	for _, task := range tasks {
		expected := academy.ParseTaskExpected(task.Expected)
		kind, _ := expected["type"].(string)
		switch kind {
		case "file", "file_mode":
			path, _ := expected["path"].(string)
			if path != "" {
				state.Files[path] = academy.SimFile{Content: probe("cat " + shellQuote(path) + " 2>/dev/null"), Mode: "0644", Owner: "root:root"}
				if kind == "file_mode" {
					mode := strings.TrimSpace(probe("stat -c %a " + shellQuote(path) + " 2>/dev/null"))
					file := state.Files[path]
					file.Mode = mode
					state.Files[path] = file
				}
			}
		case "file_absent":
			path, _ := expected["path"].(string)
			if strings.TrimSpace(probe("test -e "+shellQuote(path)+" && echo present || echo absent")) == "absent" {
				delete(state.Files, path)
			} else {
				state.Files[path] = academy.SimFile{}
			}
		case "service":
			name, _ := expected["name"].(string)
			active := strings.TrimSpace(probe("systemctl is-active "+shellQuote(name)+" 2>/dev/null")) == "active"
			enabled := strings.TrimSpace(probe("systemctl is-enabled "+shellQuote(name)+" 2>/dev/null")) == "enabled"
			state.Services[name] = academy.SimService{Active: active, Enabled: enabled}
		case "user":
			name, _ := expected["name"].(string)
			groups := strings.Fields(probe("id -nG " + shellQuote(name) + " 2>/dev/null"))
			if len(groups) > 0 {
				state.Users[name] = academy.SimUser{Groups: groups}
			}
		case "package":
			name, _ := expected["name"].(string)
			if strings.Contains(probe("dpkg -s "+shellQuote(name)+" 2>/dev/null"), "Status: install ok installed") {
				state.Packages[name] = true
			}
		case "firewall":
			port, _ := expected["port"].(string)
			status := strings.ToLower(probe("ufw status 2>/dev/null"))
			for _, line := range strings.Split(status, "\n") {
				if strings.Contains(line, port) && strings.Contains(line, "allow") {
					state.Firewall = append(state.Firewall, academy.SimFirewallRule{Port: port, Action: "allow"})
				}
			}
		case "sysctl":
			key, _ := expected["key"].(string)
			state.Sysctl[key] = strings.TrimSpace(probe("sysctl -n " + shellQuote(key) + " 2>/dev/null"))
		case "docker_container":
			name, _ := expected["name"].(string)
			running := strings.TrimSpace(probe("docker inspect -f '{{.State.Running}}' "+shellQuote(name)+" 2>/dev/null")) == "true"
			state.Containers[name] = academy.SimContainer{Running: running}
		case "docker_network":
			name, _ := expected["name"].(string)
			if strings.TrimSpace(probe("docker network ls --filter name=^"+name+"$ -q 2>/dev/null")) != "" {
				state.Networks[name] = true
			}
		case "kube_pod":
			name, _ := expected["name"].(string)
			ns, _ := expected["namespace"].(string)
			if ns == "" {
				ns = "default"
			}
			phase := strings.TrimSpace(probe("kubectl get pod " + shellQuote(name) + " -n " + shellQuote(ns) + " -o jsonpath='{.status.phase}' 2>/dev/null"))
			if phase != "" {
				state.KubePods[ns+"/"+name] = academy.SimKubePod{Name: name, Namespace: ns, Phase: phase}
			}
		case "kube_deployment":
			name, _ := expected["name"].(string)
			ns, _ := expected["namespace"].(string)
			if ns == "" {
				ns = "default"
			}
			replicas := strings.TrimSpace(probe("kubectl get deployment " + shellQuote(name) + " -n " + shellQuote(ns) + " -o jsonpath='{.spec.replicas}' 2>/dev/null"))
			if replicas != "" {
				var n int
				fmt.Sscanf(replicas, "%d", &n)
				state.KubeDeployments[ns+"/"+name] = academy.SimKubeDeployment{Name: name, Namespace: ns, Replicas: n, Ready: n}
			}
		case "zfs_pool":
			name, _ := expected["name"].(string)
			status := strings.TrimSpace(probe("zpool list -H -o health " + shellQuote(name) + " 2>/dev/null"))
			if status != "" {
				state.ZFSPools[name] = academy.SimZFSPool{Name: name, Status: status}
			}
		case "zfs_dataset":
			name, _ := expected["name"].(string)
			if strings.TrimSpace(probe("zfs list -H -o name "+shellQuote(name)+" 2>/dev/null")) != "" {
				state.ZFSDatasets[name] = academy.SimZFSDataset{Name: name}
			}
		case "namespace":
			name, _ := expected["name"].(string)
			if strings.TrimSpace(probe("ip netns list 2>/dev/null | grep -w "+shellQuote(name))) != "" {
				state.Automation["netns:"+name] = "true"
			}
		}
	}
	return state
}

func shellQuote(s string) string {
	return "'" + strings.ReplaceAll(s, "'", "'\\''") + "'"
}

func (s *AcademyLabsUsecase) ResetLab(ctx context.Context, userID, sessionID uuid.UUID, clientIP string) (*LabSessionView, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
		}
		return nil, err
	}
	if !terminalStatus(session.Status) {
		return nil, &Error{Kind: KindConflict, Code: "LAB_SESSION_INACTIVE", Message: "This lab session cannot be reset in its current state"}
	}
	lab := session.Lab
	if lab == nil {
		lab, err = s.repo.GetLab(ctx, session.LabDefinitionID)
		if err != nil {
			return nil, err
		}
	}
	resources, _ := s.repo.ListLabResources(ctx, session.ID)
	provider := s.provisionerFor(lab)
	result, err := provider.Reset(ctx, *session, resources, labprovisioner.ProvisionRequest{
		SessionID: session.ID, UserID: userID, Lab: *lab, Mode: lab.Mode,
	})
	if err != nil {
		return nil, &Error{Kind: KindUnavailable, Code: "LAB_RESET_FAILED", Message: "The laboratory could not be reset", Details: map[string]any{"reason": err.Error()}}
	}
	now := time.Now().UTC()
	session.Status = models.AcademyLabReady
	session.State = academy.MarshalState(result.State)
	session.ProvisioningState = mustJSON(result.Steps)
	session.Score = 0
	session.Passed = false
	session.TaskResults = "[]"
	session.ErrorMessage = ""
	session.SubmittedAt = nil
	session.GradedAt = nil
	session.StoppedAt = nil
	session.LastActivityAt = now
	session.ReadyAt = &now
	idle := time.Duration(lab.IdleTimeoutMinutes) * time.Minute
	if idle <= 0 {
		idle = time.Duration(s.cfg.AcademyIdleMinutes) * time.Minute
	}
	idleAt := now.Add(idle)
	session.IdleTimeoutAt = &idleAt
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	_ = s.recordUsage(ctx, session, "reset")
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.reset", "lab_session", &session.ID, "success", clientIP, map[string]any{"lab": lab.Slug})
	}
	view := s.sessionView(*session, lab)
	return &view, nil
}

func (s *AcademyLabsUsecase) StopLab(ctx context.Context, userID, sessionID uuid.UUID, clientIP string) (*LabSessionView, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
		}
		return nil, err
	}
	if session.Status == models.AcademyLabStopped || session.Status == models.AcademyLabExpired {
		view := s.sessionView(*session, session.Lab)
		return &view, nil
	}
	if session.Status == models.AcademyLabProvisioning {
		return nil, &Error{Kind: KindConflict, Code: "LAB_PROVISIONING", Message: "The environment is still provisioning; wait a moment before terminating it"}
	}
	lab := session.Lab
	if lab == nil {
		lab, err = s.repo.GetLab(ctx, session.LabDefinitionID)
		if err != nil {
			return nil, err
		}
	}
	resources, _ := s.repo.ListLabResources(ctx, session.ID)
	destroyed := lab.Mode == models.AcademyModeDisposable
	if destroyed {
		_ = s.provisionerFor(lab).Destroy(ctx, *session, resources)
	} else {
		_ = s.provisionerFor(lab).Stop(ctx, *session, resources)
	}
	for _, r := range resources {
		if destroyed {
			r.Status = "destroyed"
		} else {
			r.Status = "stopped"
		}
		_ = s.repo.UpdateLabResource(ctx, &r)
	}
	now := time.Now().UTC()
	session.Status = models.AcademyLabStopped
	session.StoppedAt = &now
	session.LastActivityAt = now
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	_ = s.recordUsage(ctx, session, "stopped")
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.stop", "lab_session", &session.ID, "success", clientIP, map[string]any{"lab": lab.Slug})
	}
	view := s.sessionView(*session, lab)
	return &view, nil
}

func (s *AcademyLabsUsecase) resumeSession(ctx context.Context, session *models.LabSession) (*LabSessionView, error) {
	lab := session.Lab
	if lab == nil {
		var err error
		lab, err = s.repo.GetLab(ctx, session.LabDefinitionID)
		if err != nil {
			return nil, err
		}
	}
	now := time.Now().UTC()
	if session.Provider != "proxmox" {
		// A suspended simulation keeps its state; resuming only reopens the
		// terminal and resets the idle timer.
		session.Status = models.AcademyLabReady
		session.LastActivityAt = now
		idleAt := now.Add(time.Duration(maxInt(lab.IdleTimeoutMinutes, s.cfg.AcademyIdleMinutes)) * time.Minute)
		session.IdleTimeoutAt = &idleAt
		if err := s.repo.UpdateLabSession(ctx, session); err != nil {
			return nil, err
		}
		view := s.sessionView(*session, lab)
		return &view, nil
	}
	resources, _ := s.repo.ListLabResources(ctx, session.ID)
	result, err := s.provisionerFor(lab).Reset(ctx, *session, resources, labprovisioner.ProvisionRequest{
		SessionID: session.ID, UserID: session.UserID, Lab: *lab, Mode: lab.Mode,
	})
	if err != nil {
		return nil, err
	}
	session.Status = models.AcademyLabReady
	session.State = academy.MarshalState(result.State)
	session.LastActivityAt = now
	idleAt := now.Add(time.Duration(maxInt(lab.IdleTimeoutMinutes, s.cfg.AcademyIdleMinutes)) * time.Minute)
	session.IdleTimeoutAt = &idleAt
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	_ = s.recordUsage(ctx, session, "resumed")
	view := s.sessionView(*session, lab)
	return &view, nil
}

// ---- Terminal ----

func (s *AcademyLabsUsecase) TerminalInfo(ctx context.Context, userID, sessionID uuid.UUID) (*TerminalInfoView, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
		}
		return nil, err
	}
	if time.Now().UTC().After(session.ExpiresAt) {
		return nil, &Error{Kind: KindConflict, Code: "LAB_SESSION_EXPIRED", Message: "The laboratory session has expired"}
	}
	if session.Status == models.AcademyLabSuspended {
		if _, err := s.resumeSession(ctx, session); err != nil {
			return nil, &Error{Kind: KindUnavailable, Code: "LAB_RESUME_FAILED", Message: "The laboratory could not be resumed"}
		}
	}
	if !terminalStatus(session.Status) {
		return nil, &Error{Kind: KindConflict, Code: "TERMINAL_UNAVAILABLE", Message: "The terminal is not available in this session state"}
	}
	ttl := s.cfg.AcademyTerminalTTL
	if ttl <= 0 {
		ttl = 10 * time.Minute
	}
	if untilExpiry := time.Until(session.ExpiresAt); untilExpiry < ttl {
		ttl = untilExpiry
	}
	token, expires := academy.IssueTerminalToken(s.secret, session.ID.String(), userID.String(), ttl)
	session.TerminalTokenHash = academy.HashTerminalToken(s.secret, token)
	session.TerminalAccessExpiresAt = &expires
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	kind, note := "simulation", "Isolated academy simulation: commands mutate only this session's private state."
	if session.Provider == "proxmox" {
		kind, note = "guest_agent", "Commands run only inside your lab VM through the QEMU guest agent."
	}
	return &TerminalInfoView{
		SessionID: session.ID,
		Path:      fmt.Sprintf("/api/v1/academy/labs/sessions/%s/terminal/ws?token=%s", session.ID, token),
		Token:     token, ExpiresAt: expires, Provider: session.Provider, Kind: kind, Note: note,
	}, nil
}

// AuthorizeTerminal validates a one-time terminal token against the session
// and user. The WebSocket handler calls this before accepting a connection.
func (s *AcademyLabsUsecase) AuthorizeTerminal(ctx context.Context, sessionID, userID uuid.UUID, token string) (*models.LabSession, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Terminal access denied for this session")
	}
	if session.TerminalTokenHash == "" || session.TerminalAccessExpiresAt == nil || time.Now().UTC().After(*session.TerminalAccessExpiresAt) {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Terminal token is missing or expired")
	}
	if subtle.ConstantTimeCompare([]byte(academy.HashTerminalToken(s.secret, token)), []byte(session.TerminalTokenHash)) != 1 {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Terminal token is invalid")
	}
	if err := academy.VerifyTerminalTokenFor(s.secret, token, sessionID.String(), userID.String()); err != nil {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", err.Error())
	}
	if !terminalStatus(session.Status) || time.Now().UTC().After(session.ExpiresAt) {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Session is not terminal-ready")
	}
	return session, nil
}

// AuthorizeTerminalByToken authenticates a WebSocket connection from the
// session-scoped terminal token alone. The browser WebSocket API cannot set an
// Authorization header, so the token is the bearer credential; it is bound to
// the session, user and expiry and compared against a stored HMAC digest.
func (s *AcademyLabsUsecase) AuthorizeTerminalByToken(ctx context.Context, sessionID uuid.UUID, token string) (*models.LabSession, error) {
	session, err := s.repo.GetLabSession(ctx, sessionID)
	if err != nil {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Terminal access denied")
	}
	if session.TerminalTokenHash == "" || session.TerminalAccessExpiresAt == nil || time.Now().UTC().After(*session.TerminalAccessExpiresAt) {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Terminal token is missing or expired")
	}
	if subtle.ConstantTimeCompare([]byte(academy.HashTerminalToken(s.secret, token)), []byte(session.TerminalTokenHash)) != 1 {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Terminal token is invalid")
	}
	if err := academy.VerifyTerminalTokenFor(s.secret, token, sessionID.String(), session.UserID.String()); err != nil {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", err.Error())
	}
	if !terminalStatus(session.Status) || time.Now().UTC().After(session.ExpiresAt) {
		return nil, newError(KindForbidden, "TERMINAL_FORBIDDEN", "Session is not terminal-ready")
	}
	return session, nil
}

// Terminal executes one line in an authorized lab terminal.
func (s *AcademyLabsUsecase) Terminal(ctx context.Context, userID, sessionID uuid.UUID, line string) (string, error) {
	if len(line) > s.cfg.AcademyMaxTerminalLine {
		return "", &Error{Kind: KindInvalid, Code: "TERMINAL_LINE_TOO_LONG", Message: "Command exceeds the terminal line limit"}
	}
	line = strings.ReplaceAll(line, "\x00", "")
	if !s.allowCommand(sessionID) {
		return "", &Error{Kind: KindTooManyRequests, Code: "TERMINAL_RATE_LIMITED", Message: "Too many commands; wait a moment and retry"}
	}
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return "", newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	if !terminalStatus(session.Status) || time.Now().UTC().After(session.ExpiresAt) {
		return "", &Error{Kind: KindConflict, Code: "TERMINAL_CLOSED", Message: "The laboratory terminal is closed"}
	}
	lab := session.Lab
	if lab == nil {
		lab, err = s.repo.GetLab(ctx, session.LabDefinitionID)
		if err != nil {
			return "", err
		}
	}
	resources, _ := s.repo.ListLabResources(ctx, session.ID)
	output, state, err := s.provisionerFor(lab).Execute(ctx, *session, resources, line)
	if err != nil {
		return "", &Error{Kind: KindUnavailable, Code: "TERMINAL_EXEC_FAILED", Message: err.Error()}
	}
	now := time.Now().UTC()
	session.State = state
	session.LastActivityAt = now
	idle := time.Duration(lab.IdleTimeoutMinutes) * time.Minute
	if idle <= 0 {
		idle = time.Duration(s.cfg.AcademyIdleMinutes) * time.Minute
	}
	idleAt := now.Add(idle)
	session.IdleTimeoutAt = &idleAt
	if session.Status == models.AcademyLabReady {
		session.Status = models.AcademyLabRunning
	}
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		log.Printf("academy: persist terminal state: %v", err)
	}
	return output, nil
}

func (s *AcademyLabsUsecase) allowCommand(sessionID uuid.UUID) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now()
	window := s.windows[sessionID]
	cutoff := now.Add(-10 * time.Second)
	kept := window[:0]
	for _, t := range window {
		if t.After(cutoff) {
			kept = append(kept, t)
		}
	}
	if len(kept) >= 40 {
		s.windows[sessionID] = kept
		return false
	}
	s.windows[sessionID] = append(kept, now)
	return true
}

// Diagnostics returns read-only observations from the learner's own session.
func (s *AcademyLabsUsecase) Diagnostics(ctx context.Context, userID, sessionID uuid.UUID) ([]academy.Diagnostic, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	if session.Provider == "proxmox" && s.proxmox != nil {
		resources, _ := s.repo.ListLabResources(ctx, sessionID)
		var out []academy.Diagnostic
		if failed, err := s.proxmox.Probe(ctx, *session, resources, "systemctl --failed --no-legend --no-pager 2>/dev/null"); err == nil && strings.TrimSpace(failed) != "" {
			out = append(out, academy.Diagnostic{Category: "service", Severity: "warning", Summary: "Failed systemd units", Detail: failed})
		}
		if disk, err := s.proxmox.Probe(ctx, *session, resources, "df -h --output=source,size,pcent,target 2>/dev/null"); err == nil {
			out = append(out, academy.Diagnostic{Category: "storage", Severity: "info", Summary: "Filesystem usage", Detail: disk})
		}
		if len(out) == 0 {
			out = append(out, academy.Diagnostic{Category: "system", Severity: "info", Summary: "No failed units reported by the lab VM."})
		}
		return out, nil
	}
	return academy.Diagnostics(academy.UnmarshalState(session.State)), nil
}

// ---- Quotas ----

func (s *AcademyLabsUsecase) ensureQuota(ctx context.Context, userID uuid.UUID) (*models.AcademyLabQuota, error) {
	quota, err := s.repo.GetLabQuota(ctx, userID)
	if err == nil {
		return quota, nil
	}
	if !errors.Is(err, repository.ErrNotFound) {
		return nil, err
	}
	quota = &models.AcademyLabQuota{
		UserID:            userID,
		MaxConcurrentLabs: s.cfg.AcademyMaxConcurrentLabs,
		MaxCPU:            s.cfg.AcademyMaxCPU,
		MaxMemoryMB:       s.cfg.AcademyMaxMemoryMB,
		MaxDiskGB:         s.cfg.AcademyMaxDiskGB,
		MaxSessionHours:   s.cfg.AcademySessionHours,
		MaxStorageGB:      s.cfg.AcademyMaxDiskGB,
	}
	if err := s.repo.UpsertLabQuota(ctx, quota); err != nil {
		return nil, err
	}
	return quota, nil
}

func (s *AcademyLabsUsecase) checkQuota(ctx context.Context, userID uuid.UUID, quota *models.AcademyLabQuota, lab *models.LabDefinition) error {
	active, err := s.repo.ListActiveLabSessions(ctx, userID)
	if err != nil {
		return err
	}
	if quota.MaxConcurrentLabs > 0 && len(active) >= quota.MaxConcurrentLabs {
		return &Error{Kind: KindTooManyRequests, Code: "LAB_QUOTA_EXCEEDED",
			Message: fmt.Sprintf("You already have %d active lab(s); stop one or wait for it to expire", len(active)),
			Details: map[string]any{"max_concurrent_labs": quota.MaxConcurrentLabs}}
	}
	cpu, memory, disk, err := s.repo.SumActiveUsage(ctx, userID)
	if err != nil {
		return err
	}
	if quota.MaxCPU > 0 && cpu+lab.CPU > quota.MaxCPU {
		return &Error{Kind: KindTooManyRequests, Code: "LAB_CPU_QUOTA_EXCEEDED", Message: "Starting this lab would exceed your CPU quota"}
	}
	if quota.MaxMemoryMB > 0 && memory+lab.MemoryMB > quota.MaxMemoryMB {
		return &Error{Kind: KindTooManyRequests, Code: "LAB_MEMORY_QUOTA_EXCEEDED", Message: "Starting this lab would exceed your memory quota"}
	}
	if quota.MaxDiskGB > 0 && disk+lab.DiskGB > quota.MaxDiskGB {
		return &Error{Kind: KindTooManyRequests, Code: "LAB_DISK_QUOTA_EXCEEDED", Message: "Starting this lab would exceed your disk quota"}
	}
	return nil
}

func (s *AcademyLabsUsecase) Quota(ctx context.Context, userID uuid.UUID) (*LabQuotaView, error) {
	quota, err := s.ensureQuota(ctx, userID)
	if err != nil {
		return nil, err
	}
	return s.quotaView(ctx, userID, quota)
}

func (s *AcademyLabsUsecase) quotaView(ctx context.Context, userID uuid.UUID, quota *models.AcademyLabQuota) (*LabQuotaView, error) {
	active, _ := s.repo.ListActiveLabSessions(ctx, userID)
	cpu, memory, disk, _ := s.repo.SumActiveUsage(ctx, userID)
	return &LabQuotaView{
		MaxConcurrentLabs: quota.MaxConcurrentLabs, MaxCPU: quota.MaxCPU,
		MaxMemoryMB: quota.MaxMemoryMB, MaxDiskGB: quota.MaxDiskGB,
		MaxSessionHours: quota.MaxSessionHours, ActiveSessions: len(active),
		UsedCPU: cpu, UsedMemoryMB: memory, UsedDiskGB: disk,
	}, nil
}

func (s *AcademyLabsUsecase) UsageHistory(ctx context.Context, userID uuid.UUID, limit int) ([]models.AcademyLabUsage, error) {
	usage, err := s.repo.ListUsageByUser(ctx, userID, limit)
	if usage == nil {
		usage = []models.AcademyLabUsage{}
	}
	return usage, err
}

func (s *AcademyLabsUsecase) recordUsage(ctx context.Context, session *models.LabSession, event string) error {
	labID := session.LabDefinitionID
	duration := 0
	if !session.StartedAt.IsZero() {
		duration = int(time.Since(session.StartedAt).Seconds())
	}
	usage := &models.AcademyLabUsage{
		UserID: session.UserID, SessionID: &session.ID, LabDefinitionID: &labID,
		CourseID: session.CourseID, Event: event,
		CPU: 0, MemoryMB: 0, DiskGB: 0,
		DurationSeconds: duration,
	}
	if resources, err := s.repo.ListLabResources(ctx, session.ID); err == nil {
		for _, r := range resources {
			usage.CPU += r.CPU
			usage.MemoryMB += r.MemoryMB
			usage.DiskGB += r.DiskGB
		}
	}
	return s.repo.CreateUsage(ctx, usage)
}

// ---- Cleanup janitor ----

// StartJanitor expires and suspends lab sessions and cleans up resources.
func (s *AcademyLabsUsecase) StartJanitor(ctx context.Context) {
	interval := s.cfg.AcademyJanitorInterval
	if interval <= 0 {
		interval = time.Minute
	}
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if err := s.Cleanup(ctx); err != nil {
				log.Printf("academy janitor: %v", err)
			}
		}
	}
}

// Cleanup runs one cleanup pass (also used by tests).
func (s *AcademyLabsUsecase) Cleanup(ctx context.Context) error {
	now := time.Now().UTC()
	expired, err := s.repo.ListExpiredLabSessions(ctx, now)
	if err != nil {
		return err
	}
	for i := range expired {
		session := expired[i]
		lab, _ := s.repo.GetLab(ctx, session.LabDefinitionID)
		resources, _ := s.repo.ListLabResources(ctx, session.ID)
		if lab != nil {
			if lab.Mode == models.AcademyModeDisposable {
				_ = s.provisionerFor(lab).Destroy(ctx, session, resources)
			} else {
				_ = s.provisionerFor(lab).Stop(ctx, session, resources)
			}
		}
		for _, r := range resources {
			r.Status = "destroyed"
			_ = s.repo.UpdateLabResource(ctx, &r)
		}
		session.Status = models.AcademyLabExpired
		session.StoppedAt = &now
		if err := s.repo.UpdateLabSession(ctx, &session); err != nil {
			log.Printf("academy janitor: expire session %s: %v", session.ID, err)
			continue
		}
		_ = s.recordUsage(ctx, &session, "expired")
		s.mu.Lock()
		delete(s.windows, session.ID)
		s.mu.Unlock()
	}
	idle, err := s.repo.ListIdleLabSessions(ctx, now)
	if err != nil {
		return err
	}
	for i := range idle {
		session := idle[i]
		lab, _ := s.repo.GetLab(ctx, session.LabDefinitionID)
		var state academy.SimState
		if session.Provider != "proxmox" {
			state = academy.UnmarshalState(session.State)
		}
		if lab != nil && session.Provider == "proxmox" {
			resources, _ := s.repo.ListLabResources(ctx, session.ID)
			_ = s.provisionerFor(lab).Stop(ctx, session, resources)
			for _, r := range resources {
				r.Status = "suspended"
				_ = s.repo.UpdateLabResource(ctx, &r)
			}
		} else {
			// Simulation sessions keep their state but consume no resources
			// while suspended.
			session.State = academy.MarshalState(state)
		}
		session.Status = models.AcademyLabSuspended
		if err := s.repo.UpdateLabSession(ctx, &session); err != nil {
			continue
		}
		_ = s.recordUsage(ctx, &session, "idle_suspended")
	}
	return nil
}

// AdminQuotas returns every per-user lab quota.
func (s *AcademyLabsUsecase) AdminQuotas(ctx context.Context) ([]models.AcademyLabQuota, error) {
	quotas, err := s.repo.ListLabQuotas(ctx)
	if quotas == nil {
		quotas = []models.AcademyLabQuota{}
	}
	return quotas, err
}

// UpdateQuota writes a per-user lab quota (administrator only).
func (s *AcademyLabsUsecase) UpdateQuota(ctx context.Context, userID uuid.UUID, quota models.AcademyLabQuota) (*models.AcademyLabQuota, error) {
	if quota.MaxConcurrentLabs < 0 || quota.MaxCPU < 0 || quota.MaxMemoryMB < 0 || quota.MaxDiskGB < 0 {
		return nil, ValidationError("quota", "Quota values cannot be negative")
	}
	quota.UserID = userID
	if err := s.repo.UpsertLabQuota(ctx, &quota); err != nil {
		return nil, err
	}
	return &quota, nil
}

// ---- My Learning Environments ----

func (s *AcademyLabsUsecase) ExtendLab(ctx context.Context, userID, sessionID uuid.UUID, hours int, clientIP string) (*LabSessionView, error) {
	if hours < 1 || hours > 168 {
		return nil, ValidationError("hours", "Extension must be between 1 and 168 hours")
	}
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	if !terminalStatus(session.Status) {
		return nil, &Error{Kind: KindConflict, Code: "LAB_SESSION_INACTIVE", Message: "Only an active environment can be extended"}
	}
	quota, err := s.ensureQuota(ctx, userID)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	limit := time.Duration(quota.MaxSessionHours) * time.Hour
	if session.Mode == models.AcademyModePersistent || session.ConvertedAt != nil {
		limit = 7 * 24 * time.Hour
	}
	newExpiry := now.Add(time.Duration(hours) * time.Hour)
	if newExpiry.After(now.Add(limit)) {
		return nil, &Error{Kind: KindTooManyRequests, Code: "LAB_EXTENSION_LIMIT",
			Message: fmt.Sprintf("Extension would exceed the %s maximum lifetime for this environment type", limit)}
	}
	if newExpiry.After(session.ExpiresAt) {
		session.ExpiresAt = newExpiry
	}
	lab := session.Lab
	if lab == nil {
		lab, _ = s.repo.GetLab(ctx, session.LabDefinitionID)
	}
	idleAt := now.Add(time.Duration(maxInt(s.cfg.AcademyIdleMinutes, 20)) * time.Minute)
	session.IdleTimeoutAt = &idleAt
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	_ = s.recordUsage(ctx, session, "extended")
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.extend", "lab_session", &session.ID, "success", clientIP, map[string]any{"hours": hours})
	}
	view := s.sessionView(*session, lab)
	return &view, nil
}

// ConvertToCloud detaches a real lab VM from the course lifecycle and registers
// it in the shared Nevatal Cloud instance inventory. Simulation labs are not
// eligible because they have no hypervisor resource to adopt.
func (s *AcademyLabsUsecase) ConvertToCloud(ctx context.Context, userID, sessionID uuid.UUID, clientIP string) (*models.Instance, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	if session.ConvertedAt != nil || session.InstanceID != nil {
		return nil, &Error{Kind: KindConflict, Code: "ENVIRONMENT_ALREADY_CONVERTED", Message: "This environment is already a cloud resource"}
	}
	if session.Provider != "proxmox" {
		return nil, &Error{Kind: KindUnprocessable, Code: "ENVIRONMENT_NOT_CONVERTIBLE", Message: "Only real VM laboratories can become cloud resources; simulation environments remain learning-only"}
	}
	if !terminalStatus(session.Status) {
		return nil, &Error{Kind: KindConflict, Code: "LAB_SESSION_INACTIVE", Message: "Only an active environment can be converted"}
	}
	lab, err := s.repo.GetLab(ctx, session.LabDefinitionID)
	if err != nil {
		return nil, err
	}
	if lab.Mode != models.AcademyModePersistent {
		return nil, &Error{Kind: KindUnprocessable, Code: "ENVIRONMENT_NOT_PERSISTENT", Message: "Only persistent laboratory environments can become cloud resources"}
	}
	if s.instances == nil || s.nodes == nil || s.templates == nil {
		return nil, newError(KindUnavailable, "CLOUD_INVENTORY_UNAVAILABLE", "Cloud resource inventory is not available")
	}
	resources, _ := s.repo.ListLabResources(ctx, session.ID)
	var vmid int
	for _, resource := range resources {
		if resource.ResourceType != "vm" {
			continue
		}
		if parsed, err := strconv.Atoi(resource.ProviderResourceID); err == nil {
			vmid = parsed
			break
		}
	}
	if vmid == 0 {
		return nil, &Error{Kind: KindUnprocessable, Code: "ENVIRONMENT_NOT_CONVERTIBLE", Message: "The lab VM identity could not be resolved"}
	}
	nodes, err := s.nodes.List(ctx)
	if err != nil {
		return nil, err
	}
	var node *models.Node
	for i := range nodes {
		if strings.EqualFold(nodes[i].ProxmoxNodeName, s.cfg.AcademyNode) || nodes[i].Status == "online" {
			node = &nodes[i]
			if strings.EqualFold(nodes[i].ProxmoxNodeName, s.cfg.AcademyNode) {
				break
			}
		}
	}
	if node == nil {
		return nil, newError(KindUnavailable, "NO_HYPERVISOR_NODE", "No hypervisor node is available for conversion")
	}
	templates, err := s.templates.ListEnabled(ctx)
	if err != nil {
		return nil, err
	}
	var template *models.OSTemplate
	for i := range templates {
		if templates[i].ProxmoxTemplateVMID == s.cfg.AcademyTemplateVMID {
			template = &templates[i]
			break
		}
	}
	if template == nil && len(templates) > 0 {
		template = &templates[0]
	}
	if template == nil {
		return nil, newError(KindUnavailable, "NO_TEMPLATE", "No approved OS template is available for conversion")
	}
	name := "lab-" + session.ID.String()[:8]
	if lab != nil && lab.Slug != "" {
		name = "lab-" + lab.Slug
		if len(name) > 60 {
			name = name[:60]
		}
	}
	instance := &models.Instance{
		OwnerID: userID, NodeID: node.ID, OSTemplateID: template.ID, ProxmoxVMID: vmid,
		Name: name, Hostname: name, Status: "running", VCPUs: labCPU(lab),
		MemoryMB: labMemory(lab), DiskGB: labDisk(lab), SSHUsername: template.DefaultUsername,
	}
	if err := s.instances.Create(ctx, instance); err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	session.InstanceID = &instance.ID
	session.ConvertedAt = &now
	session.Mode = models.AcademyModePersistent
	session.ExpiresAt = now.AddDate(10, 0, 0)
	session.IdleTimeoutAt = nil
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	_ = s.recordUsage(ctx, session, "converted")
	if s.audit != nil {
		s.audit.Log(ctx, &userID, "academy.lab.convert", "instance", &instance.ID, "success", clientIP, map[string]any{"lab_session": session.ID})
	}
	return instance, nil
}

func labCPU(lab *models.LabDefinition) int {
	if lab != nil && lab.CPU > 0 {
		return lab.CPU
	}
	return 1
}

func labMemory(lab *models.LabDefinition) int {
	if lab != nil && lab.MemoryMB > 0 {
		return lab.MemoryMB
	}
	return 1024
}

func labDisk(lab *models.LabDefinition) int {
	if lab != nil && lab.DiskGB > 0 {
		return lab.DiskGB
	}
	return 10
}

// ---- Environment metrics ----

type EnvironmentMetrics struct {
	SessionID     uuid.UUID         `json:"session_id"`
	Provider      string            `json:"provider"`
	Available     bool              `json:"available"`
	Reason        string            `json:"reason,omitempty"`
	CPUPercent    float64           `json:"cpu_percent"`
	MemoryUsedMB  int64             `json:"memory_used_mb"`
	MemoryMaxMB   int64             `json:"memory_max_mb"`
	DiskUsedGB    float64           `json:"disk_used_gb"`
	DiskMaxGB     float64           `json:"disk_max_gb"`
	NetInMB       float64           `json:"net_in_mb"`
	NetOutMB      float64           `json:"net_out_mb"`
	UptimeSeconds int64             `json:"uptime_seconds"`
	Resources     []LabResourceView `json:"resources"`
}

// EnvironmentMetrics reports live resource usage for a learner's own session.
func (s *AcademyLabsUsecase) EnvironmentMetrics(ctx context.Context, userID, sessionID uuid.UUID) (*EnvironmentMetrics, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	resources, _ := s.repo.ListLabResources(ctx, sessionID)
	out := &EnvironmentMetrics{SessionID: sessionID, Provider: session.Provider, Available: true, Resources: []LabResourceView{}}
	for _, resource := range resources {
		out.Resources = append(out.Resources, LabResourceView{
			ID: resource.ID, ResourceType: resource.ResourceType, Name: resource.Name,
			Status: resource.Status, CPU: resource.CPU, MemoryMB: resource.MemoryMB, DiskGB: resource.DiskGB,
		})
		out.MemoryMaxMB += int64(resource.MemoryMB)
		out.DiskMaxGB += float64(resource.DiskGB)
	}
	if session.Provider == "proxmox" && s.proxmox != nil {
		status, err := s.proxmox.Status(ctx, resources)
		if err != nil {
			out.Available = false
			out.Reason = err.Error()
			return out, nil
		}
		out.CPUPercent = status.CPUUsage * 100
		out.MemoryUsedMB = status.MemoryUsed / (1024 * 1024)
		out.MemoryMaxMB = status.MemoryMax / (1024 * 1024)
		out.DiskUsedGB = float64(status.DiskUsed) / (1024 * 1024 * 1024)
		out.DiskMaxGB = float64(status.DiskMax) / (1024 * 1024 * 1024)
		out.NetInMB = float64(status.NetIn) / (1024 * 1024)
		out.NetOutMB = float64(status.NetOut) / (1024 * 1024)
		out.UptimeSeconds = status.Uptime
		return out, nil
	}
	out.Reason = "Isolated simulation: configured limits are shown; host telemetry is never exposed."
	return out, nil
}

// ---- Checkpoints ----

func (s *AcademyLabsUsecase) SaveCheckpoint(ctx context.Context, userID, sessionID uuid.UUID, name string) (*CheckpointView, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	if session.Provider == "proxmox" {
		return nil, &Error{Kind: KindUnprocessable, Code: "CHECKPOINT_UNSUPPORTED", Message: "Use hypervisor snapshots for a real lab VM; checkpoints are available for simulated labs"}
	}
	if !terminalStatus(session.Status) {
		return nil, &Error{Kind: KindConflict, Code: "LAB_SESSION_INACTIVE", Message: "Checkpoints need an active environment"}
	}
	name = strings.TrimSpace(name)
	if name == "" {
		name = "checkpoint-" + time.Now().UTC().Format("20060102-150405")
	}
	if len(name) > 120 {
		name = name[:120]
	}
	checkpoint := &models.LabCheckpoint{SessionID: session.ID, UserID: userID, Name: name, State: session.State}
	if err := s.repo.CreateLabCheckpoint(ctx, checkpoint); err != nil {
		return nil, err
	}
	return &CheckpointView{ID: checkpoint.ID, SessionID: checkpoint.SessionID, Name: checkpoint.Name, CreatedAt: checkpoint.CreatedAt}, nil
}

func (s *AcademyLabsUsecase) ListCheckpoints(ctx context.Context, userID, sessionID uuid.UUID) ([]CheckpointView, error) {
	if _, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID); err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	checkpoints, err := s.repo.ListLabCheckpoints(ctx, sessionID)
	if err != nil {
		return nil, err
	}
	out := make([]CheckpointView, 0, len(checkpoints))
	for _, checkpoint := range checkpoints {
		out = append(out, CheckpointView{ID: checkpoint.ID, SessionID: checkpoint.SessionID, Name: checkpoint.Name, CreatedAt: checkpoint.CreatedAt})
	}
	return out, nil
}

func (s *AcademyLabsUsecase) RestoreCheckpoint(ctx context.Context, userID, sessionID, checkpointID uuid.UUID) (*LabSessionView, error) {
	session, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID)
	if err != nil {
		return nil, newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	checkpoint, err := s.repo.GetLabCheckpoint(ctx, checkpointID, sessionID)
	if err != nil {
		return nil, newError(KindNotFound, "CHECKPOINT_NOT_FOUND", "Checkpoint not found")
	}
	session.State = checkpoint.State
	now := time.Now().UTC()
	session.LastActivityAt = now
	if session.Status == models.AcademyLabSuspended {
		session.Status = models.AcademyLabReady
	}
	if err := s.repo.UpdateLabSession(ctx, session); err != nil {
		return nil, err
	}
	lab := session.Lab
	if lab == nil {
		lab, _ = s.repo.GetLab(ctx, session.LabDefinitionID)
	}
	view := s.sessionView(*session, lab)
	return &view, nil
}

func (s *AcademyLabsUsecase) DeleteCheckpoint(ctx context.Context, userID, sessionID, checkpointID uuid.UUID) error {
	if _, err := s.repo.GetLabSessionForUser(ctx, sessionID, userID); err != nil {
		return newError(KindNotFound, "LAB_SESSION_NOT_FOUND", "Laboratory session not found")
	}
	return s.repo.DeleteLabCheckpoint(ctx, checkpointID, sessionID)
}

func mustJSON(value any) string {
	raw, err := json.Marshal(value)
	if err != nil {
		return "[]"
	}
	return string(raw)
}

func courseIDValue(id *uuid.UUID) uuid.UUID {
	if id == nil {
		return uuid.Nil
	}
	return *id
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}
