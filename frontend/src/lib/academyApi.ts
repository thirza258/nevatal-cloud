import { apiRequest } from './api';
import type {
  AcademyAnalytics,
  AcademyDashboard,
  AcademyInstructor,
  AcademySchool,
  AssessmentSubmissionView,
  AssessmentView,
  CertificateVerification,
  CertificationView,
  CheckpointView,
  CourseCatalogPage,
  CourseDetailView,
  CourseModel,
  LabQuotaView,
  LabSessionView,
  LabSubmissionView,
  LabView,
  LearningPath,
  LessonView,
  TerminalInfo,
  TutorResponse,
  UserCertification,
} from '../types/academy';

const qs = (params: Record<string, string | number | undefined | null>): string => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && `${value}` !== '') search.set(key, `${value}`);
  });
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
};

// ---- Catalog / learning ----

export const listSchools = () => apiRequest<AcademySchool[]>('/academy/schools');
export const listLearningPaths = () => apiRequest<LearningPath[]>('/academy/learning-paths');
export const listCourses = (params: { q?: string; school?: string; difficulty?: string; technology?: string; page?: number; page_size?: number } = {}) =>
  apiRequest<CourseCatalogPage>(`/academy/courses${qs(params)}`);
export const getCourse = (idOrSlug: string) => apiRequest<CourseDetailView>(`/academy/courses/${encodeURIComponent(idOrSlug)}`);
export const enrollCourse = (idOrSlug: string) =>
  apiRequest<{ id: string; status: string; enrolled_at: string }>(`/academy/courses/${encodeURIComponent(idOrSlug)}/enroll`, { method: 'POST' });
export const getCourseProgress = (idOrSlug: string) =>
  apiRequest<{ course_id: string; progress: number; completed_lessons: number; total_lessons: number }>(`/academy/courses/${encodeURIComponent(idOrSlug)}/progress`);
export const rateCourse = (idOrSlug: string, rating: number) =>
  apiRequest<CourseModel>(`/academy/courses/${encodeURIComponent(idOrSlug)}/rating`, { method: 'POST', body: JSON.stringify({ rating }) });
export const getAcademyDashboard = () => apiRequest<AcademyDashboard>('/academy/dashboard');
export const getLesson = (lessonId: string) => apiRequest<LessonView>(`/academy/lessons/${lessonId}`);
export const completeLesson = (lessonId: string, secondsSpent = 0) =>
  apiRequest<{ progress: number; completed_lessons: number; total_lessons: number; completed: boolean }>(`/academy/lessons/${lessonId}/complete`, {
    method: 'POST',
    body: JSON.stringify({ seconds_spent: secondsSpent }),
  });

// ---- Labs ----

export const listLabs = (params: { q?: string; school?: string; type?: string; difficulty?: string; page?: number; page_size?: number } = {}) =>
  apiRequest<{ labs: LabView[]; total: number; page: number; page_size: number }>(`/academy/labs${qs(params)}`);
export const getLab = (idOrSlug: string, hints = true) =>
  apiRequest<LabView>(`/academy/labs/${encodeURIComponent(idOrSlug)}${qs({ hints: hints ? 'true' : 'false' })}`);
export const startLab = (idOrSlug: string) =>
  apiRequest<LabSessionView>(`/academy/labs/${encodeURIComponent(idOrSlug)}/start`, { method: 'POST' });
export const launchLab = (idOrSlug: string) =>
  apiRequest<LabSessionView>(`/academy/labs/${encodeURIComponent(idOrSlug)}/launch`, { method: 'POST' });
export const listLabSessions = () => apiRequest<LabSessionView[]>('/academy/labs/sessions');
export const getLabSession = (sessionId: string) => apiRequest<LabSessionView>(`/academy/labs/sessions/${sessionId}`);
export const submitLab = (sessionId: string, answers: Record<string, string> = {}) =>
  apiRequest<LabSubmissionView>(`/academy/labs/sessions/${sessionId}/submit`, { method: 'POST', body: JSON.stringify({ answers }) });
