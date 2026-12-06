import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Key,
  Layers,
  Play,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Server,
  Sparkles,
  Square,
  Workflow,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { DashboardSummary, Instance } from '../types';
import {
  AlertBanner,
  Button,
  DataTable,
  type DataTableColumn,
  ErrorState,
  PageHeader,
  Panel,
  PanelHeader,
  ProgressBar,
  Skeleton,
  StatsCard,
  StatusBadge,
  useToast,
} from '../components/ui';

interface DashboardProps {
  onNavigate: (path: string, param?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { notify } = useToast();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');

  const fetchSummary = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    try {
      const res = await apiRequest<DashboardSummary>('/dashboard');
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Unable to fetch dashboard summary from the control plane.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchSummary();
    const interval = window.setInterval(() => void fetchSummary(false), 8000);
    return () => window.clearInterval(interval);
  }, [fetchSummary]);

  const handleLifecycleAction = async (
    e: React.MouseEvent,
    inst: Instance,
    action: 'start' | 'shutdown' | 'restart'
  ) => {
    e.stopPropagation();
    setActionBusyId(inst.id);
    try {
      await apiRequest(`/instances/${inst.id}/${action}`, { method: 'POST' });
      notify({
        tone: 'success',
        title: `Instance ${action} requested`,
        message: `${inst.name} is processing ${action}.`,
      });
      await fetchSummary(false);
    } catch (err: any) {
      notify({
        tone: 'error',
        title: `Failed to ${action} ${inst.name}`,
        message: err?.message || 'Control plane rejected the operation.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const usage = data?.usage;
  const quotaWarnings = useMemo(() => {
    if (!usage) return [];
    const warnings: string[] = [];
    if (usage.max_instances > 0 && usage.used_instances >= usage.max_instances) {
      warnings.push('Instance count quota reached');
    }
    if (usage.max_vcpus > 0 && usage.used_vcpus >= usage.max_vcpus) {
      warnings.push('vCPU quota exhausted');
    }
    if (usage.max_memory_mb > 0 && usage.used_memory_mb >= usage.max_memory_mb) {
      warnings.push('Memory quota exhausted');
    }
    if (usage.max_storage_gb > 0 && usage.used_storage_gb >= usage.max_storage_gb) {
      warnings.push('Storage quota exhausted');
    }
    return warnings;
  }, [usage]);

  const instanceColumns: DataTableColumn<Instance>[] = [
    {
      key: 'name',
      header: 'Instance',
      sortable: true,
      sortValue: (inst) => inst.name,
      render: (inst) => (
        <div className="min-w-0">
          <div className="font-semibold text-[var(--nc-text-primary)] truncate">{inst.name}</div>
          <div className="text-[11px] font-mono text-[var(--nc-text-muted)] truncate">
            {inst.os_template?.distribution || 'Linux'} {inst.os_template?.version || ''}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (inst) => inst.status,
      render: (inst) => <StatusBadge status={inst.status} size="sm" />,
    },
    {
      key: 'ip',
      header: 'IP Address',
      render: (inst) => {
        const ip = inst.public_ip || inst.private_ip;
        return ip ? (
          <span className="font-mono text-[12px] text-[var(--nc-text-primary)] nc-tabular">
            {ip}
          </span>
        ) : (
          <span className="text-[12px] text-[var(--nc-text-muted)] font-mono">—</span>
        );
      },
    },
    {
      key: 'vcpus',
      header: 'vCPU',
      align: 'right',
      sortable: true,
      sortValue: (inst) => inst.vcpus,
      render: (inst) => <span className="font-mono text-[12px] nc-tabular">{inst.vcpus}</span>,
    },
    {
      key: 'memory',
      header: 'RAM',
      align: 'right',
      sortable: true,
      sortValue: (inst) => inst.memory_mb,
      render: (inst) => (
        <span className="font-mono text-[12px] nc-tabular">
          {Math.round(inst.memory_mb / 1024)} GB
        </span>
      ),
    },
    {
      key: 'storage',
      header: 'Storage',
      align: 'right',
      sortable: true,
      sortValue: (inst) => inst.disk_gb,
      render: (inst) => (
        <span className="font-mono text-[12px] nc-tabular">{inst.disk_gb} GB</span>
      ),
    },
    {
      key: 'created',
      header: 'Created',
      sortable: true,
      sortValue: (inst) => new Date(inst.created_at).getTime(),
      render: (inst) => (
        <span className="text-[12px] text-[var(--nc-text-secondary)] nc-tabular whitespace-nowrap">
          {new Date(inst.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (inst) => (
        <div
          className="inline-flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {inst.status === 'stopped' && (
            <Button
              variant="secondary"
              size="icon"
              disabled={actionBusyId === inst.id}
              onClick={(e) => handleLifecycleAction(e, inst, 'start')}
              title="Start instance"
              aria-label={`Start ${inst.name}`}
            >
              <Play className="w-3.5 h-3.5 text-[var(--nc-success)]" />
            </Button>
          )}
          {inst.status === 'running' && (
            <>
              <Button
                variant="secondary"
                size="icon"
                disabled={actionBusyId === inst.id}
                onClick={(e) => handleLifecycleAction(e, inst, 'shutdown')}
                title="Graceful shutdown"
                aria-label={`Shutdown ${inst.name}`}
              >
                <Square className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                disabled={actionBusyId === inst.id}
                onClick={(e) => handleLifecycleAction(e, inst, 'restart')}
                title="Restart instance"
                aria-label={`Restart ${inst.name}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-36" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description="Infrastructure inventory, resource quotas, and recent control plane operations"
        />
        <ErrorState
          title="Unable to load dashboard"
          message={error}
          onRetry={() => void fetchSummary(true)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Compute inventory, quota utilization, and operational activity across Proxmox VE"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void fetchSummary(true)}
              loading={refreshing}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate('/dashboard/instances/new')}
              leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
            >
              Deploy Instance
            </Button>
          </>
        }
      />

      {error && (
        <AlertBanner tone="warning" title="Background refresh warning">
          {error}
        </AlertBanner>
      )}

      {/* Top Infrastructure Summary (PRD 5.1) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatsCard
          title="Total Instances"
          value={data?.instances.total ?? 0}
          subtext="Provisioned VMs"
          icon={<Server className="w-4 h-4 text-[var(--nc-primary)]" />}
        />
        <StatsCard
          title="Running"
          value={data?.instances.running ?? 0}
          subtext="Active workloads"
          trend={data?.instances.running ? 'Online' : undefined}
          trendPositive
          icon={<Cpu className="w-4 h-4 text-[var(--nc-success)]" />}
        />
        <StatsCard
          title="Stopped"
          value={data?.instances.stopped ?? 0}
          subtext="Powered down"
          icon={<Layers className="w-4 h-4 text-[var(--nc-text-muted)]" />}
        />
        <StatsCard
          title="Allocated vCPU"
          value={usage ? `${usage.used_vcpus} / ${usage.max_vcpus}` : '—'}
          subtext="Reserved cores"
          icon={<Cpu className="w-4 h-4 text-[var(--nc-info)]" />}
        />
        <StatsCard
          title="Allocated Memory"
          value={
            usage
              ? `${Math.round(usage.used_memory_mb / 1024)} / ${Math.round(usage.max_memory_mb / 1024)} GB`
              : '—'
          }
          subtext="Reserved RAM"
          icon={<Server className="w-4 h-4 text-[var(--nc-info)]" />}
        />
        <StatsCard
          title="Storage Used"
          value={usage ? `${usage.used_storage_gb} / ${usage.max_storage_gb} GB` : '—'}
          subtext="ZFS virtual disks"
          icon={<HardDrive className="w-4 h-4 text-[var(--nc-warning)]" />}
        />
      </div>

      {/* Resource Usage & Quotas + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel padding="none" className="lg:col-span-2">
          <PanelHeader
            title="Resource Usage & Quotas"
            subtitle="Reserved capacity against your account limits"
            actions={
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('/dashboard/usage')}
                rightIcon={<ArrowRight className="w-3 h-3" />}
              >
                Quota Details
              </Button>
            }
          />
          <div className="p-5 space-y-4">
            {quotaWarnings.length > 0 && (
              <AlertBanner tone="warning" title="Quota limit reached">
                {quotaWarnings.join(' · ')}. Provisioning new resources may be blocked until you
                release capacity or request a quota increase.
              </AlertBanner>
            )}

            {usage ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <ProgressBar
                  label="vCPU Cores"
                  used={usage.used_vcpus}
                  total={usage.max_vcpus}
                  unit="vCPUs"
                />
                <ProgressBar
                  label="Memory (RAM)"
                  used={Math.round(usage.used_memory_mb / 1024)}
                  total={Math.round(usage.max_memory_mb / 1024)}
                  unit="GB"
                />
                <ProgressBar
                  label="Storage"
                  used={usage.used_storage_gb}
                  total={usage.max_storage_gb}
                  unit="GB"
                />
                <ProgressBar
                  label="Instances"
                  used={usage.used_instances}
                  total={usage.max_instances}
                  unit="VMs"
                />
              </div>
            ) : (
              <p className="text-[13px] text-[var(--nc-text-muted)]">
                Quota utilization data is currently unavailable.
              </p>
            )}
          </div>
        </Panel>

        {/* AI Cloud Agent & Quick Actions */}
        <Panel padding="none">
          <PanelHeader
            title="AI Cloud Agent & Quick Actions"
            icon={<Sparkles className="w-4 h-4 text-[var(--nc-primary)]" />}
            actions={
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('/dashboard/ai')}
                rightIcon={<ArrowRight className="w-3 h-3" />}
              >
                Open Agent
              </Button>
            }
          />
          <div className="p-4 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onNavigate('/dashboard/ai');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask AI Agent to plan a VM or app..."
                aria-label="Prompt AI Cloud Agent"
                className="flex-1 h-[36px] px-3 rounded-[6px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-[13px] text-[var(--nc-text-primary)] placeholder:text-[var(--nc-text-muted)] focus:outline-none focus:border-[var(--nc-primary)]"
              />
              <Button type="submit" variant="primary" size="sm">
                Ask
              </Button>
            </form>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/dashboard/instances/new')}
                leftIcon={<Server className="w-3.5 h-3.5" />}
                className="justify-start"
              >
                New VM
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/dashboard/apps/new')}
                leftIcon={<Globe className="w-3.5 h-3.5" />}
                className="justify-start"
              >
                Deploy App
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/dashboard/ssh-keys')}
                leftIcon={<Key className="w-3.5 h-3.5" />}
                className="justify-start"
              >
                SSH Keys
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/dashboard/storage')}
                leftIcon={<Database className="w-3.5 h-3.5" />}
                className="justify-start"
              >
                Storage
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/dashboard/automation/new')}
                leftIcon={<Workflow className="w-3.5 h-3.5" />}
                className="justify-start"
              >
                n8n Workflow
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/dashboard/observability')}
                leftIcon={<Activity className="w-3.5 h-3.5" />}
                className="justify-start"
              >
                Telemetry
              </Button>
            </div>
          </div>
        </Panel>
      </div>

      {/* Recent Instances + Recent Operations */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[var(--nc-text-primary)]">
              Recent Instances
            </h2>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onNavigate('/dashboard/instances')}
              rightIcon={<ArrowRight className="w-3 h-3" />}
            >
              View all instances
            </Button>
          </div>
          <DataTable
            data={data?.recent_instances || []}
            columns={instanceColumns}
            rowKey={(inst) => inst.id}
            onRowClick={(inst) => onNavigate('/dashboard/instances', inst.id)}
            pageSize={6}
            emptyIcon={<Server className="w-8 h-8" />}
            emptyTitle="No virtual machines yet"
            emptyDescription="Deploy your first Linux instance on the Dell PowerEdge R640 cluster."
            emptyAction={
              <Button
                variant="primary"
                size="sm"
                onClick={() => onNavigate('/dashboard/instances/new')}
                leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
              >
                Create Instance
              </Button>
            }
          />
        </div>

        {/* Recent Operations / Activity */}
        <Panel padding="none">
          <PanelHeader
            title="Recent Operations"
            icon={<Activity className="w-4 h-4" />}
            actions={
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('/dashboard/activity')}
              >
                Full Log
              </Button>
            }
          />
          <div className="divide-y divide-[var(--nc-border-subtle)]">
            {!data?.recent_activity || data.recent_activity.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[var(--nc-text-muted)]">
                No recent operations recorded.
              </div>
            ) : (
              data.recent_activity.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-[12px]"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-medium text-[var(--nc-text-primary)] truncate">
                      {item.action}
                    </div>
                    <div className="text-[11px] text-[var(--nc-text-muted)] font-mono mt-0.5 nc-tabular">
                      {item.resource_type} ·{' '}
                      {new Date(item.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </div>
                  </div>
                  <StatusBadge status={item.result} size="sm" />
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
};
