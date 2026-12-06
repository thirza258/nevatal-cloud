import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  HardDrive,
  RefreshCw,
  Server,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Badge,
  Button,
  ErrorState,
  PageHeader,
  Panel,
  PanelHeader,
  Progress,
  Skeleton,
  StatsCard,
  StatusBadge,
} from '../../components/ui';

export const AdminOverview: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await apiRequest<any>('/admin/overview');
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Unable to load cluster telemetry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchOverview();
    const interval = window.setInterval(() => void fetchOverview(false), 6000);
    return () => window.clearInterval(interval);
  }, [fetchOverview]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-80" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Admin Dashboard"
          description="Platform capacity, hypervisor telemetry, and cluster operations"
        />
        <ErrorState message={error} onRetry={() => void fetchOverview(true)} />
      </div>
    );
  }

  const nodeStatus = data?.node_status;
  const storageList = (data?.storage || []) as any[];
  const totalStorageBytes = storageList.reduce(
    (acc, s) => acc + (s.active ? s.total || 0 : 0),
    0
  );
  const usedStorageBytes = storageList.reduce(
    (acc, s) => acc + (s.active ? s.used || 0 : 0),
    0
  );
  const usedStorageGB = Math.round(usedStorageBytes / (1024 * 1024 * 1024));
  const totalStorageGB = Math.round(totalStorageBytes / (1024 * 1024 * 1024));

  const memUsedGB = Math.round((nodeStatus?.memory?.used || 0) / (1024 * 1024 * 1024));
  const memTotalGB = Math.round((nodeStatus?.memory?.total || 0) / (1024 * 1024 * 1024));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Real-time physical node capacity, tenant allocations, and provisioning queue health"
        badge={
          <Badge tone="info" mono>
            Node: {data?.node?.proxmox_node_name || 'pve-dell-r640'}
          </Badge>
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={refreshing}
            onClick={() => void fetchOverview(true)}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Users"
          value={data?.total_users ?? 0}
          subtext="Registered tenant accounts"
          icon={<Users className="w-4 h-4 text-[var(--nc-primary)]" />}
        />
        <StatsCard
          title="Total VMs"
          value={data?.total_instances ?? 0}
          subtext={`${data?.running_instances ?? 0} running · ${data?.stopped_instances ?? 0} stopped`}
          icon={<Server className="w-4 h-4 text-[var(--nc-success)]" />}
        />
        <StatsCard
          title="Active Jobs"
          value={data?.active_jobs ?? 0}
          subtext="Queue currently in flight"
          icon={<RefreshCw className="w-4 h-4 text-[var(--nc-info)]" />}
        />
        <StatsCard
          title="Failed Jobs"
          value={data?.failed_jobs ?? 0}
          subtext="Requires operator inspection"
          icon={<AlertTriangle className="w-4 h-4 text-[var(--nc-danger)]" />}
        />
      </div>

      {/* Physical Hypervisor Node Telemetry */}
      <Panel padding="none">
        <PanelHeader
          title="Dell PowerEdge R640 — Physical Hypervisor Telemetry"
          subtitle={
            nodeStatus
              ? `${nodeStatus.pveversion || 'Proxmox VE'} · Kernel ${nodeStatus.kversion || 'Linux'}`
              : 'Live node telemetry'
          }
          icon={<Cpu className="w-4 h-4 text-[var(--nc-primary)]" />}
          actions={<StatusBadge status={nodeStatus ? 'online' : 'degraded'} size="sm" />}
        />

        <div className="p-5">
          {nodeStatus ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] space-y-3">
                <Progress
                  label="CPU Load"
                  value={(nodeStatus.cpu || 0) * 100}
                  max={100}
                  detail={`${((nodeStatus.cpu || 0) * 100).toFixed(1)}%`}
                  showPercent={false}
                />
                <p className="text-[12px] font-mono text-[var(--nc-text-muted)] nc-tabular">
                  {nodeStatus.cpuinfo?.cpus || data?.node?.total_cpu_threads || '—'} Hardware Threads (
                  {nodeStatus.cpuinfo?.cores || '—'} Physical Cores)
                </p>
              </div>

              <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] space-y-3">
                <Progress
                  label="Memory (RAM)"
                  value={memUsedGB}
                  max={memTotalGB || 1}
                  detail={`${memUsedGB} / ${memTotalGB} GB`}
                />
                <p className="text-[12px] font-mono text-[var(--nc-text-muted)] nc-tabular">
                  {memTotalGB} GB ECC DDR4 Server Memory
                </p>
              </div>

              <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] space-y-3">
                <Progress
                  label={`Storage Pools (${storageList.length} Active)`}
                  value={usedStorageGB}
                  max={totalStorageGB || 1}
                  detail={`${usedStorageGB} / ${totalStorageGB} GB`}
                />
                <div className="flex flex-wrap gap-1.5">
                  {storageList.map((s: any) => (
                    <span
                      key={s.storage}
                      className="px-2 py-0.5 rounded-[5px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] text-[11px] font-mono text-[var(--nc-text-secondary)] nc-tabular"
                    >
                      <HardDrive className="w-3 h-3 inline mr-1 opacity-70" />
                      {s.storage}: {Math.round((s.total || 0) / (1024 * 1024 * 1024))} GB
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-[var(--nc-text-muted)] py-4 text-center">
              Live node telemetry is unavailable.
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
};
