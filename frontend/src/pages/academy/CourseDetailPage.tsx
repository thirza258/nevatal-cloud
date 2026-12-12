import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Terminal,
  Clock,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Lock,
  Star,
  ClipboardCheck,
  Loader2,
  PlayCircle,
  Award,
} from 'lucide-react';
import {
  enrollCourse,
  getCourse,
  getAssessment,
  listLabSessions,
  rateCourse,
  submitAssessment,
} from '../../lib/academyApi';
import type {
  AssessmentSummary,
  AssessmentView,
  CourseDetailView,
  LabSessionView,
  LabSummary,
  LessonCard,
  ModuleView,
} from '../../types/academy';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/Badge';

interface CourseDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export const CourseDetailPage: React.FC<CourseDetailPageProps> = ({ slug, onNavigate }) => {
  const [course, setCourse] = useState<CourseDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [rating, setRating] = useState(0);
  const [assessment, setAssessment] = useState<AssessmentView | null>(null);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [assessmentResult, setAssessmentResult] = useState<{ score: number; passed: boolean; feedback: string } | null>(null);
  const [sessions, setSessions] = useState<LabSessionView[]>([]);

  const load = () => {
    setLoading(true);
    Promise.all([getCourse(slug), listLabSessions().catch(() => [])])
      .then(([data, labSessions]) => {
        setCourse({
          ...data,
          modules: (data.modules ?? []).map((module) => ({ ...module, lessons: module.lessons ?? [] })),
          labs: data.labs ?? [],
          assessments: data.assessments ?? [],
          prerequisites: data.prerequisites ?? [],
        });
        setSessions(labSessions ?? []);
        setRating(Math.round(data.course.rating || 0));
        setExpanded((current) => {
          const next = { ...current };
          data.modules.forEach((module, index) => {
            if (next[module.id] === undefined) next[module.id] = index === 0;
          });
          return next;
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load course'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const allLessons = useMemo(() => (course ? course.modules.flatMap((module) => module.lessons) : []), [course]);
  const nextLesson = useMemo(() => {
    if (!course) return undefined;
    if (course.next_lesson_id) return allLessons.find((lesson) => lesson.id === course.next_lesson_id);
    return allLessons.find((lesson) => !lesson.completed);
  }, [course, allLessons]);

  const passedSessionFor = (labId?: string) => {
    if (!labId) return undefined;
    return sessions.find((session) => session.lab_definition_id === labId && session.passed);
  };

  const openLesson = (lesson: LessonCard) => {
    onNavigate(`/dashboard/academy/learn/${course?.course.slug}?lesson=${lesson.id}`);
  };

  const enroll = async () => {
    if (!course) return;
    setEnrolling(true);
    try {
      await enrollCourse(course.course.slug);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  const submitRating = async (value: number) => {
    setRating(value);
    try {
      await rateCourse(slug, value);
    } catch {
      /* rating is best-effort */
    }
  };

  const openAssessment = async (summary: AssessmentSummary) => {
    setAssessmentLoading(true);
    setAssessmentResult(null);
    setAnswers({});
    try {
      const data = await getAssessment(summary.id);
      setAssessment(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open assessment');
    } finally {
      setAssessmentLoading(false);
    }
  };

  const doSubmitAssessment = async () => {
    if (!assessment) return;
    try {
      const submittedAnswers: Record<string, unknown> = {};
      assessment.questions.forEach((question) => {
        if (answers[question.id] !== undefined) submittedAnswers[question.id] = answers[question.id];
      });
      const labSession = passedSessionFor(assessment.lab_definition_id);
      const result = await submitAssessment(assessment.id, submittedAnswers, labSession?.id);
      setAssessmentResult({ score: result.submission.score, passed: result.submission.passed, feedback: `Scored ${result.submission.score.toFixed(0)}%` });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assessment submission failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }
  if (error && !course) {
    return <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6 text-sm text-rose-300">{error}</div>;
  }
  if (!course) return null;

  return (
    <div className="space-y-5">
      <button onClick={() => onNavigate('/dashboard/academy/courses')} className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to catalog
      </button>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}

      <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900/80 to-zinc-950 p-5 md:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-400">{course.course.school?.name ?? 'Academy'}</span>
              <span className="rounded border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 capitalize text-cyan-300">{course.course.difficulty}</span>
              {course.course.capstone && <span className="rounded border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-amber-300">Capstone</span>}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">{course.course.title}</h1>
            <p className="text-sm leading-relaxed text-zinc-400">{course.course.summary}</p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-zinc-500">
              <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {course.course.estimated_hours} hours</span>
              <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {course.total_lessons} lessons</span>
              <span className="inline-flex items-center gap-1"><Terminal className="w-3.5 h-3.5" /> {course.labs.length} labs</span>
              <span className="inline-flex items-center gap-1"><ClipboardCheck className="w-3.5 h-3.5" /> {course.assessments.length} assessments</span>
            </div>
          </div>
          <div className="w-full max-w-xs rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            {course.enrolled ? (
              <>
                <p className="text-[10px] uppercase tracking-wide text-zinc-500">Your progress</p>
                <p className="mt-1 text-2xl font-semibold text-white">{course.progress.toFixed(0)}%</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${course.progress}%` }} />
                </div>
                <p className="mt-2 text-[10px] text-zinc-500">{course.completed_lessons} of {course.total_lessons} lessons complete</p>
                <button
                  onClick={() => nextLesson && openLesson(nextLesson)}
                  disabled={!nextLesson}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-40"
                >
                  <PlayCircle className="w-4 h-4" /> {course.completed_lessons === 0 ? 'Start course' : 'Continue learning'}
                </button>
              </>
            ) : (
              <>
                <p className="text-[11px] text-zinc-400">Enroll to unlock lessons, laboratories and assessments.</p>
                <button
                  onClick={enroll}
                  disabled={enrolling}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />} Enroll now
                </button>
              </>
            )}
            <div className="mt-3 flex items-center gap-1 border-t border-zinc-800 pt-3">
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} onClick={() => submitRating(value)} title={`Rate ${value}`}>
                  <Star className={`w-4 h-4 ${value <= rating ? 'text-amber-400' : 'text-zinc-700'}`} fill={value <= rating ? 'currentColor' : 'none'} />
                </button>
              ))}
              <span className="ml-1 text-[10px] text-zinc-500">{course.course.rating_count} ratings</span>
            </div>
          </div>
        </div>
      </div>

      {course.prerequisites.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
          <h2 className="text-sm font-semibold text-white">Prerequisites</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {course.prerequisites.map((prereq) => (
              <button
                key={prereq.course_id}
                onClick={() => onNavigate(`/dashboard/academy/courses/${prereq.slug}`)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] ${
                  prereq.met ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                }`}
              >
                {prereq.met ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {prereq.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-4">
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Syllabus</h2>
            <div className="mt-3 space-y-2">
              {course.modules.map((module: ModuleView, moduleIndex) => {
                const completed = module.lessons.filter((lesson) => lesson.completed).length;
                const isOpen = expanded[module.id] ?? moduleIndex === 0;
                return (
                  <div key={module.id} className="rounded-lg border border-zinc-800 bg-zinc-950/40">
                    <button
                      onClick={() => setExpanded((current) => ({ ...current, [module.id]: !isOpen }))}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-[10px] text-zinc-400">
                          {moduleIndex + 1}
                        </span>
                        <div>
                          <p className="text-[11px] font-medium text-zinc-200">{module.title}</p>
                          <p className="text-[10px] text-zinc-500">{completed}/{module.lessons.length} lessons complete</p>
                        </div>
                      </div>
                      <ArrowRight className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="border-t border-zinc-800/80 px-2 py-1.5">
                        {module.lessons.map((lesson) => (
                          <button
                            key={lesson.id}
                            onClick={() => openLesson(lesson)}
                            className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left hover:bg-zinc-900/70"
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {lesson.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 shrink-0 text-zinc-600" />
                              )}
                              <span className="truncate text-[11px] text-zinc-300">{lesson.title}</span>
                              {lesson.lab_definition_id && (
                                <span className="shrink-0 rounded bg-cyan-500/10 px-1.5 py-0.5 text-[9px] text-cyan-300">lab</span>
                              )}
                            </span>
                            <span className="shrink-0 text-[10px] text-zinc-600">{lesson.estimated_minutes}m</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Laboratories</h2>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {course.labs.map((lab: LabSummary) => (
                <div key={lab.id} className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-zinc-200">{lab.title}</p>
                      <p className="mt-0.5 text-[10px] text-zinc-500">
                        {lab.lab_type} · {lab.cpu} vCPU · {lab.memory_mb}MB · {lab.duration_minutes}m
                      </p>
                    </div>
                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] ${lab.passed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                      {lab.passed ? `${lab.best_score.toFixed(0)}%` : `${lab.tasks_count} tasks`}
                    </span>
                  </div>
                  <button
                    onClick={() => onNavigate(`/dashboard/academy/labs/${lab.slug}`)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-[10px] text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Terminal className="w-3 h-3" /> {lab.passed ? 'Reopen lab' : 'Open lab'}
                  </button>
                </div>
              ))}
              {course.labs.length === 0 && <p className="text-[11px] text-zinc-500">No laboratories attached yet.</p>}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Assessments</h2>
            <div className="mt-3 space-y-2">
              {course.assessments.map((item) => (
                <div key={item.id} className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-zinc-200">{item.title}</p>
                      <p className="mt-0.5 text-[10px] text-zinc-500">
                        {item.practical ? 'Practical examination' : `${item.question_count} questions`} · pass {item.pass_score}%
                      </p>
                    </div>
                    {item.passed && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />}
                  </div>
                  {item.attempts > 0 && (
                    <p className="mt-1 text-[10px] text-zinc-500">Best score {item.best_score.toFixed(0)}% · {item.attempts} attempt(s)</p>
                  )}
                  <button
                    onClick={() => openAssessment(item)}
                    disabled={assessmentLoading}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 hover:border-cyan-500/40"
                  >
                    {assessmentLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <ClipboardCheck className="w-3 h-3" />}
                    {item.passed ? 'Retake assessment' : 'Take assessment'}
                  </button>
                </div>
              ))}
              {course.assessments.length === 0 && <p className="text-[11px] text-zinc-500">No assessments attached yet.</p>}
            </div>
          </section>

          <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-amber-100">Certification path</h2>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-amber-200/70">
              This course contributes to professional certification. Certificates require passing the practical examinations and the associated
              laboratory tasks — not just watching lessons.
            </p>
            <button onClick={() => onNavigate('/dashboard/academy/certificates')} className="mt-2 text-[10px] text-amber-300 hover:text-amber-200">
              View certification requirements
            </button>
          </section>
        </div>
      </div>

      <Modal
        isOpen={assessment !== null}
        onClose={() => {
          setAssessment(null);
          setAssessmentResult(null);
        }}
        title={assessment?.title ?? 'Assessment'}
        description={assessment ? (assessment.practical ? `Practical examination · pass ${assessment.pass_score}%` : `${assessment.questions.length} questions · pass ${assessment.pass_score}%`) : undefined}
        maxWidth="2xl"
      >
        {assessment && (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            {assessmentResult ? (
              <div className={`rounded-xl border p-4 ${assessmentResult.passed ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-rose-500/30 bg-rose-500/10'}`}>
                <p className={`text-sm font-semibold ${assessmentResult.passed ? 'text-emerald-200' : 'text-rose-200'}`}>
                  {assessmentResult.passed ? 'Passed' : 'Not passed'} — {assessmentResult.score.toFixed(0)}%
                </p>
                <p className="mt-1 text-[11px] text-zinc-400">Pass mark: {assessment.pass_score}%. {assessmentResult.passed ? 'Your progress has been recorded.' : 'Review the lesson and try again.'}</p>
              </div>
            ) : assessment.practical ? (
              <div className="space-y-3">
                <p className="text-[11px] text-zinc-400">{assessment.description}</p>
                {assessment.lab_slug && (
                  <button
                    onClick={() => onNavigate(`/dashboard/academy/labs/${assessment.lab_slug}`)}
                    className="inline-flex items-center gap-2 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-300"
                  >
                    <Terminal className="w-3.5 h-3.5" /> Open the practical laboratory
                  </button>
                )}
                {passedSessionFor(assessment.lab_definition_id) ? (
                  <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-[11px] text-emerald-300">
                    A passed lab session is available. Submit it as your practical evidence.
                  </p>
                ) : (
                  <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[11px] text-amber-300">
                    Pass the linked laboratory first, then return to submit the examination.
                  </p>
                )}
                <button
                  onClick={doSubmitAssessment}
                  disabled={!passedSessionFor(assessment.lab_definition_id)}
                  className="rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-40"
                >
                  Submit practical evidence
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {assessment.questions.map((question, index) => (
                  <div key={question.id} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                    <p className="text-[11px] font-medium text-zinc-200">
                      {index + 1}. {question.prompt}
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {question.options.map((option, optionIndex) => (
                        <label key={optionIndex} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-[11px] text-zinc-400 hover:bg-zinc-800/50">
                          <input
                            type="radio"
                            name={question.id}
                            checked={answers[question.id] === `${optionIndex}`}
                            onChange={() => setAnswers((current) => ({ ...current, [question.id]: `${optionIndex}` }))}
                            className="accent-cyan-500"
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <button onClick={doSubmitAssessment} className="rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400">
                  Submit assessment
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};