export const resetLab = (sessionId: string) => apiRequest<LabSessionView>(`/academy/labs/sessions/${sessionId}/reset`, { method: 'POST' });
export const stopLab = (sessionId: string) => apiRequest<LabSessionView>(`/academy/labs/sessions/${sessionId}/stop`, { method: 'POST' });
export const getTerminalInfo = (sessionId: string) => apiRequest<TerminalInfo>(`/academy/labs/sessions/${sessionId}/terminal`);
export const getLabDiagnostics = (sessionId: string) =>
  apiRequest<{ category: string; severity: string; summary: string; detail?: string }[]>(`/academy/labs/sessions/${sessionId}/diagnostics`);
export const getLabQuota = () => apiRequest<LabQuotaView>('/academy/quota');
export const getLabUsage = () => apiRequest<Record<string, unknown>[]>('/academy/usage');
export const getEnvironmentMetrics = (sessionId: string) => apiRequest<import('../types/academy').EnvironmentMetrics>(`/academy/my-environments/${sessionId}/metrics`);

export const listMyEnvironments = () => apiRequest<LabSessionView[]>('/academy/my-environments');
export const extendEnvironment = (sessionId: string, hours: number) =>
  apiRequest<LabSessionView>(`/academy/my-environments/${sessionId}/extend`, { method: 'POST', body: JSON.stringify({ hours }) });
export const restartEnvironment = (sessionId: string) =>
  apiRequest<LabSessionView>(`/academy/my-environments/${sessionId}/restart`, { method: 'POST' });
export const terminateEnvironment = (sessionId: string) =>
  apiRequest<LabSessionView>(`/academy/my-environments/${sessionId}/terminate`, { method: 'POST' });
export const convertEnvironment = (sessionId: string) =>
  apiRequest<Record<string, unknown>>(`/academy/my-environments/${sessionId}/convert`, { method: 'POST' });

export const listCheckpoints = (sessionId: string) => apiRequest<CheckpointView[]>(`/academy/labs/sessions/${sessionId}/checkpoints`);
export const createCheckpoint = (sessionId: string, name: string) =>
  apiRequest<CheckpointView>(`/academy/labs/sessions/${sessionId}/checkpoints`, { method: 'POST', body: JSON.stringify({ name }) });
export const restoreCheckpoint = (sessionId: string, checkpointId: string) =>
  apiRequest<LabSessionView>(`/academy/labs/sessions/${sessionId}/checkpoints/${checkpointId}/restore`, { method: 'POST' });
export const deleteCheckpoint = (sessionId: string, checkpointId: string) =>
  apiRequest<{ status: string }>(`/academy/labs/sessions/${sessionId}/checkpoints/${checkpointId}`, { method: 'DELETE' });

// ---- Assessments / certifications ----

export const listAssessments = (course?: string) => apiRequest<AssessmentView[]>(`/academy/assessments${qs({ course })}`);
export const getAssessment = (id: string) => apiRequest<AssessmentView>(`/academy/assessments/${id}`);
export const submitAssessment = (id: string, answers: Record<string, unknown>, labSessionId?: string) =>
  apiRequest<AssessmentSubmissionView>(`/academy/assessments/${id}/submit`, {
    method: 'POST',
    body: JSON.stringify({ answers, lab_session_id: labSessionId, started_at: new Date().toISOString() }),
  });
export const getAssessmentResults = (id: string) => apiRequest<AssessmentSubmissionView[]>(`/academy/assessments/${id}/results`);

export const listCertifications = () => apiRequest<CertificationView[]>('/academy/certifications');
export const getCertification = (idOrSlug: string) => apiRequest<CertificationView>(`/academy/certifications/${encodeURIComponent(idOrSlug)}`);
export const claimCertificate = (idOrSlug: string) =>
  apiRequest<UserCertification>(`/academy/certifications/${encodeURIComponent(idOrSlug)}/claim`, { method: 'POST' });
export const myCertificates = () => apiRequest<UserCertification[]>('/academy/certificates/me');
export const verifyCertificate = (code: string) => apiRequest<CertificateVerification>(`/academy/certificates/verify${qs({ code })}`);

