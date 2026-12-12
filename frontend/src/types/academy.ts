export interface AcademySchool {
  id: string;
  slug: string;
  name: string;
  subject: string;
  description: string;
  icon: string;
  color: string;
  position: number;
  published: boolean;
  course_count: number;
  enrolled_count: number;
  completed_count: number;
}

export interface CourseCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  technology: string;
  school_slug: string;
  school_name: string;
  estimated_hours: number;
  practical: boolean;
  capstone: boolean;
  rating: number;
  rating_count: number;
  enrollment_count: number;
  completion_count: number;
  lesson_count: number;
  lab_count: number;
  enrolled: boolean;
  completed: boolean;
  progress: number;
  prerequisites: string[];
}

export interface CourseCatalogPage {
  courses: CourseCard[];
  total: number;
  page: number;
  page_size: number;
}

export interface LearningPath {
  id: string;
  school_id: string;
  slug: string;
  name: string;
  description: string;
  difficulty: string;
  estimated_hours: number;
  courses: CourseCard[];
  progress: number;
  school?: AcademySchool;
}

export interface LabTaskView {
  id: string;
  slug: string;
  title: string;
  instructions: string;
  verification_type: string;
  points: number;
  position: number;
  hint?: string;
}

export interface LabSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  lab_type: string;
  environment: string;
  mode: string;
  provider: string;
  duration_minutes: number;
  cpu: number;
  memory_mb: number;
  disk_gb: number;
  tasks_count: number;
  best_score: number;
  passed: boolean;
  sessions_count: number;
}

export interface LabSessionView {
  id: string;
  lab_definition_id: string;
  lab_slug?: string;
  lab_title?: string;
  course_id?: string;
  status: string;
  provider: string;
  mode: string;
  instance_id?: string;
  provisioning_steps: { name: string; status: string; message?: string; updated_at: string }[];
  started_at: string;
  ready_at?: string;
  expires_at: string;
  idle_timeout_at?: string;
  last_activity_at: string;
  submitted_at?: string;
  stopped_at?: string;
  graded_at?: string;
  converted_at?: string;
  score: number;
  passed: boolean;
  task_results: TaskResult[];
  error_message?: string;
  remaining_seconds: number;
  terminal_available: boolean;
  terminal_kind: string;
  terminal_note: string;
  resources: LabResourceView[];
}

export interface LabResourceView {
  id: string;
  resource_type: string;
  name: string;
  status: string;
  cpu: number;
  memory_mb: number;
  disk_gb: number;
}

export interface TaskResult {
  task_id: string;
  slug: string;
  title: string;
  passed: boolean;
  pending?: boolean;
  points: number;
  earned: number;
  feedback: string;
}

export interface LabView {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  difficulty: string;
  lab_type: string;
  environment: string;
  provider: string;
  mode: string;
  template?: string;
  cpu: number;
  memory_mb: number;
  disk_gb: number;
  duration_minutes: number;
  idle_timeout_minutes: number;
  instructions: string;
  network_policy: string;
  course_id?: string;
  course_slug?: string;
  school_slug: string;
  tasks: LabTaskView[];
  hints: string[];
  tasks_count: number;
  best_score: number;
  passed: boolean;
  sessions_count: number;
  latest_session?: LabSessionView;
  quota?: LabQuotaView;
}

export interface LabQuotaView {
  max_concurrent_labs: number;
  max_cpu: number;
  max_memory_mb: number;
  max_disk_gb: number;
  max_session_hours: number;
  active_sessions: number;
  used_cpu: number;
  used_memory_mb: number;
  used_disk_gb: number;
}

export interface LabSubmissionView {
  submission: {
    id: string;
    session_id: string;
    score: number;
    passed: boolean;
    feedback: string;
    submitted_at: string;
  };
  grade: {
    results: TaskResult[];
    score: number;
    passed: boolean;
    feedback: string;
    graded_at: string;
    has_pending: boolean;
  };
  session: LabSessionView;
}

export interface TerminalInfo {
  session_id: string;
  path: string;
  token: string;
  expires_at: string;
  provider: string;
  kind: string;
  note: string;
}

export interface LessonCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  estimated_minutes: number;
  position: number;
  content_type: string;
  completed: boolean;
  lab_definition_id?: string;
}

export interface ModuleView {
  id: string;
  title: string;
  summary: string;
  position: number;
  lessons: LessonCard[];
}

export interface AssessmentSummary {
  id: string;
  course_id?: string;
  course_slug?: string;
  title: string;
  description: string;
  assessment_type: string;
  pass_score: number;
  practical: boolean;
  question_count: number;
  best_score: number;
  passed: boolean;
  attempts: number;
}

export interface PrerequisiteStatus {
  course_id: string;
  slug: string;
  title: string;
  met: boolean;
}

export interface CourseModel {
  id: string;
  school_id: string;
  learning_path_id?: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  difficulty: string;
  technology: string;
  estimated_hours: number;
  practical: boolean;
  capstone: boolean;
  published: boolean;
  position: number;
  rating: number;
  rating_count: number;
  enrollment_count: number;
  completion_count: number;
  modules?: { id: string; title: string; summary: string; position: number; lessons?: LessonCard[] }[];
  prerequisites?: { prerequisite?: CourseModel }[];
  school?: AcademySchool;
}

export interface CourseDetailView {
  course: CourseModel;
  modules: ModuleView[];
  labs: LabSummary[];
  assessments: AssessmentSummary[];
  prerequisites: PrerequisiteStatus[];
  enrolled: boolean;
  enrollment?: { id: string; status: string; enrolled_at: string };
  completed_lessons: number;
  total_lessons: number;
  progress: number;
  next_lesson_id?: string;
}

