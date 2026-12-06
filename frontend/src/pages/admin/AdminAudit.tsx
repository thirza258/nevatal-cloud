import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, Lock, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AuditLog } from '../../types';
import {
  Badge,
  Button,
  DataTable,
  type DataTableColumn,
  Dialog,
  PageHeader,
  Select,
  StatusBadge,
} from '../../components/ui';

export const AdminAudit: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<'all' | 'success' | 'failure'>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const fetchAudit = useCallback(async () => {
    try {
      const data = await apiRequest<AuditLog[]>('/admin/audit-logs');
      setLogs(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAudit();
  }, [fetchAudit]);

  const filtered = useMemo(
    () => logs.filter((l) => (resultFilter === 'all' ? true : l.result === resultFilter)),
    [logs, resultFilter]
  );

  const columns: DataTableColumn<AuditLog>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      sortable: true,
      sortValue: (l) => new Date(l.created_at).getTime(),
      render: (log) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-secondary)] nc-tabular whitespace-nowrap">
          {new Date(log.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      sortable: true,
      sortValue: (l) => l.actor?.email || 'System',
      render: (log) => (
        <span className="text-[13px] text-[var(--nc-text-primary)]">
          {log.actor?.email || 'System'}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      sortValue: (l) => l.action,
      render: (log) => (
        <span className="font-mono text-[12px] font-medium text-[var(--nc-primary)]">
          {log.action}
        </span>
      ),
    },
    {
      key: 'resource',
      header: 'Resource',
      sortable: true,
      sortValue: (l) => l.resource_type,
      render: (log) => (
        <div>
          <span className="capitalize text-[13px] text-[var(--nc-text-primary)]">
            {log.resource_type}
          </span>
          {log.resource_id && (
            <span className="ml-1.5 font-mono text-[11px] text-[var(--nc-text-muted)]">
              {log.resource_id.slice(0, 8)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'result',
      header: 'Result',
      sortable: true,
      sortValue: (l) => l.result,
      render: (log) => <StatusBadge status={log.result} size="sm" />,
    },
    {
      key: 'ip',
      header: 'Source IP',
      render: (log) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-muted)] nc-tabular">
          {log.ip_address || '127.0.0.1'}
        </span>
      ),
    },
    {
      key: 'metadata',
      header: 'Metadata',
      render: (log) => (
        <span className="font-mono text-[11px] text-[var(--nc-text-muted)] max-w-[200px] truncate block">
          {log.metadata || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Immutable cluster-wide operational audit trail"
        badge={
          <Badge tone="neutral" mono>
            <Lock className="w-3 h-3" />
            <span>Read-only</span>
          </Badge>
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchAudit()}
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
        onRetry={() => void fetchAudit()}
        onRowClick={(l) => setSelectedLog(l)}
        searchable
        searchPlaceholder="Search actor, action, resource, or metadata..."
        searchFilter={(l, q) =>
          Boolean(
            l.action.toLowerCase().includes(q) ||
              l.resource_type.toLowerCase().includes(q) ||
              l.actor?.email?.toLowerCase().includes(q) ||
              l.metadata?.toLowerCase().includes(q)
          )
        }
        toolbarRight={
          <div className="w-40">
            <Select
              aria-label="Filter by outcome"
              selectSize="compact"
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value as any)}
              options={[
                { value: 'all', label: 'All Outcomes' },
                { value: 'success', label: 'Success' },
                { value: 'failure', label: 'Failure' },
              ]}
            />
          </div>
        }
        pageSize={20}
        emptyIcon={<FileText className="w-8 h-8" />}
        emptyTitle="No audit records"
        emptyDescription="No audit trail entries match the active query."
      />

      <Dialog
        isOpen={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title="Audit Record"
        description={selectedLog?.id}
        maxWidth="lg"
      >
        {selectedLog && (
          <div className="space-y-4 text-[13px]">
            <dl className="divide-y divide-[var(--nc-border-subtle)] border border-[var(--nc-border)] rounded-[8px] px-4 bg-[var(--nc-bg-secondary)]">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Timestamp</dt>
                <dd className="font-mono nc-tabular">
                  {new Date(selectedLog.created_at).toLocaleString()}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Actor</dt>
                <dd className="font-mono">{selectedLog.actor?.email || 'System'}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Action</dt>
                <dd className="font-mono text-[var(--nc-primary)]">{selectedLog.action}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Resource</dt>
                <dd className="font-mono">
                  {selectedLog.resource_type} {selectedLog.resource_id ? `(${selectedLog.resource_id})` : ''}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Outcome</dt>
                <dd>
                  <StatusBadge status={selectedLog.result} size="sm" />
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">IP Address</dt>
                <dd className="font-mono">{selectedLog.ip_address || '127.0.0.1'}</dd>
              </div>
            </dl>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] mb-1.5">
                Metadata
              </div>
              <pre className="p-3 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] font-mono text-[12px] whitespace-pre-wrap break-words text-[var(--nc-text-primary)]">
                {selectedLog.metadata || '—'}
              </pre>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
