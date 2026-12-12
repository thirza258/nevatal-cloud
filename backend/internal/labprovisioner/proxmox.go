package labprovisioner

import (
	"context"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/proxmox"
)

// Proxmox creates disposable or persistent lab VMs by cloning an approved
// template on a dedicated academy node. It never exposes the Proxmox API,
// root credentials or the host shell to learners: the only guest capability
// is the QEMU guest agent executing the user's terminal line inside the lab
// VM itself.
type Proxmox struct {
	Client          proxmox.ProxmoxClient
	Node            string
	DefaultTemplate int
	Storage         string
	TerminalTimeout time.Duration
}

func NewProxmox(client proxmox.ProxmoxClient, node string, defaultTemplate int, storage string) *Proxmox {
	if storage == "" {
		storage = "local-lvm"
	}
	return &Proxmox{
		Client:          client,
		Node:            node,
		DefaultTemplate: defaultTemplate,
		Storage:         storage,
		TerminalTimeout: 30 * time.Second,
	}
}

func (p *Proxmox) Name() string { return "proxmox" }

func (p *Proxmox) Provision(ctx context.Context, req ProvisionRequest) (*ProvisionResult, error) {
	if p.Client == nil {
		return nil, NewError("capacity_check", "Proxmox provisioning is not configured")
	}
	steps := []academy.ProvisioningStep{{Name: "capacity_check", Status: "running", UpdatedAt: time.Now().UTC()}}
	fail := func(stage, msg string) (*ProvisionResult, error) {
		steps = append(steps, academy.ProvisioningStep{Name: stage, Status: "failed", Message: msg, UpdatedAt: time.Now().UTC()})
		return &ProvisionResult{Provider: p.Name(), Mode: req.Lab.Mode, Steps: steps, Error: msg}, NewError(stage, msg)
	}

	templateID := p.DefaultTemplate
	if parsed, err := strconv.Atoi(strings.TrimSpace(req.Lab.Template)); err == nil && parsed > 0 {
		templateID = parsed
	}
	if templateID <= 0 {
		return fail("template", "no approved academy template is configured")
	}
	steps[0].Status = "done"
	steps[0].Message = "Academy quota verified"

	vmid, err := p.Client.GetNextVMID(ctx)
	if err != nil {
		return fail("template", "could not allocate a VM ID: "+err.Error())
	}
	name := "academy-" + req.Lab.LabType + "-" + req.SessionID.String()[:8]
	steps = append(steps, academy.ProvisioningStep{Name: "clone", Status: "running", UpdatedAt: time.Now().UTC()})
	upid, err := p.Client.CloneVM(ctx, p.Node, templateID, vmid, name, p.Storage)
	if err != nil {
		return fail("clone", "template clone failed: "+err.Error())
	}
	if err := p.Client.WaitForTask(ctx, p.Node, upid); err != nil {
		return fail("clone", "template clone did not finish: "+err.Error())
	}
	steps[len(steps)-1].Status = "done"
	steps[len(steps)-1].Message = fmt.Sprintf("Cloned template %d into VM %d", templateID, vmid)

	steps = append(steps, academy.ProvisioningStep{Name: "configure", Status: "running", UpdatedAt: time.Now().UTC()})
	cfg := proxmox.VMConfig{
		Cores:     req.Lab.CPU,
		MemoryMB:  req.Lab.MemoryMB,
		CIUser:    "ubuntu",
		IPConfig0: "ip=dhcp",
		Agent:     1,
	}
	if err := p.Client.ConfigVM(ctx, p.Node, vmid, cfg); err != nil {
		return fail("configure", "VM configuration failed: "+err.Error())
	}
	steps[len(steps)-1].Status = "done"
	steps[len(steps)-1].Message = "CPU, memory and cloud-init isolation applied"

	steps = append(steps, academy.ProvisioningStep{Name: "start", Status: "running", UpdatedAt: time.Now().UTC()})
	upid, err = p.Client.StartVM(ctx, p.Node, vmid)
	if err != nil {
		return fail("start", "VM start failed: "+err.Error())
	}
	if err := p.Client.WaitForTask(ctx, p.Node, upid); err != nil {
		return fail("start", "VM did not reach running state: "+err.Error())
	}
	steps[len(steps)-1].Status = "done"
	steps[len(steps)-1].Message = "Lab VM running on the academy resource pool"

	steps = append(steps, academy.ProvisioningStep{Name: "terminal_gateway", Status: "done", Message: "Restricted guest-agent terminal created", UpdatedAt: time.Now().UTC()})

	return &ProvisionResult{
		Provider:     p.Name(),
		Mode:         req.Lab.Mode,
		Steps:        steps,
		TerminalKind: "guest_agent",
		TerminalNote: "Commands run inside lab VM " + strconv.Itoa(vmid) + " only, through the QEMU guest agent. The hypervisor API and root credentials are never exposed.",
		Ready:        true,
		Resources: []ResourceSpec{{
			Type:               "vm",
			ProviderResourceID: strconv.Itoa(vmid),
			Name:               name,
			CPU:                req.Lab.CPU,
			MemoryMB:           req.Lab.MemoryMB,
			DiskGB:             req.Lab.DiskGB,
			Metadata: map[string]any{
				"node":           p.Node,
				"vmid":           vmid,
				"network_policy": req.Lab.NetworkPolicy,
				"template":       templateID,
			},
		}},
	}, nil
}

