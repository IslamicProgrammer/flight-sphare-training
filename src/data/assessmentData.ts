import { users } from '@/data/mockData';

/* ======== PRACTICAL ASSESSMENT ======== */
export interface PracticalChecklistItem {
  id: string;
  name: string;
  category: string;
  scale: 1 | 2 | 3 | 4 | 5;
  passed: boolean;
  comment: string;
}

export interface PracticalAssessment {
  id: string;
  userId: string;
  userName: string;
  instructorId: string;
  instructorName: string;
  assessmentDate: string;
  type: string;
  aircraftType: string;
  status: 'draft' | 'completed' | 'reviewed';
  overallResult: 'pass' | 'fail' | 'pending';
  checklist: PracticalChecklistItem[];
  instructorComment: string;
}

/* ======== COMPETENCY-BASED ASSESSMENT ======== */
export interface BehavioralCriterion {
  id: string;
  name: string;
  observed: boolean;
  rating: 'satisfactory' | 'unsatisfactory' | 'not_observed';
  comment: string;
}

export interface CompetencyAssessment {
  id: string;
  userId: string;
  userName: string;
  competencyId: string;
  competencyName: string;
  instructorId: string;
  instructorName: string;
  assessmentDate: string;
  result: 'ready' | 'not_ready' | 'pending';
  criteria: BehavioralCriterion[];
  overallComment: string;
  updatesCompetency: boolean;
}

/* ======== DOCUMENTS ======== */
export type DocumentStatus = 'valid' | 'expiring' | 'expired' | 'missing';

export const DOC_STATUS_LABELS: Record<DocumentStatus, string> = {
  valid: 'Действителен',
  expiring: 'Истекает',
  expired: 'Просрочен',
  missing: 'Отсутствует',
};

export const DOC_STATUS_COLORS: Record<DocumentStatus, string> = {
  valid: 'bg-success/10 text-success',
  expiring: 'bg-warning/10 text-warning',
  expired: 'bg-destructive/10 text-destructive',
  missing: 'bg-muted text-muted-foreground',
};

export interface PilotDocument {
  id: string;
  userId: string;
  userName: string;
  type: string;
  number: string;
  issueDate: string;
  expiryDate: string;
  status: DocumentStatus;
  issuedBy: string;
  isCritical: boolean;
  blocksStage: string | null;
  notes: string;
}

/* ======== MOCK DATA ======== */
const cadets = users.filter(u => u.role === 'cadet');
const instructors = users.filter(u => u.role === 'instructor');

const checklistTemplates: Omit<PracticalChecklistItem, 'id' | 'scale' | 'passed' | 'comment'>[] = [
  { name: 'Предполётная подготовка', category: 'Подготовка' },
  { name: 'Запуск двигателей', category: 'Процедуры' },
  { name: 'Руление', category: 'Наземные операции' },
  { name: 'Взлёт', category: 'Полёт' },
  { name: 'Набор высоты', category: 'Полёт' },
  { name: 'Крейсерский полёт', category: 'Полёт' },
  { name: 'Снижение', category: 'Полёт' },
  { name: 'Заход на посадку', category: 'Полёт' },
  { name: 'Посадка', category: 'Полёт' },
  { name: 'Работа с чеклистом', category: 'SOP' },
  { name: 'CRM / координация', category: 'CRM' },
  { name: 'Радиообмен', category: 'Коммуникации' },
];

const behavioralTemplates = [
  'Ситуационная осведомлённость',
  'Принятие решений',
  'Коммуникация',
  'Управление нагрузкой',
  'Лидерство',
  'Работа в команде',
  'Управление стрессом',
  'Соблюдение SOP',
];

