import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Container, RefreshCw, Server } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { Instance } from '../../types';
import {
  Button,
  DataTable,
  type DataTableColumn,
  PageHeader,
  Select,
  StatusBadge,
} from '../../components/ui';

interface AdminInstancesProps {
  onNavigate?: (path: string, param?: string) => void;
}

export const AdminInstances: React.FC<AdminInstancesProps> = ({ onNavigate }) => {
  const [instances, setInstances] = useState<Instance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchAllInstances = useCallback(async () => {
    try {
      const data = await apiRequest<Instance[]>('/admin/instances');
      setInstances(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load tenant instances.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAllInstances();
    const interval = window.setInterval(() => void fetchAllInstances(), 8000);
    return () => window.clearInterval(interval);
  }, [fetchAllInstances]);

  const filtered = useMemo(() => {
    return instances.filter((i) => (statusFilter === 'all' ? true : i.status === statusFilter));
  }, [instances, statusFilter]);

  const columns: DataTableColumn<Instance>[] = [
    {
      key: 'name',
      header: 'Instance',
      sortable: true,
      sortValue: (i) => i.name,
      render: (inst) => (
        <div>
          <div className="font-semibold text-[var(--nc-text-primary)]">{inst.name}</div>
          <div className="text-[11px] font-mono text-[var(--nc-text-muted)]">
            {inst.os_template?.name || 'Linux'} · {inst.id.slice(0, 8)}
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Tenant',
      sortable: true,
      sortValue: (i) => i.owner?.email || '',
      render: (inst) => (
        <div>
          <div className="text-[13px] text-[var(--nc-text-primary)]">
            {inst.owner?.display_name || 'User'}
          </div>
          <div className="text-[11px] font-mono text-[var(--nc-text-muted)]">
            {inst.owner?.email || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (i) => i.status,
      render: (inst) => <StatusBadge status={inst.status} size="sm" />,
    },
    {
      key: 'allocation',
      header: 'Allocation',
      sortable: true,
      sortValue: (i) => i.vcpus * 10000 + i.memory_mb,
      render: (inst) => (
        <span className="font-mono text-[12px] nc-tabular">
          {inst.vcpus} vCPU · {Math.round(inst.memory_mb / 1024)} GB · {inst.disk_gb} GB
        </span>
      ),
    },
    {
      key: 'ip',
      header: 'Private IP',
      render: (inst) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-primary)] nc-tabular">
          {inst.private_ip || '—'}
        </span>
      ),
    },
    {
      key: 'proxmox',
      header: 'Proxmox Target',
      render: (inst) => (
        <span className="font-mono text-[12px] text-[var(--nc-text-secondary)] nc-tabular">
          {inst.node?.proxmox_node_name || 'pve-dell-r640'} (#{inst.proxmox_vmid || '—'})
        </span>
      ),
    },
    ...(onNavigate
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (inst: Instance) => (
              <Button
                variant="secondary"
                size="xs"
                onClick={() => onNavigate(`/admin/docker?instance=${encodeURIComponent(inst.id)}`)}
                leftIcon={<Container className="w-3 h-3" />}
              >
                Docker
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Tenant Instances"
        description="Global inventory of virtual machines across all tenants and Proxmox VE nodes"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchAllInstances()}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(i) => i.id}
        loading={loading}
        error={error}
        onRetry={() => void fetchAllInstances()}
        searchable
        searchPlaceholder="Search VM, owner email, or IP..."
        searchValue={search}
        onSearchChange={setSearch}
        searchFilter={(i, q) =>
          Boolean(
            i.name.toLowerCase().includes(q) ||
              i.owner?.email?.toLowerCase().includes(q) ||
              i.private_ip?.includes(q) ||
              String(i.proxmox_vmid || '').includes(q)
          )
        }
        toolbarRight={
          <div className="w-44">
            <Select
              aria-label="Filter by status"
              selectSize="compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'running', label: 'Running' },
                { value: 'stopped', label: 'Stopped' },
                { value: 'provisioning', label: 'Provisioning' },
                { value: 'failed', label: 'Failed' },
              ]}
            />
          </div>
        }
        pageSize={15}
        emptyIcon={<Server className="w-8 h-8" />}
        emptyTitle="No instances found"
        emptyDescription="No tenant virtual machines match the current filter."
      />
    </div>
  );
};