export interface LessonContentBlock {
  id: string;
  block_type: string;
  title: string;
  body: string;
  language: string;
  position: number;
}

export interface LessonView {
  lesson: {
    id: string;
    course_id: string;
    module_id: string;
    slug: string;
    title: string;
    summary: string;
    estimated_minutes: number;
    content_type: string;
    lab_definition_id?: string;
    blocks?: LessonContentBlock[];
  };
  course: CourseModel;
  progress?: { status: string; score: number; attempts: number; completed_at?: string };
  completed: boolean;
  next_lesson_id?: string;
  prev_lesson_id?: string;
  lab?: LabView;
}

export interface LearningProgress {
  id: string;
  user_id: string;
  course_id: string;
  item_type: string;
  item_id: string;
  status: string;
  score: number;
  attempts: number;
  time_spent_seconds: number;
  completed_at?: string;
  updated_at: string;
}

export interface AcademyDashboardStats {
  enrolled_courses: number;
  completed_courses: number;
  lessons_completed: number;
  labs_passed: number;
  certificates: number;
  learning_minutes: number;
}

export interface AcademyDashboard {
  stats: AcademyDashboardStats;
  enrollments: { course: CourseCard; enrolled_at: string; status: string }[];
  recent_labs: LabSessionView[];
  certificates: UserCertification[];
  recommended: CourseCard[];
  upcoming_assessments: AssessmentSummary[];
  recent_progress: LearningProgress[];
}

export interface AssessmentQuestionView {
  id: string;
  question_type: string;
  prompt: string;
  options: string[];
  points: number;
  position: number;
}

export interface AssessmentView {
  id: string;
  course_id?: string;
  course_slug?: string;
  title: string;
  description: string;
  assessment_type: string;
  pass_score: number;
  time_limit_minutes: number;
  practical: boolean;
  lab_definition_id?: string;
  lab_slug?: string;
  questions: AssessmentQuestionView[];
  attempts: number;
  best_score: number;
  passed: boolean;
}

export interface AssessmentSubmissionView {
  submission: {
    id: string;
    assessment_id: string;
    score: number;
    passed: boolean;
    submitted_at: string;
  };
  results: {
    question_id: string;
    prompt: string;
    correct: boolean;
    points: number;
    earned: number;
    given: string[];
    correct_answer: string[];
    explanation: string;
  }[];
}

export interface CertificationEvaluation {
  eligible: boolean;
  checks: { kind: string; target: string; label: string; required: boolean; met: boolean; detail?: string }[];
  missing: string[];
  completed: number;
  total: number;
  progress: number;
}

export interface CertificationView {
  id: string;
  slug: string;
  name: string;
  level: number;
  description: string;
  published: boolean;
  requirements: {
    course_slugs: string[];
    lab_slugs: string[];
    min_lab_score: number;
    min_quiz_score: number;
    requires_practical: boolean;
    practical_course_slugs: string[];
    requires_capstone: boolean;
  };
  evaluation: CertificationEvaluation;
  certificate?: UserCertification;
}

export interface UserCertification {
  id: string;
  user_id: string;
  certification_id: string;
  certificate_number: string;
  verification_code: string;
  status: string;
  issued_at: string;
  expires_at?: string;
  revoked_at?: string;
  revoked_reason?: string;
  certification?: { id: string; slug: string; name: string; level: number; description: string };
}

export interface CertificateVerification {
  certificate_number: string;
  verification_code: string;
  status: string;
  issued_at: string;
  expires_at?: string;
  revoked_at?: string;
  certification: { id: string; slug: string; name: string; level: number; description: string };
  holder_name: string;
}

export interface TutorResponse {
  answer: string;
  mode: string;
  model: string;
  fallback: boolean;
  context: {
    school?: string;
    course?: string;
    course_slug?: string;
    module?: string;
    lesson?: string;
    lab?: string;
    lab_slug?: string;
    progress_percent: number;
    skill_level: string;
    tasks_total: number;
    tasks_passed: number;
    diagnostics: number;
  };
  suggested_commands: { command: string; risk: string; reason: string }[];
  max_risk: string;
  diagnostics?: { category: string; severity: string; summary: string; detail?: string }[];
  safety_notice: string;
}

export interface EnvironmentMetrics {
  session_id: string;
  provider: string;
  available: boolean;
  reason?: string;
  cpu_percent: number;
  memory_used_mb: number;
  memory_max_mb: number;
  disk_used_gb: number;
  disk_max_gb: number;
  net_in_mb: number;
  net_out_mb: number;
  uptime_seconds: number;
  resources: LabResourceView[];
}

export interface CheckpointView {
  id: string;
  session_id: string;
  name: string;
  created_at: string;
}

export interface AcademyAnalytics {
  stats: Record<string, number>;
  lab_pass_rate: number;
  lab_provisioning_rate: number;
  assessment_pass_rate: number;
  usage_last_30_days: {
    id: string;
    user_id: string;
    event: string;
    cpu: number;
    memory_mb: number;
    disk_gb: number;
    duration_seconds: number;
    created_at: string;
  }[];
  course_leaderboard: CourseModel[];
  recent_sessions: LabSessionView[];
  top_labs: Record<string, number>;
}

export interface AcademyInstructor {
  id: string;
  user_id: string;
  school_id?: string;
  bio: string;
  status: string;
  created_at: string;
  user?: { id: string; email: string; display_name: string };
  school?: AcademySchool;
}