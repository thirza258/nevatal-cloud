import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Check,
  Terminal,
  Loader2,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { completeLesson, getCourse, getLesson } from '../../lib/academyApi';
import type { CourseDetailView, LessonContentBlock, LessonView } from '../../types/academy';
import { AcademyTutorPanel } from '../../components/academy/AcademyTutorPanel';

interface LearnPageProps {
  courseSlug: string;
  onNavigate: (path: string) => void;
}

const CopyButton: React.FC<{ value: string }> = ({ value }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1 rounded border border-zinc-700 px-1.5 py-0.5 text-[9px] text-zinc-400 hover:text-white"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />} {copied ? 'Copied' : 'Copy'}
    </button>
  );
};

const RenderedBody: React.FC<{ body: string }> = ({ body }) => {
  const lines = body.split('\n');
  return (
    <div className="space-y-1.5 text-[12px] leading-relaxed text-zinc-300">
      {lines.map((line, index) => {
        if (line.startsWith('### ')) return <h4 key={index} className="pt-2 text-[12px] font-semibold text-zinc-100">{line.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={index} className="pt-2 text-sm font-semibold text-white">{line.slice(3)}</h3>;
        if (line.startsWith('# ')) return <h2 key={index} className="pt-2 text-base font-semibold text-white">{line.slice(2)}</h2>;
        if (line.startsWith('- ')) return <p key={index} className="pl-3 text-zinc-400">• {line.slice(2)}</p>;
        if (/^\d+\.\s/.test(line)) return <p key={index} className="pl-3 text-zinc-400">{line}</p>;
        if (line.trim() === '') return <div key={index} className="h-1" />;
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
};

const Block: React.FC<{ block: LessonContentBlock; onRun?: () => void }> = ({ block, onRun }) => {
  if (block.block_type === 'commands') {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/70">
        <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5">
          <span className="text-[10px] uppercase tracking-wide text-zinc-500">{block.title || 'Command reference'}</span>
          <div className="flex items-center gap-1.5">
            <CopyButton value={block.body} />
            {onRun && (
              <button onClick={onRun} className="inline-flex items-center gap-1 rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[9px] text-cyan-300">
                <PlayCircle className="w-3 h-3" /> Run in lab
              </button>
            )}
          </div>
        </div>
        <pre className="overflow-x-auto whitespace-pre-wrap px-3 py-2.5 font-mono text-[11px] leading-relaxed text-emerald-200/90">{block.body}</pre>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
      {block.title && <h3 className="mb-2 text-xs font-semibold text-zinc-200">{block.title}</h3>}
      <RenderedBody body={block.body} />
    </div>
  );
};

export const LearnPage: React.FC<LearnPageProps> = ({ courseSlug, onNavigate }) => {
  const [course, setCourse] = useState<CourseDetailView | null>(null);
  const [lesson, setLesson] = useState<LessonView | null>(null);
  const [loading, setLoading] = useState(true);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const startedAt = useRef(Date.now());

  const allLessons = useMemo(() => (course ? course.modules.flatMap((module) => module.lessons) : []), [course]);
  const requestedLessonId = useMemo(() => new URLSearchParams(window.location.search).get('lesson'), []);
  const currentIndex = lesson ? allLessons.findIndex((item) => item.id === lesson.lesson.id) : -1;

  const loadCourse = () => {
    setLoading(true);
    getCourse(courseSlug)
      .then((data) => {
        const normalized = {
          ...data,
          modules: (data.modules ?? []).map((module) => ({ ...module, lessons: module.lessons ?? [] })),
          labs: data.labs ?? [],
          assessments: data.assessments ?? [],
          prerequisites: data.prerequisites ?? [],
        };
        setCourse(normalized);
        const target =
          normalized.modules.flatMap((module) => module.lessons).find((item) => item.id === requestedLessonId) ??
          normalized.modules.flatMap((module) => module.lessons).find((item) => item.id === normalized.next_lesson_id) ??
          normalized.modules.flatMap((module) => module.lessons)[0];
        if (target) return loadLesson(target.id);
        return undefined;
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load course'))
      .finally(() => setLoading(false));
  };

  const loadLesson = async (lessonId: string) => {
    setLessonLoading(true);
    try {
      const data = await getLesson(lessonId);
      setLesson(data);
      startedAt.current = Date.now();
      window.history.replaceState({}, '', `/dashboard/academy/learn/${courseSlug}?lesson=${lessonId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lesson');
    } finally {
      setLessonLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseSlug]);

  const complete = async () => {
    if (!lesson) return;
    setSaving(true);
    try {
      const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      await completeLesson(lesson.lesson.id, seconds);
      const updated = await getCourse(courseSlug);
      setCourse(updated);
      const nextId = lesson.next_lesson_id;
      if (nextId) {
        await loadLesson(nextId);
      } else {
        const refreshed = await getLesson(lesson.lesson.id);
        setLesson(refreshed);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record completion');
    } finally {
      setSaving(false);
    }
  };

  const openLab = () => {
    const labSlug = lesson?.lab?.slug;
    if (labSlug) onNavigate(`/dashboard/academy/labs/${labSlug}?autostart=1`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }
  if (!course) {
    return <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6 text-sm text-rose-300">{error || 'Course not available'}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button onClick={() => onNavigate(`/dashboard/academy/courses/${course.course.slug}`)} className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300">
          <ArrowLeft className="w-3.5 h-3.5" /> {course.course.title}
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-500">{course.progress.toFixed(0)}% complete</span>
          <button
            onClick={() => setTutorOpen((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-[10px] text-cyan-300"
          >
            <Sparkles className="w-3 h-3" /> AI tutor
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}

      <div className={`grid gap-4 ${tutorOpen ? 'xl:grid-cols-[1fr_360px]' : 'xl:grid-cols-[280px_1fr]'}`}>
        {!tutorOpen && (
          <aside className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3 h-fit">
            <p className="text-[10px] uppercase tracking-wide text-zinc-500">Course outline</p>
            <div className="mt-2 max-h-[70vh] space-y-2 overflow-y-auto pr-1">
              {course.modules.map((module, moduleIndex) => (
                <div key={module.id}>
                  <p className="px-1 py-1 text-[10px] font-medium text-zinc-400">
                    {moduleIndex + 1}. {module.title}
                  </p>
                  {module.lessons.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => loadLesson(item.id)}
                      className={`flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[10px] ${
                        lesson?.lesson.id === item.id ? 'bg-cyan-500/10 text-cyan-300' : 'text-zinc-500 hover:bg-zinc-900/70 hover:text-zinc-300'
                      }`}
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="w-3 h-3 shrink-0 text-zinc-600" />
                      )}
                      <span className="truncate">{item.title}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </aside>
        )}

        <main className="space-y-4 min-w-0">
          {lessonLoading || !lesson ? (
            <div className="flex items-center justify-center rounded-xl border border-zinc-800 py-20 text-zinc-500">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-500">
                  <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {lesson.lesson.estimated_minutes} min</span>
                  {lesson.completed && <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-3 h-3" /> Completed</span>}
                  {currentIndex >= 0 && <span>Lesson {currentIndex + 1} of {allLessons.length}</span>}
                </div>
                <h1 className="mt-1 text-xl font-semibold text-white">{lesson.lesson.title}</h1>
                <p className="mt-1 text-xs text-zinc-500">{lesson.lesson.summary}</p>
              </div>

              {(lesson.lesson.blocks ?? []).map((block) => (
                <Block key={block.id} block={block} onRun={lesson.lab ? openLab : undefined} />
              ))}

              {lesson.lab && (
                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start gap-3">
                      <Terminal className="mt-0.5 w-5 h-5 text-cyan-300" />
                      <div>
                        <p className="text-xs font-semibold text-cyan-100">{lesson.lab.title}</p>
                        <p className="mt-0.5 text-[10px] text-cyan-200/60">
                          {lesson.lab.provider === 'proxmox' ? 'Real lab VM' : 'Isolated lab environment'} · {lesson.lab.cpu} vCPU · {lesson.lab.memory_mb}MB RAM · {lesson.lab.tasks_count} verified tasks
                        </p>
                      </div>
                    </div>
                    <button onClick={openLab} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-[11px] font-semibold text-zinc-950 hover:bg-cyan-400">
                      <PlayCircle className="w-4 h-4" /> Launch laboratory
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/30 p-3">
                <button
                  disabled={!lesson.prev_lesson_id}
                  onClick={() => lesson.prev_lesson_id && loadLesson(lesson.prev_lesson_id)}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-400 disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <button
                  onClick={complete}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {lesson.completed ? 'Completed — save time' : 'Mark lesson complete'}
                </button>
                <button
                  disabled={!lesson.next_lesson_id}
                  onClick={() => lesson.next_lesson_id && loadLesson(lesson.next_lesson_id)}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-400 disabled:opacity-40"
                >
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </main>

        {tutorOpen && (
          <aside className="h-fit">
            <AcademyTutorPanel
              courseId={course.course.slug}
              lessonId={lesson?.lesson.id}
              labId={lesson?.lab?.slug}
              compact
            />
          </aside>
        )}
      </div>
    </div>
  );
};