import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  Key,
  Plus,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { OSTemplate, QuotaUsage, ResourcePlan, SSHKey } from '../types';
import {
  AlertBanner,
  Badge,
  Button,
  Dialog,
  ErrorState,
  Input,
  PageHeader,
  Panel,
  PanelHeader,
  Skeleton,
  Textarea,
  useToast,
} from '../components/ui';

interface CreateInstanceProps {
  onNavigate: (path: string, param?: string) => void;
}

const NAME_RE = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;

const WIZARD_STEPS = [
  { num: 1, title: 'Operating System' },
  { num: 2, title: 'Compute Configuration' },
  { num: 3, title: 'Instance Identity' },
  { num: 4, title: 'Access & Networking' },
  { num: 5, title: 'Review & Deploy' },
] as const;

export const CreateInstance: React.FC<CreateInstanceProps> = ({ onNavigate }) => {
  const { notify } = useToast();
  const [step, setStep] = useState(1);
  const [templates, setTemplates] = useState<OSTemplate[]>([]);
  const [plans, setPlans] = useState<ResourcePlan[]>([]);
  const [sshKeys, setSSHKeys] = useState<SSHKey[]>([]);
  const [usage, setUsage] = useState<QuotaUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form state (preserved across steps)
  const [selectedTemplate, setSelectedTemplate] = useState<OSTemplate | null>(null);
  const [useCustomSpecs, setUseCustomSpecs] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ResourcePlan | null>(null);
  const [customVCPUs, setCustomVCPUs] = useState(2);
  const [customMemoryGB, setCustomMemoryGB] = useState(4);
  const [customDiskGB, setCustomDiskGB] = useState(40);
  const [name, setName] = useState('');
  const [hostname, setHostname] = useState('');
  const [hostnameEdited, setHostnameEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [selectedSSHKeyId, setSelectedSSHKeyId] = useState('');
  const [confirmDeploy, setConfirmDeploy] = useState(false);

  // Inline SSH key modal
  const [showAddKeyModal, setShowAddKeyModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newPublicKey, setNewPublicKey] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [creatingKey, setCreatingKey] = useState(false);

  // Submission + idempotency
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>(
    `create-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  );

  const loadCatalogs = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [tplRes, plansRes, keysRes, usageRes] = await Promise.all([
        apiRequest<OSTemplate[]>('/templates'),
        apiRequest<ResourcePlan[]>('/plans'),
        apiRequest<SSHKey[]>('/ssh-keys'),
        apiRequest<QuotaUsage>('/usage'),
      ]);

      const tpls = Array.isArray(tplRes) ? tplRes : [];
      setTemplates(tpls);
      const firstEnabledTpl = tpls.find((t) => t.enabled !== false) || tpls[0] || null;
      setSelectedTemplate(firstEnabledTpl);

      const pls = Array.isArray(plansRes) ? plansRes : [];
      setPlans(pls);
      const enabledPlans = pls.filter((p) => p.enabled !== false);
      setSelectedPlan(enabledPlans[2] || enabledPlans[0] || pls[0] || null);

      const keys = Array.isArray(keysRes) ? keysRes : [];
      setSSHKeys(keys);
      if (keys.length > 0) setSelectedSSHKeyId(keys[0].id);

      setUsage(usageRes);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load provisioning catalogs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalogs();
  }, []);

  const currentResources = useMemo(() => {
    if (useCustomSpecs) {
      return {
        vcpus: customVCPUs,
        memoryMB: customMemoryGB * 1024,
        diskGB: customDiskGB,
      };
    }
    if (selectedPlan) {
      return {
        vcpus: selectedPlan.vcpus,
        memoryMB: selectedPlan.memory_mb,
        diskGB: selectedPlan.disk_gb,
      };
    }
    return { vcpus: 1, memoryMB: 1024, diskGB: 20 };
  }, [useCustomSpecs, customVCPUs, customMemoryGB, customDiskGB, selectedPlan]);

  // Quota checks
  const exceedsVCPU = usage ? usage.used_vcpus + currentResources.vcpus > usage.max_vcpus : false;
  const exceedsRAM = usage
    ? usage.used_memory_mb + currentResources.memoryMB > usage.max_memory_mb
    : false;
  const exceedsDisk = usage
    ? usage.used_storage_gb + currentResources.diskGB > usage.max_storage_gb
    : false;
  const exceedsInstances = usage ? usage.used_instances + 1 > usage.max_instances : false;
  const hasQuotaError = exceedsVCPU || exceedsRAM || exceedsDisk || exceedsInstances;

  // Identity inline validation
  const normalizedName = name.trim().toLowerCase();
  const nameError = useMemo(() => {
    if (!name) return null;
    if (normalizedName.length < 3) return 'Instance name must be at least 3 characters.';
    if (normalizedName.length > 64) return 'Instance name must be 64 characters or fewer.';
    if (!NAME_RE.test(normalizedName)) {
      return 'Use lowercase letters, numbers, and hyphens only (cannot start or end with a hyphen).';
    }
    return null;
  }, [name, normalizedName]);

  const normalizedHostname = (hostname.trim() || normalizedName).toLowerCase();
  const hostnameError = useMemo(() => {
    if (!hostname.trim()) return null;
    if (!NAME_RE.test(normalizedHostname)) {
      return 'Hostname must be 3–64 characters of lowercase alphanumeric or hyphens.';
    }
    return null;
  }, [hostname, normalizedHostname]);

  const identityValid = Boolean(normalizedName && !nameError && !hostnameError);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setKeyError(null);
    setCreatingKey(true);
    try {
      const created = await apiRequest<SSHKey>('/ssh-keys', {
        method: 'POST',
        body: JSON.stringify({ name: newKeyName.trim(), public_key: newPublicKey.trim() }),
      });
      setSSHKeys((prev) => [created, ...prev]);
      setSelectedSSHKeyId(created.id);
      setShowAddKeyModal(false);
      setNewKeyName('');
      setNewPublicKey('');
      notify({ tone: 'success', title: 'SSH key registered', message: created.name });
    } catch (err: any) {
      setKeyError(err?.message || 'Failed to register SSH key.');
    } finally {
      setCreatingKey(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting || !selectedTemplate || hasQuotaError || !identityValid || !confirmDeploy) return;
    setSubmitError(null);
    setSubmitting(true);

    try {
      const key = idempotencyKeyRef.current;
      const payload = {
        name: normalizedName,
        hostname: normalizedHostname,
        description: description.trim() || undefined,
        template_id: selectedTemplate.id,
        plan_id: useCustomSpecs ? null : selectedPlan?.id,
        vcpus: currentResources.vcpus,
        memory_mb: currentResources.memoryMB,
        disk_gb: currentResources.diskGB,
        ssh_key_id: selectedSSHKeyId || null,
        idempotency_key: key,
      };

      const res = await apiRequest<{ instance_id: string; job_id: string; status: string }>(
        '/instances',
        {
          method: 'POST',
          headers: { 'X-Idempotency-Key': key },
          body: JSON.stringify(payload),
        }
      );

      notify({
        tone: 'success',
        title: 'Provisioning job accepted',
        message: `Tracking deployment for ${normalizedName}.`,
      });
      onNavigate('/dashboard/jobs', res.job_id);
    } catch (err: any) {
      setSubmitError(err?.message || 'Provisioning request failed.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate('/dashboard/instances')}
          leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          Back to Instances
        </Button>
        <ErrorState
          title="Unable to load provisioning catalog"
          message={loadError}
          onRetry={() => void loadCatalogs()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Create Virtual Machine"
        description="Automated Cloud-Init deployment on Dell PowerEdge R640 Proxmox VE"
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

      {/* Persistent Step Indicator */}
      <nav aria-label="Provisioning steps" className="grid grid-cols-5 gap-2">
        {WIZARD_STEPS.map((s) => {
          const isCurrent = step === s.num;
          const isCompleted = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              disabled={!isCompleted}
              onClick={() => isCompleted && setStep(s.num)}
              className={`text-left border-t-2 pt-2.5 transition-colors ${
                isCurrent
                  ? 'border-[var(--nc-primary)] text-[var(--nc-primary)]'
                  : isCompleted
                    ? 'border-[var(--nc-success)] text-[var(--nc-success)] cursor-pointer'
                    : 'border-[var(--nc-border)] text-[var(--nc-text-muted)] cursor-default'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold">
                <span>Step {s.num}</span>
                {isCompleted && <Check className="w-3 h-3" />}
              </div>
              <div className="text-[12px] font-medium text-[var(--nc-text-primary)] truncate mt-0.5 hidden sm:block">
                {s.title}
              </div>
            </button>
          );
        })}
      </nav>

      {submitError && (
        <AlertBanner tone="error" title="Provisioning request rejected">
          {submitError}
        </AlertBanner>
      )}

      {/* STEP 1: OPERATING SYSTEM */}
      {step === 1 && (
        <Panel padding="none">
          <PanelHeader
            title="Step 1 — Select Operating System"
            subtitle="Choose an approved Linux template pre-configured with QEMU Guest Agent & Cloud-Init"
          />
          <div className="p-5 space-y-5">
            {templates.length === 0 ? (
              <AlertBanner tone="warning">
                No operating system templates are currently published. Contact an administrator.
              </AlertBanner>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {templates.map((tpl) => {
                  const selected = selectedTemplate?.id === tpl.id;
                  const unavailable = tpl.enabled === false;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setSelectedTemplate(tpl)}
                      className={`text-left p-4 rounded-[8px] border transition-colors relative ${
                        unavailable
                          ? 'opacity-50 cursor-not-allowed bg-[var(--nc-bg-secondary)] border-[var(--nc-border-subtle)]'
                          : selected
                            ? 'bg-[var(--nc-selection-bg)]/40 border-[var(--nc-primary)] ring-1 ring-[var(--nc-primary)] cursor-pointer'
                            : 'bg-[var(--nc-bg-secondary)] border-[var(--nc-border)] hover:border-[var(--nc-border-strong)] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="w-8 h-8 rounded-[6px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] flex items-center justify-center text-[var(--nc-primary)]">
                          <Server className="w-4 h-4" />
                        </div>
                        {selected ? (
                          <span className="w-5 h-5 rounded-full bg-[var(--nc-primary)] text-[var(--nc-primary-text)] flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                          </span>
                        ) : unavailable ? (
                          <Badge tone="neutral" size="sm">Unavailable</Badge>
                        ) : null}
                      </div>

                      <div className="font-semibold text-[14px] text-[var(--nc-text-primary)]">
                        {tpl.name}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--nc-text-muted)] mt-0.5">
                        {tpl.distribution} {tpl.version} · {tpl.architecture}
                      </div>
                      <p className="text-[12px] text-[var(--nc-text-secondary)] mt-2 leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                      <div className="mt-3 pt-2.5 border-t border-[var(--nc-border-subtle)] flex items-center justify-between text-[11px]">
                        <span className="font-mono text-[var(--nc-text-muted)]">
                          User: {tpl.default_username}
                        </span>
                        <Badge tone={tpl.cloud_init_supported ? 'success' : 'neutral'} size="sm">
                          {tpl.cloud_init_supported ? 'Cloud-Init' : 'Standard'}
                        </Badge>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-[var(--nc-border-subtle)]">
              <Button
                variant="primary"
                size="md"
                disabled={!selectedTemplate || selectedTemplate.enabled === false}
                onClick={() => setStep(2)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue to Compute Configuration
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {/* STEP 2: COMPUTE CONFIGURATION */}
      {step === 2 && (
        <Panel padding="none">
          <PanelHeader
            title="Step 2 — Compute Configuration"
            subtitle="Select a preset plan or configure custom vCPU, memory, and storage within your quota"
            actions={
              <div className="inline-flex p-0.5 rounded-[6px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)]">
                <button
                  type="button"
                  onClick={() => setUseCustomSpecs(false)}
                  className={`px-3 py-1 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer ${
                    !useCustomSpecs
                      ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                      : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]'
                  }`}
                >
                  Preset Plans
                </button>
                <button
                  type="button"
                  onClick={() => setUseCustomSpecs(true)}
                  className={`px-3 py-1 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer ${
                    useCustomSpecs
                      ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                      : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]'
                  }`}
                >
                  Custom Specs
                </button>
              </div>
            }
          />
          <div className="p-5 space-y-5">
            {!useCustomSpecs ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {plans.map((p) => {
                  const selected = selectedPlan?.id === p.id;
                  const unavailable = p.enabled === false;
                  const planExceeds = usage
                    ? usage.used_vcpus + p.vcpus > usage.max_vcpus ||
                      usage.used_memory_mb + p.memory_mb > usage.max_memory_mb ||
                      usage.used_storage_gb + p.disk_gb > usage.max_storage_gb ||
                      usage.used_instances + 1 > usage.max_instances
                    : false;
                  const disabled = unavailable || planExceeds;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedPlan(p)}
                      className={`text-left p-4 rounded-[8px] border transition-colors relative ${
                        disabled
                          ? 'opacity-55 cursor-not-allowed bg-[var(--nc-bg-secondary)] border-[var(--nc-border-subtle)]'
                          : selected
                            ? 'bg-[var(--nc-selection-bg)]/40 border-[var(--nc-primary)] ring-1 ring-[var(--nc-primary)] cursor-pointer'
                            : 'bg-[var(--nc-bg-secondary)] border-[var(--nc-border)] hover:border-[var(--nc-border-strong)] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--nc-primary)]">
                          {p.name}
                        </span>
                        {selected && !disabled && (
                          <Check className="w-4 h-4 text-[var(--nc-primary)]" />
                        )}
                      </div>
                      <div className="mt-2 text-[18px] font-semibold font-mono text-[var(--nc-text-primary)] nc-tabular">
                        {p.vcpus} vCPU
                      </div>
                      <div className="text-[12px] font-mono text-[var(--nc-text-secondary)] nc-tabular mt-0.5">
                        {Math.round(p.memory_mb / 1024)} GB RAM · {p.disk_gb} GB SSD
                      </div>
                      <p className="text-[12px] text-[var(--nc-text-muted)] mt-2">{p.description}</p>
                      {planExceeds && (
                        <div className="mt-2 text-[11px] font-medium text-[var(--nc-warning)]">
                          Exceeds remaining quota
                        </div>
                      )}
                      {unavailable && (
                        <div className="mt-2 text-[11px] font-medium text-[var(--nc-text-muted)]">
                          Plan unavailable
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] space-y-5">
                <div>
                  <div className="flex justify-between text-[13px] mb-2">
                    <label className="font-medium text-[var(--nc-text-primary)]">vCPU Cores</label>
                    <span className="font-mono font-semibold text-[var(--nc-primary)] nc-tabular">
                      {customVCPUs} Cores
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, usage ? usage.max_vcpus - usage.used_vcpus : 8)}
                    value={customVCPUs}
                    onChange={(e) => setCustomVCPUs(Number(e.target.value))}
                    className="w-full accent-[var(--nc-primary)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[13px] mb-2">
                    <label className="font-medium text-[var(--nc-text-primary)]">Memory (RAM)</label>
                    <span className="font-mono font-semibold text-[var(--nc-primary)] nc-tabular">
                      {customMemoryGB} GB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={Math.max(
                      1,
                      usage ? Math.floor((usage.max_memory_mb - usage.used_memory_mb) / 1024) : 16
                    )}
                    value={customMemoryGB}
                    onChange={(e) => setCustomMemoryGB(Number(e.target.value))}
                    className="w-full accent-[var(--nc-primary)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[13px] mb-2">
                    <label className="font-medium text-[var(--nc-text-primary)]">
                      Virtual Disk (ZFS SSD)
                    </label>
                    <span className="font-mono font-semibold text-[var(--nc-primary)] nc-tabular">
                      {customDiskGB} GB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={Math.max(20, usage ? usage.max_storage_gb - usage.used_storage_gb : 200)}
                    step={10}
                    value={customDiskGB}
                    onChange={(e) => setCustomDiskGB(Number(e.target.value))}
                    className="w-full accent-[var(--nc-primary)]"
                  />
                </div>
              </div>
            )}

            {hasQuotaError && (
              <AlertBanner tone="warning" title="Resource quota exceeded">
                Selected resources exceed your remaining account quota (
                {[
                  exceedsVCPU && 'vCPU',
                  exceedsRAM && 'Memory',
                  exceedsDisk && 'Storage',
                  exceedsInstances && 'Instance count',
                ]
                  .filter(Boolean)
                  .join(', ')}
                ). Choose a smaller configuration or free existing allocations.
              </AlertBanner>
            )}

            <div className="flex justify-between pt-4 border-t border-[var(--nc-border-subtle)]">
              <Button variant="secondary" size="md" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                disabled={hasQuotaError}
                onClick={() => setStep(3)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue to Instance Identity
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {/* STEP 3: INSTANCE IDENTITY */}
      {step === 3 && (
        <Panel padding="none">
          <PanelHeader
            title="Step 3 — Instance Identity"
            subtitle="Define the instance name, guest hostname, and optional operational notes"
          />
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Instance Name"
                required
                monospace
                placeholder="api-worker-01"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!hostnameEdited) setHostname(val);
                }}
                error={nameError}
                helperText="Lowercase alphanumeric and hyphens (3–64 characters)."
              />
              <Input
                label="Hostname"
                monospace
                placeholder={normalizedName || 'api-worker-01'}
                value={hostname}
                onChange={(e) => {
                  setHostnameEdited(true);
                  setHostname(e.target.value);
                }}
                error={hostnameError}
                helperText="Assigned via Cloud-Init (/etc/hostname)."
              />
            </div>

            <Textarea
              label="Description (Optional)"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Purpose, environment, or owner notes..."
            />

            <div className="flex justify-between pt-4 border-t border-[var(--nc-border-subtle)]">
              <Button variant="secondary" size="md" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                disabled={!identityValid}
                onClick={() => setStep(4)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue to Access & Networking
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {/* STEP 4: ACCESS & NETWORKING */}
      {step === 4 && (
        <Panel padding="none">
          <PanelHeader
            title="Step 4 — Access & Networking"
            subtitle="Configure SSH key authentication and verify hypervisor network placement"
          />
          <div className="p-5 space-y-6">
            {/* SSH Keys */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-semibold text-[var(--nc-text-primary)]">
                  SSH Public Key
                </label>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    setKeyError(null);
                    setShowAddKeyModal(true);
                  }}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add SSH Key
                </Button>
              </div>

              {sshKeys.length === 0 ? (
                <div className="p-5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-center space-y-2.5">
                  <p className="text-[13px] text-[var(--nc-text-secondary)]">
                    No SSH public keys registered on your account.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowAddKeyModal(true)}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Register SSH Public Key
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {sshKeys.map((key) => {
                    const selected = selectedSSHKeyId === key.id;
                    return (
                      <button
                        key={key.id}
                        type="button"
                        onClick={() => setSelectedSSHKeyId(key.id)}
                        className={`w-full text-left flex items-center justify-between p-3 rounded-[8px] border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--nc-selection-bg)]/40 border-[var(--nc-primary)]'
                            : 'bg-[var(--nc-bg-secondary)] border-[var(--nc-border)] hover:border-[var(--nc-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Key className="w-4 h-4 text-[var(--nc-primary)] flex-shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[var(--nc-text-primary)]">
                              {key.name}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--nc-text-muted)] truncate">
                              {key.fingerprint}
                            </div>
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-[var(--nc-primary)] flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Networking Config */}
            <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] space-y-3 text-[13px]">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[var(--nc-border-subtle)]">
                <Globe className="w-4 h-4 text-[var(--nc-primary)]" />
                <div>
                  <div className="font-semibold text-[var(--nc-text-primary)]">
                    Cluster Bridge: <code className="font-mono">vmbr0</code>
                  </div>
                  <div className="text-[12px] text-[var(--nc-text-muted)]">
                    Tenant-isolated virtual interface with automated DHCP lease & outbound NAT
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                <div>
                  <span className="text-[var(--nc-text-muted)] block">IP Assignment</span>
                  <span className="font-medium text-[var(--nc-text-primary)]">Dynamic DHCP</span>
                </div>
                <div>
                  <span className="text-[var(--nc-text-muted)] block">Outbound Internet</span>
                  <span className="font-medium text-[var(--nc-success)]">Enabled via NAT</span>
                </div>
                <div>
                  <span className="text-[var(--nc-text-muted)] block">Security Posture</span>
                  <span className="font-medium text-[var(--nc-text-primary)]">
                    Key-based SSH only
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-[var(--nc-border-subtle)]">
              <Button variant="secondary" size="md" onClick={() => setStep(3)}>
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => setStep(5)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue to Review & Deploy
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {/* STEP 5: REVIEW & DEPLOY */}
      {step === 5 && (
        <Panel padding="none">
          <PanelHeader
            title="Step 5 — Review and Deploy"
            subtitle="Verify resource allocation and confirm deployment to Proxmox VE"
          />
          <div className="p-5 space-y-5">
            <dl className="divide-y divide-[var(--nc-border-subtle)] border border-[var(--nc-border)] rounded-[8px] bg-[var(--nc-bg-secondary)] px-4 text-[13px]">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[var(--nc-text-secondary)]">Instance Name</dt>
                <dd className="font-mono font-semibold text-[var(--nc-text-primary)]">
                  {normalizedName}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[var(--nc-text-secondary)]">Hostname</dt>
                <dd className="font-mono text-[var(--nc-text-primary)]">{normalizedHostname}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[var(--nc-text-secondary)]">Operating System</dt>
                <dd className="font-medium text-[var(--nc-text-primary)]">
                  {selectedTemplate?.name}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[var(--nc-text-secondary)]">Compute</dt>
                <dd className="font-mono font-semibold text-[var(--nc-text-primary)] nc-tabular">
                  {currentResources.vcpus} vCPU · {Math.round(currentResources.memoryMB / 1024)} GB RAM ·{' '}
                  {currentResources.diskGB} GB SSD
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[var(--nc-text-secondary)]">SSH Key</dt>
                <dd className="font-mono text-[var(--nc-primary)]">
                  {sshKeys.find((k) => k.id === selectedSSHKeyId)?.name || 'None selected'}
                </dd>
              </div>
              {usage && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[var(--nc-text-secondary)]">Post-Deploy Quota Usage</dt>
                  <dd className="font-mono text-[var(--nc-text-secondary)] nc-tabular">
                    {usage.used_instances + 1}/{usage.max_instances} VMs ·{' '}
                    {usage.used_vcpus + currentResources.vcpus}/{usage.max_vcpus} vCPU
                  </dd>
                </div>
              )}
            </dl>

            <AlertBanner tone="info" title="Asynchronous Provisioning">
              Provisioning creates an idempotent job on the control plane to clone the verified
              template, inject Cloud-Init configuration, start the VM, and discover its IP lease.
            </AlertBanner>

            <label className="flex items-start gap-2.5 p-3.5 rounded-[8px] border border-[var(--nc-border)] bg-[var(--nc-bg-surface)] cursor-pointer text-[13px]">
              <input
                type="checkbox"
                checked={confirmDeploy}
                onChange={(e) => setConfirmDeploy(e.target.checked)}
                className="mt-0.5 rounded accent-[var(--nc-primary)]"
              />
              <span className="text-[var(--nc-text-primary)]">
                I confirm the resource configuration and quota allocation for{' '}
                <code className="font-mono font-semibold">{normalizedName}</code>.
              </span>
            </label>

            <div className="flex justify-between pt-4 border-t border-[var(--nc-border-subtle)]">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setStep(4)}
                disabled={submitting}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={submitting}
                disabled={!confirmDeploy || hasQuotaError || !identityValid}
                onClick={() => void handleSubmit()}
                rightIcon={<Zap className="w-4 h-4" />}
              >
                {submitting ? 'Enqueuing Job...' : 'Deploy Instance'}
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {/* Inline Add SSH Key Dialog */}
      <Dialog
        isOpen={showAddKeyModal}
        onClose={() => setShowAddKeyModal(false)}
        title="Add SSH Public Key"
        description="Paste your OpenSSH public key (.pub) to authenticate into your Linux servers."
      >
        <form onSubmit={handleCreateKey} className="space-y-4">
          {keyError && <AlertBanner tone="error">{keyError}</AlertBanner>}
          <Input
            label="Key Name"
            required
            placeholder="e.g. personal-macbook"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
          />
          <Textarea
            label="Public Key Content"
            required
            monospace
            rows={4}
            placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA... user@host"
            value={newPublicKey}
            onChange={(e) => setNewPublicKey(e.target.value)}
            helperText="Only public keys are stored. Private keys are never accepted."
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--nc-border-subtle)]">
            <Button variant="secondary" size="sm" onClick={() => setShowAddKeyModal(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={creatingKey}
              disabled={!newKeyName.trim() || !newPublicKey.trim()}
            >
              Save SSH Key
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
