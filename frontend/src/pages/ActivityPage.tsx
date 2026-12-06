import React, { useCallback, useEffect, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AuditLog } from '../types';
import {
  Button,
  DataTable,
  type DataTableColumn,
  PageHeader,
  StatusBadge,
} from '../components/ui';

export const ActivityPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<'all' | 'success' | 'failure'>('all');

  const fetchLogs = useCallback(async () => {
    try {
      const data = await apiRequest<AuditLog[]>('/activity');
      setLogs(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load account activity.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const filtered = logs.filter((l) => (resultFilter === 'all' ? true : l.result === resultFilter));

  const columns: DataTableColumn<AuditLog>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      sortable: true,
      sortValue: (l) => new Date(l.created_at).getTime(),
      render: (item) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-secondary)] nc-tabular whitespace-nowrap">
          {new Date(item.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      sortValue: (l) => l.action,
      render: (item) => (
        <span className="font-mono text-[12px] font-medium text-[var(--nc-primary)]">
          {item.action}
        </span>
      ),
    },
    {
      key: 'resource_type',
      header: 'Resource Type',
      sortable: true,
      sortValue: (l) => l.resource_type,
      render: (item) => (
        <span className="capitalize text-[13px] text-[var(--nc-text-primary)]">
          {item.resource_type}
        </span>
      ),
    },
    {
      key: 'result',
      header: 'Outcome',
      sortable: true,
      sortValue: (l) => l.result,
      render: (item) => <StatusBadge status={item.result} size="sm" />,
    },
    {
      key: 'metadata',
      header: 'Metadata',
      render: (item) => (
        <span className="font-mono text-[11px] text-[var(--nc-text-muted)] max-w-xs truncate block">
          {item.metadata || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        description="Chronological record of control plane operations executed under your account"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchLogs()}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(l) => l.id}
        loading={loading}
        error={error}
        onRetry={() => void fetchLogs()}
        searchable
        searchPlaceholder="Search action or resource..."
        searchFilter={(l, q) =>
          l.action.toLowerCase().includes(q) ||
          l.resource_type.toLowerCase().includes(q) ||
          (l.metadata?.toLowerCase().includes(q) ?? false)
        }
        toolbarLeft={
          <div className="flex items-center gap-1">
            {(['all', 'success', 'failure'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setResultFilter(tab)}
                className={`px-2.5 h-[30px] rounded-[6px] text-[12px] font-medium capitalize transition-colors cursor-pointer ${
                  resultFilter === tab
                    ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                    : 'text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        }
        pageSize={15}
        emptyIcon={<Activity className="w-8 h-8" />}
        emptyTitle="No activity recorded"
        emptyDescription="Operations performed on your instances, SSH keys, and services will appear here."
      />
    </div>
  );
};