export const practicalAssessments: PracticalAssessment[] = cadets.slice(0, 6).map((cadet, idx) => {
  const instr = instructors[idx % instructors.length];
  return {
    id: `pa-${idx + 1}`,
    userId: cadet.id,
    userName: cadet.fullName,
    instructorId: instr.id,
    instructorName: instr.fullName,
    assessmentDate: `2025-04-${String(5 + idx).padStart(2, '0')}`,
    type: idx % 2 === 0 ? 'Тренажерная сессия' : 'Линейная проверка',
    aircraftType: cadet.aircraftType,
    status: idx < 2 ? 'reviewed' : idx < 4 ? 'completed' : 'draft',
    overallResult: idx < 2 ? 'pass' : idx < 4 ? (idx === 3 ? 'fail' : 'pass') : 'pending',
    checklist: checklistTemplates.map((t, i) => ({
      id: `cli-${idx}-${i}`,
      ...t,
      scale: (Math.min(5, Math.max(1, Math.floor(Math.random() * 3) + 3)) as 1 | 2 | 3 | 4 | 5),
      passed: Math.random() > 0.15,
      comment: i === 0 ? 'Выполнено в соответствии с SOP' : '',
    })),
    instructorComment: idx < 4 ? 'Курсант показал хороший уровень подготовки' : '',
  };
});

export const competencyAssessments: CompetencyAssessment[] = cadets.slice(0, 5).map((cadet, idx) => {
  const instr = instructors[idx % instructors.length];
  return {
    id: `ca-${idx + 1}`,
    userId: cadet.id,
    userName: cadet.fullName,
    competencyId: `comp-${idx + 1}`,
    competencyName: ['CRM', 'SOP', 'Навигация', 'Аварийные процедуры', 'Тренажер'][idx],
    instructorId: instr.id,
    instructorName: instr.fullName,
    assessmentDate: `2025-04-${String(8 + idx).padStart(2, '0')}`,
    result: idx < 3 ? 'ready' : idx === 3 ? 'not_ready' : 'pending',
    criteria: behavioralTemplates.map((name, i) => ({
      id: `bc-${idx}-${i}`,
      name,
      observed: Math.random() > 0.2,
      rating: Math.random() > 0.2 ? 'satisfactory' : (Math.random() > 0.5 ? 'unsatisfactory' : 'not_observed'),
      comment: '',
    })),
    overallComment: idx < 3 ? 'Курсант демонстрирует требуемый уровень компетенции' : 'Необходима дополнительная подготовка',
    updatesCompetency: idx < 3,
  };
});

const docTypes = [
  { type: 'Свидетельство пилота (PIL)', critical: true, stage: 'stage-1' },
  { type: 'Медицинский сертификат (Class 1)', critical: true, stage: 'stage-1' },
  { type: 'Допуск ВЛЭК', critical: true, stage: 'stage-1' },
  { type: 'Сертификат английского языка (ICAO)', critical: false, stage: 'stage-2' },
  { type: 'Допуск к типу ВС', critical: true, stage: 'stage-3' },
  { type: 'Удостоверение радиооператора', critical: false, stage: null },
  { type: 'Страховой полис', critical: false, stage: null },
  { type: 'Сертификат DGR', critical: false, stage: 'stage-2' },
  { type: 'Сертификат AVSEC', critical: false, stage: null },
  { type: 'Сертификат CRM', critical: false, stage: 'stage-2' },
];

export const pilotDocuments: PilotDocument[] = [];
cadets.forEach(cadet => {
  docTypes.forEach((dt, i) => {
    const rand = Math.random();
    let status: DocumentStatus;
    let expiryDate: string;
    const issueDate = '2024-01-15';

    if (rand < 0.5) {
      status = 'valid';
      expiryDate = '2026-06-15';
    } else if (rand < 0.7) {
      status = 'expiring';
      expiryDate = '2025-05-15';
    } else if (rand < 0.85) {
      status = 'expired';
      expiryDate = '2025-02-01';
    } else {
      status = 'missing';
      expiryDate = '';
    }

    pilotDocuments.push({
      id: `doc-${cadet.id}-${i}`,
      userId: cadet.id,
      userName: cadet.fullName,
      type: dt.type,
      number: status !== 'missing' ? `${dt.type.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 90000 + 10000)}` : '',
      issueDate: status !== 'missing' ? issueDate : '',
      expiryDate,
      status,
      issuedBy: 'ФАВТ / Росавиация',
      isCritical: dt.critical,
      blocksStage: dt.stage,
      notes: status === 'expired' ? 'Требуется продление' : '',
    });
  });
});
