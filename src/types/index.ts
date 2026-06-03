export type UserRole = 'admin' | 'training_manager' | 'instructor' | 'cadet' | 'auditor';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Администратор',
  training_manager: 'Методист',
  instructor: 'Инструктор',
  cadet: 'Курсант / Пилот',
  auditor: 'Наблюдатель',
};

export interface User {
  id: string;
  employeeNumber: string;
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  personnelType: string;
  position: string;
  department: string;
  baseLocation: string;
  aircraftType: string;
  assignedProgramId: string | null;
  groupId: string | null;
  hireDate: string;
  trainingStartDate: string | null;
  trainingEndDate: string | null;
  qualificationStatus: QualificationStatus;
  active: boolean;
  moduleAccess?: string[];
}

export type QualificationStatus = 'active' | 'in_training' | 'pending_review' | 'incomplete' | 'expired' | 'suspended';

export const QUALIFICATION_LABELS: Record<QualificationStatus, string> = {
  active: 'Active',
  in_training: 'In Training',
  pending_review: 'Pending Review',
  incomplete: 'Incomplete',
  expired: 'Expired',
  suspended: 'Suspended',
};

export const QUALIFICATION_COLORS: Record<QualificationStatus, string> = {
  active: 'bg-success/10 text-success',
  in_training: 'bg-info/10 text-info',
  pending_review: 'bg-warning/10 text-warning',
  incomplete: 'bg-muted text-muted-foreground',
  expired: 'bg-destructive/10 text-destructive',
  suspended: 'bg-destructive/10 text-destructive',
};

export type TopicStatus = 'not_started' | 'assigned' | 'in_progress' | 'completed' | 'failed' | 'needs_review' | 'deferred' | 'exempted';

export const STATUS_LABELS: Record<TopicStatus, string> = {
  not_started: 'Not Started',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  completed: 'Completed',
  failed: 'Failed',
  needs_review: 'Needs Review',
  deferred: 'Deferred',
  exempted: 'Exempted',
};

export const STATUS_COLORS: Record<TopicStatus, string> = {
  not_started: 'bg-muted text-muted-foreground',
  assigned: 'bg-info/10 text-info',
  in_progress: 'bg-info/10 text-info',
  completed: 'bg-success/10 text-success',
  failed: 'bg-destructive/10 text-destructive',
  needs_review: 'bg-warning/10 text-warning',
  deferred: 'bg-muted text-muted-foreground',
  exempted: 'bg-muted text-muted-foreground',
};

export type TrainingType = 'initial' | 'recurrent' | 'conversion' | 'upgrade' | 'refresher' | 'simulator' | 'ground_school' | 'line_training';

export const TRAINING_TYPE_LABELS: Record<TrainingType, string> = {
  initial: 'Initial Training',
  recurrent: 'Recurrent Training',
  conversion: 'Conversion Training',
  upgrade: 'Upgrade Training',
  refresher: 'Refresher Training',
  simulator: 'Simulator Training',
  ground_school: 'Ground School',
  line_training: 'Line Training',
};

export type LessonType = 'theory' | 'cbt' | 'briefing' | 'simulator' | 'practice' | 'self_study' | 'exam' | 'check';

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  theory: 'Теория',
  cbt: 'CBT / e-learning',
  briefing: 'Брифинг',
  simulator: 'Тренажер',
  practice: 'Практика',
  self_study: 'Самоподготовка',
  exam: 'Экзамен',
  check: 'Проверка',
};

export type ControlType = 'test' | 'credit' | 'exam' | 'instructor_eval' | 'none';

export const CONTROL_TYPE_LABELS: Record<ControlType, string> = {
  test: 'Тест',
  credit: 'Зачет',
  exam: 'Экзамен',
  instructor_eval: 'Оценка инструктора',
  none: 'Без проверки',
};

export type TopicCategory = 'theory' | 'sop' | 'crm' | 'safety' | 'emergency' | 'simulator' | 'line_training' | 'human_factors' | 'technical' | 'navigation' | 'communication' | 'regulations' | 'medical';

export const TOPIC_CATEGORY_LABELS: Record<TopicCategory, string> = {
  theory: 'Теория',
  sop: 'SOP',
  crm: 'CRM',
  safety: 'Safety',
  emergency: 'Emergency',
  simulator: 'Simulator',
  line_training: 'Line Training',
  human_factors: 'Human Factors',
  technical: 'Technical',
  navigation: 'Navigation',
  communication: 'Communication',
  regulations: 'Regulations',
  medical: 'Medical / Fatigue',
};

