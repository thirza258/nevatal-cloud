import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Play,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Server,
  Square,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Instance } from '../types';
import {
  Button,
  ConfirmDialog,
  DataTable,
  type DataTableColumn,
  PageHeader,
  Select,
  StatusBadge,
  useToast,
} from '../components/ui';

interface InstancesListProps {
  onNavigate: (path: string, param?: string) => void;
}

export const InstancesList: React.FC<InstancesListProps> = ({ onNavigate }) => {
  const { notify } = useToast();
  const [instances, setInstances] = useState<Instance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [osFilter, setOsFilter] = useState<string>('all');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Instance | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchInstances = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const data = await apiRequest<Instance[]>('/instances');
      setInstances(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load virtual machine inventory.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchInstances();
    const interval = window.setInterval(() => void fetchInstances(false), 6000);
    return () => window.clearInterval(interval);
  }, [fetchInstances]);

  const handlePowerAction = async (
    e: React.MouseEvent,
    inst: Instance,
    action: 'start' | 'shutdown' | 'restart'
  ) => {
    e.stopPropagation();
    setActionLoadingId(inst.id);
    try {
      await apiRequest(`/instances/${inst.id}/${action}`, { method: 'POST' });
      notify({
        tone: 'success',
        title: `Instance ${action} queued`,
        message: `${inst.name} is transitioning.`,
      });
      await fetchInstances(false);
    } catch (err: any) {
      notify({
        tone: 'error',
        title: `Failed to ${action} ${inst.name}`,
        message: err?.message || 'Operation failed.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiRequest(`/instances/${deleteTarget.id}`, { method: 'DELETE' });
      notify({
        tone: 'success',
        title: 'Instance deletion queued',
        message: `${deleteTarget.name} is being removed from the hypervisor.`,
      });
      setDeleteTarget(null);
      await fetchInstances(false);
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete instance.');
    } finally {
      setDeleting(false);
    }
  };

  const osOptions = useMemo(() => {
    const names = new Set<string>();
    for (const inst of instances) {
      const label = [inst.os_template?.distribution, inst.os_template?.version]
        .filter(Boolean)
        .join(' ');
      if (label) names.add(label);
    }
    return [
      { value: 'all', label: 'All Operating Systems' },
      ...Array.from(names)
        .sort()
        .map((n) => ({ value: n, label: n })),
    ];
  }, [instances]);

  const filteredInstances = useMemo(() => {
    return instances.filter((inst) => {
      if (statusFilter === 'running' && inst.status !== 'running') return false;
      if (statusFilter === 'stopped' && inst.status !== 'stopped') return false;
      if (statusFilter === 'failed' && inst.status !== 'failed') return false;
      if (
        statusFilter === 'provisioning' &&
        !['provisioning', 'queued', 'starting', 'restarting'].includes(inst.status)
      ) {
        return false;
      }

      if (osFilter !== 'all') {
        const label = [inst.os_template?.distribution, inst.os_template?.version]
          .filter(Boolean)
          .join(' ');
        if (label !== osFilter) return false;
      }

      return true;
    });
  }, [instances, statusFilter, osFilter]);

  const columns: DataTableColumn<Instance>[] = [
    {
      key: 'name',
      header: 'Instance',
      sortable: true,
      sortValue: (i) => i.name,
      render: (inst) => (
        <div>
          <div className="font-semibold text-[var(--nc-text-primary)]">{inst.name}</div>
          <div className="text-[11px] font-mono text-[var(--nc-text-muted)] mt-0.5">
            {inst.os_template?.distribution || 'Linux'} {inst.os_template?.version || ''} ·{' '}
            <span title={inst.id}>{inst.id.slice(0, 8)}</span>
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
      key: 'specs',
      header: 'Allocation',
      sortable: true,
      sortValue: (i) => i.vcpus * 10000 + i.memory_mb,
      render: (inst) => (
        <div className="font-mono text-[12px] nc-tabular">
          <div className="text-[var(--nc-text-primary)]">
            {inst.vcpus} vCPU · {Math.round(inst.memory_mb / 1024)} GB RAM
          </div>
          <div className="text-[11px] text-[var(--nc-text-muted)]">{inst.disk_gb} GB SSD</div>
        </div>
      ),
    },
    {
      key: 'ip',
      header: 'IP Address',
      render: (inst) => {
        const ip = inst.public_ip || inst.private_ip;
        return ip ? (
          <code className="px-2 py-0.5 rounded-[5px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] text-[12px] text-[var(--nc-text-primary)] nc-tabular">
            {ip}
          </code>
        ) : (
          <span className="text-[12px] text-[var(--nc-text-muted)] font-mono">Pending DHCP</span>
        );
      },
    },
    {
      key: 'node',
      header: 'Node & VMID',
      render: (inst) => (
        <div className="font-mono text-[12px] text-[var(--nc-text-secondary)] nc-tabular">
          <div>{inst.node?.proxmox_node_name || 'pve-dell-r640'}</div>
          <div className="text-[11px] text-[var(--nc-text-muted)]">
            VMID #{inst.proxmox_vmid || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      sortable: true,
      sortValue: (i) => new Date(i.created_at).getTime(),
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
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {inst.status === 'stopped' && (
            <Button
              variant="secondary"
              size="icon"
              disabled={actionLoadingId === inst.id}
              onClick={(e) => handlePowerAction(e, inst, 'start')}
              title="Start VM"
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
                disabled={actionLoadingId === inst.id}
                onClick={(e) => handlePowerAction(e, inst, 'shutdown')}
                title="Graceful Shutdown"
                aria-label={`Shutdown ${inst.name}`}
              >
                <Square className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                disabled={actionLoadingId === inst.id}
                onClick={(e) => handlePowerAction(e, inst, 'restart')}
                title="Restart VM"
                aria-label={`Restart ${inst.name}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setDeleteError(null);
              setDeleteTarget(inst);
            }}
            title="Delete Instance"
            aria-label={`Delete ${inst.name}`}
            className="text-[var(--nc-text-muted)] hover:text-[var(--nc-danger)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Instances"
        description="Virtual machines running on Dell PowerEdge R640 hypervisor nodes"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void fetchInstances(true)}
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
              Create Instance
            </Button>
          </>
        }
      />

      <DataTable
        data={filteredInstances}
        columns={columns}
        rowKey={(inst) => inst.id}
        loading={loading}
        error={error}
        onRetry={() => void fetchInstances(true)}
        onRowClick={(inst) => onNavigate('/dashboard/instances', inst.id)}
        searchable
        searchPlaceholder="Search by name, ID, or IP..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchFilter={(inst, q) =>
          Boolean(
            inst.name?.toLowerCase().includes(q) ||
              inst.id?.toLowerCase().includes(q) ||
              inst.private_ip?.toLowerCase().includes(q) ||
              inst.public_ip?.toLowerCase().includes(q)
          )
        }
        toolbarLeft={
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by status">
            {[
              { id: 'all', label: 'All' },
              { id: 'running', label: 'Running' },
              { id: 'stopped', label: 'Stopped' },
              { id: 'provisioning', label: 'Provisioning' },
              { id: 'failed', label: 'Failed' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 h-[30px] rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                    : 'text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
        toolbarRight={
          osOptions.length > 1 ? (
            <div className="w-48">
              <Select
                aria-label="Filter by operating system"
                selectSize="compact"
                value={osFilter}
                onChange={(e) => setOsFilter(e.target.value)}
                options={osOptions}
              />
            </div>
          ) : null
        }
        pageSize={10}
        emptyIcon={<Server className="w-8 h-8" />}
        emptyTitle="No instances found"
        emptyDescription={
          searchTerm || statusFilter !== 'all' || osFilter !== 'all'
            ? 'No instances match your current search or filter criteria.'
            : 'No virtual machines have been deployed yet. Launch a Linux VM in seconds.'
        }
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

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Destroy Virtual Machine"
        description={`This operation is permanent and irreversible. "${deleteTarget?.name}" and all attached virtual disks on Proxmox will be permanently deleted.`}
        confirmLabel="Confirm & Destroy"
        requireTypedText={deleteTarget?.name}
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
};
