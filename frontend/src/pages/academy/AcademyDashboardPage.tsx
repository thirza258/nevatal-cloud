import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  Terminal,
  Award,
  Clock,
  CheckCircle2,
  ArrowRight,
  Server,
  Shield,
  Network,
  Database,
  Boxes,
  Container,
  Activity,
  Layers,
  Sparkles,
  PlayCircle,
} from 'lucide-react';
import { getAcademyDashboard, listSchools } from '../../lib/academyApi';
import type { AcademyDashboard, AcademySchool } from '../../types/academy';

interface AcademyDashboardPageProps {
  onNavigate: (path: string) => void;
}

const schoolIcon = (icon: string) => {
  switch (icon) {
    case 'server':
      return Server;
    case 'shield':
      return Shield;
    case 'network':
      return Network;
    case 'database':
      return Database;
    case 'boxes':
      return Boxes;
    case 'container':
      return Container;
    case 'activity':
      return Activity;
    case 'layers':
      return Layers;
    case 'terminal':
      return Terminal;
    default:
      return BookOpen;
  }
};

export const AcademyDashboardPage: React.FC<AcademyDashboardPageProps> = ({ onNavigate }) => {
  const [dashboard, setDashboard] = useState<AcademyDashboard | null>(null);
  const [schools, setSchools] = useState<AcademySchool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getAcademyDashboard(), listSchools()])
      .then(([dashboardData, schoolData]) => {
        setDashboard({
          ...dashboardData,
          enrollments: dashboardData.enrollments ?? [],
          recent_labs: dashboardData.recent_labs ?? [],
          certificates: dashboardData.certificates ?? [],
          recommended: dashboardData.recommended ?? [],
          upcoming_assessments: dashboardData.upcoming_assessments ?? [],
          recent_progress: dashboardData.recent_progress ?? [],
        });
        setSchools(schoolData ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load the academy'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (error || !dashboard) {
    return <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6 text-sm text-rose-300">{error || 'Academy unavailable'}</div>;
  }

  const stats = [
    { label: 'Enrolled courses', value: dashboard.stats.enrolled_courses, icon: BookOpen, color: 'text-blue-400' },
    { label: 'Completed', value: dashboard.stats.completed_courses, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Lessons done', value: dashboard.stats.lessons_completed, icon: GraduationCap, color: 'text-violet-400' },
    { label: 'Labs passed', value: dashboard.stats.labs_passed, icon: Terminal, color: 'text-cyan-400' },
    { label: 'Certificates', value: dashboard.stats.certificates, icon: Award, color: 'text-amber-400' },
    { label: 'Learning time', value: `${dashboard.stats.learning_minutes}m`, icon: Clock, color: 'text-zinc-300' },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-blue-500/5 to-transparent p-6 md:p-8">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" /> Learn by operating real infrastructure
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">Advanced Infrastructure Academy</h1>
            <p className="text-sm leading-relaxed text-zinc-400">
              Progress from Ubuntu administration to Proxmox clusters, Kubernetes, enterprise networking, security and site reliability —
              with interactive labs and automated verification inside Nevatal Cloud.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('/dashboard/academy/courses')}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
            >
              <BookOpen className="w-4 h-4" /> Browse courses
            </button>
            <button
              onClick={() => onNavigate('/dashboard/academy/environments')}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/70 px-4 py-2 text-xs font-medium text-zinc-200 hover:border-cyan-500/40"
            >
              <Terminal className="w-4 h-4" /> My learning environments
            </button>
            <button
              onClick={() => onNavigate('/dashboard/academy/tutor')}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/70 px-4 py-2 text-xs font-medium text-zinc-200 hover:border-cyan-500/40"
            >
              <Sparkles className="w-4 h-4" /> AI tutor
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
              <Icon className={`w-4 h-4 ${stat.color}`} />
              <p className="mt-3 text-xl font-semibold text-white">{stat.value}</p>
              <p className="text-[11px] text-zinc-500">{stat.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-5">
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Continue learning</h2>
              <button onClick={() => onNavigate('/dashboard/academy/courses')} className="text-[11px] text-cyan-400 hover:text-cyan-300">
                View catalog
              </button>
            </div>
            {dashboard.enrollments.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-zinc-800 p-6 text-center">
                <GraduationCap className="mx-auto w-8 h-8 text-zinc-600" />
                <p className="mt-2 text-xs text-zinc-400">You have not enrolled in a course yet.</p>
                <button
                  onClick={() => onNavigate('/dashboard/academy/courses')}
                  className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-cyan-400 hover:text-cyan-300"
                >
                  Find your first course <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {dashboard.enrollments.slice(0, 4).map(({ course, status }) => (
                  <button
                    key={course.id}
                    onClick={() => onNavigate(`/dashboard/academy/courses/${course.slug}`)}
                    className="group rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 text-left hover:border-cyan-500/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-zinc-500">{course.school_name}</p>
                        <p className="mt-0.5 text-xs font-medium text-zinc-100 group-hover:text-cyan-300">{course.title}</p>
                      </div>
                      <span className={`rounded px-1.5 py-0.5 text-[9px] ${status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-300'}`}>
                        {status}
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${course.progress}%` }} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{course.progress.toFixed(0)}% complete</span>
                      <span>{course.lesson_count} lessons · {course.lab_count} labs</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Schools</h2>
              <span className="text-[10px] text-zinc-500">8 core engineering disciplines</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {schools.map((school) => {
                const Icon = schoolIcon(school.icon);
                return (
                  <button
                    key={school.id}
                    onClick={() => onNavigate(`/dashboard/academy/courses?school=${school.slug}`)}
                    className="group rounded-lg border border-zinc-800 bg-zinc-950/50 p-3 text-left hover:border-cyan-500/30"
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-cyan-300">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-zinc-100 group-hover:text-cyan-300">{school.name}</p>
                        <p className="text-[10px] text-zinc-500">
                          {school.course_count} courses · {school.enrolled_count} enrolled
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-zinc-500">{school.subject}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Recent laboratories</h2>
              <button onClick={() => onNavigate('/dashboard/academy/environments')} className="text-[11px] text-cyan-400 hover:text-cyan-300">
                All environments
              </button>
            </div>
            {dashboard.recent_labs.length === 0 ? (
              <p className="mt-3 text-[11px] text-zinc-500">Start a lab from any course to practise on an isolated environment.</p>
            ) : (
              <div className="mt-3 divide-y divide-zinc-800/80">
                {dashboard.recent_labs.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => onNavigate(`/dashboard/academy/labs/${session.lab_slug ?? session.lab_definition_id}`)}
                    className="flex w-full items-center justify-between gap-3 py-2 text-left"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs text-zinc-200">{session.lab_title ?? 'Laboratory'}</p>
                      <p className="text-[10px] text-zinc-500">
                        {session.status} · {session.provider} · {session.mode}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`text-[10px] ${session.passed ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {session.passed ? `${session.score.toFixed(0)}%` : 'not passed'}
                      </span>
                      <PlayCircle className="w-4 h-4 text-cyan-400" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Upcoming assessments</h2>
            {dashboard.upcoming_assessments.length === 0 ? (
              <p className="mt-3 text-[11px] text-zinc-500">No pending assessments. Enroll in a course to unlock them.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {dashboard.upcoming_assessments.slice(0, 5).map((assessment) => (
                  <div key={assessment.id} className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-2.5">
                    <p className="text-[11px] font-medium text-zinc-200">{assessment.title}</p>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{assessment.practical ? 'Practical exam' : `${assessment.question_count} questions`}</span>
                      <span>Pass {assessment.pass_score}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Certificates</h2>
              <button onClick={() => onNavigate('/dashboard/academy/certificates')} className="text-[11px] text-cyan-400 hover:text-cyan-300">
                View all
              </button>
            </div>
            {dashboard.certificates.length === 0 ? (
              <p className="mt-3 text-[11px] text-zinc-500">Certificates require practical examinations, not just course completion.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {dashboard.certificates.slice(0, 3).map((cert) => (
                  <div key={cert.id} className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" />
                      <p className="text-[11px] font-medium text-amber-100">{cert.certification?.name ?? 'Certification'}</p>
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-amber-300/80">{cert.certificate_number}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Recommended next</h2>
            <div className="mt-3 space-y-2">
              {dashboard.recommended.map((course) => (
                <button
                  key={course.id}
                  onClick={() => onNavigate(`/dashboard/academy/courses/${course.slug}`)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950/50 p-2.5 text-left hover:border-cyan-500/30"
                >
                  <p className="text-[11px] font-medium text-zinc-200">{course.title}</p>
                  <p className="mt-0.5 text-[10px] text-zinc-500">
                    {course.school_name} · {course.difficulty} · {course.estimated_hours}h
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};