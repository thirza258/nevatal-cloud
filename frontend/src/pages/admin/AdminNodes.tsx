import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Server } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Panel,
  PanelHeader,
  Skeleton,
  StatusBadge,
} from '../../components/ui';

export const AdminNodes: React.FC = () => {
  const [nodes, setNodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNodes = useCallback(async () => {
    try {
      const data = await apiRequest<any[]>('/admin/nodes');
      setNodes(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to query hypervisor nodes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNodes();
  }, [fetchNodes]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hypervisor Nodes"
        description="Proxmox VE compute nodes, hardware inventory, and daemon telemetry"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchNodes()}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-56" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void fetchNodes()} />
      ) : nodes.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Server className="w-8 h-8" />}
            title="No hypervisor nodes registered"
            description="No Proxmox VE compute nodes were returned by the control plane."
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {nodes.map((n) => {
            const live = n.live_status;
            const totalRamGb = Math.round(
              (live?.memory?.total || n.total_memory_mb * 1024 * 1024) / (1024 * 1024 * 1024)
            );
            const storageDisplay =
              n.total_disk_gb >= 2400
                ? '2.5 TB'
                : n.total_disk_gb >= 1000
                  ? `${(n.total_disk_gb / 1000).toFixed(1)} TB`
                  : `${n.total_disk_gb} GB`;

            return (
              <Panel key={n.id} padding="none">
                <PanelHeader
                  title={n.name}
                  subtitle={`Node ID: ${n.proxmox_node_name} · Architecture: x86_64`}
                  icon={<Server className="w-4 h-4 text-[var(--nc-primary)]" />}
                  actions={<StatusBadge status={live ? 'online' : n.status || 'online'} size="sm" />}
                />
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                        Processor Threads
                      </span>
                      <span className="text-[18px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1 block">
                        {live?.cpuinfo?.cpus || n.total_cpu_threads || '—'} Threads
                      </span>
                      <span className="text-[12px] text-[var(--nc-text-muted)] mt-0.5 block">
                        {live?.cpuinfo?.model || 'Intel Xeon'}
                      </span>
                    </div>

                    <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                        Installed Memory
                      </span>
                      <span className="text-[18px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1 block">
                        {totalRamGb} GB RAM
                      </span>
                      <span className="text-[12px] text-[var(--nc-text-muted)] mt-0.5 block">
                        ECC Registered DDR4
                      </span>
                    </div>

                    <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)]">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] block">
                        Storage Capacity
                      </span>
                      <span className="text-[18px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular mt-1 block">
                        {storageDisplay}
                      </span>
                      <span className="text-[12px] font-mono text-[var(--nc-text-muted)] nc-tabular mt-0.5 block">
                        {n.total_disk_gb} GB across active pools
                      </span>
                    </div>
                  </div>

                  {live && (
                    <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[12px] text-[var(--nc-text-secondary)]">
                      <div>PVE: {live.pveversion}</div>
                      <div>Kernel: {live.kversion}</div>
                      <div className="nc-tabular">
                        Uptime: {Math.floor((live.uptime || 0) / 86400)} days
                      </div>
                    </div>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
};
