import React, { useEffect, useMemo, useState } from 'react';
import { Search, Filter, BookOpen, Terminal, Clock, Star, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { enrollCourse, listCourses, listSchools } from '../../lib/academyApi';
import type { AcademySchool, CourseCard } from '../../types/academy';

interface CourseCatalogPageProps {
  onNavigate: (path: string) => void;
}

const difficultyColor = (difficulty: string) => {
  switch (difficulty) {
    case 'expert':
      return 'text-rose-300 bg-rose-500/10 border-rose-500/20';
    case 'advanced':
      return 'text-amber-300 bg-amber-500/10 border-amber-500/20';
    default:
      return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20';
  }
};

export const CourseCatalogPage: React.FC<CourseCatalogPageProps> = ({ onNavigate }) => {
  const initialSchool = useMemo(() => new URLSearchParams(window.location.search).get('school') ?? '', []);
  const [schools, setSchools] = useState<AcademySchool[]>([]);
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState(initialSchool);
  const [difficulty, setDifficulty] = useState('');
  const [technology, setTechnology] = useState('');
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listSchools().then((data) => setSchools(data ?? [])).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      listCourses({ q: query, school, difficulty, technology, page, page_size: pageSize })
        .then((result) => {
          if (cancelled) return;
          setCourses(result.courses ?? []);
          setTotal(result.total);
          setError('');
        })
        .catch((err) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : 'Failed to load courses');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, school, difficulty, technology, page, pageSize]);

  const enroll = async (course: CourseCard) => {
    setEnrolling(course.id);
    try {
      await enrollCourse(course.slug);
      setCourses((current) => current.map((item) => (item.id === course.id ? { ...item, enrolled: true } : item)));
      onNavigate(`/dashboard/academy/courses/${course.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enrollment failed');
    } finally {
      setEnrolling(null);
    }
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Course catalog</h1>
          <p className="mt-1 text-xs text-zinc-500">
            Eight schools, practical laboratories and professional certifications. {total} courses available.
          </p>
        </div>
        <button
          onClick={() => onNavigate('/dashboard/academy/learning-paths')}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-zinc-700 bg-zinc-900/60 px-3 py-2 text-[11px] text-zinc-200 hover:border-cyan-500/40"
        >
          Learning paths <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
        <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search courses, technologies and skills"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950/70 py-2 pl-9 pr-3 text-xs text-zinc-200 outline-none focus:border-cyan-500/40"
            />
          </div>
          <select
            value={school}
            onChange={(event) => {
              setSchool(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 text-xs text-zinc-300 outline-none"
          >
            <option value="">All schools</option>
            {schools.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(event) => {
              setDifficulty(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 text-xs text-zinc-300 outline-none"
          >
            <option value="">Any difficulty</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
          <select
            value={technology}
            onChange={(event) => {
              setTechnology(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 text-xs text-zinc-300 outline-none"
          >
            <option value="">Any technology</option>
            {['linux', 'proxmox', 'docker', 'kubernetes', 'networking', 'storage', 'database', 'security', 'observability', 'sre', 'cicd', 'iac', 'ai'].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        {(school || difficulty || technology || query) && (
          <button
            onClick={() => {
              setSchool('');
              setDifficulty('');
              setTechnology('');
              setQuery('');
              setPage(1);
            }}
            className="mt-2 inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300"
          >
            <Filter className="w-3 h-3" /> Clear filters
          </button>
        )}
      </div>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 p-10 text-center text-xs text-zinc-500">No courses match these filters.</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <div key={course.id} className="group flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/30 p-4 hover:border-cyan-500/30">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wide text-zinc-500">{course.school_name}</span>
                <span className={`rounded border px-1.5 py-0.5 text-[9px] capitalize ${difficultyColor(course.difficulty)}`}>{course.difficulty}</span>
              </div>
              <button onClick={() => onNavigate(`/dashboard/academy/courses/${course.slug}`)} className="mt-2 text-left">
                <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-cyan-300">{course.title}</h3>
                <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-zinc-500">{course.summary}</p>
              </button>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-zinc-500">
                <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {course.estimated_hours}h</span>
                <span className="inline-flex items-center gap-1"><BookOpen className="w-3 h-3" /> {course.lesson_count} lessons</span>
                <span className="inline-flex items-center gap-1"><Terminal className="w-3 h-3" /> {course.lab_count} labs</span>
                {course.rating > 0 && (
                  <span className="inline-flex items-center gap-1"><Star className="w-3 h-3 text-amber-400" /> {course.rating.toFixed(1)}</span>
                )}
              </div>
              {course.enrolled && (
                <div className="mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${course.progress}%` }} />
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-500">
                    {course.completed ? 'Completed' : `${course.progress.toFixed(0)}% complete`}
                  </p>
                </div>
              )}
              <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <span className="text-[10px] text-zinc-600">{course.enrollment_count} learners</span>
                {course.enrolled ? (
                  <button
                    onClick={() => onNavigate(`/dashboard/academy/courses/${course.slug}`)}
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-[10px] text-cyan-300 hover:bg-cyan-500/20"
                  >
                    {course.completed ? <CheckCircle2 className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />} Continue
                  </button>
                ) : (
                  <button
                    disabled={enrolling === course.id}
                    onClick={() => enroll(course)}
                    className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1.5 text-[10px] font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    {enrolling === course.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <BookOpen className="w-3 h-3" />} Enroll
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-[11px] text-zinc-400 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-[11px] text-zinc-500">Page {page} of {pages}</span>
          <button
            disabled={page >= pages}
            onClick={() => setPage((value) => Math.min(pages, value + 1))}
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-[11px] text-zinc-400 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};