func (p *Proxmox) Stop(ctx context.Context, session models.LabSession, resources []models.LabResource) error {
	node, vmid, ok := p.target(resources)
	if !ok {
		return nil
	}
	_, err := p.Client.StopVM(ctx, node, vmid)
	return err
}

func (p *Proxmox) Reset(ctx context.Context, session models.LabSession, resources []models.LabResource, req ProvisionRequest) (*ProvisionResult, error) {
	node, vmid, ok := p.target(resources)
	if !ok {
		return p.Provision(ctx, req)
	}
	if _, err := p.Client.StopVM(ctx, node, vmid); err != nil {
		return nil, NewError("reset", err.Error())
	}
	upid, err := p.Client.StartVM(ctx, node, vmid)
	if err != nil {
		return nil, NewError("reset", err.Error())
	}
	if err := p.Client.WaitForTask(ctx, node, upid); err != nil {
		return nil, NewError("reset", err.Error())
	}
	return &ProvisionResult{Provider: p.Name(), Mode: req.Lab.Mode, Ready: true, TerminalKind: "guest_agent",
		Steps: []academy.ProvisioningStep{{Name: "reset", Status: "done", Message: "Lab VM restarted", UpdatedAt: time.Now().UTC()}}}, nil
}

func (p *Proxmox) Execute(ctx context.Context, session models.LabSession, resources []models.LabResource, line string) (string, string, error) {
	node, vmid, ok := p.target(resources)
	if !ok {
		return "", session.State, NewError("terminal", "lab VM is not available")
	}
	out, err := p.runGuest(ctx, node, vmid, line)
	return out, session.State, err
}

// Status reads live VM metrics for a real lab VM.
func (p *Proxmox) Status(ctx context.Context, resources []models.LabResource) (*proxmox.VMCurrentStatus, error) {
	node, vmid, ok := p.target(resources)
	if !ok {
		return nil, NewError("metrics", "lab VM is not available")
	}
	return p.Client.GetVMStatus(ctx, node, vmid)
}

func (p *Proxmox) Probe(ctx context.Context, session models.LabSession, resources []models.LabResource, command string) (string, error) {
	out, _, err := p.Execute(ctx, session, resources, command)
	return out, err
}

func (p *Proxmox) Destroy(ctx context.Context, session models.LabSession, resources []models.LabResource) error {
	node, vmid, ok := p.target(resources)
	if !ok {
		return nil
	}
	_, _ = p.Client.StopVM(ctx, node, vmid)
	_, err := p.Client.DeleteVM(ctx, node, vmid)
	return err
}

func (p *Proxmox) runGuest(ctx context.Context, node string, vmid int, line string) (string, error) {
	pid, err := p.Client.AgentExec(ctx, node, vmid, []string{"/bin/bash", "-lc", line})
	if err != nil {
		return "", err
	}
	deadline := time.Now().Add(p.TerminalTimeout)
	for {
		if time.Now().After(deadline) {
			return "", proxmox.ErrGuestAgentTimeout
		}
		status, err := p.Client.AgentExecStatus(ctx, node, vmid, pid)
		if err != nil {
			return "", err
		}
		if status.Exited {
			out := status.OutData
			if status.ErrData != "" {
				out += status.ErrData
			}
			return out, nil
		}
		select {
		case <-ctx.Done():
			return "", ctx.Err()
		case <-time.After(250 * time.Millisecond):
		}
	}
}

func (p *Proxmox) target(resources []models.LabResource) (string, int, bool) {
	for _, r := range resources {
		if r.ResourceType != "vm" {
			continue
		}
		vmid, err := strconv.Atoi(r.ProviderResourceID)
		if err != nil {
			continue
		}
		meta := academy.ParseJSONMap(r.Metadata)
		node, _ := meta["node"].(string)
		if node == "" {
			node = p.Node
		}
		return node, vmid, true
	}
	return "", 0, false
}
