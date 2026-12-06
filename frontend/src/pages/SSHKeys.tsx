import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Check, Edit2, Key, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { SSHKey } from '../types';
import {
  AlertBanner,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Panel,
  Skeleton,
  Textarea,
  useToast,
} from '../components/ui';

export const SSHKeys: React.FC = () => {
  const { notify } = useToast();
  const [keys, setKeys] = useState<SSHKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Rename modal
  const [renameTarget, setRenameTarget] = useState<SSHKey | null>(null);
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<SSHKey | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    try {
      const data = await apiRequest<SSHKey[]>('/ssh-keys');
      setKeys(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load SSH keys.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchKeys();
  }, [fetchKeys]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await apiRequest('/ssh-keys', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), public_key: publicKey.trim() }),
      });
      setShowAddModal(false);
      setName('');
      setPublicKey('');
      notify({ tone: 'success', title: 'SSH key added', message: `${name.trim()} is ready for Cloud-Init.` });
      await fetchKeys();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save SSH key.');
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !newName.trim()) return;
    setRenaming(true);
    setRenameError(null);
    try {
      await apiRequest(`/ssh-keys/${renameTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: newName.trim() }),
      });
      setRenameTarget(null);
      notify({ tone: 'success', title: 'SSH key renamed' });
      await fetchKeys();
    } catch (err: any) {
      setRenameError(err?.message || 'Failed to rename key.');
    } finally {
      setRenaming(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiRequest(`/ssh-keys/${deleteTarget.id}`, { method: 'DELETE' });
      notify({
        tone: 'success',
        title: 'SSH key removed',
        message: `${deleteTarget.name} was deleted from your account.`,
      });
      setDeleteTarget(null);
      await fetchKeys();
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete key.');
    } finally {
      setDeleting(false);
    }
  };

  const copyFingerprint = (key: SSHKey) => {
    navigator.clipboard.writeText(key.fingerprint);
    setCopiedId(key.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="SSH Public Keys"
        description="Manage OpenSSH public keys injected via Cloud-Init into newly provisioned instances"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormError(null);
              setShowAddModal(true);
            }}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Add SSH Key
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={() => void fetchKeys()} />
      ) : (
        <Panel padding="none">
          {loading ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : keys.length === 0 ? (
            <EmptyState
              icon={<Key className="w-8 h-8" />}
              title="No SSH keys registered"
              description="Register an OpenSSH public key so you can authenticate securely to your Linux virtual machines without passwords."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowAddModal(true)}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add First Key
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--nc-border-subtle)]">
              {keys.map((k) => (
                <div
                  key={k.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--nc-bg-secondary)]/60 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] flex items-center justify-center text-[var(--nc-primary)] flex-shrink-0">
                      <Key className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-[14px] text-[var(--nc-text-primary)]">
                        {k.name}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="text-[12px] font-mono text-[var(--nc-text-secondary)] truncate select-all">
                          {k.fingerprint}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyFingerprint(k)}
                          className="p-1 rounded text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] cursor-pointer"
                          title="Copy fingerprint"
                          aria-label={`Copy fingerprint for ${k.name}`}
                        >
                          {copiedId === k.id ? (
                            <Check className="w-3 h-3 text-[var(--nc-success)]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      <div className="text-[12px] text-[var(--nc-text-muted)] mt-0.5 nc-tabular">
                        Added {new Date(k.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => {
                        setRenameError(null);
                        setRenameTarget(k);
                        setNewName(k.name);
                      }}
                      title="Rename key"
                      aria-label={`Rename ${k.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(k);
                      }}
                      title="Delete key"
                      aria-label={`Delete ${k.name}`}
                      className="hover:text-[var(--nc-danger)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      <Dialog
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add SSH Public Key"
        description="Paste your OpenSSH public key (.pub). Private keys are never accepted."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && <AlertBanner tone="error">{formError}</AlertBanner>}

          <Input
            label="Key Name"
            required
            placeholder="e.g. workstation-ed25519"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Textarea
            label="Public Key Content"
            required
            monospace
            rows={4}
            placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA... user@host"
            value={publicKey}
            onChange={(e) => setPublicKey(e.target.value)}
            helperText="Supports ssh-ed25519, ssh-rsa, and ecdsa-sha2-nistp256 public keys."
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--nc-border-subtle)]">
            <Button variant="secondary" size="sm" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!name.trim() || !publicKey.trim()}
            >
              Save SSH Key
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={renameTarget !== null}
        onClose={() => setRenameTarget(null)}
        title="Rename SSH Key"
      >
        <form onSubmit={handleRename} className="space-y-4">
          {renameError && <AlertBanner tone="error">{renameError}</AlertBanner>}
          <Input
            label="Key Name"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--nc-border-subtle)]">
            <Button variant="secondary" size="sm" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={renaming} disabled={!newName.trim()}>
              Save Name
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete SSH Key"
        description={`Remove "${deleteTarget?.name}" from your account? Existing running instances retain keys already provisioned in authorized_keys.`}
        confirmLabel="Delete Key"
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
};
