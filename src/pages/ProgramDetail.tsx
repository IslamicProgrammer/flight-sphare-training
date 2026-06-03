import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { trainingPrograms, programModules, programTopics, trainingGroups, scheduledLessons } from '@/data/mockData';
import { TRAINING_TYPE_LABELS, LESSON_TYPE_LABELS, CONTROL_TYPE_LABELS, LessonType, ControlType, ProgramTopic, ProgramModule } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft, Pencil, Save, X, Plus, Trash2, GripVertical,
  CheckCircle2, Clock, AlertTriangle, Lock, ArrowRight, ChevronDown, ChevronRight as ChevronRightIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const tabs = ['Общая информация', 'Учебный план', 'Группы', 'Расписание'];

// ─── Stage / Module status types ───────────────────────────────────
type StageStatus = 'not_started' | 'in_progress' | 'completed' | 'blocked';

const STAGE_STATUS_MAP: Record<StageStatus, { label: string; cls: string; icon: React.ElementType }> = {
  not_started: { label: 'Не начат', cls: 'bg-muted text-muted-foreground', icon: Clock },
  in_progress: { label: 'В процессе', cls: 'bg-info/10 text-info', icon: Clock },
  completed: { label: 'Завершён', cls: 'bg-success/10 text-success', icon: CheckCircle2 },
  blocked: { label: 'Заблокирован', cls: 'bg-destructive/10 text-destructive', icon: Lock },
};

