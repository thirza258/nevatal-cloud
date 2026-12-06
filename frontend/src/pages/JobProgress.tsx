import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ProvisioningJob } from '../types';
import {
  AlertBanner,
  Button,
  ErrorState,
  PageHeader,
  Panel,
  PanelHeader,
  Progress,
  Skeleton,
  StatusBadge,
} from '../components/ui';

interface JobProgressProps {
  jobId: string;
  onNavigate: (path: string, param?: string) => void;
}

const PROVISIONING_STAGES = [
  { key: 'queued', label: 'Request Accepted & Resource Reservation', desc: 'Quota verified and job queued for worker execution' },
  { key: 'cloning_template', label: 'Template Cloning', desc: 'Cloning verified OS template on Proxmox storage' },
  { key: 'configuring_hardware', label: 'Hardware Configuration', desc: 'Applying vCPU, memory, and disk allocation' },
  { key: 'configuring_cloud_init', label: 'Cloud-Init Configuration', desc: 'Injecting hostname and authorized SSH public keys' },
  { key: 'starting_vm', label: 'Instance Startup', desc: 'Booting virtual machine on hypervisor node' },
  { key: 'waiting_for_network', label: 'IP Discovery', desc: 'Acquiring IP lease via QEMU guest agent' },
  { key: 'completed', label: 'Final Verification', desc: 'Instance is online and ready for connection' },
] as const;

export const JobProgress: React.FC<JobProgressProps> = ({ jobId, onNavigate }) => {
  const [job, setJob] = useState<ProvisioningJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJob = useCallback(async () => {
    try {
      const data = await apiRequest<ProvisioningJob>(`/jobs/${jobId}`);
      setJob(data);
      setError(null);
      return data;
    } catch (err: any) {
      setError(err?.message || 'Unable to retrieve provisioning job status.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    let active = true;
    void fetchJob();
    const interval = window.setInterval(async () => {
      const latest = await fetchJob();
      if (active && latest && (latest.status === 'completed' || latest.status === 'failed')) {
        window.clearInterval(interval);
      }
    }, 1500);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [fetchJob]);

  const getStageState = (stageKey: string, idx: number): 'done' | 'active' | 'failed' | 'pending' => {
    if (!job) return 'pending';
    if (job.status === 'completed') return 'done';
    const currentIdx = PROVISIONING_STAGES.findIndex((s) => s.key === job.current_step);
    const activeIdx = currentIdx === -1 ? 0 : currentIdx;
    if (job.status === 'failed') {
      if (idx < activeIdx) return 'done';
      if (idx === activeIdx) return 'failed';
      return 'pending';
    }
    if (idx < activeIdx) return 'done';
    if (idx === activeIdx) return 'active';
    return 'pending';
  };

  if (loading && !job) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate('/dashboard/instances')}
          leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          Back to Instances
        </Button>
        <ErrorState
          title="Unable to load job progress"
          message={error}
          onRetry={() => void fetchJob()}
        />
      </div>
    );
  }

  const progressValue = typeof job?.progress_percent === 'number' ? job.progress_percent : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        title={
          job?.status === 'completed'
            ? 'Instance Provisioned'
            : job?.status === 'failed'
              ? 'Provisioning Failed'
              : 'Provisioning in Progress'
        }
        description={`Job ID: ${jobId}`}
        badge={job ? <StatusBadge status={job.status} /> : undefined}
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
      />

      <Panel padding="none">
        <PanelHeader
          title="Provisioning Pipeline"
          subtitle={
            job?.started_at
              ? `Started ${new Date(job.started_at).toLocaleTimeString()}${
                  job.completed_at
                    ? ` · Completed ${new Date(job.completed_at).toLocaleTimeString()}`
                    : ''
                }`
              : 'Waiting for worker dispatch'
          }
          actions={
            <Button
              variant="ghost"
              size="xs"
              onClick={() => void fetchJob()}
              leftIcon={<RefreshCw className="w-3 h-3" />}
            >
              Refresh
            </Button>
          }
        />

        <div className="p-5 space-y-6">
          <Progress
            label={`Current step: ${job?.current_step || 'queued'}`}
            value={progressValue}
            max={100}
            tone={
              job?.status === 'completed'
                ? 'success'
                : job?.status === 'failed'
                  ? 'danger'
                  : 'primary'
            }
          />

          {job?.status === 'failed' && (
            <AlertBanner tone="error" title={job.error_code || 'PROVISIONING_FAILED'}>
              {job.error_message || 'An unexpected hypervisor error occurred.'}
            </AlertBanner>
          )}

          <ol className="space-y-4">
            {PROVISIONING_STAGES.map((stage, idx) => {
              const state = getStageState(stage.key, idx);
              return (
                <li key={stage.key} className="flex items-start gap-3">
                  <div className="mt-0.5 flex-shrink-0">
                    {state === 'done' ? (
                      <div className="w-5 h-5 rounded-full bg-[var(--nc-success-bg)] border border-[var(--nc-success-border)] text-[var(--nc-success)] flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                    ) : state === 'active' ? (
                      <div className="w-5 h-5 rounded-full bg-[var(--nc-info-bg)] border border-[var(--nc-info-border)] text-[var(--nc-info)] flex items-center justify-center">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      </div>
                    ) : state === 'failed' ? (
                      <div className="w-5 h-5 rounded-full bg-[var(--nc-danger-bg)] border border-[var(--nc-danger-border)] text-[var(--nc-danger)] flex items-center justify-center">
                        <AlertTriangle className="w-3 h-3" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-[var(--nc-text-muted)] flex items-center justify-center">
                        <Clock className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-[13px] font-semibold ${
                        state === 'active'
                          ? 'text-[var(--nc-primary)]'
                          : state === 'failed'
                            ? 'text-[var(--nc-danger)]'
                            : state === 'done'
                              ? 'text-[var(--nc-text-primary)]'
                              : 'text-[var(--nc-text-muted)]'
                      }`}
                    >
                      {stage.label}
                    </div>
                    <div className="text-[12px] text-[var(--nc-text-muted)] mt-0.5">
                      {stage.desc}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="pt-4 border-t border-[var(--nc-border-subtle)] flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('/dashboard/instances')}
            >
              View All Instances
            </Button>

            {job?.status === 'completed' && job.instance_id && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onNavigate('/dashboard/instances', job.instance_id)}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Open Instance Details
              </Button>
            )}

            {job?.status === 'failed' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onNavigate('/dashboard/instances/new')}
              >
                Deploy Again
              </Button>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
};
