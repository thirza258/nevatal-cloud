import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  Clock,
  Container,
  Copy,
  Cpu,
  HardDrive,
  Network,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  Sliders,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { getUserInstanceMetrics } from '../lib/observabilityApi';
import type {
  AuditLog,
  ConsoleTicket,
  Instance,
  InstanceMetrics,
  InstanceSnapshot,
  ObservabilityMetric,
  QuotaUsage,
} from '../types';
import {
  AlertBanner,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  ErrorState,
  Input,
  PageHeader,
  Panel,
  PanelHeader,
  Progress,
  Skeleton,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { DockerViewer } from '../components/docker/DockerViewer';
import { InstanceDomainsCard } from '../components/domains/InstanceDomainsCard';

interface InstanceDetailsProps {
  instanceId: string;
  onNavigate: (path: string, param?: string) => void;
}

type DetailTab = 'overview' | 'metrics' | 'access' | 'console' | 'snapshots' | 'resize' | 'docker';

const TRANSITION_STATES = new Set([
  'queued',
  'provisioning',
  'starting',
  'stopping',
  'restarting',
  'deleting',
]);

export const InstanceDetails: React.FC<InstanceDetailsProps> = ({ instanceId, onNavigate }) => {
  const { notify } = useToast();
  const [instance, setInstance] = useState<Instance | null>(null);
  const [metrics, setMetrics] = useState<InstanceMetrics | null>(null);
  const [metricSeries, setMetricSeries] = useState<ObservabilityMetric[]>([]);
  const [activity, setActivity] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  // Confirmation dialogs
  const [confirmPower, setConfirmPower] = useState<'shutdown' | 'restart' | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Snapshots state
  const [snapshots, setSnapshots] = useState<InstanceSnapshot[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [showCreateSnapshotModal, setShowCreateSnapshotModal] = useState(false);
  const [snapName, setSnapName] = useState('');
  const [snapDesc, setSnapDesc] = useState('');
  const [snapRam, setSnapRam] = useState(false);
  const [creatingSnapshot, setCreatingSnapshot] = useState(false);
  const [snapError, setSnapError] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<string | null>(null);
  const [restoringSnapshot, setRestoringSnapshot] = useState(false);
  const [deleteSnapTarget, setDeleteSnapTarget] = useState<string | null>(null);
  const [deletingSnap, setDeletingSnap] = useState(false);

  // Resize state
  const [quota, setQuota] = useState<QuotaUsage | null>(null);
  const [resizeVCPUs, setResizeVCPUs] = useState(2);
  const [resizeMemoryMB, setResizeMemoryMB] = useState(2048);
  const [resizeDiskGB, setResizeDiskGB] = useState(40);
  const [resizing, setResizing] = useState(false);
  const [resizeError, setResizeError] = useState<string | null>(null);
  const [resizeSuccess, setResizeSuccess] = useState(false);

  // Console state
  const [consoleTicket, setConsoleTicket] = useState<ConsoleTicket | null>(null);
  const [consoleCommand, setConsoleCommand] = useState('');
  const [consoleHistory, setConsoleHistory] = useState<Array<{ cmd: string; output: string }>>([]);

  const fetchInstanceData = useCallback(async () => {
    try {
      const instData = await apiRequest<Instance>(`/instances/${instanceId}`);
      setInstance(instData);
      setLoadError(null);

      const [metricData, activityData] = await Promise.all([
        apiRequest<InstanceMetrics>(`/instances/${instanceId}/metrics`).catch(() => null),
        apiRequest<AuditLog[]>(`/instances/${instanceId}/activity`).catch(() => []),
      ]);
      if (metricData) setMetrics(metricData);
      setActivity(Array.isArray(activityData) ? activityData : []);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load instance details.');
    } finally {
      setLoading(false);
    }
  }, [instanceId]);

  const fetchSnapshots = useCallback(async () => {
    setLoadingSnapshots(true);
    try {
      const snaps = await apiRequest<InstanceSnapshot[]>(`/instances/${instanceId}/snapshots`);
      setSnapshots(Array.isArray(snaps) ? snaps : []);
    } catch (err: any) {
      notify({
        tone: 'error',
        title: 'Failed to load snapshots',
        message: err?.message || 'Hypervisor snapshot list unavailable.',
      });
    } finally {
      setLoadingSnapshots(false);
    }
  }, [instanceId, notify]);

  const fetchQuotaAndInitResize = useCallback(async () => {
    try {
      const q = await apiRequest<QuotaUsage>('/usage');
      setQuota(q);
      if (instance) {
        setResizeVCPUs(instance.vcpus);
        setResizeMemoryMB(instance.memory_mb);
        setResizeDiskGB(instance.disk_gb);
      }
    } catch {
      // Handled gracefully
    }
  }, [instance]);

  const fetchConsoleTicket = useCallback(async () => {
    try {
      const ticket = await apiRequest<ConsoleTicket>(`/instances/${instanceId}/console`);
      setConsoleTicket(ticket);
    } catch {
      setConsoleTicket(null);
    }
  }, [instanceId]);

  useEffect(() => {
    void fetchInstanceData();
    const interval = window.setInterval(() => void fetchInstanceData(), 5000);
    return () => window.clearInterval(interval);
  }, [fetchInstanceData]);

  useEffect(() => {
    if (activeTab === 'snapshots') {
      void fetchSnapshots();
    } else if (activeTab === 'resize') {
      void fetchQuotaAndInitResize();
    } else if (activeTab === 'console') {
      void fetchConsoleTicket();
    } else if (activeTab === 'metrics') {
      getUserInstanceMetrics(instanceId, 60)
        .then((res) => setMetricSeries(Array.isArray(res) ? res : []))
        .catch(() => setMetricSeries([]));
    }
  }, [activeTab, fetchSnapshots, fetchQuotaAndInitResize, fetchConsoleTicket, instanceId]);

  const handleLifecycleAction = async (action: 'start' | 'shutdown' | 'restart') => {
    setActionLoading(action);
    try {
      await apiRequest(`/instances/${instanceId}/${action}`, { method: 'POST' });
      notify({
        tone: 'success',
        title: `Instance ${action} initiated`,
        message: `${instance?.name || 'Instance'} is processing ${action}.`,
      });
      setConfirmPower(null);
      await fetchInstanceData();
    } catch (err: any) {
      notify({
        tone: 'error',
        title: `Failed to ${action} instance`,
        message: err?.message || 'Operation rejected by control plane.',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiRequest(`/instances/${instanceId}`, { method: 'DELETE' });
      notify({
        tone: 'success',
        title: 'Instance destroyed',
        message: `${instance?.name} has been scheduled for deletion.`,
      });
      onNavigate('/dashboard/instances');
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete instance.');
      setDeleting(false);
    }
  };

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingSnapshot(true);
    setSnapError(null);
    try {
      await apiRequest(`/instances/${instanceId}/snapshots`, {
        method: 'POST',
        body: JSON.stringify({
          name: snapName.trim(),
          description: snapDesc.trim(),
          includes_ram: snapRam,
        }),
      });
      setShowCreateSnapshotModal(false);
      setSnapName('');
      setSnapDesc('');
      setSnapRam(false);
      notify({ tone: 'success', title: 'Snapshot created', message: snapName.trim() });
      await fetchSnapshots();
    } catch (err: any) {
      setSnapError(err?.message || 'Failed to create snapshot.');
    } finally {
      setCreatingSnapshot(false);
    }
  };

  const handleRestoreSnapshot = async () => {
    if (!restoreTarget) return;
    setRestoringSnapshot(true);
    try {
      await apiRequest(`/instances/${instanceId}/snapshots/${restoreTarget}/restore`, {
        method: 'POST',
      });
      notify({
        tone: 'success',
        title: 'Snapshot restored',
        message: `Rolled back to "${restoreTarget}".`,
      });
      setRestoreTarget(null);
      await fetchInstanceData();
    } catch (err: any) {
      notify({
        tone: 'error',
        title: 'Restore failed',
        message: err?.message || 'Unable to rollback snapshot.',
      });
    } finally {
      setRestoringSnapshot(false);
    }
  };

  const handleDeleteSnapshot = async () => {
    if (!deleteSnapTarget) return;
    setDeletingSnap(true);
    try {
      await apiRequest(`/instances/${instanceId}/snapshots/${deleteSnapTarget}`, {
        method: 'DELETE',
      });
      notify({ tone: 'success', title: 'Snapshot deleted', message: deleteSnapTarget });
      setDeleteSnapTarget(null);
      await fetchSnapshots();
    } catch (err: any) {
      notify({
        tone: 'error',
        title: 'Delete failed',
        message: err?.message || 'Unable to delete snapshot.',
      });
    } finally {
      setDeletingSnap(false);
    }
  };

  const handleResize = async (e: React.FormEvent) => {
    e.preventDefault();
    setResizing(true);
    setResizeError(null);
    setResizeSuccess(false);
    try {
      await apiRequest(`/instances/${instanceId}/resize`, {
        method: 'POST',
        body: JSON.stringify({
          vcpus: Number(resizeVCPUs),
          memory_mb: Number(resizeMemoryMB),
          disk_gb: Number(resizeDiskGB),
        }),
      });
      setResizeSuccess(true);
      notify({ tone: 'success', title: 'Hardware configuration updated' });
      await fetchInstanceData();
      await fetchQuotaAndInitResize();
    } catch (err: any) {
      setResizeError(err?.message || 'Failed to resize instance.');
    } finally {
      setResizing(false);
    }
  };

  const handleConsoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = consoleCommand.trim();
    if (!cmd) return;
    if (cmd.toLowerCase() === 'clear') {
      setConsoleHistory([]);
      setConsoleCommand('');
      return;
    }

    let out = '';
    const lower = cmd.toLowerCase();
    if (lower.startsWith('ip')) {
      out = `eth0: inet ${instance?.private_ip || 'pending'}/24 scope global`;
    } else if (lower.startsWith('whoami')) {
      out = instance?.ssh_username || 'ubuntu';
    } else if (lower.startsWith('hostname')) {
      out = instance?.hostname || instance?.name || 'nevatal-vm';
    } else {
      out = `Use your SSH client (${sshCommand}) or Proxmox Termproxy ticket (${
        consoleTicket?.ticket ? 'issued' : 'unavailable'
      }) for an interactive shell session.`;
    }
    setConsoleHistory((prev) => [...prev, { cmd, output: out }]);
    setConsoleCommand('');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    notify({ tone: 'info', title: 'Copied to clipboard' });
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (loading && !instance) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-80" />
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (loadError && !instance) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate('/dashboard/instances')}
          leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          Back to instances
        </Button>
        <ErrorState
          title="Instance unavailable"
          message={loadError}
          onRetry={() => void fetchInstanceData()}
        />
      </div>
    );
  }

  if (!instance) {
    return (
      <div className="py-16 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[var(--nc-warning)] mx-auto" />
        <h2 className="text-[16px] font-semibold text-[var(--nc-text-primary)]">
          Instance not found
        </h2>
        <p className="text-[13px] text-[var(--nc-text-secondary)]">
          The requested virtual machine does not exist or has been removed.
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={() => onNavigate('/dashboard/instances')}
        >
          Return to Instances
        </Button>
      </div>
    );
  }

  const isTransitioning = TRANSITION_STATES.has(instance.status) || actionLoading !== null;
  const primaryIp = instance.public_ip || instance.private_ip;
  const sshCommand = primaryIp
    ? `ssh ${instance.ssh_username}@${primaryIp}`
    : `ssh ${instance.ssh_username}@<pending-ip>`;

  const tabs: { id: DetailTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: Server },
    { id: 'metrics', label: 'Metrics', icon: Activity },
    { id: 'access', label: 'Access & Network', icon: Terminal },
    { id: 'console', label: 'Console', icon: Terminal },
    { id: 'snapshots', label: 'Snapshots', icon: Camera },
    { id: 'resize', label: 'Configuration', icon: Sliders },
    { id: 'docker', label: 'Docker', icon: Container },
  ];

  const cpuPct = metrics?.available ? Math.min(100, (metrics.cpu_usage || 0) * 100) : 0;
  const memUsedMb = metrics?.available ? Math.round((metrics.memory_used || 0) / (1024 * 1024)) : 0;
  const memMaxMb = metrics?.available && metrics.memory_max
    ? Math.round(metrics.memory_max / (1024 * 1024))
    : instance.memory_mb;

  return (
    <div className="space-y-6">
      <PageHeader
        title={instance.name}
        description={`ID: ${instance.id} · Hostname: ${instance.hostname} · VMID #${instance.proxmox_vmid || '—'}`}
        badge={<StatusBadge status={instance.status} />}
        backAction={
          <button
            type="button"
            onClick={() => onNavigate('/dashboard/instances')}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Instances</span>
          </button>
        }
        actions={
          <>
            {instance.status === 'stopped' && (
              <Button
                variant="primary"
                size="sm"
                loading={actionLoading === 'start'}
                disabled={isTransitioning}
                onClick={() => void handleLifecycleAction('start')}
                leftIcon={<Play className="w-3.5 h-3.5" />}
              >
                Start
              </Button>
            )}
            {instance.status === 'running' && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isTransitioning}
                  onClick={() => setConfirmPower('shutdown')}
                  leftIcon={<Square className="w-3.5 h-3.5" />}
                >
                  Shutdown
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isTransitioning}
                  onClick={() => setConfirmPower('restart')}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Restart
                </Button>
              </>
            )}
            <Button
              variant="destructive"
              size="sm"
              disabled={actionLoading !== null}
              onClick={() => {
                setDeleteError(null);
                setShowDeleteModal(true);
              }}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Destroy
            </Button>
          </>
        }
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Instance sections"
        className="flex border-b border-[var(--nc-border)] gap-1 overflow-x-auto"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2.5 flex items-center gap-2 text-[13px] border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--nc-primary)] text-[var(--nc-primary)] font-semibold'
                  : 'border-transparent text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] font-medium'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            <Panel padding="none">
              <PanelHeader
                title="Compute & Infrastructure Specification"
                icon={<Server className="w-4 h-4" />}
              />
              <div className="p-5 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      vCPU
                    </span>
                    <span className="text-[18px] font-semibold text-[var(--nc-text-primary)] font-mono nc-tabular mt-1 block">
                      {instance.vcpus} Cores
                    </span>
                  </div>
                  <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      Memory
                    </span>
                    <span className="text-[18px] font-semibold text-[var(--nc-text-primary)] font-mono nc-tabular mt-1 block">
                      {Math.round(instance.memory_mb / 1024)} GB
                    </span>
                    <span className="text-[11px] text-[var(--nc-text-muted)] font-mono nc-tabular">
                      {instance.memory_mb} MB
                    </span>
                  </div>
                  <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      Storage
                    </span>
                    <span className="text-[18px] font-semibold text-[var(--nc-text-primary)] font-mono nc-tabular mt-1 block">
                      {instance.disk_gb} GB
                    </span>
                    <span className="text-[11px] text-[var(--nc-text-muted)]">ZFS Pool</span>
                  </div>
                  <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      Node / VMID
                    </span>
                    <span className="text-[14px] font-semibold text-[var(--nc-text-primary)] font-mono mt-1 block truncate">
                      {instance.node?.proxmox_node_name || 'pve-dell-r640'}
                    </span>
                    <span className="text-[11px] text-[var(--nc-text-muted)] font-mono nc-tabular">
                      #{instance.proxmox_vmid || '—'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--nc-border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      Operating System
                    </span>
                    <span className="text-[var(--nc-text-primary)] font-medium mt-0.5 block">
                      {instance.os_template?.name || 'Linux'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      SSH Username
                    </span>
                    <code className="text-[12px] text-[var(--nc-text-primary)] mt-0.5 block">
                      {instance.ssh_username}
                    </code>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                      Created Date
                    </span>
                    <span className="text-[var(--nc-text-primary)] nc-tabular mt-0.5 block">
                      {new Date(instance.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </Panel>

            {/* Live Guest Telemetry */}
            <Panel padding="none">
              <PanelHeader
                title="Live Guest Telemetry"
                subtitle="Reported via QEMU Guest Agent"
                icon={<Activity className="w-4 h-4 text-[var(--nc-primary)]" />}
                actions={
                  <Badge tone={metrics?.available ? 'success' : 'neutral'} size="sm" mono>
                    {metrics?.available ? 'QEMU Agent Active' : 'Unavailable'}
                  </Badge>
                }
              />
              <div className="p-5">
                {metrics && metrics.available ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="space-y-2">
                      <Progress
                        label="CPU Utilization"
                        value={cpuPct}
                        max={100}
                        detail={`${cpuPct.toFixed(1)}%`}
                        showPercent={false}
                      />
                    </div>
                    <div className="space-y-2">
                      <Progress
                        label="Memory Usage"
                        value={memUsedMb}
                        max={memMaxMb}
                        detail={`${memUsedMb} / ${memMaxMb} MB`}
                      />
                    </div>
                    <div className="p-3 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                          Guest Uptime
                        </span>
                        <span className="text-[16px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular">
                          {Math.floor((metrics.uptime || 0) / 3600)}h{' '}
                          {Math.floor(((metrics.uptime || 0) % 3600) / 60)}m
                        </span>
                      </div>
                      <Clock className="w-4 h-4 text-[var(--nc-success)]" />
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center text-[13px] text-[var(--nc-text-muted)]">
                    {metrics?.reason ||
                      'Live guest metrics are available when the virtual machine is running.'}
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* Right Column: SSH Access, Domains, Activity, Danger Zone */}
          <div className="space-y-6">
            <Panel padding="none">
              <PanelHeader title="SSH Access" icon={<Terminal className="w-4 h-4" />} />
              <div className="p-4 space-y-3.5 text-[13px]">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block mb-1">
                    Assigned IP
                  </span>
                  <code className="block px-3 py-2 rounded-[6px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-[13px] text-[var(--nc-text-primary)] nc-tabular">
                    {primaryIp || 'Pending DHCP lease'}
                  </code>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block mb-1">
                    Terminal Command
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={sshCommand}
                      aria-label="SSH connection command"
                      className="flex-1 h-[36px] px-3 rounded-[6px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-[12px] font-mono text-[var(--nc-text-primary)] select-all focus:outline-none"
                    />
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => copyToClipboard(sshCommand)}
                      title="Copy SSH command"
                      aria-label="Copy SSH command"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[var(--nc-success)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </Panel>

            <InstanceDomainsCard
              instanceId={instance.id}
              instanceStatus={instance.status}
              instanceIp={instance.private_ip}
              onNavigate={onNavigate}
            />

            <Panel padding="none">
              <PanelHeader title="Lifecycle Events" icon={<Clock className="w-4 h-4" />} />
              <div className="divide-y divide-[var(--nc-border-subtle)] max-h-60 overflow-y-auto">
                {activity.length === 0 ? (
                  <div className="p-6 text-center text-[12px] text-[var(--nc-text-muted)]">
                    No events logged yet.
                  </div>
                ) : (
                  activity.map((item) => (
                    <div key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-[12px]">
                      <div className="min-w-0">
                        <div className="font-mono font-medium text-[var(--nc-primary)] truncate">
                          {item.action}
                        </div>
                        <div className="text-[11px] text-[var(--nc-text-muted)] nc-tabular">
                          {new Date(item.created_at).toLocaleString()}
                        </div>
                      </div>
                      <StatusBadge status={item.result} size="sm" />
                    </div>
                  ))
                )}
              </div>
            </Panel>

            <Panel padding="md" className="border-[var(--nc-danger-border)]">
              <div className="flex items-center gap-2 text-[var(--nc-danger)] font-semibold text-[14px] mb-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Danger Zone</span>
              </div>
              <p className="text-[12px] text-[var(--nc-text-secondary)] mb-3.5 leading-relaxed">
                Permanently destroy this virtual machine and remove all attached virtual disks.
                Allocated quotas are released immediately upon completion.
              </p>
              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                onClick={() => {
                  setDeleteError(null);
                  setShowDeleteModal(true);
                }}
              >
                Destroy Instance
              </Button>
            </Panel>
          </div>
        </div>
      )}

      {/* TAB: METRICS */}
      {activeTab === 'metrics' && (
        <div className="space-y-6">
          <Panel padding="none">
            <PanelHeader
              title="Resource Utilization"
              subtitle="Live telemetry and recorded metric samples"
              icon={<Activity className="w-4 h-4" />}
            />
            <div className="p-5 space-y-5">
              {metrics?.available ? (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <div className="text-[11px] font-semibold uppercase text-[var(--nc-text-muted)]">
                      CPU Load
                    </div>
                    <div className="text-[20px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1">
                      {cpuPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <div className="text-[11px] font-semibold uppercase text-[var(--nc-text-muted)]">
                      Memory Used
                    </div>
                    <div className="text-[20px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1">
                      {memUsedMb} MB
                    </div>
                  </div>
                  <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <div className="text-[11px] font-semibold uppercase text-[var(--nc-text-muted)]">
                      Network In
                    </div>
                    <div className="text-[20px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1">
                      {metrics.net_in !== undefined
                        ? `${(metrics.net_in / (1024 * 1024)).toFixed(2)} MB`
                        : '—'}
                    </div>
                  </div>
                  <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                    <div className="text-[11px] font-semibold uppercase text-[var(--nc-text-muted)]">
                      Network Out
                    </div>
                    <div className="text-[20px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1">
                      {metrics.net_out !== undefined
                        ? `${(metrics.net_out / (1024 * 1024)).toFixed(2)} MB`
                        : '—'}
                    </div>
                  </div>
                </div>
              ) : (
                <AlertBanner tone="info">
                  {metrics?.reason || 'Instance must be running to report live guest metrics.'}
                </AlertBanner>
              )}

              <div>
                <h3 className="text-[13px] font-semibold text-[var(--nc-text-primary)] mb-2.5">
                  Recent Recorded Samples (Last 60m)
                </h3>
                {metricSeries.length === 0 ? (
                  <p className="text-[13px] text-[var(--nc-text-muted)]">
                    No historical metric points recorded for this interval yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-[var(--nc-border-subtle)] rounded-[8px]">
                    <table className="w-full text-left text-[12px]">
                      <thead className="bg-[var(--nc-bg-secondary)] border-b border-[var(--nc-border)] text-[11px] uppercase text-[var(--nc-text-muted)]">
                        <tr>
                          <th className="py-2 px-3">Timestamp</th>
                          <th className="py-2 px-3">Metric</th>
                          <th className="py-2 px-3 text-right">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--nc-border-subtle)] font-mono nc-tabular">
                        {metricSeries.slice(-12).reverse().map((m) => (
                          <tr key={m.id}>
                            <td className="py-2 px-3 text-[var(--nc-text-secondary)]">
                              {new Date(m.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="py-2 px-3 text-[var(--nc-text-primary)]">{m.metric_name}</td>
                            <td className="py-2 px-3 text-right text-[var(--nc-primary)]">
                              {m.value.toFixed(2)} {m.unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB: ACCESS & NETWORK */}
      {activeTab === 'access' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Panel padding="none">
            <PanelHeader title="SSH Connection Instructions" icon={<Terminal className="w-4 h-4" />} />
            <div className="p-5 space-y-4 text-[13px]">
              <p className="text-[var(--nc-text-secondary)] leading-relaxed">
                Authenticate using the SSH key selected during provisioning. Password authentication
                over SSH is disabled by default via Cloud-Init.
              </p>
              <div className="p-3 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] font-mono text-[12px] flex items-center justify-between gap-2">
                <span className="truncate text-[var(--nc-text-primary)]">{sshCommand}</span>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => copyToClipboard(sshCommand)}
                  leftIcon={copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                >
                  Copy
                </Button>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-[12px]">
                <div>
                  <dt className="text-[var(--nc-text-muted)]">Username</dt>
                  <dd className="font-mono text-[var(--nc-text-primary)] mt-0.5">
                    {instance.ssh_username}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--nc-text-muted)]">Port</dt>
                  <dd className="font-mono text-[var(--nc-text-primary)] mt-0.5">22 / TCP</dd>
                </div>
              </dl>
            </div>
          </Panel>

          <Panel padding="none">
            <PanelHeader title="Networking Details" icon={<Network className="w-4 h-4" />} />
            <div className="p-5 space-y-3 text-[13px]">
              <dl className="divide-y divide-[var(--nc-border-subtle)]">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[var(--nc-text-secondary)]">Private IPv4</dt>
                  <dd className="font-mono text-[var(--nc-text-primary)] nc-tabular">
                    {instance.private_ip || 'Pending'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[var(--nc-text-secondary)]">Public IPv4</dt>
                  <dd className="font-mono text-[var(--nc-text-primary)] nc-tabular">
                    {instance.public_ip || 'NAT / Private bridge'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[var(--nc-text-secondary)]">Hostname</dt>
                  <dd className="font-mono text-[var(--nc-text-primary)]">{instance.hostname}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[var(--nc-text-secondary)]">Hypervisor Node</dt>
                  <dd className="font-mono text-[var(--nc-text-primary)]">
                    {instance.node?.proxmox_node_name || 'pve-dell-r640'}
                  </dd>
                </div>
              </dl>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB: CONSOLE */}
      {activeTab === 'console' && (
        <Panel padding="none">
          <PanelHeader
            title="Guest Console Session"
            subtitle="Proxmox Termproxy / VNC ticket status and quick diagnostics"
            icon={<Terminal className="w-4 h-4" />}
            actions={
              <Badge tone={consoleTicket ? 'success' : 'neutral'} size="sm" mono>
                {consoleTicket ? `Ticket issued (${consoleTicket.user})` : 'No active ticket'}
              </Badge>
            }
          />
          <div className="p-4 bg-[#0B1220] text-[#E2E8F0] font-mono text-[12px] flex flex-col min-h-[360px]">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#263244] text-[#94A3B8]">
              <span>
                {instance.ssh_username}@{instance.hostname} ({instance.private_ip || 'no-ip'})
              </span>
              <button
                type="button"
                onClick={() => setConsoleHistory([])}
                className="text-[11px] hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[300px]">
              <p className="text-[#94A3B8]">
                Console ticket state: {consoleTicket ? `Port ${consoleTicket.port} ready` : 'Not acquired'}.
                Enter quick inspection commands (`ip`, `whoami`, `hostname`, `clear`) or connect directly via{' '}
                <code className="text-[#60A5FA]">{sshCommand}</code>.
              </p>
              {consoleHistory.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="text-[#4ADE80]">$ {item.cmd}</div>
                  <pre className="text-[#CBD5E1] whitespace-pre-wrap pl-3">{item.output}</pre>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleConsoleSubmit}
              className="pt-2.5 border-t border-[#263244] flex items-center gap-2"
            >
              <span className="text-[#4ADE80]">$</span>
              <input
                type="text"
                value={consoleCommand}
                onChange={(e) => setConsoleCommand(e.target.value)}
                placeholder={
                  instance.status === 'running'
                    ? 'Enter command...'
                    : 'Start instance to use console...'
                }
                disabled={instance.status !== 'running'}
                className="flex-1 bg-transparent border-none outline-none text-[#F1F5F9] placeholder:text-[#64748B]"
              />
              <Button
                type="submit"
                variant="primary"
                size="xs"
                disabled={instance.status !== 'running'}
                leftIcon={<Send className="w-3 h-3" />}
              >
                Run
              </Button>
            </form>
          </div>
        </Panel>
      )}

      {/* TAB: SNAPSHOTS */}
      {activeTab === 'snapshots' && (
        <Panel padding="none">
          <PanelHeader
            title="Virtual Machine Snapshots"
            subtitle="Point-in-time hypervisor snapshots capturing disk and optional RAM state"
            icon={<Camera className="w-4 h-4" />}
            actions={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setSnapError(null);
                  setShowCreateSnapshotModal(true);
                }}
                leftIcon={<Camera className="w-3.5 h-3.5" />}
              >
                Take Snapshot
              </Button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[var(--nc-bg-secondary)] border-b border-[var(--nc-border)] text-[11px] uppercase tracking-wider text-[var(--nc-text-muted)]">
                <tr>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Memory State</th>
                  <th className="py-2.5 px-4">Created</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nc-border-subtle)]">
                {loadingSnapshots ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[var(--nc-text-muted)]">
                      Loading snapshots...
                    </td>
                  </tr>
                ) : snapshots.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[var(--nc-text-muted)]">
                      No snapshots created for this instance yet.
                    </td>
                  </tr>
                ) : (
                  snapshots.map((snap) => (
                    <tr key={snap.id} className="hover:bg-[var(--nc-bg-secondary)]/60">
                      <td className="py-3 px-4 font-mono font-semibold text-[var(--nc-text-primary)]">
                        {snap.name}
                      </td>
                      <td className="py-3 px-4 text-[var(--nc-text-secondary)]">
                        {snap.description || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={snap.includes_ram ? 'info' : 'neutral'} size="sm">
                          {snap.includes_ram ? 'Disk + RAM' : 'Disk Only'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[var(--nc-text-secondary)] nc-tabular">
                        {new Date(snap.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => setRestoreTarget(snap.name)}
                          >
                            Rollback
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteSnapTarget(snap.name)}
                            aria-label={`Delete snapshot ${snap.name}`}
                            className="hover:text-[var(--nc-danger)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* TAB: CONFIGURATION / RESIZE */}
      {activeTab === 'resize' && (
        <Panel padding="none">
          <PanelHeader
            title="Hardware Configuration & Resize"
            subtitle="Modify allocated vCPU, memory, or expand disk volume (instance must be stopped)"
            icon={<Sliders className="w-4 h-4" />}
          />
          <div className="p-5 space-y-5">
            {instance.status !== 'stopped' && (
              <AlertBanner
                tone="warning"
                title="Instance is currently running"
                action={
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setConfirmPower('shutdown')}
                  >
                    Shutdown
                  </Button>
                }
              >
                Power down the instance before resizing hardware allocations to prevent filesystem corruption.
              </AlertBanner>
            )}

            {resizeError && <AlertBanner tone="error">{resizeError}</AlertBanner>}
            {resizeSuccess && (
              <AlertBanner tone="success">
                Hardware configuration updated successfully.
              </AlertBanner>
            )}

            <form onSubmit={handleResize} className="space-y-5 max-w-2xl">
              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
                  <label className="font-medium text-[var(--nc-text-primary)]">vCPU Allocation</label>
                  <span className="font-mono font-semibold text-[var(--nc-primary)] nc-tabular">
                    {resizeVCPUs} Cores
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={Math.min(16, quota ? quota.max_vcpus : 8)}
                  step={1}
                  value={resizeVCPUs}
                  onChange={(e) => setResizeVCPUs(Number(e.target.value))}
                  disabled={instance.status !== 'stopped'}
                  className="w-full accent-[var(--nc-primary)] disabled:opacity-45"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
                  <label className="font-medium text-[var(--nc-text-primary)]">Memory (RAM)</label>
                  <span className="font-mono font-semibold text-[var(--nc-primary)] nc-tabular">
                    {Math.round(resizeMemoryMB / 1024)} GB ({resizeMemoryMB} MB)
                  </span>
                </div>
                <input
                  type="range"
                  min={1024}
                  max={Math.min(32768, quota ? quota.max_memory_mb : 16384)}
                  step={1024}
                  value={resizeMemoryMB}
                  onChange={(e) => setResizeMemoryMB(Number(e.target.value))}
                  disabled={instance.status !== 'stopped'}
                  className="w-full accent-[var(--nc-primary)] disabled:opacity-45"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
                  <label className="font-medium text-[var(--nc-text-primary)]">
                    Storage Volume (Expand Only)
                  </label>
                  <span className="font-mono font-semibold text-[var(--nc-primary)] nc-tabular">
                    {resizeDiskGB} GB SSD
                  </span>
                </div>
                <input
                  type="range"
                  min={instance.disk_gb}
                  max={Math.min(500, quota ? quota.max_storage_gb : 120)}
                  step={10}
                  value={resizeDiskGB}
                  onChange={(e) => setResizeDiskGB(Number(e.target.value))}
                  disabled={instance.status !== 'stopped'}
                  className="w-full accent-[var(--nc-primary)] disabled:opacity-45"
                />
                <p className="text-[11px] text-[var(--nc-text-muted)]">
                  Minimum {instance.disk_gb} GB (disk shrinking is disabled).
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--nc-border-subtle)] flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={resizing}
                  disabled={instance.status !== 'stopped'}
                >
                  Apply Configuration
                </Button>
              </div>
            </form>
          </div>
        </Panel>
      )}

      {/* TAB: DOCKER */}
      {activeTab === 'docker' && <DockerViewer scope="customer" instanceId={instanceId} />}

      {/* Snapshot Create Dialog */}
      <Dialog
        isOpen={showCreateSnapshotModal}
        onClose={() => setShowCreateSnapshotModal(false)}
        title="Take Instance Snapshot"
        description="Create a point-in-time snapshot in Proxmox VE."
      >
        <form onSubmit={handleCreateSnapshot} className="space-y-4">
          {snapError && <AlertBanner tone="error">{snapError}</AlertBanner>}
          <Input
            label="Snapshot Name"
            required
            monospace
            pattern="^[a-zA-Z0-9_\-]+$"
            value={snapName}
            onChange={(e) => setSnapName(e.target.value)}
            placeholder="pre-upgrade-backup"
            helperText="Alphanumeric characters, hyphens, and underscores only."
          />
          <Textarea
            label="Description"
            rows={2}
            value={snapDesc}
            onChange={(e) => setSnapDesc(e.target.value)}
            placeholder="Optional notes about system state..."
          />
          <label className="flex items-center gap-2 text-[13px] text-[var(--nc-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={snapRam}
              onChange={(e) => setSnapRam(e.target.checked)}
              className="rounded accent-[var(--nc-primary)]"
            />
            <span>Include live memory (RAM) state</span>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--nc-border-subtle)]">
            <Button variant="secondary" size="sm" onClick={() => setShowCreateSnapshotModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={creatingSnapshot}>
              Create Snapshot
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Lifecycle Confirmations */}
      <ConfirmDialog
        isOpen={confirmPower !== null}
        onClose={() => setConfirmPower(null)}
        onConfirm={() => {
          if (confirmPower) return handleLifecycleAction(confirmPower);
        }}
        title={confirmPower === 'shutdown' ? 'Shutdown Virtual Machine' : 'Restart Virtual Machine'}
        description={
          confirmPower === 'shutdown'
            ? `Send a graceful ACPI shutdown signal to "${instance.name}"? Active SSH sessions and running services will be stopped.`
            : `Restart "${instance.name}"? Active connections will be briefly interrupted.`
        }
        confirmLabel={confirmPower === 'shutdown' ? 'Shutdown Instance' : 'Restart Instance'}
        variant="primary"
        loading={actionLoading !== null}
      />

      <ConfirmDialog
        isOpen={restoreTarget !== null}
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleRestoreSnapshot}
        title="Rollback to Snapshot"
        description={`Restore "${instance.name}" to snapshot "${restoreTarget}"? Any changes made after this snapshot was taken will be lost.`}
        confirmLabel="Confirm Rollback"
        loading={restoringSnapshot}
      />

      <ConfirmDialog
        isOpen={deleteSnapTarget !== null}
        onClose={() => setDeleteSnapTarget(null)}
        onConfirm={handleDeleteSnapshot}
        title="Delete Snapshot"
        description={`Permanently delete snapshot "${deleteSnapTarget}" from Proxmox storage?`}
        confirmLabel="Delete Snapshot"
        loading={deletingSnap}
      />

      <ConfirmDialog
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Destroy Virtual Machine"
        description={`This action is permanent and cannot be undone. Type "${instance.name}" to destroy this virtual machine and release its quota.`}
        confirmLabel="Confirm & Destroy"
        requireTypedText={instance.name}
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
};