// ─── Main component ────────────────────────────────────────────────
const ProgramDetail: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const programId = searchParams.get('id');
  const [activeTab, setActiveTab] = useState(0);

  const program = trainingPrograms.find(p => p.id === programId);
  if (!program) return <div className="p-8 text-foreground">Программа не найдена</div>;

  const modules = programModules.filter(m => m.programId === programId);
  const topics = programTopics.filter(t => t.programId === programId);
  const groups = trainingGroups.filter(g => g.programId === programId);
  const groupIds = groups.map(g => g.id);
  const lessons = scheduledLessons.filter(l => groupIds.includes(l.groupId));

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <button onClick={() => navigate('/training')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Назад к программам
      </button>

      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{program.name}</h1>
          <p className="text-muted-foreground mt-1">{program.code} • {TRAINING_TYPE_LABELS[program.trainingType]}</p>
        </div>
      </div>

      <div className="flex gap-1 mb-5 border-b border-border">
        {tabs.map((tab, i) => (
          <button key={tab} onClick={() => setActiveTab(i)}
            className={cn("px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
              activeTab === i ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>{tab}</button>
        ))}
      </div>

      {activeTab === 0 && <GeneralInfoTab program={program} modules={modules} topics={topics} />}
      {activeTab === 1 && <CurriculumEditor modules={modules} topics={topics} programId={programId!} />}
      {activeTab === 2 && <GroupsTable groups={groups} />}
      {activeTab === 3 && <ScheduleTable lessons={lessons} />}
    </div>
  );
};

// ─── General Info Tab with Stages Roadmap ──────────────────────────
function GeneralInfoTab({ program, modules, topics }: { program: any; modules: ProgramModule[]; topics: ProgramTopic[] }) {
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState(() => ({
    code: program.code,
    name: program.name,
    description: program.description,
    trainingType: program.trainingType,
    aircraftType: program.aircraftType,
    personnelCategory: program.personnelCategory,
    isMandatory: program.isMandatory,
    totalHours: program.totalHours,
    theoryHours: program.theoryHours,
    simulatorHours: program.simulatorHours,
    practiceHours: program.practiceHours,
    startDate: program.startDate,
    endDate: program.endDate,
    version: program.version,
    approvalDate: program.approvalDate,
    status: program.status,
  }));

  // Simulated stage statuses
  const stageStatuses: StageStatus[] = modules.map((_, i) => {
    if (i === 0) return 'completed';
    if (i === 1) return 'completed';
    if (i === 2) return 'in_progress';
    if (i === 3) return 'not_started';
    return 'blocked';
  });

  const handleSave = () => {
    toast.success('Данные программы сохранены');
    setEditing(false);
  };

  const set = (key: string, val: any) => setEditData(prev => ({ ...prev, [key]: val }));

  const statusLabels: Record<string, { label: string; cls: string }> = {
    draft: { label: 'Черновик', cls: 'bg-muted text-muted-foreground' },
    active: { label: 'Активна', cls: 'bg-success/10 text-success' },
    archived: { label: 'Архив', cls: 'bg-warning/10 text-warning' },
  };

  const programStatus = statusLabels[editData.status] || statusLabels.draft;

  return (
    <div className="space-y-5">
      {/* Edit toggle */}
      <div className="flex justify-end">
        {!editing ? (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="w-3.5 h-3.5 mr-1.5" /> Редактировать
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              <X className="w-3.5 h-3.5 mr-1" /> Отменить
            </Button>
            <Button size="sm" onClick={handleSave}>
              <Save className="w-3.5 h-3.5 mr-1" /> Сохранить
            </Button>
          </div>
        )}
      </div>

      {/* Main info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-card rounded-xl card-shadow p-5 space-y-3">
          <h3 className="font-semibold text-foreground text-sm">Основные данные</h3>
          <InfoRow label="Код" value={editData.code} editing={editing} onChange={v => set('code', v)} />
          <InfoRow label="Название" value={editData.name} editing={editing} onChange={v => set('name', v)} />
          <InfoRow label="Описание" value={editData.description} editing={editing} onChange={v => set('description', v)} multiline />
          <InfoRow label="Тип подготовки" value={editData.trainingType} editing={editing} onChange={v => set('trainingType', v)}
            options={TRAINING_TYPE_LABELS} displayValue={TRAINING_TYPE_LABELS[editData.trainingType as keyof typeof TRAINING_TYPE_LABELS]} />
          <InfoRow label="Тип ВС" value={editData.aircraftType} editing={editing} onChange={v => set('aircraftType', v)} />
          <InfoRow label="Категория" value={editData.personnelCategory} editing={editing} onChange={v => set('personnelCategory', v)} />
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Статус</span>
            {editing ? (
              <select value={editData.status} onChange={e => set('status', e.target.value)}
                className="h-7 px-2 rounded border border-input bg-card text-xs text-foreground">
                <option value="draft">Черновик</option>
                <option value="active">Активна</option>
                <option value="archived">Архив</option>
              </select>
            ) : (
              <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", programStatus.cls)}>{programStatus.label}</span>
            )}
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Обязательная</span>
            {editing ? (
              <input type="checkbox" checked={editData.isMandatory} onChange={e => set('isMandatory', e.target.checked)}
                className="w-4 h-4 rounded accent-primary" />
            ) : (
              <span className="text-foreground">{editData.isMandatory ? 'Да' : 'Нет'}</span>
            )}
          </div>
        </div>

        <div className="bg-card rounded-xl card-shadow p-5 space-y-3">
          <h3 className="font-semibold text-foreground text-sm">Часы и сроки</h3>
          <InfoRow label="Всего часов" value={String(editData.totalHours)} editing={editing} onChange={v => set('totalHours', +v)} type="number" suffix="ч" />
          <InfoRow label="Теория" value={String(editData.theoryHours)} editing={editing} onChange={v => set('theoryHours', +v)} type="number" suffix="ч" />
          <InfoRow label="Тренажер" value={String(editData.simulatorHours)} editing={editing} onChange={v => set('simulatorHours', +v)} type="number" suffix="ч" />
          <InfoRow label="Практика" value={String(editData.practiceHours)} editing={editing} onChange={v => set('practiceHours', +v)} type="number" suffix="ч" />
          <InfoRow label="Начало" value={editData.startDate} editing={editing} onChange={v => set('startDate', v)} type="date" />
          <InfoRow label="Окончание" value={editData.endDate} editing={editing} onChange={v => set('endDate', v)} type="date" />
          <InfoRow label="Версия" value={editData.version} editing={editing} onChange={v => set('version', v)} />
          <InfoRow label="Дата утверждения" value={editData.approvalDate} editing={editing} onChange={v => set('approvalDate', v)} type="date" />
        </div>
      </div>

      {/* Stages Roadmap */}
      <div className="bg-card rounded-xl card-shadow p-5">
        <h3 className="font-semibold text-foreground text-sm mb-4">Этапы обучения</h3>
        <div className="relative">
          {modules.map((mod, i) => {
            const st = stageStatuses[i];
            const info = STAGE_STATUS_MAP[st];
            const Icon = info.icon;
            const modTopics = topics.filter(t => t.moduleId === mod.id);
            const isLast = i === modules.length - 1;
            const prerequisite = i > 0 ? modules[i - 1] : null;

            return (
              <div key={mod.id} className="flex gap-4 mb-0">
                {/* Timeline */}
                <div className="flex flex-col items-center shrink-0">
                  <div className={cn(
                    "w-9 h-9 rounded-full flex items-center justify-center border-2 transition-colors z-10",
                    st === 'completed' ? "border-success bg-success/10" :
                    st === 'in_progress' ? "border-info bg-info/10" :
                    st === 'blocked' ? "border-destructive bg-destructive/10" :
                    "border-border bg-muted"
                  )}>
                    <Icon className={cn("w-4 h-4",
                      st === 'completed' ? "text-success" :
                      st === 'in_progress' ? "text-info" :
                      st === 'blocked' ? "text-destructive" :
                      "text-muted-foreground"
                    )} />
                  </div>
                  {!isLast && (
                    <div className={cn("w-0.5 flex-1 min-h-[40px]",
                      stageStatuses[i + 1] === 'completed' || st === 'completed' ? "bg-success/40" :
                      st === 'in_progress' ? "bg-info/40" :
                      "bg-border"
                    )} />
                  )}
                </div>

                {/* Content */}
                <div className={cn("flex-1 pb-6", isLast && "pb-0")}>
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">{mod.code}</span>
                        <h4 className="text-sm font-semibold text-foreground">{mod.title}</h4>
                      </div>
                      {prerequisite && (
                        <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Требуется: {prerequisite.title}
                        </p>
                      )}
                    </div>
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full shrink-0", info.cls)}>
                      {info.label}
                    </span>
                  </div>

                  {/* Module metrics */}
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span>{mod.totalHours} часов</span>
                    <span>·</span>
                    <span>{modTopics.length} тем</span>
                    <span>·</span>
                    <span>{modTopics.filter(t => t.isRequired).length} обязательных</span>
                  </div>

                  {/* Topic pills */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {modTopics.slice(0, 5).map(t => (
                      <span key={t.id} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        {t.code}
                      </span>
                    ))}
                    {modTopics.length > 5 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        +{modTopics.length - 5}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── InfoRow helper ────────────────────────────────────────────────
function InfoRow({ label, value, editing, onChange, type = 'text', suffix, multiline, options, displayValue }: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  type?: string;
  suffix?: string;
  multiline?: boolean;
  options?: Record<string, string>;
  displayValue?: string;
}) {
  if (!editing) {
    return (
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground">{displayValue || value}{suffix ? suffix : ''}</span>
      </div>
    );
  }

  if (options) {
    return (
      <div className="flex justify-between items-center text-sm">
        <span className="text-muted-foreground">{label}</span>
        <select value={value} onChange={e => onChange(e.target.value)}
          className="h-7 px-2 rounded border border-input bg-card text-xs text-foreground max-w-[200px]">
          {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
    );
  }

  if (multiline) {
    return (
      <div className="space-y-1">
        <span className="text-sm text-muted-foreground">{label}</span>
        <textarea value={value} onChange={e => onChange(e.target.value)} rows={2}
          className="w-full rounded border border-input bg-card px-2 py-1 text-xs text-foreground" />
      </div>
    );
  }

  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1">
        <Input type={type} value={value} onChange={e => onChange(e.target.value)}
          className="h-7 text-xs max-w-[180px]" />
        {suffix && <span className="text-xs text-muted-foreground">{suffix}</span>}
      </div>
    </div>
  );
}

// ─── Curriculum Editor with edit mode ──────────────────────────────
interface EditableTopic {
  id: string;
  code: string;
  title: string;
  lessonType: LessonType;
  plannedHours: number;
  controlType: ControlType;
  isRequired: boolean;
  passScore: number;
  prerequisiteTopicId: string | null;
}

interface EditableModule {
  id: string;
  code: string;
  title: string;
  totalHours: number;
  topics: EditableTopic[];
  prerequisiteModuleId: string | null;
  status: StageStatus;
}

function CurriculumEditor({ modules, topics, programId }: { modules: ProgramModule[]; topics: ProgramTopic[]; programId: string }) {
  const [editing, setEditing] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(() => new Set(modules.map(m => m.id)));

  const stageStatuses: StageStatus[] = modules.map((_, i) => {
    if (i < 2) return 'completed';
    if (i === 2) return 'in_progress';
    if (i === 3) return 'not_started';
    return 'blocked';
  });

  const [editableModules, setEditableModules] = useState<EditableModule[]>(() =>
    modules.map((mod, i) => ({
      id: mod.id,
      code: mod.code,
      title: mod.title,
      totalHours: mod.totalHours,
      prerequisiteModuleId: i > 0 ? modules[i - 1].id : null,
      status: stageStatuses[i],
      topics: topics.filter(t => t.moduleId === mod.id).map(t => ({
        id: t.id,
        code: t.code,
        title: t.title,
        lessonType: t.lessonType,
        plannedHours: t.plannedHours,
        controlType: t.controlType,
        isRequired: t.isRequired,
        passScore: t.passScore,
        prerequisiteTopicId: null,
      })),
    }))
  );
  const [hasChanges, setHasChanges] = useState(false);

  const toggleModule = (id: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const updateModule = (modId: string, field: keyof EditableModule, value: any) => {
    setEditableModules(prev => prev.map(m => m.id === modId ? { ...m, [field]: value } : m));
    setHasChanges(true);
  };

  const updateTopic = (modId: string, topicId: string, field: keyof EditableTopic, value: any) => {
    setEditableModules(prev => prev.map(m => m.id === modId ? {
      ...m,
      topics: m.topics.map(t => t.id === topicId ? { ...t, [field]: value } : t),
    } : m));
    setHasChanges(true);
  };

  const addTopic = (modId: string) => {
    const mod = editableModules.find(m => m.id === modId);
    const newTopic: EditableTopic = {
      id: `new-topic-${Date.now()}`,
      code: `NEW-${(mod?.topics.length || 0) + 1}`,
      title: 'Новая тема',
      lessonType: 'theory',
      plannedHours: 2,
      controlType: 'none',
      isRequired: false,
      passScore: 70,
      prerequisiteTopicId: null,
    };
    setEditableModules(prev => prev.map(m => m.id === modId ? { ...m, topics: [...m.topics, newTopic] } : m));
    setHasChanges(true);
  };

  const removeTopic = (modId: string, topicId: string) => {
    setEditableModules(prev => prev.map(m => m.id === modId ? {
      ...m, topics: m.topics.filter(t => t.id !== topicId),
    } : m));
    setHasChanges(true);
  };

  const addModule = () => {
    const last = editableModules[editableModules.length - 1];
    const newMod: EditableModule = {
      id: `new-mod-${Date.now()}`,
      code: `M${editableModules.length + 1}`,
      title: 'Новый модуль',
      totalHours: 0,
      topics: [],
      prerequisiteModuleId: last?.id || null,
      status: 'not_started',
    };
    setEditableModules(prev => [...prev, newMod]);
    setExpandedModules(prev => new Set(prev).add(newMod.id));
    setHasChanges(true);
  };

  const removeModule = (modId: string) => {
    setEditableModules(prev => prev.filter(m => m.id !== modId));
    setHasChanges(true);
  };

  // Drag-and-drop for modules
  const moveModule = (fromIndex: number, direction: 'up' | 'down') => {
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= editableModules.length) return;
    setEditableModules(prev => {
      const next = [...prev];
      [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
      return next;
    });
    setHasChanges(true);
  };

  const moveTopic = (modId: string, fromIndex: number, direction: 'up' | 'down') => {
    setEditableModules(prev => prev.map(m => {
      if (m.id !== modId) return m;
      const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
      if (toIndex < 0 || toIndex >= m.topics.length) return m;
      const next = [...m.topics];
      [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
      return { ...m, topics: next };
    }));
    setHasChanges(true);
  };

  const handleSave = () => {
    toast.success('Учебный план сохранён');
    setHasChanges(false);
    setEditing(false);
  };

  const handleCancel = () => {
    setEditableModules(
      modules.map((mod, i) => ({
        id: mod.id,
        code: mod.code,
        title: mod.title,
        totalHours: mod.totalHours,
        prerequisiteModuleId: i > 0 ? modules[i - 1].id : null,
        status: stageStatuses[i],
        topics: topics.filter(t => t.moduleId === mod.id).map(t => ({
          id: t.id, code: t.code, title: t.title, lessonType: t.lessonType,
          plannedHours: t.plannedHours, controlType: t.controlType, isRequired: t.isRequired,
          passScore: t.passScore, prerequisiteTopicId: null,
        })),
      }))
    );
    setHasChanges(false);
    setEditing(false);
  };

  const totalTopics = editableModules.reduce((s, m) => s + m.topics.length, 0);
  const totalHours = editableModules.reduce((s, m) => s + m.topics.reduce((ts, t) => ts + t.plannedHours, 0), 0);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{editableModules.length} модулей</span>
          <span>·</span>
          <span>{totalTopics} тем</span>
          <span>·</span>
          <span>{totalHours} часов</span>
        </div>
        <div className="flex items-center gap-2">
          {!editing ? (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil className="w-3.5 h-3.5 mr-1.5" /> Редактировать
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={addModule}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Модуль
              </Button>
              <Button variant="ghost" size="sm" onClick={handleCancel}>
                <X className="w-3.5 h-3.5 mr-1" /> Отменить
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Save className="w-3.5 h-3.5 mr-1" /> Сохранить
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Modules */}
      {editableModules.map((mod, modIndex) => {
        const expanded = expandedModules.has(mod.id);
        const stInfo = STAGE_STATUS_MAP[mod.status];
        const StIcon = stInfo.icon;
        const prereqMod = mod.prerequisiteModuleId ? editableModules.find(m => m.id === mod.prerequisiteModuleId) : null;

        return (
          <div key={mod.id} className="bg-card rounded-xl card-shadow overflow-hidden">
            {/* Module header */}
            <div
              className="px-4 py-3 bg-muted/20 border-b border-border flex items-center gap-3 cursor-pointer select-none"
              onClick={() => toggleModule(mod.id)}
            >
              {editing && (
                <div className="flex flex-col gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                  <button onClick={() => moveModule(modIndex, 'up')} disabled={modIndex === 0}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                    <ChevronRightIcon className="w-3 h-3 -rotate-90" />
                  </button>
                  <button onClick={() => moveModule(modIndex, 'down')} disabled={modIndex === editableModules.length - 1}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              )}

              {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRightIcon className="w-4 h-4 text-muted-foreground shrink-0" />}

              <div className={cn("w-7 h-7 rounded-full flex items-center justify-center shrink-0",
                mod.status === 'completed' ? "bg-success/10" : mod.status === 'in_progress' ? "bg-info/10" : mod.status === 'blocked' ? "bg-destructive/10" : "bg-muted"
              )}>
                <StIcon className={cn("w-3.5 h-3.5",
                  mod.status === 'completed' ? "text-success" : mod.status === 'in_progress' ? "text-info" : mod.status === 'blocked' ? "text-destructive" : "text-muted-foreground"
                )} />
              </div>

              {editing ? (
                <div className="flex items-center gap-2 flex-1" onClick={e => e.stopPropagation()}>
                  <Input value={mod.code} onChange={e => updateModule(mod.id, 'code', e.target.value)} className="w-16 h-7 text-xs font-mono" />
                  <Input value={mod.title} onChange={e => updateModule(mod.id, 'title', e.target.value)} className="h-7 text-sm font-semibold flex-1" />
                  <Input type="number" value={mod.totalHours} onChange={e => updateModule(mod.id, 'totalHours', +e.target.value)} className="w-14 h-7 text-xs" />
                  <span className="text-xs text-muted-foreground">ч</span>
                </div>
              ) : (
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground">{mod.code}</span>
                    <span className="text-sm font-semibold text-foreground">{mod.title}</span>
                    <span className="text-xs text-muted-foreground">({mod.totalHours}ч)</span>
                  </div>
                  {prereqMod && (
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Lock className="w-2.5 h-2.5" /> Требуется: {prereqMod.title}
                    </p>
                  )}
                </div>
              )}

              <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full shrink-0", stInfo.cls)}>
                {stInfo.label}
              </span>

              {editing && (
                <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                  <select value={mod.prerequisiteModuleId || ''} onChange={e => updateModule(mod.id, 'prerequisiteModuleId', e.target.value || null)}
                    className="h-7 px-1.5 rounded border border-input bg-card text-[10px] text-foreground max-w-[120px]" title="Prerequisite">
                    <option value="">Без prerequisite</option>
                    {editableModules.filter(m => m.id !== mod.id).map(m => (
                      <option key={m.id} value={m.id}>{m.code} {m.title}</option>
                    ))}
                  </select>
                  <button onClick={() => removeModule(mod.id)} className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Topics */}
            {expanded && (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/10">
                        {editing && <th className="w-8"></th>}
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Код</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Тема</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Тип</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Часы</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Контроль</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Проходной</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Обяз.</th>
                        {editing && <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Prerequisite</th>}
                        {editing && <th className="w-8"></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {mod.topics.map((t, tIdx) => (
                        <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/10 transition-colors">
                          {editing && (
                            <td className="px-1 py-1.5">
                              <div className="flex flex-col gap-0.5 items-center">
                                <button onClick={() => moveTopic(mod.id, tIdx, 'up')} disabled={tIdx === 0}
                                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                                  <ChevronRightIcon className="w-3 h-3 -rotate-90" />
                                </button>
                                <button onClick={() => moveTopic(mod.id, tIdx, 'down')} disabled={tIdx === mod.topics.length - 1}
                                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          )}
                          <td className="px-3 py-1.5">
                            {editing ? (
                              <Input value={t.code} onChange={e => updateTopic(mod.id, t.id, 'code', e.target.value)} className="h-7 text-xs font-mono w-24" />
                            ) : (
                              <span className="font-mono text-xs text-muted-foreground">{t.code}</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5">
                            {editing ? (
                              <Input value={t.title} onChange={e => updateTopic(mod.id, t.id, 'title', e.target.value)} className="h-7 text-xs min-w-[160px]" />
                            ) : (
                              <span className="text-foreground text-sm">{t.title}</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5">
                            {editing ? (
                              <select value={t.lessonType} onChange={e => updateTopic(mod.id, t.id, 'lessonType', e.target.value)}
                                className="h-7 px-1.5 rounded border border-input bg-card text-xs text-foreground">
                                {Object.entries(LESSON_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                              </select>
                            ) : (
                              <span className="text-xs text-muted-foreground">{LESSON_TYPE_LABELS[t.lessonType]}</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5">
                            {editing ? (
                              <Input type="number" value={t.plannedHours} onChange={e => updateTopic(mod.id, t.id, 'plannedHours', +e.target.value)} className="h-7 text-xs w-14" min={0} />
                            ) : (
                              <span className="text-xs text-muted-foreground">{t.plannedHours}ч</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5">
                            {editing ? (
                              <select value={t.controlType} onChange={e => updateTopic(mod.id, t.id, 'controlType', e.target.value)}
                                className="h-7 px-1.5 rounded border border-input bg-card text-xs text-foreground">
                                {Object.entries(CONTROL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                              </select>
                            ) : (
                              <span className="text-xs text-muted-foreground">{CONTROL_TYPE_LABELS[t.controlType]}</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5">
                            {editing ? (
                              <Input type="number" value={t.passScore} onChange={e => updateTopic(mod.id, t.id, 'passScore', +e.target.value)} className="h-7 text-xs w-14" min={0} max={100} />
                            ) : (
                              <span className="text-xs text-muted-foreground">{t.passScore}%</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5 text-center">
                            {editing ? (
                              <input type="checkbox" checked={t.isRequired} onChange={e => updateTopic(mod.id, t.id, 'isRequired', e.target.checked)} className="w-4 h-4 rounded accent-primary" />
                            ) : (
                              t.isRequired ? <CheckCircle2 className="w-4 h-4 text-success mx-auto" /> : <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                          {editing && (
                            <td className="px-3 py-1.5">
                              <select value={t.prerequisiteTopicId || ''} onChange={e => updateTopic(mod.id, t.id, 'prerequisiteTopicId', e.target.value || null)}
                                className="h-7 px-1 rounded border border-input bg-card text-[10px] text-foreground max-w-[110px]">
                                <option value="">—</option>
                                {mod.topics.filter(ot => ot.id !== t.id).map(ot => (
                                  <option key={ot.id} value={ot.id}>{ot.code}</option>
                                ))}
                              </select>
                            </td>
                          )}
                          {editing && (
                            <td className="px-1 py-1.5 text-center">
                              <button onClick={() => removeTopic(mod.id, t.id)} className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                      {mod.topics.length === 0 && (
                        <tr><td colSpan={editing ? 10 : 8} className="px-4 py-4 text-center text-muted-foreground text-xs">Нет тем в модуле</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {editing && (
                  <div className="px-4 py-2 border-t border-border">
                    <button onClick={() => addTopic(mod.id)}
                      className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-colors">
                      <Plus className="w-3.5 h-3.5" /> Добавить тему
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Groups Table ──────────────────────────────────────────────────
function GroupsTable({ groups }: { groups: any[] }) {
  return (
    <div className="bg-card rounded-xl card-shadow overflow-hidden">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-border bg-muted/30">
          <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Группа</th>
          <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Тип ВС</th>
          <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Начало</th>
          <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Окончание</th>
          <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Слушателей</th>
          <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Статус</th>
        </tr></thead>
        <tbody>
          {groups.map(g => (
            <tr key={g.id} className="border-b border-border last:border-0 hover:bg-muted/20">
              <td className="px-4 py-3 text-foreground font-medium">{g.name}</td>
              <td className="px-4 py-3 text-foreground">{g.aircraftType}</td>
              <td className="px-4 py-3 text-muted-foreground">{g.startDate}</td>
              <td className="px-4 py-3 text-muted-foreground">{g.endDate}</td>
              <td className="px-4 py-3 text-muted-foreground">{g.studentsCount}</td>
              <td className="px-4 py-3"><span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                g.status === 'active' ? 'bg-success/10 text-success' : 'bg-info/10 text-info'
              )}>{g.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Schedule Section with calendar + edit ─────────────────────────
function ScheduleTable({ lessons }: { lessons: any[] }) {
  const [view, setView] = useState<'list' | 'week' | 'month'>('list');
  const [editing, setEditing] = useState(false);
  const [editLessons, setEditLessons] = useState(lessons);
  const [currentDate, setCurrentDate] = useState(() => {
    const sorted = [...lessons].sort((a, b) => a.lessonDate.localeCompare(b.lessonDate));
    return sorted.length > 0 ? new Date(sorted[0].lessonDate) : new Date('2025-04-14');
  });

  const sorted = [...editLessons].sort((a: any, b: any) => a.lessonDate.localeCompare(b.lessonDate));

  const statusMap: Record<string, { label: string; cls: string }> = {
    planned: { label: 'Запланировано', cls: 'bg-muted text-muted-foreground' },
    confirmed: { label: 'Подтверждено', cls: 'bg-info/10 text-info' },
    completed: { label: 'Завершено', cls: 'bg-success/10 text-success' },
    cancelled: { label: 'Отменено', cls: 'bg-destructive/10 text-destructive' },
    rescheduled: { label: 'Перенесено', cls: 'bg-warning/10 text-warning' },
  };

  const updateLesson = (id: string, field: string, value: any) => {
    setEditLessons(prev => prev.map((l: any) => l.id === id ? { ...l, [field]: value } : l));
  };

  const handleSave = () => {
    toast.success('Расписание сохранено');
    setEditing(false);
  };

  // Week helpers
  const weekStart = new Date(currentDate);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  // Month helpers
  const monthDays = (() => {
    const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const start = new Date(first);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  })();

  const dateStr = (d: Date) => d.toISOString().split('T')[0];
  const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

  const goNav = (dir: number) => {
    const d = new Date(currentDate);
    if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    setCurrentDate(d);
  };

  const getLessons = (ds: string) => sorted.filter((l: any) => l.lessonDate === ds);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(view === 'week' || view === 'month') && (
            <>
              <Button variant="outline" size="sm" onClick={() => goNav(-1)}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-semibold text-foreground min-w-[180px] text-center">
                {view === 'week'
                  ? `${weekDays[0].getDate()} — ${weekDays[6].getDate()} ${monthNames[weekDays[6].getMonth()]}`
                  : `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`
                }
              </span>
              <Button variant="outline" size="sm" onClick={() => goNav(1)}>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!editing ? (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil className="w-3.5 h-3.5 mr-1.5" /> Редактировать
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => { setEditLessons(lessons); setEditing(false); }}>
                <X className="w-3.5 h-3.5 mr-1" /> Отменить
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Save className="w-3.5 h-3.5 mr-1" /> Сохранить
              </Button>
            </>
          )}
          <div className="flex gap-0.5 bg-muted rounded-lg p-0.5">
            {(['list', 'week', 'month'] as const).map(mode => (
              <button key={mode} onClick={() => setView(mode)}
                className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                  view === mode ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}>
                {mode === 'list' ? 'Список' : mode === 'week' ? 'Неделя' : 'Месяц'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List view */}
      {view === 'list' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Дата</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Время</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Группа</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Тема</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Место</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Статус</th>
              </tr></thead>
              <tbody>
                {sorted.map((l: any) => {
                  const topic = programTopics.find(t => t.id === l.topicId);
                  const group = trainingGroups.find(g => g.id === l.groupId);
                  const st = statusMap[l.status] || statusMap.planned;
                  return (
                    <tr key={l.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-2.5">
                        {editing ? (
                          <Input type="date" value={l.lessonDate} onChange={e => updateLesson(l.id, 'lessonDate', e.target.value)} className="h-7 text-xs w-36" />
                        ) : (
                          <span className="text-foreground font-medium">{l.lessonDate}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {editing ? (
                          <div className="flex items-center gap-1">
                            <Input type="time" value={l.startTime} onChange={e => updateLesson(l.id, 'startTime', e.target.value)} className="h-7 text-xs w-24" />
                            <span className="text-muted-foreground">–</span>
                            <Input type="time" value={l.endTime} onChange={e => updateLesson(l.id, 'endTime', e.target.value)} className="h-7 text-xs w-24" />
                          </div>
                        ) : (
                          <span className="text-muted-foreground">{l.startTime}–{l.endTime}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{group?.name || '—'}</td>
                      <td className="px-4 py-2.5 text-foreground">{topic?.title || '—'}</td>
                      <td className="px-4 py-2.5">
                        {editing ? (
                          <Input value={l.location} onChange={e => updateLesson(l.id, 'location', e.target.value)} className="h-7 text-xs w-32" />
                        ) : (
                          <span className="text-muted-foreground">{l.location}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {editing ? (
                          <select value={l.status} onChange={e => updateLesson(l.id, 'status', e.target.value)}
                            className="h-7 px-2 rounded border border-input bg-card text-xs text-foreground">
                            {Object.entries(statusMap).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                          </select>
                        ) : (
                          <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", st.cls)}>{st.label}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Week view */}
      {view === 'week' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border">
            {weekDays.map((d, i) => {
              const isToday = dateStr(d) === dateStr(new Date());
              return (
                <div key={i} className={cn("px-2 py-2.5 text-center border-r border-border last:border-r-0",
                  isToday ? "bg-primary/5" : "bg-muted/30"
                )}>
                  <p className="text-[10px] font-medium text-muted-foreground">{dayNames[i]}</p>
                  <p className={cn("text-sm font-bold", isToday ? "text-primary" : "text-foreground")}>{d.getDate()}</p>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-7 min-h-[250px]">
            {weekDays.map((d, i) => {
              const ds = dateStr(d);
              const dayLessons = getLessons(ds);
              return (
                <div key={i} className={cn("border-r border-border last:border-r-0 p-1.5",
                  dateStr(d) === dateStr(new Date()) && "bg-primary/5"
                )}>
                  {dayLessons.map((l: any) => {
                    const topic = programTopics.find(t => t.id === l.topicId);
                    const st = statusMap[l.status] || statusMap.planned;
                    return (
                      <div key={l.id} className={cn("text-[10px] px-1.5 py-1 rounded mb-1", st.cls)}>
                        <p className="font-medium truncate">{l.startTime}–{l.endTime}</p>
                        <p className="truncate opacity-75">{topic?.title}</p>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Month view */}
      {view === 'month' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border">
            {dayNames.map(d => (
              <div key={d} className="px-2 py-2 text-xs font-semibold text-muted-foreground text-center bg-muted/30">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays.map((d, idx) => {
              const ds = dateStr(d);
              const dayLessons = getLessons(ds);
              const isCurrentMonth = d.getMonth() === currentDate.getMonth();
              const isToday = ds === dateStr(new Date());
              return (
                <div key={idx} className={cn("min-h-[70px] border-b border-r border-border p-1",
                  isToday && "bg-primary/5", !isCurrentMonth && "opacity-40"
                )}>
                  <div className={cn("text-xs font-medium mb-0.5", isToday ? "text-primary" : "text-muted-foreground")}>
                    {d.getDate()}
                  </div>
                  {dayLessons.slice(0, 2).map((l: any) => {
                    const st = statusMap[l.status] || statusMap.planned;
                    return (
                      <div key={l.id} className={cn("text-[9px] px-1 py-0.5 rounded mb-0.5 truncate", st.cls)}>
                        {l.startTime} {programTopics.find(t => t.id === l.topicId)?.code}
                      </div>
                    );
                  })}
                  {dayLessons.length > 2 && (
                    <div className="text-[9px] text-muted-foreground px-1">+{dayLessons.length - 2}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProgramDetail;
