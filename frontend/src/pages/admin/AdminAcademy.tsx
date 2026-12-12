import React, { useEffect, useMemo, useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  Terminal,
  Users,
  Plus,
  Trash2,
  Pencil,
  Loader2,
  BarChart3,
  RefreshCw,
  X,
  Save,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  adminAnalytics,
  adminCreateCourse,
  adminCreateInstructor,
  adminCreateLab,
  adminCreateLabTask,
  adminCreateLesson,
  adminCreateModule,
  adminDeleteCourse,
  adminDeleteInstructor,
  adminDeleteLab,
  adminDeleteLabTask,
  adminGetCourse,
  adminGetLab,
  adminListCourses,
  adminListInstructors,
  adminListLabs,
  adminListSchools,
  adminReseed,
  adminUpdateCourse,
  adminUpdateLab,
} from '../../lib/academyApi';
import type { AcademyAnalytics, AcademyInstructor, AcademySchool, CourseDetailView, CourseCard, LabView } from '../../types/academy';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/Badge';

interface AdminAcademyPageProps {
  onNavigate: (path: string) => void;
  initialTab?: Tab;
}

type Tab = 'overview' | 'courses' | 'labs' | 'instructors';

const emptyCourse = {
  title: '',
  slug: '',
  school_id: '',
  difficulty: 'intermediate',
  technology: 'linux',
  estimated_hours: 20,
  summary: '',
  description: '',
  practical: true,
  capstone: false,
  published: true,
};

const emptyLab = {
  title: '',
  slug: '',
  course_id: '',
  school_slug: '',
  lab_type: 'linux',
  environment: 'ubuntu',
  provider: 'simulation',
  mode: 'shared_simulation',
  cpu: 1,
  memory_mb: 1024,
  disk_gb: 10,
  duration_minutes: 120,
  idle_timeout_minutes: 20,
  template: '',
  instructions: '',
  hints: '',
  network_policy: 'lab-isolated',
  published: true,
};

