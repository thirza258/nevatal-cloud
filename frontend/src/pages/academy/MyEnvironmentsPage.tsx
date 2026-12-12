import React, { useEffect, useState } from 'react';
import {
  Terminal,
  RefreshCw,
  Clock,
  Plus,
  RotateCcw,
  Square,
  CloudUpload,
  ExternalLink,
  Activity,
  Loader2,
  Server,
  Cpu,
  MemoryStick,
  HardDrive,
} from 'lucide-react';
import {
  convertEnvironment,
  extendEnvironment,
  getEnvironmentMetrics,
  getLabQuota,
  listMyEnvironments,
  restartEnvironment,
  terminateEnvironment,
} from '../../lib/academyApi';
import type { EnvironmentMetrics, LabQuotaView, LabSessionView } from '../../types/academy';
import { StatusBadge } from '../../components/ui/Badge';

interface MyEnvironmentsPageProps {
  onNavigate: (path: string) => void;
}

const activeStatuses = new Set(['provisioning', 'ready', 'running', 'suspended', 'passed']);

const formatRemaining = (iso: string): string => {
  const seconds = Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000));
  if (seconds === 0) return 'expired';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const MyEnvironmentsPage: React.FC<MyEnvironmentsPageProps> = ({ onNavigate }) => {
  const [sessions, setSessions] = useState<LabSessionView[]>([]);
  const [quota, setQuota] = useState<LabQuotaView | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const [extendFor, setExtendFor] = useState<string | null>(null);
  const [extendHours, setExtendHours] = useState(1);
  const [metrics, setMetrics] = useState<Record<string, EnvironmentMetrics>>({});

  const load = () => {
    setLoading(true);
    Promise.all([listMyEnvironments(), getLabQuota().catch(() => null)])
      .then(([data, quotaData]) => {
        setSessions((data ?? []).map((session) => ({ ...session, resources: session.resources ?? [] })));
        setQuota(quotaData);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load environments'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const doExtend = async (session: LabSessionView) => {
    setBusy(`extend-${session.id}`);
    try {
      const updated = await extendEnvironment(session.id, extendHours);
      setSessions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setExtendFor(null);
      setNotice(`Extended by ${extendHours} hour(s).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extend failed');
    } finally {
      setBusy('');
    }
  };

  const doRestart = async (session: LabSessionView) => {
    setBusy(`restart-${session.id}`);
    try {
      const updated = await restartEnvironment(session.id);
      setSessions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice('Environment restarted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restart failed');
    } finally {
      setBusy('');
    }
  };

  const doTerminate = async (session: LabSessionView) => {
    if (!window.confirm(`Terminate "${session.lab_title ?? 'this environment'}"? Disposable resources are destroyed.`)) return;
    setBusy(`terminate-${session.id}`);
    try {
      const updated = await terminateEnvironment(session.id);
      setSessions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice('Environment terminated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terminate failed');
    } finally {
      setBusy('');
    }
  };

  const doConvert = async (session: LabSessionView) => {
    if (!window.confirm('Convert this lab VM into a regular Nevatal Cloud resource? It will no longer expire with the course.')) return;
    setBusy(`convert-${session.id}`);
    try {
      await convertEnvironment(session.id);
      setNotice('Environment converted to a cloud resource. It is now visible under Compute.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed');
    } finally {
      setBusy('');
    }
  };

  const loadMetrics = async (sessionId: string) => {
    try {
      const data = await getEnvironmentMetrics(sessionId);
      setMetrics((current) => ({ ...current, [sessionId]: data }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Metrics unavailable');
    }
  };

  const visible = filter === 'active' ? sessions.filter((session) => activeStatuses.has(session.status)) : sessions;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">My learning environments</h1>
          <p className="mt-1 text-xs text-zinc-500">
            Every VM and isolated lab created through a course. Production resources are never deleted when a course ends.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-zinc-800 p-0.5">
            {(['active', 'all'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-md px-2.5 py-1 text-[10px] capitalize ${filter === value ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}
              >
                {value}
              </button>
            ))}
          </div>
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[10px] text-zinc-400 hover:text-white">
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
      </div>

      {quota && (
        <div className="grid gap-2 rounded-xl border border-zinc-800 bg-zinc-900/30 p-3 text-[10px] text-zinc-400 sm:grid-cols-4">
          <div>
            Concurrent labs: <span className="text-zinc-200">{quota.active_sessions}/{quota.max_concurrent_labs}</span>
          </div>
          <div>
            CPU: <span className="text-zinc-200">{quota.used_cpu}/{quota.max_cpu}</span>
          </div>
          <div>
            Memory: <span className="text-zinc-200">{quota.used_memory_mb}/{quota.max_memory_mb} MB</span>
          </div>
          <div>
            Disk: <span className="text-zinc-200">{quota.used_disk_gb}/{quota.max_disk_gb} GB</span>
          </div>
        </div>
      )}

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] text-emerald-300">{notice}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 p-10 text-center">
          <Terminal className="mx-auto w-8 h-8 text-zinc-600" />
          <p className="mt-2 text-xs text-zinc-400">No {filter === 'active' ? 'active' : ''} learning environments.</p>
          <button onClick={() => onNavigate('/dashboard/academy/courses')} className="mt-2 text-[11px] text-cyan-400 hover:text-cyan-300">
            Browse practical courses
          </button>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((session) => {
            const active = activeStatuses.has(session.status);
            return (
              <div key={session.id} className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-100">{session.lab_title ?? 'Laboratory environment'}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-zinc-500">
                      <StatusBadge status={session.status} size="sm" />
                      <span className="uppercase">{session.provider}</span>
                      <span>{session.mode.replace('_', ' ')}</span>
                      {session.converted_at && <span className="text-emerald-400">converted to cloud</span>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-zinc-500">Expires</p>
                    <p className={`text-[11px] ${active ? 'text-zinc-300' : 'text-zinc-600'}`}>{formatRemaining(session.expires_at)}</p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {session.resources.slice(0, 3).map((resource) => (
                    <div key={resource.id} className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-2">
                      <div className="flex items-center gap-1 text-[9px] text-zinc-500">
                        {resource.resource_type === 'vm' ? <Server className="w-3 h-3" /> : <Terminal className="w-3 h-3" />}
                        {resource.resource_type}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[9px] text-zinc-400">
                        <span className="inline-flex items-center gap-0.5"><Cpu className="w-2.5 h-2.5" />{resource.cpu}</span>
                        <span className="inline-flex items-center gap-0.5"><MemoryStick className="w-2.5 h-2.5" />{resource.memory_mb}</span>
                        <span className="inline-flex items-center gap-0.5"><HardDrive className="w-2.5 h-2.5" />{resource.disk_gb}</span>
                      </div>
                    </div>
                  ))}
                  {session.resources.length === 0 && (
                    <div className="col-span-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-2 text-[10px] text-zinc-600">
                      Simulation resources are created when the environment is provisioned.
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onNavigate(`/dashboard/academy/labs/${session.lab_slug ?? session.lab_definition_id}?session=${session.id}`)}
                    className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1.5 text-[10px] font-semibold text-zinc-950 hover:bg-cyan-400"
                  >
                    <Terminal className="w-3 h-3" /> Open terminal
                  </button>
                  {active && (
                    <>
                      <button
                        onClick={() => setExtendFor(extendFor === session.id ? null : session.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1.5 text-[10px] text-zinc-300"
                      >
                        <Clock className="w-3 h-3" /> Extend
                      </button>
                      <button
                        onClick={() => doRestart(session)}
                        disabled={busy === `restart-${session.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1.5 text-[10px] text-zinc-300"
                      >
                        {busy === `restart-${session.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />} Restart
                      </button>
                      {session.provider === 'proxmox' && !session.converted_at && (
                        <button
                          onClick={() => doConvert(session)}
                          disabled={busy === `convert-${session.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1.5 text-[10px] text-emerald-300"
                        >
                          {busy === `convert-${session.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <CloudUpload className="w-3 h-3" />} Convert
                        </button>
                      )}
                      <button
                        onClick={() => doTerminate(session)}
                        disabled={busy === `terminate-${session.id}` || session.status === 'provisioning'}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-1.5 text-[10px] text-rose-300 disabled:opacity-40"
                      >
                        {busy === `terminate-${session.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <Square className="w-3 h-3" />} Terminate
                      </button>
                    </>
                  )}
                  {session.instance_id && (
                    <button onClick={() => onNavigate('/dashboard/instances')} className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1.5 text-[10px] text-zinc-300">
                      <ExternalLink className="w-3 h-3" /> Cloud resource
                    </button>
                  )}
                </div>

                {metrics[session.id] && (
                  <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950/50 p-2 text-[10px] text-zinc-400">
                    {metrics[session.id].available ? (
                      <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                        <span>CPU <span className="text-zinc-200">{metrics[session.id].cpu_percent.toFixed(1)}%</span></span>
                        <span>RAM <span className="text-zinc-200">{metrics[session.id].memory_used_mb}/{metrics[session.id].memory_max_mb} MB</span></span>
                        <span>Disk <span className="text-zinc-200">{metrics[session.id].disk_used_gb.toFixed(1)}/{metrics[session.id].disk_max_gb.toFixed(0)} GB</span></span>
                        <span>Net <span className="text-zinc-200">{metrics[session.id].net_in_mb.toFixed(0)}↓ {metrics[session.id].net_out_mb.toFixed(0)}↑ MB</span></span>
                      </div>
                    ) : (
                      <span>{metrics[session.id].reason || 'Metrics unavailable'}</span>
                    )}
                  </div>
                )}

                {extendFor === session.id && (
                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 p-2">
                    <select
                      value={extendHours}
                      onChange={(event) => setExtendHours(Number(event.target.value))}
                      className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-200"
                    >
                      {[1, 2, 4, 8, 24].map((hours) => (
                        <option key={hours} value={hours}>{hours} hour{hours > 1 ? 's' : ''}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => doExtend(session)}
                      disabled={busy === `extend-${session.id}`}
                      className="inline-flex items-center gap-1 rounded bg-cyan-500 px-2 py-1 text-[10px] font-semibold text-zinc-950"
                    >
                      <Plus className="w-3 h-3" /> Extend
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};