// ---- AI tutor ----

export const tutorChat = (input: {
  mode: string;
  message: string;
  course_id?: string;
  lesson_id?: string;
  lab_id?: string;
  session_id?: string;
  history?: { role: string; content: string }[];
  language?: string;
}) => apiRequest<TutorResponse>('/academy/tutor/chat', { method: 'POST', body: JSON.stringify(input) });
export const tutorContext = (input: { course_id?: string; lesson_id?: string; lab_id?: string; session_id?: string }) =>
  apiRequest<Record<string, unknown>>('/academy/tutor/context', { method: 'POST', body: JSON.stringify(input) });
export const tutorHints = (lab: string, sessionId?: string) =>
  apiRequest<{ lab: string; title: string; hints: string[]; tasks: Record<string, unknown>[] }>(`/academy/tutor/hints${qs({ lab, session_id: sessionId })}`);
export const classifyCommand = (command: string) =>
  apiRequest<{ command: string; risk: string; reason: string }>('/academy/tutor/classify-command', { method: 'POST', body: JSON.stringify({ command }) });

// ---- Administration / course builder ----

export const adminListSchools = () => apiRequest<AcademySchool[]>('/admin/academy/schools');
export const adminCreateSchool = (input: Record<string, unknown>) =>
  apiRequest<AcademySchool>('/admin/academy/schools', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateSchool = (id: string, input: Record<string, unknown>) =>
  apiRequest<AcademySchool>(`/admin/academy/schools/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteSchool = (id: string) => apiRequest<{ status: string }>(`/admin/academy/schools/${id}`, { method: 'DELETE' });

export const adminListPaths = () => apiRequest<LearningPath[]>('/admin/academy/paths');
export const adminCreatePath = (input: Record<string, unknown>) =>
  apiRequest<LearningPath>('/admin/academy/paths', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdatePath = (id: string, input: Record<string, unknown>) =>
  apiRequest<LearningPath>(`/admin/academy/paths/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeletePath = (id: string) => apiRequest<{ status: string }>(`/admin/academy/paths/${id}`, { method: 'DELETE' });

export const adminListCourses = (params: { q?: string; school?: string; page?: number; page_size?: number } = {}) =>
  apiRequest<CourseCatalogPage>(`/admin/academy/courses${qs(params)}`);
export const adminGetCourse = (id: string) => apiRequest<CourseDetailView>(`/admin/academy/courses/${id}`);
export const adminCreateCourse = (input: Record<string, unknown>) =>
  apiRequest<CourseModel>('/admin/academy/courses', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateCourse = (id: string, input: Record<string, unknown>) =>
  apiRequest<CourseModel>(`/admin/academy/courses/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteCourse = (id: string) => apiRequest<{ status: string }>(`/admin/academy/courses/${id}`, { method: 'DELETE' });
export const adminAddPrerequisite = (courseId: string, prerequisiteCourseId: string) =>
  apiRequest<{ status: string }>(`/admin/academy/courses/${courseId}/prerequisites`, {
    method: 'POST',
    body: JSON.stringify({ prerequisite_course_id: prerequisiteCourseId }),
  });
export const adminRemovePrerequisite = (courseId: string, prerequisiteId: string) =>
  apiRequest<{ status: string }>(`/admin/academy/courses/${courseId}/prerequisites/${prerequisiteId}`, { method: 'DELETE' });
export const adminListEnrollments = (courseId: string) =>
  apiRequest<Record<string, unknown>[]>(`/admin/academy/courses/${courseId}/enrollments`);

export const adminCreateModule = (input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>('/admin/academy/modules', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateModule = (id: string, input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/admin/academy/modules/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteModule = (id: string) =>
  apiRequest<{ status: string }>(`/admin/academy/modules/${id}`, { method: 'DELETE' });

export const adminCreateLesson = (input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>('/admin/academy/lessons', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateLesson = (id: string, input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/admin/academy/lessons/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteLesson = (id: string) =>
  apiRequest<{ status: string }>(`/admin/academy/lessons/${id}`, { method: 'DELETE' });

export const adminListLabs = (params: { q?: string; school?: string; page?: number; page_size?: number } = {}) =>
  apiRequest<{ labs: LabView[]; total: number; page: number; page_size: number }>(`/admin/academy/labs${qs(params)}`);
export const adminGetLab = (id: string) => apiRequest<LabView>(`/admin/academy/labs/${id}`);
export const adminCreateLab = (input: Record<string, unknown>) =>
  apiRequest<LabView>('/admin/academy/labs', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateLab = (id: string, input: Record<string, unknown>) =>
  apiRequest<LabView>(`/admin/academy/labs/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteLab = (id: string) => apiRequest<{ status: string }>(`/admin/academy/labs/${id}`, { method: 'DELETE' });
export const adminCreateLabTask = (input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>('/admin/academy/lab-tasks', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateLabTask = (id: string, input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/admin/academy/lab-tasks/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteLabTask = (id: string) =>
  apiRequest<{ status: string }>(`/admin/academy/lab-tasks/${id}`, { method: 'DELETE' });

export const adminListAssessments = (course?: string) => apiRequest<AssessmentView[]>(`/admin/academy/assessments${qs({ course })}`);
export const adminCreateAssessment = (input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>('/admin/academy/assessments', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateAssessment = (id: string, input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/admin/academy/assessments/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteAssessment = (id: string) =>
  apiRequest<{ status: string }>(`/admin/academy/assessments/${id}`, { method: 'DELETE' });

export const adminCreateCertification = (input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>('/admin/academy/certifications', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateCertification = (id: string, input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/admin/academy/certifications/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteCertification = (id: string) =>
  apiRequest<{ status: string }>(`/admin/academy/certifications/${id}`, { method: 'DELETE' });

export const adminListInstructors = () => apiRequest<AcademyInstructor[]>('/admin/academy/instructors');
export const adminCreateInstructor = (input: Record<string, unknown>) =>
  apiRequest<AcademyInstructor>('/admin/academy/instructors', { method: 'POST', body: JSON.stringify(input) });
export const adminUpdateInstructor = (id: string, input: Record<string, unknown>) =>
  apiRequest<AcademyInstructor>(`/admin/academy/instructors/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const adminDeleteInstructor = (id: string) =>
  apiRequest<{ status: string }>(`/admin/academy/instructors/${id}`, { method: 'DELETE' });

export const adminListSessions = (params: { status?: string; page?: number; page_size?: number } = {}) =>
  apiRequest<{ sessions: LabSessionView[]; total: number }>(`/admin/academy/sessions${qs(params)}`);
export const adminListLabSubmissions = (page = 1) =>
  apiRequest<{ submissions: Record<string, unknown>[]; total: number }>(`/admin/academy/lab-submissions${qs({ page })}`);
export const adminListAssessmentSubmissions = (page = 1) =>
  apiRequest<{ submissions: Record<string, unknown>[]; total: number }>(`/admin/academy/assessment-submissions${qs({ page })}`);
export const adminListCertificates = (page = 1) =>
  apiRequest<{ certificates: UserCertification[]; total: number }>(`/admin/academy/certificates${qs({ page })}`);
export const adminIssueCertificate = (userId: string, certificationId: string) =>
  apiRequest<UserCertification>('/admin/academy/certificates/issue', {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, certification_id: certificationId }),
  });
export const adminRevokeCertificate = (id: string, reason: string) =>
  apiRequest<UserCertification>(`/admin/academy/certificates/${id}/revoke`, { method: 'POST', body: JSON.stringify({ reason }) });

export const adminListQuotas = () => apiRequest<Record<string, unknown>[]>('/admin/academy/quotas');
export const adminUpdateQuota = (userId: string, input: Record<string, unknown>) =>
  apiRequest<Record<string, unknown>>(`/admin/academy/quotas/${userId}`, { method: 'PUT', body: JSON.stringify(input) });
export const adminAnalytics = () => apiRequest<AcademyAnalytics>('/admin/academy/analytics');
export const adminReseed = () => apiRequest<{ status: string }>('/admin/academy/seed', { method: 'POST' });