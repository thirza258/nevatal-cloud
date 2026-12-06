import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, HardDrive, Info, Layers, RefreshCw, Server } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { QuotaUsage } from '../types';
import {
  AlertBanner,
  Button,
  ErrorState,
  PageHeader,
  Panel,
  PanelHeader,
  ProgressBar,
  Skeleton,
} from '../components/ui';

export const UsageQuotas: React.FC = () => {
  const [usage, setUsage] = useState<QuotaUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsage = useCallback(async () => {
    try {
      const data = await apiRequest<QuotaUsage>('/usage');
      setUsage(data);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load quota usage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsage();
  }, [fetchUsage]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usage & Quotas"
        description="Authoritative allocation accounting enforced by the platform control plane"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchUsage()}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      {loading && !usage ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : error && !usage ? (
        <ErrorState message={error} onRetry={() => void fetchUsage()} />
      ) : usage ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Panel padding="none">
              <PanelHeader title="vCPU Compute Cores" icon={<Cpu className="w-4 h-4 text-[var(--nc-primary)]" />} />
              <div className="p-5 space-y-3">
                <ProgressBar
                  label="Allocated Virtual Cores"
                  used={usage.used_vcpus}
                  total={usage.max_vcpus}
                  unit="vCPUs"
                />
                <p className="text-[12px] text-[var(--nc-text-muted)] nc-tabular">
                  Available to allocate:{' '}
                  <strong className="text-[var(--nc-text-primary)] font-mono">
                    {Math.max(0, usage.max_vcpus - usage.used_vcpus)} vCPUs
                  </strong>
                </p>
              </div>
            </Panel>

            <Panel padding="none">
              <PanelHeader title="System Memory (RAM)" icon={<Server className="w-4 h-4 text-[var(--nc-info)]" />} />
              <div className="p-5 space-y-3">
                <ProgressBar
                  label="Allocated Memory"
                  used={Math.round(usage.used_memory_mb / 1024)}
                  total={Math.round(usage.max_memory_mb / 1024)}
                  unit="GB"
                />
                <p className="text-[12px] text-[var(--nc-text-muted)] nc-tabular">
                  Available to allocate:{' '}
                  <strong className="text-[var(--nc-text-primary)] font-mono">
                    {Math.max(0, Math.round((usage.max_memory_mb - usage.used_memory_mb) / 1024))} GB
                  </strong>{' '}
                  ({Math.max(0, usage.max_memory_mb - usage.used_memory_mb)} MB)
                </p>
              </div>
            </Panel>

            <Panel padding="none">
              <PanelHeader title="Storage Capacity (SSD)" icon={<HardDrive className="w-4 h-4 text-[var(--nc-success)]" />} />
              <div className="p-5 space-y-3">
                <ProgressBar
                  label="Allocated Virtual Disks"
                  used={usage.used_storage_gb}
                  total={usage.max_storage_gb}
                  unit="GB"
                />
                <p className="text-[12px] text-[var(--nc-text-muted)] nc-tabular">
                  Available to allocate:{' '}
                  <strong className="text-[var(--nc-text-primary)] font-mono">
                    {Math.max(0, usage.max_storage_gb - usage.used_storage_gb)} GB
                  </strong>
                </p>
              </div>
            </Panel>

            <Panel padding="none">
              <PanelHeader title="Virtual Machine Count" icon={<Layers className="w-4 h-4 text-[var(--nc-warning)]" />} />
              <div className="p-5 space-y-3">
                <ProgressBar
                  label="Active & Queued Instances"
                  used={usage.used_instances}
                  total={usage.max_instances}
                  unit="VMs"
                />
                <p className="text-[12px] text-[var(--nc-text-muted)] nc-tabular">
                  Available to launch:{' '}
                  <strong className="text-[var(--nc-text-primary)] font-mono">
                    {Math.max(0, usage.max_instances - usage.used_instances)} instances
                  </strong>
                </p>
              </div>
            </Panel>
          </div>

          <AlertBanner tone="info" title="Allocation Accounting Policy">
            Resource quotas measure <strong>reserved allocations</strong> rather than guest-level
            momentary utilization. Stopping an instance retains its allocated disk, CPU, and memory
            quota so it can reboot with guaranteed capacity on the Dell PowerEdge R640 cluster.
            Destroying an instance releases its quota back to your pool.
          </AlertBanner>
        </>
      ) : null}
    </div>
  );
};
