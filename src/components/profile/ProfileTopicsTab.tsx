import React, { useState, useMemo } from 'react';
import { users, programTopics, programModules, trainingPrograms } from '@/data/mockData';
import { UserTopicAssignment, TopicStatus, STATUS_LABELS, STATUS_COLORS, TOPIC_CATEGORY_LABELS, LESSON_TYPE_LABELS } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Pencil, Check, X, Eye, ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

const statuses: TopicStatus[] = ['not_started', 'assigned', 'in_progress', 'completed', 'failed', 'needs_review', 'deferred', 'exempted'];

interface Props {
  pilotAssignments: UserTopicAssignment[];
  canEdit: boolean;
  isCadet: boolean;
  pilot: any;
  onShowAddForm: () => void;
  onViewReport: (assignmentId: string) => void;
  updateAssignment: (a: UserTopicAssignment) => void;
}

const ProfileTopicsTab: React.FC<Props> = ({ pilotAssignments, canEdit, isCadet, pilot, onShowAddForm, onViewReport, updateAssignment }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserTopicAssignment>>({});
  const [collapsedModules, setCollapsedModules] = useState<Set<string>>(new Set());

  // Group assignments by module
  const groupedByModule = useMemo(() => {
    const groups: { module: { id: string; code: string; title: string; orderNo: number }; assignments: (UserTopicAssignment & { topic: typeof programTopics[0] })[] }[] = [];
    const moduleMap = new Map<string, typeof groups[0]>();

    for (const assign of pilotAssignments) {
      const topic = programTopics.find(t => t.id === assign.topicId);
      if (!topic) continue;
      const mod = programModules.find(m => m.id === topic.moduleId);
      const moduleKey = mod?.id || 'unknown';
      if (!moduleMap.has(moduleKey)) {
        moduleMap.set(moduleKey, {
          module: mod || { id: 'unknown', code: '—', title: 'Без модуля', orderNo: 999 },
          assignments: [],
        });
      }
      moduleMap.get(moduleKey)!.assignments.push({ ...assign, topic });
    }

    return Array.from(moduleMap.values()).sort((a, b) => a.module.orderNo - b.module.orderNo);
  }, [pilotAssignments]);

  const toggleModule = (modId: string) => {
    setCollapsedModules(prev => {
      const next = new Set(prev);
      if (next.has(modId)) next.delete(modId); else next.add(modId);
      return next;
    });
  };

  const startEdit = (a: UserTopicAssignment) => { setEditingId(a.id); setEditForm({ ...a }); };
  const saveEdit = () => {
    if (editingId && editForm) { updateAssignment(editForm as UserTopicAssignment); setEditingId(null); }
  };
  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const quickStatusChange = (a: UserTopicAssignment, newStatus: TopicStatus) => {
    updateAssignment({ ...a, status: newStatus, updatedAt: new Date().toISOString().split('T')[0], completionDate: newStatus === 'completed' ? new Date().toISOString().split('T')[0] : a.completionDate });
  };

  return (
    <div className="space-y-4">
      {/* Program info */}
      {pilot.assignedProgramId && (() => {
        const prog = trainingPrograms.find((p) => p.id === pilot.assignedProgramId);
        return prog ? (
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-center gap-3">
            <FileText className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground">Программа: <span className="text-primary">{prog.code}</span> — {prog.name}</p>
              <p className="text-xs text-muted-foreground">Тип: {prog.trainingType} · ВС: {prog.aircraftType} · Часов: {prog.totalHours}</p>
            </div>
          </div>
        ) : null;
      })()}

      {canEdit && (
        <div className="flex justify-end">
          <Button size="sm" className="rounded-lg" onClick={onShowAddForm}>
            <Plus className="w-4 h-4 mr-1" /> Добавить запись
          </Button>
        </div>
      )}

      {groupedByModule.map(({ module: mod, assignments }) => {
        const isCollapsed = collapsedModules.has(mod.id);
        const completedCount = assignments.filter(a => a.status === 'completed').length;

        return (
          <div key={mod.id} className="bg-card rounded-xl card-shadow overflow-hidden">
            {/* Module header */}
            <button
              onClick={() => toggleModule(mod.id)}
              className="w-full flex items-center gap-3 px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              <span className="text-xs font-mono text-primary font-bold">{mod.code}</span>
              <span className="text-sm font-semibold text-foreground flex-1">{mod.title}</span>
              <span className="text-xs text-muted-foreground">{completedCount}/{assignments.length} завершено</span>
              <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${assignments.length ? (completedCount / assignments.length) * 100 : 0}%` }} />
              </div>
            </button>

            {!isCollapsed && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Код</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Тема</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Категория</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Тип</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Обяз.</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Часы</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Оценка</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Инструктор</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map(assign => {
                      const instructor = users.find(u => u.id === assign.instructorId);
                      const isEditing = editingId === assign.id;

                      if (isEditing) {
                        return (
                          <tr key={assign.id} className="border-b border-border bg-primary/5">
                            <td className="px-3 py-2 text-muted-foreground font-mono text-xs">{assign.topic.code}</td>
                            <td className="px-3 py-2 text-foreground font-medium text-xs">{assign.topic.title}</td>
                            <td className="px-3 py-2 text-xs">{TOPIC_CATEGORY_LABELS[assign.topic.category]}</td>
                            <td className="px-3 py-2 text-xs">{LESSON_TYPE_LABELS[assign.topic.lessonType]}</td>
                            <td className="px-3 py-2 text-xs">{assign.topic.isRequired ? '✓' : '—'}</td>
                            <td className="px-3 py-2">
                              <Input type="number" value={editForm.actualHours ?? ''} onChange={e => setEditForm({ ...editForm, actualHours: e.target.value ? Number(e.target.value) : null })} className="h-7 text-xs w-14" />
                            </td>
                            <td className="px-3 py-2">
                              <select value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as TopicStatus })} className="h-7 px-1.5 rounded border border-input bg-card text-xs">
                                {statuses.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                              </select>
                            </td>
                            <td className="px-3 py-2"><Input type="number" min={0} max={100} value={editForm.score ?? ''} onChange={e => setEditForm({ ...editForm, score: e.target.value ? Number(e.target.value) : null })} className="h-7 text-xs w-14" /></td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">{instructor?.lastName || '—'}</td>
                            <td className="px-3 py-2">
                              <div className="flex gap-1">
                                <button onClick={saveEdit} className="text-success hover:text-success/80"><Check className="w-4 h-4" /></button>
                                <button onClick={cancelEdit} className="text-destructive hover:text-destructive/80"><X className="w-4 h-4" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={assign.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                          <td className="px-3 py-2 text-muted-foreground font-mono text-xs">{assign.topic.code}</td>
                          <td className="px-3 py-2 text-foreground font-medium text-xs max-w-[200px] truncate">{assign.topic.title}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{TOPIC_CATEGORY_LABELS[assign.topic.category]}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{LESSON_TYPE_LABELS[assign.topic.lessonType]}</td>
                          <td className="px-3 py-2 text-xs">{assign.topic.isRequired ? <span className="text-accent font-bold">✓</span> : '—'}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{assign.actualHours ?? assign.plannedHours}ч</td>
                          <td className="px-3 py-2">
                            {canEdit ? (
                              <select value={assign.status} onChange={e => quickStatusChange(assign, e.target.value as TopicStatus)}
                                className={cn("text-xs font-medium px-2 py-0.5 rounded-full border-0 cursor-pointer appearance-none", STATUS_COLORS[assign.status])}>
                                {statuses.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                              </select>
                            ) : (
                              <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", STATUS_COLORS[assign.status])}>{STATUS_LABELS[assign.status]}</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-xs text-foreground font-medium">{assign.score ?? '—'}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{instructor?.lastName || '—'}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              {canEdit && (
                                <button onClick={() => startEdit(assign)} className="text-muted-foreground hover:text-primary transition-colors">
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button onClick={() => onViewReport(assign.id)} className="text-muted-foreground hover:text-primary transition-colors" title="Просмотреть отчёт">
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      {pilotAssignments.length === 0 && (
        <div className="bg-card rounded-xl card-shadow p-8 text-center text-muted-foreground">Нет назначенных тем</div>
      )}
    </div>
  );
};

export default ProfileTopicsTab;
