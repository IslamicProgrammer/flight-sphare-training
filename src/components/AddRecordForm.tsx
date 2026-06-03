import React, { useState, useMemo } from 'react';
import { programModules, programTopics, users } from '@/data/mockData';
import { UserTopicAssignment, TopicStatus, STATUS_LABELS, LESSON_TYPE_LABELS, TOPIC_CATEGORY_LABELS } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Save, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import SignaturePad from './SignaturePad';

interface AddRecordFormProps {
  userId: string;
  programId: string;
  onClose: () => void;
  onSave: (assignment: UserTopicAssignment) => void;
}

const statuses: TopicStatus[] = ['not_started', 'assigned', 'in_progress', 'completed', 'failed', 'needs_review', 'deferred', 'exempted'];
const instructors = users.filter(u => u.role === 'instructor');

const AddRecordForm: React.FC<AddRecordFormProps> = ({ userId, programId, onClose, onSave }) => {
  const modules = useMemo(() => programModules.filter(m => m.programId === programId || programId === ''), [programId]);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [status, setStatus] = useState<TopicStatus>('completed');
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().split('T')[0]);
  const [actualHours, setActualHours] = useState<number | ''>('');
  const [score, setScore] = useState<number | ''>('');
  const [instructorId, setInstructorId] = useState('');
  const [comment, setComment] = useState('');
  const [validated, setValidated] = useState(false);
  const [instructorSignature, setInstructorSignature] = useState('');
  const [studentSignature, setStudentSignature] = useState('');

  const selectedTopic = programTopics.find(t => t.id === selectedTopicId);

  const toggleModule = (modId: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      next.has(modId) ? next.delete(modId) : next.add(modId);
      return next;
    });
  };

  const handleSave = () => {
    if (!selectedTopicId) return;
    const topic = programTopics.find(t => t.id === selectedTopicId)!;
    const assignment: UserTopicAssignment = {
      id: `assign-new-${Date.now()}`,
      userId,
      topicId: selectedTopicId,
      programId: programId || 'prog-1',
      assignedDate: new Date().toISOString().split('T')[0],
      dueDate: null,
      status,
      plannedHours: topic.plannedHours,
      actualHours: actualHours !== '' ? Number(actualHours) : null,
      completionDate: status === 'completed' ? completionDate : null,
      instructorId: instructorId || null,
      validatorId: validated ? instructorId : null,
      score: score !== '' ? Number(score) : null,
      result: status === 'completed' ? 'pass' : status === 'failed' ? 'fail' : null,
      attemptNo: 1,
      location: '',
      simulatorCode: '',
      evidenceType: '',
      evidenceNumber: '',
      instructorComment: comment,
      internalNote: '',
      validated,
      validationDate: validated ? new Date().toISOString().split('T')[0] : null,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    };
    onSave(assignment);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className="w-full max-w-2xl bg-background h-full overflow-y-auto animate-fade-in">
        <div className="sticky top-0 bg-background border-b border-border px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-lg font-bold text-foreground">Добавить запись прохождения</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-foreground hover:text-foreground" /></button>
        </div>

        <div className="p-6 space-y-6">
          {/* Module/Topic selection */}
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">Выберите модуль и тему</label>
            <div className="border border-input rounded-lg overflow-hidden">
              {modules.map(mod => {
                const modTopics = programTopics.filter(t => t.moduleId === mod.id);
                const isExpanded = expandedModules.has(mod.id);
                return (
                  <div key={mod.id}>
                    <button onClick={() => toggleModule(mod.id)}
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm font-medium text-foreground bg-muted/30 hover:bg-muted/50 border-b border-border">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      <span>{mod.code}. {mod.title}</span>
                      <span className="text-xs text-muted-foreground ml-auto">{mod.totalHours}ч • {modTopics.length} тем</span>
                    </button>
                    {isExpanded && modTopics.map(topic => (
                      <button key={topic.id} onClick={() => setSelectedTopicId(topic.id)}
                        className={cn("w-full flex items-center gap-3 px-6 py-2.5 text-sm border-b border-border transition-colors text-left",
                          selectedTopicId === topic.id ? "bg-primary/10 text-primary" : "hover:bg-muted/20 text-foreground"
                        )}>
                        <span className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0",
                          selectedTopicId === topic.id ? "border-primary bg-primary" : "border-border"
                        )}>
                          {selectedTopicId === topic.id && <span className="w-2 h-2 rounded-full bg-primary-foreground" />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">{topic.code}</span>
                            <span className={cn("text-xs px-1.5 py-0.5 rounded",
                              topic.lessonType === 'simulator' || topic.lessonType === 'practice' ? "bg-info/10 text-info" : "bg-muted text-muted-foreground"
                            )}>{LESSON_TYPE_LABELS[topic.lessonType]}</span>
                            {topic.isRequired && <span className="text-xs text-accent font-bold">обяз.</span>}
                          </div>
                          <p className="text-sm truncate">{topic.title}</p>
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">{topic.plannedHours}ч</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {selectedTopic && (
            <>
              <div className="bg-muted/30 rounded-lg p-4 text-sm space-y-1">
                <p><span className="text-muted-foreground">Выбрана:</span> <span className="font-medium text-foreground">{selectedTopic.title}</span></p>
                <p><span className="text-muted-foreground">Категория:</span> {TOPIC_CATEGORY_LABELS[selectedTopic.category]}</p>
                <p><span className="text-muted-foreground">Тип:</span> {LESSON_TYPE_LABELS[selectedTopic.lessonType]} • {selectedTopic.plannedHours}ч</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Статус</label>
                  <select value={status} onChange={e => setStatus(e.target.value as TopicStatus)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                    {statuses.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Дата</label>
                  <Input type="date" value={completionDate} onChange={e => setCompletionDate(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Фактические часы</label>
                  <Input type="number" value={actualHours} onChange={e => setActualHours(e.target.value ? +e.target.value : '')} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Оценка (0-100)</label>
                  <Input type="number" min={0} max={100} value={score} onChange={e => setScore(e.target.value ? +e.target.value : '')} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Инструктор</label>
                  <select value={instructorId} onChange={e => setInstructorId(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                    <option value="">Выберите инструктора</option>
                    {instructors.map(i => <option key={i.id} value={i.id}>{i.fullName}</option>)}
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-foreground pb-2">
                    <input type="checkbox" checked={validated} onChange={e => setValidated(e.target.checked)} />
                    Валидировано
                  </label>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground">Комментарий</label>
                <textarea value={comment} onChange={e => setComment(e.target.value)} rows={2}
                  className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" />
              </div>

              {/* Signatures */}
              <div className="border-t border-border pt-5 space-y-5">
                <h3 className="font-semibold text-foreground">Подписи</h3>
                <SignaturePad label="Подпись инструктора" value={instructorSignature} onChange={setInstructorSignature} />
                <SignaturePad label="Подпись ученика" value={studentSignature} onChange={setStudentSignature} />
              </div>
            </>
          )}

          <div className="flex gap-3 justify-end pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button onClick={handleSave} disabled={!selectedTopicId}>
              <Save className="w-4 h-4 mr-1" /> Сохранить запись
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddRecordForm;
