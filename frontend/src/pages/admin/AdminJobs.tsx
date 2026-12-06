import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { ProvisioningJob } from '../../types';
import {
  AlertBanner,
  Badge,
  Button,
  DataTable,
  type DataTableColumn,
  Dialog,
  PageHeader,
  Progress,
  Select,
  StatusBadge,
  useToast,
} from '../../components/ui';

function formatDuration(started?: string, completed?: string): string {
  if (!started) return '—';
  const s = new Date(started).getTime();
  const e = completed ? new Date(completed).getTime() : Date.now();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return '—';
  const secs = Math.round((e - s) / 1000);
  if (secs < 60) return `${secs}s`;
  return `${Math.floor(secs / 60)}m ${secs % 60}s`;
}

export const AdminJobs: React.FC = () => {
  const { notify } = useToast();
  const [jobs, setJobs] = useState<ProvisioningJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedJob, setSelectedJob] = useState<ProvisioningJob | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      const data = await apiRequest<ProvisioningJob[]>('/admin/jobs');
      setJobs(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load provisioning job queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchJobs();
    const interval = window.setInterval(() => void fetchJobs(), 4000);
    return () => window.clearInterval(interval);
  }, [fetchJobs]);

  const handleRetry = async (e: React.MouseEvent, jobId: string) => {
    e.stopPropagation();
    setRetryingId(jobId);
    try {
      await apiRequest(`/admin/jobs/${jobId}/retry`, { method: 'POST' });
      notify({
        tone: 'success',
        title: 'Job re-queued',
        message: `Job ${jobId.slice(0, 8)} has been re-dispatched.`,
      });
      await fetchJobs();
    } catch (err: any) {
      notify({
        tone: 'error',
        title: 'Retry failed',
        message: err?.message || 'Unable to retry provisioning job.',
      });
    } finally {
      setRetryingId(null);
    }
  };

  const filtered = useMemo(
    () => jobs.filter((j) => (statusFilter === 'all' ? true : j.status === statusFilter)),
    [jobs, statusFilter]
  );

  const columns: DataTableColumn<ProvisioningJob>[] = [
    {
      key: 'id',
      header: 'Job ID',
      render: (job) => (
        <code className="text-[12px] text-[var(--nc-text-primary)] select-all">
          {job.id.slice(0, 12)}…
        </code>
      ),
    },
    {
      key: 'operation',
      header: 'Operation',
      sortable: true,
      sortValue: (j) => j.operation_type,
      render: (job) => (
        <Badge tone="info" size="sm" mono>
          <span className="uppercase">{job.operation_type}</span>
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (j) => j.status,
      render: (job) => <StatusBadge status={job.status} size="sm" />,
    },
    {
      key: 'step',
      header: 'Current Step',
      render: (job) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-secondary)]">
          {job.current_step}
        </span>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (job) => (
        <div className="w-28">
          <Progress
            value={job.progress_percent}
            max={100}
            size="sm"
            showPercent
            tone={
              job.status === 'completed'
                ? 'success'
                : job.status === 'failed'
                  ? 'danger'
                  : 'primary'
            }
          />
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      align: 'right',
      render: (job) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-secondary)] nc-tabular">
          {formatDuration(job.started_at, job.completed_at)}
        </span>
      ),
    },
    {
      key: 'error',
      header: 'Error Summary',
      render: (job) => (
        <span className="text-[12px] text-[var(--nc-danger)] max-w-[220px] truncate block">
          {job.error_message || <span className="text-[var(--nc-text-muted)]">—</span>}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (job) =>
        job.status === 'failed' ? (
          <Button
            variant="secondary"
            size="xs"
            loading={retryingId === job.id}
            onClick={(e) => void handleRetry(e, job.id)}
          >
            Retry
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Queue"
        description="Provisioning pipeline execution queue, stage diagnostics, and retry controls"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchJobs()}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(j) => j.id}
        loading={loading}
        error={error}
        onRetry={() => void fetchJobs()}
        onRowClick={(j) => setSelectedJob(j)}
        searchable
        searchPlaceholder="Search job ID, step, or error..."
        searchFilter={(j, q) =>
          j.id.toLowerCase().includes(q) ||
          j.current_step.toLowerCase().includes(q) ||
          j.operation_type.toLowerCase().includes(q) ||
          (j.error_message?.toLowerCase().includes(q) ?? false)
        }
        toolbarRight={
          <div className="w-44">
            <Select
              aria-label="Filter by job status"
              selectSize="compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'queued', label: 'Queued' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'completed', label: 'Completed' },
                { value: 'failed', label: 'Failed' },
              ]}
            />
          </div>
        }
        pageSize={15}
        emptyTitle="No provisioning jobs"
        emptyDescription="No background jobs match the selected filter."
      />

      <Dialog
        isOpen={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        title="Job Execution Details"
        description={selectedJob?.id}
        maxWidth="lg"
      >
        {selectedJob && (
          <div className="space-y-4 text-[13px]">
            <dl className="divide-y divide-[var(--nc-border-subtle)] border border-[var(--nc-border)] rounded-[8px] px-4 bg-[var(--nc-bg-secondary)]">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Operation</dt>
                <dd className="font-mono uppercase">{selectedJob.operation_type}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Status</dt>
                <dd>
                  <StatusBadge status={selectedJob.status} size="sm" />
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Current Step</dt>
                <dd className="font-mono">{selectedJob.current_step}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Instance ID</dt>
                <dd className="font-mono">{selectedJob.instance_id || '—'}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Duration</dt>
                <dd className="font-mono nc-tabular">
                  {formatDuration(selectedJob.started_at, selectedJob.completed_at)}
                </dd>
              </div>
            </dl>

            {selectedJob.error_message && (
              <AlertBanner tone="error" title={selectedJob.error_code || 'Job Error'}>
                <pre className="whitespace-pre-wrap font-mono text-[12px]">
                  {selectedJob.error_message}
                </pre>
              </AlertBanner>
            )}

            {selectedJob.status === 'failed' && (
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  loading={retryingId === selectedJob.id}
                  onClick={(e) => void handleRetry(e, selectedJob.id)}
                >
                  Retry Job
                </Button>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
};
