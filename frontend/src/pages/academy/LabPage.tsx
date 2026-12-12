import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Terminal,
  PlayCircle,
  Loader2,
  RefreshCw,
  Square,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Clock,
  Cpu,
  HardDrive,
  MemoryStick,
  ShieldCheck,
  Sparkles,
  Camera,
  Trash2,
  RotateCcw,
  Save,
  Activity,
} from 'lucide-react';
import {
  createCheckpoint,
  deleteCheckpoint,
  getLab,
  getLabDiagnostics,
  getLabSession,
  listCheckpoints,
  resetLab,
  restoreCheckpoint,
  startLab,
  stopLab,
  submitLab,
} from '../../lib/academyApi';
import type { CheckpointView, LabSubmissionView, LabView, LabSessionView } from '../../types/academy';
import { LabTerminalPanel } from '../../components/academy/LabTerminal';
import { AcademyTutorPanel } from '../../components/academy/AcademyTutorPanel';
import { StatusBadge } from '../../components/ui/Badge';

interface LabPageProps {
  labSlug: string;
  onNavigate: (path: string) => void;
}

const activeStatuses = new Set(['provisioning', 'ready', 'running', 'suspended', 'passed']);

const normalizeSession = (session: LabSessionView | null | undefined): LabSessionView | null =>
  session
    ? {
        ...session,
        provisioning_steps: session.provisioning_steps ?? [],
        task_results: session.task_results ?? [],
        resources: session.resources ?? [],
      }
    : null;

const normalizeLab = (lab: LabView): LabView => ({
  ...lab,
  tasks: lab.tasks ?? [],
  hints: lab.hints ?? [],
  latest_session: normalizeSession(lab.latest_session) ?? undefined,
});

const formatRemaining = (seconds: number): string => {
  if (seconds <= 0) return 'expired';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
};

const LabInstructions: React.FC<{ text: string }> = ({ text }) => (
  <div className="space-y-1 text-[11px] leading-relaxed text-zinc-400">
    {text.split('\n').map((line, index) => {
      if (line.startsWith('## ')) return <h3 key={index} className="pt-1 text-xs font-semibold text-zinc-100">{line.slice(3)}</h3>;
      if (line.startsWith('- ')) return <p key={index} className="pl-2">• {line.slice(2)}</p>;
      if (line.trim() === '') return <div key={index} className="h-1" />;
      return <p key={index}>{line}</p>;
    })}
  </div>
);

