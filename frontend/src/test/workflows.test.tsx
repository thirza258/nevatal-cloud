import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ToastProvider } from '../components/ui';
import { Dashboard } from '../pages/Dashboard';
import { CreateInstance } from '../pages/CreateInstance';
import { AdminUsers } from '../pages/admin/AdminUsers';
import { AdminJobs } from '../pages/admin/AdminJobs';
import { ApprovalModal } from '../components/orchestrator/ApprovalModal';
import * as apiModule from '../lib/api';
import * as orchestratorModule from '../lib/orchestrator';
import type { OrchestratorPlan } from '../types';

describe('Critical Workflows & Page Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Customer Dashboard with real API data', async () => {
    vi.spyOn(apiModule, 'apiRequest').mockResolvedValue({
      instances: { total: 3, running: 2, stopped: 1, provisioning: 0 },
      usage: {
        used_vcpus: 4,
        max_vcpus: 8,
        used_memory_mb: 8192,
        max_memory_mb: 16384,
        used_storage_gb: 60,
        max_storage_gb: 100,
        used_instances: 3,
        max_instances: 5,
      },
      recent_instances: [
        {
          id: 'inst-1',
          owner_id: 'u1',
          node_id: 'n1',
          os_template_id: 't1',
          proxmox_vmid: 101,
          name: 'prod-api-01',
          hostname: 'prod-api-01',
          status: 'running',
          vcpus: 2,
          memory_mb: 4096,
          disk_gb: 40,
          private_ip: '10.10.0.15',
          ssh_username: 'ubuntu',
          created_at: '2026-12-01T10:00:00Z',
          updated_at: '2026-12-01T10:00:00Z',
        },
      ],
      recent_activity: [],
    });

    render(
      <ToastProvider>
        <Dashboard onNavigate={() => {}} />
      </ToastProvider>
    );

    expect(await screen.findByText('prod-api-01')).toBeInTheDocument();
    expect(screen.getByText('4 / 8')).toBeInTheDocument();
    expect(screen.getByText('10.10.0.15')).toBeInTheDocument();
  });

  it('guides through 5-step CreateInstance wizard and submits with idempotency key', async () => {
    const onNavigate = vi.fn();
    const apiSpy = vi.spyOn(apiModule, 'apiRequest').mockImplementation(async (endpoint: string) => {
      if (endpoint === '/templates') {
        return [
          {
            id: 'tpl-ubuntu',
            name: 'Ubuntu 24.04 LTS',
            distribution: 'ubuntu',
            version: '24.04',
            description: 'Cloud image',
            proxmox_template_vmid: 9000,
            architecture: 'x86_64',
            cloud_init_supported: true,
            default_username: 'ubuntu',
            enabled: true,
          },
        ];
      }
      if (endpoint === '/plans') {
        return [
          {
            id: 'plan-dev',
            name: 'Developer',
            description: '2 vCPU, 4 GB RAM',
            vcpus: 2,
            memory_mb: 4096,
            disk_gb: 40,
            enabled: true,
          },
        ];
      }
      if (endpoint === '/ssh-keys') {
        return [
          {
            id: 'key-1',
            owner_id: 'u1',
            name: 'laptop-key',
            public_key: 'ssh-ed25519 AAAA',
            fingerprint: 'SHA256:abc',
            created_at: '2026-12-01T10:00:00Z',
          },
        ];
      }
      if (endpoint === '/usage') {
        return {
          used_vcpus: 1,
          max_vcpus: 8,
          used_memory_mb: 1024,
          max_memory_mb: 16384,
          used_storage_gb: 20,
          max_storage_gb: 100,
          used_instances: 1,
          max_instances: 5,
        };
      }
      if (endpoint === '/instances') {
        return { instance_id: 'vm-99', job_id: 'job-99', status: 'queued' };
      }
      return null;
    });

    render(
      <ToastProvider>
        <CreateInstance onNavigate={onNavigate} />
      </ToastProvider>
    );

    expect(await screen.findByText('Ubuntu 24.04 LTS')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /continue to compute configuration/i }));

    expect(await screen.findByText('Developer')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /continue to instance identity/i }));

    const nameInput = await screen.findByLabelText(/instance name/i);
    fireEvent.change(nameInput, { target: { value: 'web-node-01' } });
    fireEvent.click(screen.getByRole('button', { name: /continue to access & networking/i }));

    expect(await screen.findByText('laptop-key')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /continue to review & deploy/i }));

    const checkbox = await screen.findByRole('checkbox');
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: /deploy instance/i }));

    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith('/dashboard/jobs', 'job-99');
    });

    const postCall = apiSpy.mock.calls.find((c) => c[0] === '/instances');
    expect(postCall).toBeTruthy();
    expect((postCall?.[1] as any)?.headers?.['X-Idempotency-Key']).toMatch(/^create-/);
  });

  it('warns in AdminUsers quota editor when lowering limits below current usage', async () => {
    vi.spyOn(apiModule, 'apiRequest').mockResolvedValue([
      {
        id: 'u-2',
        email: 'dev@example.com',
        display_name: 'Dev User',
        role: 'customer',
        status: 'active',
        usage: {
          used_vcpus: 4,
          max_vcpus: 8,
          used_memory_mb: 4096,
          max_memory_mb: 8192,
          used_storage_gb: 40,
          max_storage_gb: 100,
          used_instances: 2,
          max_instances: 5,
        },
      },
    ]);

    render(
      <ToastProvider>
        <AdminUsers />
      </ToastProvider>
    );

    expect(await screen.findByText('dev@example.com')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^quotas$/i }));

    const vcpuInput = await screen.findByLabelText(/maximum vcpu/i);
    fireEvent.change(vcpuInput, { target: { value: '2' } });
    expect(screen.getByText(/limits below current consumption/i)).toBeInTheDocument();
  });

  it('renders AdminJobs and triggers job retry', async () => {
    const apiSpy = vi.spyOn(apiModule, 'apiRequest').mockImplementation(async (endpoint: string) => {
      if (endpoint === '/admin/jobs') {
        return [
          {
            id: 'job-failed-12345',
            instance_id: 'inst-1',
            operation_type: 'create',
            status: 'failed',
            current_step: 'cloning_template',
            progress_percent: 35,
            error_message: 'Template lock timeout',
          },
        ];
      }
      return {};
    });

    render(
      <ToastProvider>
        <AdminJobs />
      </ToastProvider>
    );

    expect(await screen.findByText('Template lock timeout')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^retry$/i }));

    await waitFor(() => {
      expect(apiSpy).toHaveBeenCalledWith('/admin/jobs/job-failed-12345/retry', { method: 'POST' });
    });
  });

  it('enforces risk acknowledgement and typed confirmation in ApprovalModal for destructive plans', async () => {
    const approveSpy = vi.spyOn(orchestratorModule, 'approvePlan').mockResolvedValue({
      plan_id: 'plan-1',
      status: 'approved',
      message: 'Approved',
      execution: null,
      approval: {
        id: 'app-1',
        version: 2,
        spec_hash: 'hash-abc',
        risk_level: 'destructive',
        status: 'approved',
        expires_at: '2026-12-07T00:00:00Z',
        created_at: '2026-12-06T00:00:00Z',
      },
    });

    const plan: OrchestratorPlan = {
      id: 'plan-1',
      conversation_id: 'conv-1',
      user_id: 'u1',
      title: 'Delete production VM',
      description: 'Deletes vm-prod-01',
      status: 'awaiting_approval',
      version: 2,
      current_version: 2,
      approval: null,
      latest_execution_id: null,
      created_at: '2026-12-06T00:00:00Z',
      updated_at: '2026-12-06T00:00:00Z',
      revision: {
        version: 2,
        spec_hash: 'hash-abc',
        risk_level: 'destructive',
        created_at: '2026-12-06T00:00:00Z',
        created_by: 'planner',
        summary: 'Delete vm-prod-01',
        estimated_resources: {},
        requires_approval: true,
        confirmation_required: { type: 'typed_name', expected: ['vm-prod-01'] },
        specification: {
          intent: 'delete_instance',
          resources: [
            {
              key: 'vm_1',
              type: 'instance',
              action: 'delete',
              config: { name: 'vm-prod-01' },
            },
          ],
        },
        tasks: [
          {
            key: 'delete_vm',
            tool: 'delete_instance',
            title: 'Delete vm-prod-01',
            depends_on: [],
            risk: 'destructive',
          },
        ],
        validation: { status: 'passed', errors: [], warnings: [] },
      },
    };

    const onApproved = vi.fn();
    render(
      <ApprovalModal
        plan={plan}
        tools={[]}
        isAdmin={false}
        mockHypervisor={false}
        onClose={() => {}}
        onApproved={onApproved}
        onPlanReloaded={() => {}}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /approve & delete/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('checkbox', { name: /i understand the risks/i }));
    expect(submitBtn).toBeDisabled();

    const confirmInput = screen.getByTestId('approve-confirmation');
    fireEvent.change(confirmInput, { target: { value: 'vm-prod-01' } });
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(approveSpy).toHaveBeenCalledWith(
        'plan-1',
        expect.objectContaining({
          version: 2,
          spec_hash: 'hash-abc',
          acknowledge_risks: true,
          confirmation: 'vm-prod-01',
        })
      );
    });
  });
});
