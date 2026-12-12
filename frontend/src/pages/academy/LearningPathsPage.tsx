import React, { useEffect, useState } from 'react';
import { Route, Clock, ArrowRight, Loader2, BookOpen, CheckCircle2 } from 'lucide-react';
import { listLearningPaths } from '../../lib/academyApi';
import type { LearningPath } from '../../types/academy';

interface LearningPathsPageProps {
  onNavigate: (path: string) => void;
}

export const LearningPathsPage: React.FC<LearningPathsPageProps> = ({ onNavigate }) => {
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listLearningPaths()
      .then((data) => setPaths((data ?? []).map((path) => ({ ...path, courses: path.courses ?? [] }))))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load learning paths'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">Learning paths</h1>
        <p className="mt-1 text-xs text-zinc-500">Structured routes through the schools, from administrator to architect.</p>
      </div>
      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        {paths.map((path) => (
          <div key={path.id} className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-cyan-300">
                  <Route className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500">{path.school?.name ?? 'Academy'}</p>
                  <h2 className="text-sm font-semibold text-white">{path.name}</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{path.description}</p>
                </div>
              </div>
              <span className="shrink-0 rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[9px] capitalize text-zinc-400">{path.difficulty}</span>
            </div>
            <div className="mt-3 flex items-center gap-4 text-[10px] text-zinc-500">
              <span className="inline-flex items-center gap-1"><BookOpen className="w-3 h-3" /> {path.courses.length} courses</span>
              <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {path.estimated_hours}h</span>
              <span>{path.progress.toFixed(0)}% complete</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${path.progress}%` }} />
            </div>
            <div className="mt-3 space-y-1.5">
              {path.courses.map((course, index) => (
                <button
                  key={course.id}
                  onClick={() => onNavigate(`/dashboard/academy/courses/${course.slug}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-zinc-900/70"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {course.completed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-zinc-800 text-[9px] text-zinc-500">{index + 1}</span>
                    )}
                    <span className="truncate text-[11px] text-zinc-300">{course.title}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-zinc-500">{course.enrolled ? `${course.progress.toFixed(0)}%` : 'not enrolled'}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-zinc-600">{path.courses.filter((course) => course.completed).length} of {path.courses.length} completed</span>
              <button
                onClick={() => path.courses[0] && onNavigate(`/dashboard/academy/courses/${path.courses[0].slug}`)}
                className="inline-flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300"
              >
                Start path <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};