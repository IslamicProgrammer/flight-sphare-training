import { users, programTopics, programModules } from '@/data/mockData';

export type CompetencyStatus = 'not_started' | 'in_progress' | 'on_review' | 'confirmed' | 'expired';

export const COMP_STATUS_LABELS: Record<CompetencyStatus, string> = {
  not_started: 'Не начато',
  in_progress: 'В процессе',
  on_review: 'На проверке',
  confirmed: 'Подтверждено',
  expired: 'Просрочено',
};

export const COMP_STATUS_COLORS: Record<CompetencyStatus, string> = {
  not_started: 'bg-muted text-muted-foreground',
  in_progress: 'bg-info/10 text-info',
  on_review: 'bg-warning/10 text-warning',
  confirmed: 'bg-success/10 text-success',
  expired: 'bg-destructive/10 text-destructive',
};

export const COMP_STATUS_DOT: Record<CompetencyStatus, string> = {
  not_started: 'bg-muted-foreground',
  in_progress: 'bg-info',
  on_review: 'bg-warning',
  confirmed: 'bg-success',
  expired: 'bg-destructive',
};

export interface CompetencyDefinition {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  requiredLevel: number; // 1-5
  stageId: string;
}

export interface CadetCompetency {
  id: string;
  userId: string;
  competencyId: string;
  status: CompetencyStatus;
  currentLevel: number;
  expectedLevel: number;
  confirmedDate: string | null;
  expiryDate: string | null;
  instructorId: string | null;
  instructorComment: string;
  evidence: string[];
  history: CompetencyHistoryEntry[];
}

export interface CompetencyHistoryEntry {
  date: string;
  action: string;
  by: string;
  details: string;
}

// Competency definitions
export const competencyDefinitions: CompetencyDefinition[] = [
  { id: 'comp-1', code: 'C-001', name: 'Авиационное законодательство', category: 'Теория', description: 'Знание воздушного кодекса и нормативных актов', requiredLevel: 4, stageId: 'stage-1' },
  { id: 'comp-2', code: 'C-002', name: 'Метеорология', category: 'Теория', description: 'Понимание метеорологических явлений', requiredLevel: 4, stageId: 'stage-1' },
  { id: 'comp-3', code: 'C-003', name: 'Навигация и FMS', category: 'Теория', description: 'Навигационные системы и FMS', requiredLevel: 5, stageId: 'stage-1' },
  { id: 'comp-4', code: 'C-004', name: 'Системы ВС', category: 'Техника', description: 'Знание систем воздушного судна', requiredLevel: 5, stageId: 'stage-2' },
  { id: 'comp-5', code: 'C-005', name: 'SOP', category: 'Процедуры', description: 'Стандартные рабочие процедуры', requiredLevel: 5, stageId: 'stage-2' },
  { id: 'comp-6', code: 'C-006', name: 'CRM', category: 'CRM', description: 'Управление ресурсами экипажа', requiredLevel: 4, stageId: 'stage-2' },
  { id: 'comp-7', code: 'C-007', name: 'Аварийные процедуры', category: 'Безопасность', description: 'Действия в нештатных ситуациях', requiredLevel: 5, stageId: 'stage-3' },
  { id: 'comp-8', code: 'C-008', name: 'Тренажерная подготовка', category: 'Практика', description: 'Навыки пилотирования на тренажере', requiredLevel: 5, stageId: 'stage-3' },
  { id: 'comp-9', code: 'C-009', name: 'Линейная подготовка', category: 'Практика', description: 'Линейные полёты под наблюдением', requiredLevel: 4, stageId: 'stage-4' },
  { id: 'comp-10', code: 'C-010', name: 'Радиообмен ICAO', category: 'Коммуникации', description: 'Фразеология ICAO', requiredLevel: 4, stageId: 'stage-1' },
  { id: 'comp-11', code: 'C-011', name: 'Безопасность полётов (SMS)', category: 'Безопасность', description: 'Система управления безопасностью', requiredLevel: 3, stageId: 'stage-2' },
  { id: 'comp-12', code: 'C-012', name: 'Human Factors', category: 'CRM', description: 'Человеческий фактор и утомление', requiredLevel: 4, stageId: 'stage-1' },
];

export const trainingStages = [
  { id: 'stage-1', name: 'Этап 1: Теоретическая подготовка', order: 1 },
  { id: 'stage-2', name: 'Этап 2: Процедуры и CRM', order: 2 },
  { id: 'stage-3', name: 'Этап 3: Тренажерная подготовка', order: 3 },
  { id: 'stage-4', name: 'Этап 4: Линейная подготовка', order: 4 },
];

const instructorIds = ['3', '4', '5'];