export const AdminAcademyPage: React.FC<AdminAcademyPageProps> = ({ onNavigate, initialTab = 'overview' }) => {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [schools, setSchools] = useState<AcademySchool[]>([]);
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [labs, setLabs] = useState<LabView[]>([]);
  const [instructors, setInstructors] = useState<AcademyInstructor[]>([]);
  const [analytics, setAnalytics] = useState<AcademyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  const [courseForm, setCourseForm] = useState<typeof emptyCourse & { id?: string }>(emptyCourse);
  const [courseOpen, setCourseOpen] = useState(false);
  const [builderCourse, setBuilderCourse] = useState<CourseDetailView | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [lessonDrafts, setLessonDrafts] = useState<Record<string, string>>({});
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});

  const [labForm, setLabForm] = useState<typeof emptyLab & { id?: string }>(emptyLab);
  const [labOpen, setLabOpen] = useState(false);
  const [builderLab, setBuilderLab] = useState<LabView | null>(null);
  const [taskDraft, setTaskDraft] = useState({
    title: '',
    slug: '',
    instructions: '',
    verification_type: 'state',
    expected: '{\n  "type": "file",\n  "path": "/etc/example",\n  "contains": "value"\n}',
    points: 10,
    hint: '',
  });

  const [instructorEmail, setInstructorEmail] = useState('');
  const [instructorBio, setInstructorBio] = useState('');
  const [instructorSchool, setInstructorSchool] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [schoolData, courseData, labData, instructorData, analyticsData] = await Promise.all([
        adminListSchools(),
        adminListCourses({ page_size: 100 }),
        adminListLabs({ page_size: 100 }),
        adminListInstructors().catch(() => []),
        adminAnalytics().catch(() => null),
      ]);
      setSchools(schoolData ?? []);
      setCourses(courseData.courses ?? []);
      setLabs((labData.labs ?? []).map((lab) => ({ ...lab, tasks: lab.tasks ?? [], hints: lab.hints ?? [] })));
      setInstructors(instructorData ?? []);
      setAnalytics(analyticsData ? {
        ...analyticsData,
        stats: analyticsData.stats ?? {},
        usage_last_30_days: analyticsData.usage_last_30_days ?? [],
        course_leaderboard: analyticsData.course_leaderboard ?? [],
        recent_sessions: analyticsData.recent_sessions ?? [],
        top_labs: analyticsData.top_labs ?? {},
      } : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load academy administration');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const filteredCourses = useMemo(
    () => courses.filter((course) => !search || course.title.toLowerCase().includes(search.toLowerCase()) || course.slug.includes(search.toLowerCase())),
    [courses, search]
  );
  const filteredLabs = useMemo(
    () => labs.filter((lab) => !search || lab.title.toLowerCase().includes(search.toLowerCase()) || lab.slug.includes(search.toLowerCase())),
    [labs, search]
  );

  const openCourseEditor = async (course?: CourseCard) => {
    if (course) {
      setCourseForm({
        id: course.id,
        title: course.title,
        slug: course.slug,
        school_id: course.school_slug ? schools.find((school) => school.slug === course.school_slug)?.id ?? '' : '',
        difficulty: course.difficulty,
        technology: course.technology,
        estimated_hours: course.estimated_hours,
        summary: course.summary,
        description: '',
        practical: course.practical,
        capstone: course.capstone,
        published: true,
      });
      setCourseOpen(true);
      try {
        const detail = await adminGetCourse(course.id);
        setBuilderCourse({ ...detail, modules: (detail.modules ?? []).map((module) => ({ ...module, lessons: module.lessons ?? [] })), labs: detail.labs ?? [], assessments: detail.assessments ?? [], prerequisites: detail.prerequisites ?? [] });
        setCourseForm((current) => ({ ...current, description: detail.course.description || '' }));
        setOpenModules(Object.fromEntries(detail.modules.map((module) => [module.id, true])));
      } catch {
        setBuilderCourse(null);
      }
    } else {
      setCourseForm({ ...emptyCourse, school_id: schools[0]?.id ?? '' });
      setBuilderCourse(null);
      setCourseOpen(true);
    }
  };

  const saveCourse = async () => {
    setBusy('course');
    try {
      const payload = {
        school_id: courseForm.school_id,
        title: courseForm.title,
        slug: courseForm.slug || undefined,
        summary: courseForm.summary,
        description: courseForm.description,
        difficulty: courseForm.difficulty,
        technology: courseForm.technology,
        estimated_hours: Number(courseForm.estimated_hours),
        practical: courseForm.practical,
        capstone: courseForm.capstone,
        published: courseForm.published,
      };
      let savedId = courseForm.id;
      if (courseForm.id) {
        await adminUpdateCourse(courseForm.id, payload);
      } else {
        const created = await adminCreateCourse(payload);
        savedId = created.id;
        setCourseForm((current) => ({ ...current, id: created.id }));
      }
      setNotice('Course saved.');
      if (savedId) {
        const detail = await adminGetCourse(savedId);
        setBuilderCourse({ ...detail, modules: (detail.modules ?? []).map((module) => ({ ...module, lessons: module.lessons ?? [] })) });
      }
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save course');
    } finally {
      setBusy('');
    }
  };

  const deleteCourse = async (course: CourseCard) => {
    if (!window.confirm(`Delete "${course.title}" and its modules, lessons, labs and progress records?`)) return;
    setBusy(`del-course-${course.id}`);
    try {
      await adminDeleteCourse(course.id);
      setNotice('Course deleted.');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy('');
    }
  };

  const addModule = async () => {
    if (!builderCourse || !moduleTitle.trim()) return;
    setBusy('module');
    try {
      await adminCreateModule({
        course_id: builderCourse.course.id,
        title: moduleTitle.trim(),
        summary: '',
        position: builderCourse.modules.length + 1,
        published: true,
      });
      setModuleTitle('');
      const detail = await adminGetCourse(builderCourse.course.id);
      setBuilderCourse({ ...detail, modules: (detail.modules ?? []).map((module) => ({ ...module, lessons: module.lessons ?? [] })) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add module');
    } finally {
      setBusy('');
    }
  };

  const addLesson = async (moduleId: string) => {
    if (!builderCourse) return;
    const title = (lessonDrafts[moduleId] ?? '').trim();
    if (!title) return;
    setBusy(`lesson-${moduleId}`);
    try {
      await adminCreateLesson({
        course_id: builderCourse.course.id,
        module_id: moduleId,
        title,
        summary: '',
        estimated_minutes: 15,
        position: 1,
        content_type: 'lesson',
        published: true,
      });
      setLessonDrafts((current) => ({ ...current, [moduleId]: '' }));
      const detail = await adminGetCourse(builderCourse.course.id);
      setBuilderCourse({ ...detail, modules: (detail.modules ?? []).map((module) => ({ ...module, lessons: module.lessons ?? [] })) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add lesson');
    } finally {
      setBusy('');
    }
  };

  const openLabEditor = async (lab?: LabView) => {
    if (lab) {
      setLabForm({
        id: lab.id,
        title: lab.title,
        slug: lab.slug,
        course_id: lab.course_id ?? '',
        school_slug: lab.school_slug,
        lab_type: lab.lab_type,
        environment: lab.environment,
        provider: lab.provider,
        mode: lab.mode,
        cpu: lab.cpu,
        memory_mb: lab.memory_mb,
        disk_gb: lab.disk_gb,
        duration_minutes: lab.duration_minutes,
        idle_timeout_minutes: lab.idle_timeout_minutes ?? 20,
        template: lab.template ?? '',
        instructions: lab.instructions,
        hints: lab.hints.join('\n'),
        network_policy: lab.network_policy,
        published: true,
      });
      setLabOpen(true);
      try {
        const detail = await adminGetLab(lab.id);
        setBuilderLab({ ...detail, tasks: detail.tasks ?? [], hints: detail.hints ?? [] });
      } catch {
        setBuilderLab(null);
      }
    } else {
      setLabForm({ ...emptyLab, course_id: courses[0]?.id ?? '' });
      setBuilderLab(null);
      setLabOpen(true);
    }
  };

  const saveLab = async () => {
    setBusy('lab');
    try {
      const payload = {
        course_id: labForm.course_id || null,
        school_slug: labForm.school_slug,
        title: labForm.title,
        slug: labForm.slug || undefined,
        summary: labForm.title,
        description: labForm.instructions,
        difficulty: 'intermediate',
        lab_type: labForm.lab_type,
        environment: labForm.environment,
        provider: labForm.provider,
        mode: labForm.mode,
        template: labForm.template,
        cpu: Number(labForm.cpu),
        memory_mb: Number(labForm.memory_mb),
        disk_gb: Number(labForm.disk_gb),
        duration_minutes: Number(labForm.duration_minutes),
        idle_timeout_minutes: Number(labForm.idle_timeout_minutes),
        instructions: labForm.instructions,
        hints: labForm.hints.split('\n').map((line) => line.trim()).filter(Boolean),
        network_policy: labForm.network_policy,
        published: labForm.published,
      };
      let savedId = labForm.id;
      if (labForm.id) {
        await adminUpdateLab(labForm.id, payload);
      } else {
        const created = await adminCreateLab(payload);
        savedId = created.id;
        setLabForm((current) => ({ ...current, id: created.id }));
      }
      setNotice('Laboratory saved.');
      if (savedId) {
        const detail = await adminGetLab(savedId);
        setBuilderLab({ ...detail, tasks: detail.tasks ?? [], hints: detail.hints ?? [] });
      }
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save laboratory');
    } finally {
      setBusy('');
    }
  };

  const deleteLab = async (lab: LabView) => {
    if (!window.confirm(`Delete laboratory "${lab.title}" and its tasks?`)) return;
    setBusy(`del-lab-${lab.id}`);
    try {
      await adminDeleteLab(lab.id);
      setNotice('Laboratory deleted.');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy('');
    }
  };

  const addTask = async () => {
    if (!builderLab || !taskDraft.title.trim()) return;
    setBusy('task');
    try {
      let expected: Record<string, unknown> = {};
      try {
        expected = JSON.parse(taskDraft.expected);
      } catch {
        throw new Error('Expected state must be valid JSON');
      }
      await adminCreateLabTask({
        lab_definition_id: builderLab.id,
        title: taskDraft.title,
        slug: taskDraft.slug || undefined,
        instructions: taskDraft.instructions,
        verification_type: taskDraft.verification_type,
        expected,
        points: Number(taskDraft.points),
        hint: taskDraft.hint,
      });
      setTaskDraft((current) => ({ ...current, title: '', slug: '', instructions: '', hint: '' }));
      const detail = await adminGetLab(builderLab.id);
      setBuilderLab({ ...detail, tasks: detail.tasks ?? [], hints: detail.hints ?? [] });
      setNotice('Task added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add task');
    } finally {
      setBusy('');
    }
  };

  const removeTask = async (taskId: string) => {
    if (!builderLab) return;
    try {
      await adminDeleteLabTask(taskId);
      const detail = await adminGetLab(builderLab.id);
      setBuilderLab({ ...detail, tasks: detail.tasks ?? [], hints: detail.hints ?? [] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete task');
    }
  };

  const addInstructor = async () => {
    if (!instructorEmail.trim()) return;
    setBusy('instructor');
    try {
      await adminCreateInstructor({
        email: instructorEmail.trim(),
        school_id: instructorSchool || null,
        bio: instructorBio,
        permissions: ['courses', 'labs', 'assessments'],
        status: 'active',
      });
      setInstructorEmail('');
      setInstructorBio('');
      setNotice('Instructor added.');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add instructor');
    } finally {
      setBusy('');
    }
  };

  const removeInstructor = async (instructor: AcademyInstructor) => {
    if (!window.confirm('Remove this instructor?')) return;
    try {
      await adminDeleteInstructor(instructor.id);
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove instructor');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Academy administration</h1>
          <p className="mt-1 text-xs text-zinc-500">Schools, curriculum, laboratories, assessments, instructors and resource consumption.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              try {
                await adminReseed();
                setNotice('Seeded catalog refreshed.');
                loadAll();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Reseed failed');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[10px] text-zinc-400 hover:text-white"
          >
            <RefreshCw className="w-3 h-3" /> Refresh seed
          </button>
          <button onClick={() => onNavigate('/dashboard/academy')} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[10px] text-zinc-400 hover:text-white">
            Learner dashboard
          </button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-zinc-800">
        {(
          [
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'courses', label: 'Courses & curriculum', icon: BookOpen },
            { id: 'labs', label: 'Laboratories', icon: Terminal },
            { id: 'instructors', label: 'Instructors', icon: Users },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-2 text-[11px] ${tab === item.id ? 'border-b-2 border-cyan-400 text-cyan-300' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] text-emerald-300">{notice}</div>}

      {tab === 'overview' && analytics && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
            {[
              ['courses', 'Courses'],
              ['lessons', 'Lessons'],
              ['labs', 'Labs'],
              ['enrollments', 'Enrollments'],
              ['active_lab_sessions', 'Active labs'],
              ['passed_labs', 'Passed labs'],
              ['certificates', 'Certificates'],
              ['instructors', 'Instructors'],
            ].map(([key, label]) => (
              <div key={key} className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3">
                <p className="text-lg font-semibold text-white">{analytics.stats[key] ?? 0}</p>
                <p className="text-[10px] text-zinc-500">{label}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
              <h2 className="text-sm font-semibold text-white">Reliability</h2>
              <div className="mt-2 space-y-2 text-[11px] text-zinc-400">
                <div className="flex items-center justify-between"><span>Lab provisioning success</span><span className="text-zinc-200">{analytics.lab_provisioning_rate.toFixed(1)}%</span></div>
                <div className="flex items-center justify-between"><span>Lab pass rate</span><span className="text-zinc-200">{analytics.lab_pass_rate.toFixed(1)}%</span></div>
                <div className="flex items-center justify-between"><span>Assessment pass rate</span><span className="text-zinc-200">{analytics.assessment_pass_rate.toFixed(1)}%</span></div>
                <div className="flex items-center justify-between"><span>Usage records (30d)</span><span className="text-zinc-200">{analytics.usage_last_30_days.length}</span></div>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
              <h2 className="text-sm font-semibold text-white">Course leaderboard</h2>
              <div className="mt-2 space-y-1.5">
                {analytics.course_leaderboard.slice(0, 6).map((course, index) => (
                  <div key={course.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="text-zinc-600">{index + 1}</span>
                      <span className="truncate text-zinc-300">{course.title}</span>
                    </span>
                    <span className="shrink-0 text-zinc-500">{course.enrollment_count} enrolled</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Recent lab sessions</h2>
            <div className="mt-2 space-y-1.5">
              {analytics.recent_sessions.map((session) => (
                <div key={session.id} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-2"><StatusBadge status={session.status} size="sm" /><span className="text-zinc-300">{session.lab_title ?? session.lab_definition_id}</span></span>
                  <span className="text-zinc-500">{session.provider} · {session.score.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(tab === 'courses' || tab === 'labs') && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${tab}`}
            className="w-full max-w-xs rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-[11px] text-zinc-200 outline-none focus:border-cyan-500/40"
          />
          <button
            onClick={() => (tab === 'courses' ? openCourseEditor() : openLabEditor())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-[11px] font-semibold text-zinc-950 hover:bg-cyan-400"
          >
            <Plus className="w-3.5 h-3.5" /> New {tab === 'courses' ? 'course' : 'laboratory'}
          </button>
        </div>
      )}

      {tab === 'courses' && (
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-zinc-900/60 text-zinc-500">
              <tr>
                <th className="px-3 py-2 font-medium">Course</th>
                <th className="px-3 py-2 font-medium">School</th>
                <th className="px-3 py-2 font-medium">Difficulty</th>
                <th className="px-3 py-2 font-medium">Lessons</th>
                <th className="px-3 py-2 font-medium">Labs</th>
                <th className="px-3 py-2 font-medium">Enrolled</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 bg-zinc-950/40">
              {filteredCourses.map((course) => (
                <tr key={course.id}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-zinc-200">{course.title}</p>
                    <p className="font-mono text-[9px] text-zinc-600">{course.slug}</p>
                  </td>
                  <td className="px-3 py-2 text-zinc-400">{course.school_name}</td>
                  <td className="px-3 py-2 capitalize text-zinc-400">{course.difficulty}</td>
                  <td className="px-3 py-2 text-zinc-400">{course.lesson_count}</td>
                  <td className="px-3 py-2 text-zinc-400">{course.lab_count}</td>
                  <td className="px-3 py-2 text-zinc-400">{course.enrollment_count}</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => openCourseEditor(course)} className="rounded border border-zinc-800 p-1 text-zinc-400 hover:text-white">
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button onClick={() => deleteCourse(course)} disabled={busy === `del-course-${course.id}`} className="rounded border border-zinc-800 p-1 text-rose-400">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'labs' && (
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-zinc-900/60 text-zinc-500">
              <tr>
                <th className="px-3 py-2 font-medium">Laboratory</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Provider</th>
                <th className="px-3 py-2 font-medium">Mode</th>
                <th className="px-3 py-2 font-medium">Tasks</th>
                <th className="px-3 py-2 font-medium">Resources</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 bg-zinc-950/40">
              {filteredLabs.map((lab) => (
                <tr key={lab.id}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-zinc-200">{lab.title}</p>
                    <p className="font-mono text-[9px] text-zinc-600">{lab.slug}</p>
                  </td>
                  <td className="px-3 py-2 text-zinc-400">{lab.lab_type}/{lab.environment}</td>
                  <td className="px-3 py-2 text-zinc-400">{lab.provider}</td>
                  <td className="px-3 py-2 text-zinc-400">{lab.mode.replace('_', ' ')}</td>
                  <td className="px-3 py-2 text-zinc-400">{lab.tasks_count}</td>
                  <td className="px-3 py-2 text-zinc-400">{lab.cpu}vCPU · {lab.memory_mb}MB · {lab.disk_gb}GB</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => openLabEditor(lab)} className="rounded border border-zinc-800 p-1 text-zinc-400 hover:text-white">
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button onClick={() => deleteLab(lab)} disabled={busy === `del-lab-${lab.id}`} className="rounded border border-zinc-800 p-1 text-rose-400">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'instructors' && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-2">
            {instructors.map((instructor) => (
              <div key={instructor.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/30 p-3">
                <div>
                  <p className="text-[11px] font-medium text-zinc-200">{instructor.user?.display_name ?? instructor.user?.email ?? instructor.user_id}</p>
                  <p className="text-[10px] text-zinc-500">{instructor.user?.email} · {instructor.school?.name ?? 'All schools'} · {instructor.status}</p>
                </div>
                <button onClick={() => removeInstructor(instructor)} className="rounded border border-zinc-800 p-1 text-rose-400">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            {instructors.length === 0 && <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-[11px] text-zinc-500">No instructors yet.</p>}
          </div>
          <div className="h-fit rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
            <h2 className="text-sm font-semibold text-white">Add instructor</h2>
            <div className="mt-2 space-y-2">
              <input value={instructorEmail} onChange={(event) => setInstructorEmail(event.target.value)} placeholder="user@example.com" className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
              <select value={instructorSchool} onChange={(event) => setInstructorSchool(event.target.value)} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                <option value="">All schools</option>
                {schools.map((school) => (
                  <option key={school.id} value={school.id}>{school.name}</option>
                ))}
              </select>
              <textarea value={instructorBio} onChange={(event) => setInstructorBio(event.target.value)} rows={2} placeholder="Bio" className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
              <button onClick={addInstructor} disabled={busy === 'instructor'} className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-[10px] font-semibold text-zinc-950 disabled:opacity-40">
                {busy === 'instructor' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />} Add instructor
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={courseOpen}
        onClose={() => {
          setCourseOpen(false);
          setBuilderCourse(null);
        }}
        title={courseForm.id ? 'Edit course' : 'Create course'}
        description="Course metadata and curriculum builder. Lessons become available to enrolled learners immediately."
        maxWidth="3xl"
      >
        <div className="max-h-[75vh] space-y-3 overflow-y-auto">
          <div className="grid gap-2 md:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Title</span>
              <input value={courseForm.title} onChange={(event) => setCourseForm((current) => ({ ...current, title: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Slug</span>
              <input value={courseForm.slug} onChange={(event) => setCourseForm((current) => ({ ...current, slug: event.target.value }))} placeholder="auto-generated" className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">School</span>
              <select value={courseForm.school_id} onChange={(event) => setCourseForm((current) => ({ ...current, school_id: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                {schools.map((school) => (
                  <option key={school.id} value={school.id}>{school.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Technology</span>
              <input value={courseForm.technology} onChange={(event) => setCourseForm((current) => ({ ...current, technology: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Difficulty</span>
              <select value={courseForm.difficulty} onChange={(event) => setCourseForm((current) => ({ ...current, difficulty: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Estimated hours</span>
              <input type="number" value={courseForm.estimated_hours} onChange={(event) => setCourseForm((current) => ({ ...current, estimated_hours: Number(event.target.value) }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[10px] text-zinc-500">Summary</span>
            <textarea value={courseForm.summary} onChange={(event) => setCourseForm((current) => ({ ...current, summary: event.target.value }))} rows={2} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] text-zinc-500">Description</span>
            <textarea value={courseForm.description} onChange={(event) => setCourseForm((current) => ({ ...current, description: event.target.value }))} rows={3} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
          </label>
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400">
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={courseForm.practical} onChange={(event) => setCourseForm((current) => ({ ...current, practical: event.target.checked }))} className="accent-cyan-500" /> Practical</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={courseForm.capstone} onChange={(event) => setCourseForm((current) => ({ ...current, capstone: event.target.checked }))} className="accent-cyan-500" /> Capstone</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={courseForm.published} onChange={(event) => setCourseForm((current) => ({ ...current, published: event.target.checked }))} className="accent-cyan-500" /> Published</label>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-3">
            <button onClick={() => setCourseOpen(false)} className="rounded-md border border-zinc-800 px-3 py-1.5 text-[10px] text-zinc-400">Cancel</button>
            <button onClick={saveCourse} disabled={busy === 'course' || !courseForm.title.trim()} className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-[10px] font-semibold text-zinc-950 disabled:opacity-40">
              {busy === 'course' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save course
            </button>
          </div>

          {builderCourse && (
            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <h3 className="text-xs font-semibold text-zinc-200">Curriculum</h3>
              <div className="flex gap-2">
                <input value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} placeholder="New module title" className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
                <button onClick={addModule} disabled={busy === 'module'} className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1.5 text-[10px] text-zinc-300">
                  <Plus className="w-3 h-3" /> Module
                </button>
              </div>
              {builderCourse.modules.map((module) => (
                <div key={module.id} className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-2">
                  <button onClick={() => setOpenModules((current) => ({ ...current, [module.id]: !current[module.id] }))} className="flex w-full items-center justify-between gap-2 text-left">
                    <span className="text-[11px] font-medium text-zinc-300">{module.title}</span>
                    <span className="text-[10px] text-zinc-500">{module.lessons.length} lessons</span>
                    {openModules[module.id] ? <ChevronDown className="w-3 h-3 text-zinc-500" /> : <ChevronRight className="w-3 h-3 text-zinc-500" />}
                  </button>
                  {openModules[module.id] && (
                    <div className="mt-2 space-y-1.5">
                      {module.lessons.map((lesson) => (
                        <div key={lesson.id} className="flex items-center justify-between text-[10px] text-zinc-400">
                          <span>{lesson.position}. {lesson.title}</span>
                          <span className="text-zinc-600">{lesson.estimated_minutes}m</span>
                        </div>
                      ))}
                      <div className="flex gap-1.5 pt-1">
                        <input
                          value={lessonDrafts[module.id] ?? ''}
                          onChange={(event) => setLessonDrafts((current) => ({ ...current, [module.id]: event.target.value }))}
                          placeholder="New lesson title"
                          className="flex-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200"
                        />
                        <button onClick={() => addLesson(module.id)} disabled={busy === `lesson-${module.id}`} className="rounded border border-zinc-700 px-2 py-1 text-[10px] text-zinc-300">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={labOpen}
        onClose={() => {
          setLabOpen(false);
          setBuilderLab(null);
        }}
        title={labForm.id ? 'Edit laboratory' : 'Create laboratory'}
        description="Lab templates connect to the shared provisioning layer. Simulation labs are safe by default; Proxmox labs use the academy resource pool."
        maxWidth="3xl"
      >
        <div className="max-h-[75vh] space-y-3 overflow-y-auto">
          <div className="grid gap-2 md:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Title</span>
              <input value={labForm.title} onChange={(event) => setLabForm((current) => ({ ...current, title: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Slug</span>
              <input value={labForm.slug} onChange={(event) => setLabForm((current) => ({ ...current, slug: event.target.value }))} placeholder="auto-generated" className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Course</span>
              <select value={labForm.course_id} onChange={(event) => setLabForm((current) => ({ ...current, course_id: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                <option value="">No course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">School slug</span>
              <input value={labForm.school_slug} onChange={(event) => setLabForm((current) => ({ ...current, school_slug: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Lab type</span>
              <select value={labForm.lab_type} onChange={(event) => setLabForm((current) => ({ ...current, lab_type: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                {['linux', 'proxmox', 'docker', 'kubernetes', 'network', 'storage', 'security', 'database', 'automation', 'observability', 'ai', 'cicd', 'platform', 'backup'].map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Environment</span>
              <select value={labForm.environment} onChange={(event) => setLabForm((current) => ({ ...current, environment: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                {['ubuntu', 'docker', 'kubernetes', 'networking', 'proxmox', 'storage', 'security', 'database', 'sre', 'automation', 'backup', 'ai'].map((env) => (
                  <option key={env} value={env}>{env}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Provider</span>
              <select value={labForm.provider} onChange={(event) => setLabForm((current) => ({ ...current, provider: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                <option value="simulation">simulation</option>
                <option value="proxmox">proxmox</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Mode</span>
              <select value={labForm.mode} onChange={(event) => setLabForm((current) => ({ ...current, mode: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                <option value="shared_simulation">shared simulation</option>
                <option value="disposable">disposable</option>
                <option value="persistent">persistent</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Template (VMID or image)</span>
              <input value={labForm.template} onChange={(event) => setLabForm((current) => ({ ...current, template: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-zinc-500">Network policy</span>
              <input value={labForm.network_policy} onChange={(event) => setLabForm((current) => ({ ...current, network_policy: event.target.value }))} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
            {[
              ['cpu', 'CPU', labForm.cpu],
              ['memory_mb', 'RAM MB', labForm.memory_mb],
              ['disk_gb', 'Disk GB', labForm.disk_gb],
              ['duration_minutes', 'Duration', labForm.duration_minutes],
              ['idle_timeout_minutes', 'Idle min', labForm.idle_timeout_minutes],
            ].map(([key, label, value]) => (
              <label key={key as string} className="space-y-1">
                <span className="text-[10px] text-zinc-500">{label as string}</span>
                <input
                  type="number"
                  value={value as number}
                  onChange={(event) => setLabForm((current) => ({ ...current, [key as string]: Number(event.target.value) }))}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200"
                />
              </label>
            ))}
          </div>
          <label className="block space-y-1">
            <span className="text-[10px] text-zinc-500">Instructions</span>
            <textarea value={labForm.instructions} onChange={(event) => setLabForm((current) => ({ ...current, instructions: event.target.value }))} rows={4} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] text-zinc-500">Hints (one per line)</span>
            <textarea value={labForm.hints} onChange={(event) => setLabForm((current) => ({ ...current, hints: event.target.value }))} rows={2} className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-200" />
          </label>
          <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-3">
            <button onClick={() => setLabOpen(false)} className="rounded-md border border-zinc-800 px-3 py-1.5 text-[10px] text-zinc-400">Cancel</button>
            <button onClick={saveLab} disabled={busy === 'lab' || !labForm.title.trim()} className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-[10px] font-semibold text-zinc-950 disabled:opacity-40">
              {busy === 'lab' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save laboratory
            </button>
          </div>

          {builderLab && (
            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <h3 className="text-xs font-semibold text-zinc-200">Automated tasks</h3>
              <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/40 p-2">
                <div className="grid gap-1.5 md:grid-cols-2">
                  <input value={taskDraft.title} onChange={(event) => setTaskDraft((current) => ({ ...current, title: event.target.value }))} placeholder="Task title" className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200" />
                  <input value={taskDraft.slug} onChange={(event) => setTaskDraft((current) => ({ ...current, slug: event.target.value }))} placeholder="Slug (auto)" className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200" />
                  <select value={taskDraft.verification_type} onChange={(event) => setTaskDraft((current) => ({ ...current, verification_type: event.target.value }))} className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-300">
                    <option value="state">state</option>
                    <option value="answer">answer</option>
                    <option value="output">output</option>
                    <option value="manual">manual</option>
                  </select>
                  <input type="number" value={taskDraft.points} onChange={(event) => setTaskDraft((current) => ({ ...current, points: Number(event.target.value) }))} placeholder="Points" className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200" />
                </div>
                <input value={taskDraft.instructions} onChange={(event) => setTaskDraft((current) => ({ ...current, instructions: event.target.value }))} placeholder="Instructions" className="w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200" />
                <textarea value={taskDraft.expected} onChange={(event) => setTaskDraft((current) => ({ ...current, expected: event.target.value }))} rows={4} className="w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-[10px] text-emerald-200" />
                <input value={taskDraft.hint} onChange={(event) => setTaskDraft((current) => ({ ...current, hint: event.target.value }))} placeholder="Hint" className="w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200" />
                <button onClick={addTask} disabled={busy === 'task'} className="inline-flex items-center gap-1 rounded bg-cyan-500 px-2 py-1 text-[10px] font-semibold text-zinc-950">
                  <Plus className="w-3 h-3" /> Add task
                </button>
              </div>
              {builderLab.tasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-2 rounded border border-zinc-800 px-2 py-1.5 text-[10px]">
                  <span className="text-zinc-300">{task.title} <span className="text-zinc-600">({task.verification_type}, {task.points} pts)</span></span>
                  <button onClick={() => removeTask(task.id)} className="text-rose-400"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};