export interface TrainingProgram {
  id: string;
  code: string;
  name: string;
  description: string;
  trainingType: TrainingType;
  personnelCategory: string;
  aircraftType: string;
  totalHours: number;
  theoryHours: number;
  simulatorHours: number;
  practiceHours: number;
  isMandatory: boolean;
  version: string;
  approvalDate: string;
  active: boolean;
  ownerId: string;
  notes: string;
  modulesCount: number;
  status: 'draft' | 'active' | 'archived';
  startDate: string;
  endDate: string;
}

export interface ProgramModule {
  id: string;
  programId: string;
  code: string;
  title: string;
  orderNo: number;
  totalHours: number;
}

export interface ProgramTopic {
  id: string;
  moduleId: string;
  programId: string;
  code: string;
  title: string;
  description: string;
  category: TopicCategory;
  lessonType: LessonType;
  plannedHours: number;
  controlType: ControlType;
  isRequired: boolean;
  orderNo: number;
  passScore: number;
}

export interface TrainingGroup {
  id: string;
  name: string;
  programId: string;
  aircraftType: string;
  startDate: string;
  endDate: string;
  curatorId: string;
  status: 'forming' | 'active' | 'completed' | 'archived';
  studentsCount: number;
}

export interface ScheduledLesson {
  id: string;
  groupId: string;
  topicId: string;
  lessonDate: string;
  startTime: string;
  endTime: string;
  location: string;
  simulatorCode: string;
  instructorId: string;
  status: 'planned' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
  completionComment: string;
}

export interface UserTopicAssignment {
  id: string;
  userId: string;
  topicId: string;
  programId: string;
  assignedDate: string;
  dueDate: string | null;
  status: TopicStatus;
  plannedHours: number;
  actualHours: number | null;
  completionDate: string | null;
  instructorId: string | null;
  validatorId: string | null;
  score: number | null;
  result: 'pass' | 'fail' | 'review' | null;
  attemptNo: number;
  location: string;
  simulatorCode: string;
  evidenceType: string;
  evidenceNumber: string;
  instructorComment: string;
  internalNote: string;
  validated: boolean;
  validationDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TrainingSession {
  id: string;
  userId: string;
  topicId: string | null;
  sessionType: string;
  sessionName: string;
  scenarioName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  instructorId: string;
  simulatorCode: string;
  result: 'pass' | 'fail' | 'incomplete';
  comment: string;
  validated: boolean;
}

export interface QualificationCheck {
  id: string;
  userId: string;
  checkType: string;
  checkDate: string;
  validUntil: string;
  examinerId: string;
  result: 'pass' | 'fail' | 'pending';
  status: 'valid' | 'expiring' | 'expired' | 'pending';
  documentNumber: string;
  comment: string;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  actionType: 'create' | 'update' | 'delete';
  fieldName: string;
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedAt: string;
  comment: string;
}

export interface Test {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  programId: string | null;
  aircraftType: string;
  language: string;
  passScore: number;
  timeLimitMinutes: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  active: boolean;
  selfStudyAvailable: boolean;
  requiresProctoring: boolean;
  questionsCount: number;
  status: 'draft' | 'published' | 'archived';
}

export interface TestQuestion {
  id: string;
  testId: string;
  questionText: string;
  questionType: 'single' | 'multiple' | 'true_false' | 'short_answer';
  category: string;
  difficultyLevel: 'easy' | 'medium' | 'hard';
  scoreWeight: number;
  explanation: string;
  active: boolean;
  options: QuestionOption[];
}

export interface QuestionOption {
  id: string;
  optionText: string;
  isCorrect: boolean;
  orderNo: number;
}

export interface TestAssignment {
  id: string;
  testId: string;
  assignedToType: 'user' | 'group' | 'program';
  assignedToId: string;
  assignedToName: string;
  assignedDate: string;
  dueDate: string;
  required: boolean;
  allowedAttempts: number;
  retakeAllowed: boolean;
  comment: string;
}

export interface TestAttempt {
  id: string;
  testId: string;
  testTitle: string;
  userId: string;
  userName: string;
  assignmentId: string;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  durationMinutes: number | null;
  attemptNo: number;
  reviewedBy: string;
  reviewComment: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  recipientUserId: string;
  recipientName: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'unread' | 'read' | 'acted';
  relatedEntityType: string;
  relatedEntityId: string;
  createdAt: string;
  readAt: string | null;
}

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  triggerType: string;
  condition: string;
  action: string;
  recipientType: string;
  active: boolean;
  checkFrequency: string;
  lastRun: string | null;
}

export interface WorkflowTask {
  id: string;
  taskType: string;
  entityType: string;
  entityId: string;
  entityName: string;
  assignedTo: string;
  assignedToName: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  comment: string;
  createdAt: string;
}

export interface ReferenceItem {
  id: string;
  code: string;
  name: string;
  description: string;
  active: boolean;
}
