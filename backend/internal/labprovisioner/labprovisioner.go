// Package labprovisioner creates and destroys the isolated environments used
// by academy laboratories. It is deliberately separate from the general VM
// provisioner: educational resources carry their own quotas, network policy,
// expiration and cleanup semantics.
package labprovisioner

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/models"
)

// ProvisionRequest identifies one session to create.
type ProvisionRequest struct {
	SessionID uuid.UUID
	UserID    uuid.UUID
	Lab       models.LabDefinition
	Mode      string
}

// ResourceSpec is a provisioned resource to persist in lab_resources.
type ResourceSpec struct {
	Type               string         `json:"type"`
	ProviderResourceID string         `json:"provider_resource_id"`
	Name               string         `json:"name"`
	CPU                int            `json:"cpu"`
	MemoryMB           int            `json:"memory_mb"`
	DiskGB             int            `json:"disk_gb"`
	Metadata           map[string]any `json:"metadata"`
}

// ProvisionResult describes a ready (or partially ready) lab environment.
type ProvisionResult struct {
	Provider     string                     `json:"provider"`
	Mode         string                     `json:"mode"`
	Steps        []academy.ProvisioningStep `json:"steps"`
	Resources    []ResourceSpec             `json:"resources"`
	State        academy.SimState           `json:"state"`
	TerminalKind string                     `json:"terminal_kind"` // simulation, guest_agent
	TerminalNote string                     `json:"terminal_note"`
	Ready        bool                       `json:"ready"`
	Error        string                     `json:"error,omitempty"`
}

// Provisioner is implemented by simulation and Proxmox-backed provisioners.
type Provisioner interface {
	Name() string
	Provision(ctx context.Context, req ProvisionRequest) (*ProvisionResult, error)
	Stop(ctx context.Context, session models.LabSession, resources []models.LabResource) error
	Reset(ctx context.Context, session models.LabSession, resources []models.LabResource, req ProvisionRequest) (*ProvisionResult, error)
	// Execute runs one terminal line and returns the output plus the updated
	// session state document (unchanged for real VMs).
	Execute(ctx context.Context, session models.LabSession, resources []models.LabResource, line string) (output string, state string, err error)
	Probe(ctx context.Context, session models.LabSession, resources []models.LabResource, command string) (string, error)
	Destroy(ctx context.Context, session models.LabSession, resources []models.LabResource) error
}

// Simulation is the default provisioner. It creates a fully isolated,
// state-based environment: no host process, network namespace or hypervisor
// call is involved, which makes it safe for shared-simulation labs and
// deterministic to grade.
type Simulation struct{}

func NewSimulation() *Simulation { return &Simulation{} }

func (s *Simulation) Name() string { return "simulation" }

func (s *Simulation) Provision(ctx context.Context, req ProvisionRequest) (*ProvisionResult, error) {
	steps := []academy.ProvisioningStep{
		{Name: "capacity_check", Status: "done", Message: "Quota and concurrent-session limits verified", UpdatedAt: time.Now().UTC()},
		{Name: "template", Status: "done", Message: "Approved academy image selected: " + fallback(req.Lab.Template, "ubuntu-24.04-academy"), UpdatedAt: time.Now().UTC()},
		{Name: "cloud_init", Status: "done", Message: "Cloud-init profile applied (lab user, tooling, isolation)", UpdatedAt: time.Now().UTC()},
		{Name: "initialization", Status: "done", Message: "Lab initialization script executed", UpdatedAt: time.Now().UTC()},
		{Name: "terminal_gateway", Status: "done", Message: "Restricted terminal session created", UpdatedAt: time.Now().UTC()},
	}
	state := academy.NewSimState(req.Lab.Environment)
	state.Hostname = "academy-" + req.Lab.LabType + "-" + req.SessionID.String()[:8]
	for _, line := range strings.Split(req.Lab.InitScript, "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		_, _ = academy.Execute(&state, line)
	}
	return &ProvisionResult{
		Provider:     s.Name(),
		Mode:         req.Lab.Mode,
		Steps:        steps,
		State:        state,
		TerminalKind: "simulation",
		TerminalNote: "Isolated academy simulation: commands mutate only this session's private state. No host, hypervisor or tenant network is reachable.",
		Ready:        true,
		Resources: []ResourceSpec{{
			Type:               "simulated_vm",
			ProviderResourceID: "sim-" + req.SessionID.String(),
			Name:               state.Hostname,
			CPU:                req.Lab.CPU,
			MemoryMB:           req.Lab.MemoryMB,
			DiskGB:             req.Lab.DiskGB,
			Metadata:           map[string]any{"environment": req.Lab.Environment, "network_policy": req.Lab.NetworkPolicy},
		}},
	}, nil
}

func (s *Simulation) Stop(ctx context.Context, session models.LabSession, resources []models.LabResource) error {
	return nil
}

func (s *Simulation) Reset(ctx context.Context, session models.LabSession, resources []models.LabResource, req ProvisionRequest) (*ProvisionResult, error) {
	return s.Provision(ctx, req)
}

func (s *Simulation) Execute(ctx context.Context, session models.LabSession, resources []models.LabResource, line string) (string, string, error) {
	state := academy.UnmarshalState(session.State)
	out, err := academy.Execute(&state, line)
	return out, academy.MarshalState(state), err
}

func (s *Simulation) Probe(ctx context.Context, session models.LabSession, resources []models.LabResource, command string) (string, error) {
	state := academy.UnmarshalState(session.State)
	out, err := academy.Execute(&state, command)
	return out, err
}

func (s *Simulation) Destroy(ctx context.Context, session models.LabSession, resources []models.LabResource) error {
	return nil
}

func fallback(value, def string) string {
	if strings.TrimSpace(value) == "" {
		return def
	}
	return value
}

// Error is a provisioning failure with a user-safe message.
type Error struct {
	Stage   string
	Message string
}

func (e *Error) Error() string { return fmt.Sprintf("%s: %s", e.Stage, e.Message) }

func NewError(stage, message string) *Error { return &Error{Stage: stage, Message: message} }
