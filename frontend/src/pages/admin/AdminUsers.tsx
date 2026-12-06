import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Shield, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { QuotaUsage, User } from '../../types';
import {
  AlertBanner,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  type DataTableColumn,
  Dialog,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  useToast,
} from '../..//components/ui';

interface UserWithUsage extends User {
  usage?: QuotaUsage;
}

export const AdminUsers: React.FC = () => {
  const { notify } = useToast();
  const [users, setUsers] = useState<UserWithUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Detail drawer/modal
  const [detailUser, setDetailUser] = useState<UserWithUsage | null>(null);

  // Suspend / Activate confirmation
  const [statusTarget, setStatusTarget] = useState<UserWithUsage | null>(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  // Quota management modal
  const [editingUser, setEditingUser] = useState<UserWithUsage | null>(null);
  const [quotaVCPUs, setQuotaVCPUs] = useState(4);
  const [quotaMemoryMB, setQuotaMemoryMB] = useState(8192);
  const [quotaStorageGB, setQuotaStorageGB] = useState(100);
  const [quotaInstances, setQuotaInstances] = useState(3);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [savingQuota, setSavingQuota] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await apiRequest<UserWithUsage[]>('/admin/users');
      setUsers(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load user directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleConfirmToggleStatus = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === 'active' ? 'suspended' : 'active';
    setTogglingStatus(true);
    try {
      await apiRequest(`/admin/users/${statusTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify({
        tone: 'success',
        title: `Account ${nextStatus}`,
        message: `${statusTarget.email} is now ${nextStatus}.`,
      });
      setStatusTarget(null);
      await fetchUsers();
    } catch (err: any) {
      notify({
        tone: 'error',
        title: 'Status update failed',
        message: err?.message || 'Unable to update user status.',
      });
    } finally {
      setTogglingStatus(false);
    }
  };

  const openQuotaModal = (u: UserWithUsage) => {
    setQuotaError(null);
    setEditingUser(u);
    setQuotaVCPUs(u.usage?.max_vcpus ?? 4);
    setQuotaMemoryMB(u.usage?.max_memory_mb ?? 8192);
    setQuotaStorageGB(u.usage?.max_storage_gb ?? 100);
    setQuotaInstances(u.usage?.max_instances ?? 3);
  };

  const validationError = useMemo(() => {
    if (quotaVCPUs < 0 || !Number.isFinite(quotaVCPUs)) return 'Maximum vCPUs must be 0 or greater.';
    if (quotaMemoryMB < 0 || !Number.isFinite(quotaMemoryMB))
      return 'Maximum memory must be 0 or greater.';
    if (quotaStorageGB < 0 || !Number.isFinite(quotaStorageGB))
      return 'Maximum storage must be 0 or greater.';
    if (quotaInstances < 0 || !Number.isFinite(quotaInstances))
      return 'Maximum instance count must be 0 or greater.';
    return null;
  }, [quotaVCPUs, quotaMemoryMB, quotaStorageGB, quotaInstances]);

  const belowUsageWarnings = useMemo(() => {
    if (!editingUser?.usage) return [];
    const u = editingUser.usage;
    const w: string[] = [];
    if (quotaVCPUs < u.used_vcpus)
      w.push(`vCPU limit (${quotaVCPUs}) is below current usage (${u.used_vcpus})`);
    if (quotaMemoryMB < u.used_memory_mb)
      w.push(`RAM limit (${quotaMemoryMB} MB) is below current usage (${u.used_memory_mb} MB)`);
    if (quotaStorageGB < u.used_storage_gb)
      w.push(`Storage limit (${quotaStorageGB} GB) is below current usage (${u.used_storage_gb} GB)`);
    if (quotaInstances < u.used_instances)
      w.push(`VM limit (${quotaInstances}) is below current usage (${u.used_instances})`);
    return w;
  }, [editingUser, quotaVCPUs, quotaMemoryMB, quotaStorageGB, quotaInstances]);

  const handleSaveQuotas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || validationError) return;
    setSavingQuota(true);
    setQuotaError(null);
    try {
      await apiRequest(`/admin/users/${editingUser.id}/quotas`, {
        method: 'PUT',
        body: JSON.stringify({
          max_vcpus: quotaVCPUs,
          max_memory_mb: quotaMemoryMB,
          max_storage_gb: quotaStorageGB,
          max_instances: quotaInstances,
        }),
      });
      notify({
        tone: 'success',
        title: 'Quotas updated',
        message: `Updated limits for ${editingUser.email}.`,
      });
      setEditingUser(null);
      await fetchUsers();
    } catch (err: any) {
      setQuotaError(err?.message || 'Failed to update user quotas.');
    } finally {
      setSavingQuota(false);
    }
  };

  const filtered = useMemo(
    () => users.filter((u) => (statusFilter === 'all' ? true : u.status === statusFilter)),
    [users, statusFilter]
  );

  const columns: DataTableColumn<UserWithUsage>[] = [
    {
      key: 'user',
      header: 'User',
      sortable: true,
      sortValue: (u) => u.display_name || u.email,
      render: (u) => (
        <div>
          <div className="font-semibold text-[var(--nc-text-primary)]">{u.display_name}</div>
          <div className="text-[11px] font-mono text-[var(--nc-text-muted)]">{u.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      sortValue: (u) => u.role,
      render: (u) => (
        <Badge tone={u.role === 'admin' ? 'warning' : 'info'} size="sm" mono>
          {u.role === 'admin' && <Shield className="w-3 h-3" />}
          <span className="uppercase">{u.role}</span>
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (u) => u.status,
      render: (u) => <StatusBadge status={u.status} size="sm" />,
    },
    {
      key: 'instances',
      header: 'Instances',
      align: 'right',
      sortable: true,
      sortValue: (u) => u.usage?.used_instances ?? 0,
      render: (u) => (
        <span className="font-mono text-[12px] nc-tabular">
          {u.usage?.used_instances ?? 0} / {u.usage?.max_instances ?? '—'}
        </span>
      ),
    },
    {
      key: 'vcpu',
      header: 'vCPU Usage',
      align: 'right',
      sortable: true,
      sortValue: (u) => u.usage?.used_vcpus ?? 0,
      render: (u) => (
        <span className="font-mono text-[12px] nc-tabular">
          {u.usage?.used_vcpus ?? 0} / {u.usage?.max_vcpus ?? 4}
        </span>
      ),
    },
    {
      key: 'ram',
      header: 'Memory Usage',
      align: 'right',
      sortable: true,
      sortValue: (u) => u.usage?.used_memory_mb ?? 0,
      render: (u) => (
        <span className="font-mono text-[12px] nc-tabular">
          {Math.round((u.usage?.used_memory_mb ?? 0) / 1024)} /{' '}
          {Math.round((u.usage?.max_memory_mb ?? 8192) / 1024)} GB
        </span>
      ),
    },
    {
      key: 'storage',
      header: 'Storage Usage',
      align: 'right',
      sortable: true,
      sortValue: (u) => u.usage?.used_storage_gb ?? 0,
      render: (u) => (
        <span className="font-mono text-[12px] nc-tabular">
          {u.usage?.used_storage_gb ?? 0} / {u.usage?.max_storage_gb ?? 100} GB
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      sortable: true,
      sortValue: (u) => (u.created_at ? new Date(u.created_at).getTime() : 0),
      render: (u) => (
        <span className="text-[12px] text-[var(--nc-text-secondary)] nc-tabular whitespace-nowrap">
          {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="secondary" size="xs" onClick={() => openQuotaModal(u)}>
            Quotas
          </Button>
          {u.role !== 'admin' && (
            <Button
              variant={u.status === 'active' ? 'tertiary' : 'primary'}
              size="xs"
              onClick={() => setStatusTarget(u)}
            >
              {u.status === 'active' ? 'Suspend' : 'Restore'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Quotas"
        description="Tenant directory, resource quota governance, and account status controls"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchUsers()}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(u) => u.id}
        loading={loading}
        error={error}
        onRetry={() => void fetchUsers()}
        onRowClick={(u) => setDetailUser(u)}
        searchable
        searchPlaceholder="Search by name or email..."
        searchValue={search}
        onSearchChange={setSearch}
        searchFilter={(u, q) =>
          u.email.toLowerCase().includes(q) || u.display_name.toLowerCase().includes(q)
        }
        toolbarRight={
          <div className="w-40">
            <Select
              aria-label="Filter by account status"
              selectSize="compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'active', label: 'Active' },
                { value: 'suspended', label: 'Suspended' },
              ]}
            />
          </div>
        }
        pageSize={12}
        emptyIcon={<Users className="w-8 h-8" />}
        emptyTitle="No users found"
        emptyDescription="No tenant accounts match your current search or filter."
      />

      {/* User Detail Dialog */}
      <Dialog
        isOpen={detailUser !== null}
        onClose={() => setDetailUser(null)}
        title={detailUser?.display_name || 'User Details'}
        description={detailUser?.email}
        maxWidth="md"
      >
        {detailUser && (
          <div className="space-y-4 text-[13px]">
            <dl className="divide-y divide-[var(--nc-border-subtle)] border border-[var(--nc-border)] rounded-[8px] px-4 bg-[var(--nc-bg-secondary)]">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Account ID</dt>
                <dd className="font-mono text-[12px]">{detailUser.id}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Role</dt>
                <dd className="uppercase font-mono">{detailUser.role}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Status</dt>
                <dd>
                  <StatusBadge status={detailUser.status} size="sm" />
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Instances</dt>
                <dd className="font-mono nc-tabular">
                  {detailUser.usage?.used_instances ?? 0} / {detailUser.usage?.max_instances ?? '—'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">vCPU Allocation</dt>
                <dd className="font-mono nc-tabular">
                  {detailUser.usage?.used_vcpus ?? 0} / {detailUser.usage?.max_vcpus ?? '—'} Cores
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Memory Allocation</dt>
                <dd className="font-mono nc-tabular">
                  {detailUser.usage?.used_memory_mb ?? 0} / {detailUser.usage?.max_memory_mb ?? '—'} MB
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--nc-text-secondary)]">Storage Allocation</dt>
                <dd className="font-mono nc-tabular">
                  {detailUser.usage?.used_storage_gb ?? 0} / {detailUser.usage?.max_storage_gb ?? '—'} GB
                </dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const u = detailUser;
                  setDetailUser(null);
                  openQuotaModal(u);
                }}
              >
                Manage Quotas
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Quota Management Dialog (PRD 9.2) */}
      <Dialog
        isOpen={editingUser !== null}
        onClose={() => setEditingUser(null)}
        title="Configure Account Quotas"
        description={
          editingUser ? `Resource limits for ${editingUser.display_name} (${editingUser.email})` : ''
        }
        maxWidth="lg"
      >
        <form onSubmit={handleSaveQuotas} className="space-y-4">
          {quotaError && <AlertBanner tone="error">{quotaError}</AlertBanner>}
          {validationError && <AlertBanner tone="error">{validationError}</AlertBanner>}

          {editingUser?.usage && (
            <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] text-[12px] grid grid-cols-2 sm:grid-cols-4 gap-3 nc-tabular">
              <div>
                <span className="text-[var(--nc-text-muted)] block">Used vCPU</span>
                <span className="font-mono font-semibold text-[var(--nc-text-primary)]">
                  {editingUser.usage.used_vcpus} / {editingUser.usage.max_vcpus}
                </span>
              </div>
              <div>
                <span className="text-[var(--nc-text-muted)] block">Used RAM</span>
                <span className="font-mono font-semibold text-[var(--nc-text-primary)]">
                  {editingUser.usage.used_memory_mb} / {editingUser.usage.max_memory_mb} MB
                </span>
              </div>
              <div>
                <span className="text-[var(--nc-text-muted)] block">Used Storage</span>
                <span className="font-mono font-semibold text-[var(--nc-text-primary)]">
                  {editingUser.usage.used_storage_gb} / {editingUser.usage.max_storage_gb} GB
                </span>
              </div>
              <div>
                <span className="text-[var(--nc-text-muted)] block">Used VMs</span>
                <span className="font-mono font-semibold text-[var(--nc-text-primary)]">
                  {editingUser.usage.used_instances} / {editingUser.usage.max_instances}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Maximum vCPU"
              type="number"
              min={0}
              max={128}
              monospace
              required
              value={quotaVCPUs}
              onChange={(e) => setQuotaVCPUs(Number(e.target.value))}
            />
            <Input
              label="Maximum RAM (MB)"
              type="number"
              min={0}
              step={512}
              monospace
              required
              value={quotaMemoryMB}
              onChange={(e) => setQuotaMemoryMB(Number(e.target.value))}
              helperText={`≈ ${(quotaMemoryMB / 1024).toFixed(1)} GB`}
            />
            <Input
              label="Maximum Storage (GB)"
              type="number"
              min={0}
              step={10}
              monospace
              required
              value={quotaStorageGB}
              onChange={(e) => setQuotaStorageGB(Number(e.target.value))}
            />
            <Input
              label="Maximum VM Count"
              type="number"
              min={0}
              max={100}
              monospace
              required
              value={quotaInstances}
              onChange={(e) => setQuotaInstances(Number(e.target.value))}
            />
          </div>

          {belowUsageWarnings.length > 0 && (
            <AlertBanner tone="warning" title="Limits below current consumption">
              {belowUsageWarnings.join('. ')}. Existing workloads will remain running, but new
              provisioning will be blocked until consumption falls below the new limit.
            </AlertBanner>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--nc-border-subtle)]">
            <Button variant="secondary" size="sm" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={savingQuota}
              disabled={Boolean(validationError)}
            >
              Save Quotas
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Suspend / Restore Confirmation */}
      <ConfirmDialog
        isOpen={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmToggleStatus}
        title={statusTarget?.status === 'active' ? 'Suspend User Account' : 'Restore User Account'}
        description={
          statusTarget?.status === 'active'
            ? `Suspend account "${statusTarget.email}"? The user will be blocked from signing in and provisioning new resources.`
            : `Restore active access for "${statusTarget?.email}"?`
        }
        confirmLabel={statusTarget?.status === 'active' ? 'Suspend Account' : 'Restore Account'}
        variant={statusTarget?.status === 'active' ? 'destructive' : 'primary'}
        loading={togglingStatus}
      />
    </div>
  );
};