export const LabPage: React.FC<LabPageProps> = ({ labSlug, onNavigate }) => {
  const [lab, setLab] = useState<LabView | null>(null);
  const [session, setSession] = useState<LabSessionView | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submission, setSubmission] = useState<LabSubmissionView | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [showTutor, setShowTutor] = useState(false);
  const [diagnostics, setDiagnostics] = useState<{ category: string; severity: string; summary: string; detail?: string }[]>([]);
  const [checkpoints, setCheckpoints] = useState<CheckpointView[]>([]);
  const [checkpointName, setCheckpointName] = useState('');
  const [now, setNow] = useState(Date.now());
  const autostarted = useRef(false);

  const applySession = useCallback((view?: LabSessionView | null) => {
    if (!view) return;
    setSession(view);
    if (view.status === 'passed' || view.passed) {
      setSubmission((current) => current);
    }
  }, []);

  const loadCheckpoints = useCallback((current: LabSessionView | null) => {
    if (!current || current.provider === 'proxmox') {
      setCheckpoints([]);
      return;
    }
    listCheckpoints(current.id).then((data) => setCheckpoints(data ?? [])).catch(() => setCheckpoints([]));
  }, []);

  const load = useCallback(
    async (autoStart: boolean) => {
      setLoading(true);
      try {
        const data = normalizeLab(await getLab(labSlug, true));
        setLab(data);
        let active = data.latest_session && activeStatuses.has(data.latest_session.status) ? data.latest_session : null;
        const requestedSession = new URLSearchParams(window.location.search).get('session');
        if (requestedSession) {
          try {
            const requested = normalizeSession(await getLabSession(requestedSession));
            if (requested && requested.lab_definition_id === data.id) active = requested;
          } catch {
            /* fall back to the latest session */
          }
        }
        if (!active && autoStart && !autostarted.current) {
          autostarted.current = true;
          try {
            active = normalizeSession(await startLab(data.slug));
          } catch (startError) {
            setError(startError instanceof Error ? startError.message : 'Could not start the lab');
          }
        }
        if (active) {
          applySession(active);
          loadCheckpoints(active);
        }
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load laboratory');
      } finally {
        setLoading(false);
      }
    },
    [applySession, labSlug, loadCheckpoints]
  );

  useEffect(() => {
    const autoStart = new URLSearchParams(window.location.search).get('autostart') === '1';
    load(autoStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labSlug]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!session || session.status !== 'provisioning') return;
    const timer = setInterval(async () => {
      try {
        const updated = normalizeSession(await getLabSession(session.id));
        setSession(updated);
        if (updated && updated.status !== 'provisioning') {
          loadCheckpoints(updated);
          const refreshed = normalizeLab(await getLab(labSlug, true));
          setLab(refreshed);
        }
      } catch {
        /* transient poll failure */
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [session, labSlug, loadCheckpoints]);

  const start = async () => {
    if (!lab) return;
    setBusy('start');
    setError('');
    try {
      const created = normalizeSession(await startLab(lab.slug));
      setSession(created);
      setSubmission(null);
      loadCheckpoints(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the lab');
    } finally {
      setBusy('');
    }
  };

  const submit = async () => {
    if (!session) return;
    setBusy('submit');
    try {
      const result = await submitLab(session.id, answers);
      setSubmission({ ...result, grade: { ...result.grade, results: result.grade.results ?? [] } });
      setSession(normalizeSession(result.session));
      setNotice(result.grade.passed ? 'Laboratory passed. Progress recorded.' : 'Submission graded; review the failed tasks and resubmit.');
      const refreshed = normalizeLab(await getLab(labSlug, true));
      setLab(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setBusy('');
    }
  };

  const reset = async () => {
    if (!session) return;
    if (!window.confirm('Reset the environment? All changes in this lab will be lost.')) return;
    setBusy('reset');
    try {
      const updated = normalizeSession(await resetLab(session.id));
      setSession(updated);
      setSubmission(null);
      setAnswers({});
      setNotice('Environment reset.');
      loadCheckpoints(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setBusy('');
    }
  };

  const stop = async () => {
    if (!session) return;
    if (!window.confirm('Terminate this lab environment?')) return;
    setBusy('stop');
    try {
      const updated = normalizeSession(await stopLab(session.id));
      setSession(updated);
      const refreshed = normalizeLab(await getLab(labSlug, true));
      setLab(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terminate failed');
    } finally {
      setBusy('');
    }
  };

  const diagnose = async () => {
    if (!session) return;
    setBusy('diagnose');
    try {
      setDiagnostics(await getLabDiagnostics(session.id));
      setShowTutor(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Diagnostics unavailable');
    } finally {
      setBusy('');
    }
  };

  const saveCheckpoint = async () => {
    if (!session) return;
    setBusy('checkpoint');
    try {
      const checkpoint = await createCheckpoint(session.id, checkpointName);
      setCheckpoints((current) => [checkpoint, ...(current ?? [])]);
      setCheckpointName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkpoint failed');
    } finally {
      setBusy('');
    }
  };

  const restore = async (checkpointId: string) => {
    if (!session) return;
    setBusy('restore');
    try {
      const updated = normalizeSession(await restoreCheckpoint(session.id, checkpointId));
      setSession(updated);
      setNotice('Checkpoint restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusy('');
    }
  };

  const removeCheckpoint = async (checkpointId: string) => {
    if (!session) return;
    try {
      await deleteCheckpoint(session.id, checkpointId);
      setCheckpoints((current) => current.filter((item) => item.id !== checkpointId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }
  if (!lab) {
    return <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6 text-sm text-rose-300">{error || 'Laboratory unavailable'}</div>;
  }

  const remaining = session ? Math.max(0, Math.floor((new Date(session.expires_at).getTime() - now) / 1000)) : 0;
  const results = submission?.grade.results ?? session?.task_results ?? [];
  const canSubmit = session && ['ready', 'running', 'suspended', 'passed'].includes(session.status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => (lab.course_slug ? onNavigate(`/dashboard/academy/courses/${lab.course_slug}`) : onNavigate('/dashboard/academy/courses'))}
          className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {lab.course_slug ? 'Back to course' : 'Course catalog'}
        </button>
        <div className="flex items-center gap-2">
          <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[9px] uppercase text-zinc-400">{lab.provider === 'proxmox' ? 'real lab VM' : 'isolated simulation'}</span>
          <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[9px] text-zinc-400">{lab.mode.replace('_', ' ')}</span>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] text-emerald-300">{notice}</div>}

      <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900/70 to-zinc-950 p-4 md:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-1.5">
            <h1 className="text-xl font-semibold text-white">{lab.title}</h1>
            <p className="text-xs text-zinc-400">{lab.summary}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] text-zinc-500">
              <span className="inline-flex items-center gap-1"><Cpu className="w-3 h-3" /> {lab.cpu} vCPU</span>
              <span className="inline-flex items-center gap-1"><MemoryStick className="w-3 h-3" /> {lab.memory_mb}MB RAM</span>
              <span className="inline-flex items-center gap-1"><HardDrive className="w-3 h-3" /> {lab.disk_gb}GB disk</span>
              <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {lab.duration_minutes} min</span>
              <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> {lab.network_policy}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!session && (
              <button
                onClick={start}
                disabled={busy === 'start'}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                {busy === 'start' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />} Launch environment
              </button>
            )}
            {session && (
              <>
                <button onClick={diagnose} disabled={busy === 'diagnose'} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-[11px] text-zinc-300">
                  {busy === 'diagnose' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />} Diagnose
                </button>
                <button onClick={reset} disabled={busy === 'reset'} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-[11px] text-zinc-300">
                  {busy === 'reset' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />} Reset
                </button>
                <button onClick={stop} disabled={busy === 'stop' || session.status === 'provisioning'} title={session.status === 'provisioning' ? 'Wait for provisioning to finish' : undefined} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300 disabled:opacity-40">
                  {busy === 'stop' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Square className="w-3.5 h-3.5" />} Terminate
                </button>
              </>
            )}
            <button onClick={() => setShowTutor((value) => !value)} className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" /> AI tutor
            </button>
          </div>
        </div>
      </div>

      {session && (
        <div className="grid gap-2 rounded-xl border border-zinc-800 bg-zinc-900/30 p-3 text-[10px] text-zinc-400 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex items-center gap-2"><StatusBadge status={session.status} size="sm" /><span className="capitalize">{session.status}</span></div>
          <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Expires in {formatRemaining(remaining)}</div>
          <div>Provider: <span className="text-zinc-300">{session.provider}</span></div>
          <div>Score: <span className={session.passed ? 'text-emerald-400' : 'text-zinc-300'}>{session.score.toFixed(0)}%</span></div>
          <div className="flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5" /> {session.terminal_kind}</div>
        </div>
      )}

      {session?.status === 'provisioning' && (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
          <div className="flex items-center gap-2 text-xs text-blue-200">
            <Loader2 className="w-4 h-4 animate-spin" /> Provisioning the isolated lab environment…
          </div>
          <div className="mt-3 space-y-1.5">
            {session.provisioning_steps.map((step) => (
              <div key={step.name} className="flex items-center gap-2 text-[10px] text-zinc-400">
                {step.status === 'done' ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : step.status === 'failed' ? <XCircle className="w-3 h-3 text-rose-400" /> : <Loader2 className="w-3 h-3 animate-spin" />}
                <span className="capitalize">{step.name.replace('_', ' ')}</span>
                {step.message && <span className="text-zinc-600">— {step.message}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={`grid gap-4 ${showTutor ? 'xl:grid-cols-[1fr_380px]' : ''}`}>
        <div className="min-w-0 space-y-4">
          {session?.terminal_available ? (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Interactive terminal</h2>
                <span className="text-[10px] text-zinc-500">{session.terminal_note}</span>
              </div>
              <LabTerminalPanel sessionId={session.id} onActivity={() => undefined} />
            </section>
          ) : (
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
              <h2 className="text-sm font-semibold text-white">{session ? 'Environment not terminal-ready' : 'Launch the practical environment'}</h2>
              <p className="mt-1 text-[11px] text-zinc-500">
                {session
                  ? session.status === 'provisioning'
                    ? 'Provisioning is in progress; the terminal appears automatically when the environment is ready.'
                    : session.error_message || 'This session is stopped or expired. Launch a new environment to continue practising.'
                  : 'A dedicated, isolated environment is provisioned for this laboratory. Commands never touch the host hypervisor or another tenant.'}
              </p>
              {!session && (
                <>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {[
                      { label: 'CPU', value: `${lab.cpu} vCPU` },
                      { label: 'Memory', value: `${lab.memory_mb} MB` },
                      { label: 'Disk', value: `${lab.disk_gb} GB` },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-2.5">
                        <p className="text-[9px] uppercase text-zinc-500">{item.label}</p>
                        <p className="text-xs text-zinc-200">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={start}
                    disabled={busy === 'start'}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    {busy === 'start' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />} Launch environment
                  </button>
                </>
              )}
              {session && !session.terminal_available && !['provisioning'].includes(session.status) && (
                <button
                  onClick={start}
                  disabled={busy === 'start'}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {busy === 'start' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />} Launch a new environment
                </button>
              )}
            </section>
          )}

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Laboratory brief</h2>
            <div className="mt-2">
              <LabInstructions text={lab.instructions} />
            </div>
            {lab.hints.length > 0 && (
              <div className="mt-3 border-t border-zinc-800 pt-3">
                <button onClick={() => setShowHints((value) => !value)} className="inline-flex items-center gap-1.5 text-[11px] text-amber-300">
                  <Lightbulb className="w-3.5 h-3.5" /> {showHints ? 'Hide hints' : 'Show progressive hints'}
                </button>
                {showHints && (
                  <div className="mt-2 space-y-1.5">
                    {lab.hints.map((hint, index) => (
                      <p key={index} className="rounded-md border border-amber-500/20 bg-amber-500/5 px-2 py-1.5 text-[10px] text-amber-200/80">
                        {index + 1}. {hint}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Verified tasks</h2>
              <span className="text-[10px] text-zinc-500">{results.filter((result) => result.passed).length}/{lab.tasks.length} passing</span>
            </div>
            <div className="mt-3 space-y-2">
              {lab.tasks.map((task) => {
                const result = results.find((item) => item.slug === task.slug);
                const isAnswer = task.verification_type === 'answer';
                return (
                  <div key={task.id} className={`rounded-lg border p-3 ${result?.passed ? 'border-emerald-500/20 bg-emerald-500/5' : result ? 'border-rose-500/20 bg-rose-500/5' : 'border-zinc-800 bg-zinc-950/40'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-zinc-200">{task.title}</p>
                        <p className="mt-0.5 text-[10px] text-zinc-500">{task.instructions}</p>
                      </div>
                      <span className="shrink-0 text-[9px] text-zinc-500">{task.points} pts</span>
                    </div>
                    {isAnswer && (
                      <input
                        value={answers[task.slug] ?? ''}
                        onChange={(event) => setAnswers((current) => ({ ...current, [task.slug]: event.target.value }))}
                        placeholder="Your answer"
                        className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200 outline-none focus:border-cyan-500/40"
                      />
                    )}
                    {result && (
                      <p className={`mt-2 text-[10px] ${result.passed ? 'text-emerald-300' : result.pending ? 'text-amber-300' : 'text-rose-300'}`}>
                        {result.passed ? <CheckCircle2 className="mr-1 inline w-3 h-3" /> : <XCircle className="mr-1 inline w-3 h-3" />}
                        {result.feedback}
                      </p>
                    )}
                    {task.hint && <p className="mt-1 text-[9px] text-zinc-600">Hint: {task.hint}</p>}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={submit}
                disabled={!canSubmit || busy === 'submit'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-[11px] font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-40"
              >
                {busy === 'submit' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />} Submit for automated grading
              </button>
              {session?.passed && <span className="text-[10px] text-emerald-400">Passed. Progress recorded.</span>}
            </div>
          </section>

          {session && session.provider !== 'proxmox' && (
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-white"><Camera className="w-4 h-4 text-cyan-300" /> Checkpoints</h2>
              <p className="mt-1 text-[10px] text-zinc-500">Save the lab state before a risky exercise and restore it later.</p>
              <div className="mt-2 flex gap-2">
                <input
                  value={checkpointName}
                  onChange={(event) => setCheckpointName(event.target.value)}
                  placeholder="Checkpoint name (optional)"
                  className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200 outline-none focus:border-cyan-500/40"
                />
                <button onClick={saveCheckpoint} disabled={busy === 'checkpoint'} className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[10px] text-zinc-300">
                  {busy === 'checkpoint' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save
                </button>
              </div>
              <div className="mt-2 space-y-1.5">
                {checkpoints.map((checkpoint) => (
                  <div key={checkpoint.id} className="flex items-center justify-between gap-2 rounded-md border border-zinc-800 bg-zinc-950/40 px-2 py-1.5">
                    <div>
                      <p className="text-[10px] text-zinc-300">{checkpoint.name}</p>
                      <p className="text-[9px] text-zinc-600">{new Date(checkpoint.created_at).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => restore(checkpoint.id)} disabled={busy === 'restore'} className="rounded border border-zinc-700 px-1.5 py-0.5 text-[9px] text-cyan-300">
                        Restore
                      </button>
                      <button onClick={() => removeCheckpoint(checkpoint.id)} className="rounded border border-zinc-700 px-1.5 py-0.5 text-rose-300">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                {checkpoints.length === 0 && <p className="text-[10px] text-zinc-600">No checkpoints saved yet.</p>}
              </div>
            </section>
          )}

          {submission && (
            <section className={`rounded-xl border p-4 ${submission.grade.passed ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-amber-500/20 bg-amber-500/5'}`}>
              <h2 className="text-sm font-semibold text-white">Grading result</h2>
              <p className="mt-1 text-[11px] text-zinc-300">{submission.grade.feedback}</p>
              <div className="mt-2 space-y-1">
                {submission.grade.results.map((result) => (
                  <div key={result.task_id} className="flex items-center justify-between gap-2 text-[10px]">
                    <span className={result.passed ? 'text-emerald-300' : 'text-rose-300'}>{result.title}</span>
                    <span className="text-zinc-500">{result.earned}/{result.points} — {result.feedback}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {showTutor && (
          <aside className="space-y-3">
            <AcademyTutorPanel courseId={lab.course_slug} labId={lab.slug} sessionId={session?.id} compact />
            {diagnostics.length > 0 && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3">
                <h3 className="text-[11px] font-semibold text-zinc-200">Authorized diagnostics</h3>
                <div className="mt-2 space-y-1.5">
                  {diagnostics.map((item, index) => (
                    <div key={index} className="rounded border border-zinc-800 bg-zinc-950/50 p-2">
                      <p className="text-[10px] text-zinc-300">
                        <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${item.severity === 'error' ? 'bg-rose-400' : item.severity === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                        {item.summary}
                      </p>
                      {item.detail && <p className="mt-0.5 text-[9px] text-zinc-500">{item.detail}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};