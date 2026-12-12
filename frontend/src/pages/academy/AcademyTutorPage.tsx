import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { listCourses, listLabs } from '../../lib/academyApi';
import type { CourseCard, LabView } from '../../types/academy';
import { AcademyTutorPanel } from '../../components/academy/AcademyTutorPanel';

interface AcademyTutorPageProps {
  onNavigate: (path: string) => void;
}

export const AcademyTutorPage: React.FC<AcademyTutorPageProps> = () => {
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [labs, setLabs] = useState<LabView[]>([]);
  const [course, setCourse] = useState('');
  const [lab, setLab] = useState('');

  useEffect(() => {
    listCourses({ page_size: 100 }).then((result) => setCourses((result.courses ?? []).filter((item) => item.enrolled))).catch(() => undefined);
    listLabs({ page_size: 100 }).then((result) => setLabs(result.labs ?? [])).catch(() => undefined);
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-transparent p-5">
        <div className="flex items-center gap-2 text-cyan-300">
          <Sparkles className="w-4 h-4" />
          <h1 className="text-lg font-semibold text-white">AI Infrastructure Tutor</h1>
        </div>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-zinc-400">
          Context-aware tutoring across the academy. The tutor understands your enrolled course, lesson, lab instructions, progress and authorized
          lab diagnostics. It never executes commands; every suggested mutation must follow the orchestrator's approval model.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <select value={course} onChange={(event) => setCourse(event.target.value)} className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-[11px] text-zinc-300">
          <option value="">No course context</option>
          {courses.map((item) => (
            <option key={item.id} value={item.slug}>{item.title}</option>
          ))}
        </select>
        <select value={lab} onChange={(event) => setLab(event.target.value)} className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-[11px] text-zinc-300">
          <option value="">No lab context</option>
          {labs.map((item) => (
            <option key={item.id} value={item.slug}>{item.title}</option>
          ))}
        </select>
      </div>

      <AcademyTutorPanel courseId={course || undefined} labId={lab || undefined} />
    </div>
  );
};