// Generate mock cadet competency records
function generateCadetCompetencies(): CadetCompetency[] {
  const cadets = users.filter(u => u.role === 'cadet');
  const result: CadetCompetency[] = [];

  cadets.forEach(cadet => {
    competencyDefinitions.forEach(comp => {
      const rand = Math.random();
      let status: CompetencyStatus;
      let currentLevel: number;
      let confirmedDate: string | null = null;
      let expiryDate: string | null = null;
      let instructorId: string | null = null;
      let instructorComment = '';
      const evidence: string[] = [];
      const history: CompetencyHistoryEntry[] = [];

      if (rand < 0.25) {
        status = 'confirmed';
        currentLevel = comp.requiredLevel;
        confirmedDate = '2025-03-15';
        expiryDate = '2026-03-15';
        instructorId = instructorIds[Math.floor(Math.random() * 3)];
        instructorComment = 'Курсант показал уверенные знания';
        evidence.push('Протокол экзамена №' + Math.floor(Math.random() * 1000));
        evidence.push('Запись тренажерной сессии');
        history.push({ date: '2025-03-15', action: 'Подтверждено', by: 'Козлова И.А.', details: 'Экзамен сдан на 92%' });
        history.push({ date: '2025-02-20', action: 'На проверке', by: 'Система', details: 'Отправлено на проверку инструктору' });
        history.push({ date: '2025-01-15', action: 'Назначено', by: 'Иванова М.Д.', details: 'Включено в программу' });
      } else if (rand < 0.45) {
        status = 'in_progress';
        currentLevel = Math.max(1, comp.requiredLevel - Math.floor(Math.random() * 3));
        instructorId = instructorIds[Math.floor(Math.random() * 3)];
        instructorComment = 'Требуется дополнительная практика';
        history.push({ date: '2025-02-10', action: 'В процессе', by: 'Система', details: 'Начато обучение' });
        history.push({ date: '2025-01-15', action: 'Назначено', by: 'Иванова М.Д.', details: 'Включено в программу' });
      } else if (rand < 0.6) {
        status = 'on_review';
        currentLevel = comp.requiredLevel - 1;
        instructorId = instructorIds[Math.floor(Math.random() * 3)];
        instructorComment = '';
        evidence.push('Результат теста: 78%');
        history.push({ date: '2025-03-20', action: 'На проверке', by: 'Система', details: 'Ожидает подтверждения инструктора' });
        history.push({ date: '2025-02-01', action: 'В процессе', by: 'Система', details: 'Начато обучение' });
      } else if (rand < 0.75) {
        status = 'expired';
        currentLevel = comp.requiredLevel;
        confirmedDate = '2024-01-15';
        expiryDate = '2025-01-15';
        instructorId = instructorIds[Math.floor(Math.random() * 3)];
        instructorComment = 'Требуется пересдача';
        history.push({ date: '2025-01-16', action: 'Просрочено', by: 'Система', details: 'Срок действия истёк' });
        history.push({ date: '2024-01-15', action: 'Подтверждено', by: 'Федорова Е.В.', details: 'Первичное подтверждение' });
      } else {
        status = 'not_started';
        currentLevel = 0;
        history.push({ date: '2025-01-15', action: 'Назначено', by: 'Иванова М.Д.', details: 'Включено в программу' });
      }

      result.push({
        id: `cc-${cadet.id}-${comp.id}`,
        userId: cadet.id,
        competencyId: comp.id,
        status,
        currentLevel,
        expectedLevel: comp.requiredLevel,
        confirmedDate,
        expiryDate,
        instructorId,
        instructorComment,
        evidence,
        history,
      });
    });
  });

  return result;
}

export const cadetCompetencies = generateCadetCompetencies();

// Readiness analysis
export interface ReadinessResult {
  stageId: string;
  stageName: string;
  ready: boolean;
  totalCompetencies: number;
  confirmedCount: number;
  blockingCompetencies: { name: string; status: CompetencyStatus; gap: number }[];
  needsConfirmation: { name: string; status: CompetencyStatus }[];
  percent: number;
}

export function getReadinessForUser(userId: string): ReadinessResult[] {
  const userComps = cadetCompetencies.filter(c => c.userId === userId);

  return trainingStages.map(stage => {
    const stageCompDefs = competencyDefinitions.filter(d => d.stageId === stage.id);
    const stageComps = stageCompDefs.map(def => {
      const cc = userComps.find(c => c.competencyId === def.id);
      return { def, cc };
    });

    const totalCompetencies = stageComps.length;
    const confirmedCount = stageComps.filter(s => s.cc?.status === 'confirmed').length;
    const blockingCompetencies = stageComps
      .filter(s => s.cc && s.cc.status !== 'confirmed' && s.cc.status !== 'on_review')
      .map(s => ({
        name: s.def.name,
        status: s.cc!.status,
        gap: s.def.requiredLevel - (s.cc?.currentLevel || 0),
      }));
    const needsConfirmation = stageComps
      .filter(s => s.cc?.status === 'on_review' || s.cc?.status === 'expired')
      .map(s => ({ name: s.def.name, status: s.cc!.status }));

    return {
      stageId: stage.id,
      stageName: stage.name,
      ready: confirmedCount === totalCompetencies,
      totalCompetencies,
      confirmedCount,
      blockingCompetencies,
      needsConfirmation,
      percent: totalCompetencies ? Math.round((confirmedCount / totalCompetencies) * 100) : 0,
    };
  });
}
