import React, { useState } from 'react';
import { users, programTopics, programModules, trainingSessions, trainingPrograms } from '@/data/mockData';
import { UserTopicAssignment, STATUS_LABELS, STATUS_COLORS, TOPIC_CATEGORY_LABELS, LESSON_TYPE_LABELS, CONTROL_TYPE_LABELS } from '@/types';
import { useData } from '@/contexts/DataContext';
import { X, FileText, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import SignaturePad from '@/components/SignaturePad';
import { toast } from 'sonner';
import CompanyHeader from '@/components/CompanyHeader';

interface Props {
  type: 'topic' | 'session';
  itemId: string;
  pilotId: string;
  pilotName: string;
  isCadet: boolean;
  onClose: () => void;
  updateAssignment: (a: UserTopicAssignment) => void;
}

const ProfileReportDrawer: React.FC<Props> = ({ type, itemId, pilotId, pilotName, isCadet, onClose, updateAssignment }) => {
  const { getAssignmentsForUser } = useData();
  const [cadetComment, setCadetComment] = useState('');
  const [cadetSignature, setCadetSignature] = useState<string | null>(null);

  const pilotAssignments = getAssignmentsForUser(pilotId);
  const pilot = users.find(u => u.id === pilotId);
  const program = trainingPrograms.find(p => p.id === pilot?.assignedProgramId);

  // Resolve the item
  const assign = type === 'topic' ? pilotAssignments.find(a => a.id === itemId) : null;
  const session = type === 'session' ? trainingSessions.find(s => s.id === itemId) : null;

  const topic = assign ? programTopics.find(t => t.id === assign.topicId) : session ? programTopics.find(t => t.id === session.topicId) : null;
  const mod = topic ? programModules.find(m => m.id === topic.moduleId) : null;
  const instructor = assign ? users.find(u => u.id === assign.instructorId) : session ? users.find(u => u.id === session.instructorId) : null;

  const handleSign = () => {
    if (assign) {
      updateAssignment({
        ...assign,
        internalNote: assign.internalNote ? `${assign.internalNote}\n[Курсант]: ${cadetComment}` : `[Курсант]: ${cadetComment}`,
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }
    toast.success('Подпись и комментарий сохранены');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={onClose}>
      <div className="bg-card w-full max-w-2xl h-full overflow-y-auto shadow-2xl animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            {type === 'topic' ? 'Отчёт по теме' : 'Отчёт по тренировке'}
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-1" /> Печать
            </Button>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Company header */}
          <CompanyHeader />

          {/* Report title */}
          <div className="text-center border-b border-border pb-4">
            <h3 className="text-lg font-bold text-foreground">
              {type === 'topic' ? 'TRAINING RECORD — TOPIC COMPLETION' : 'TRAINING RECORD — SESSION REPORT'}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Ref: {program?.code || '—'} / {topic?.code || '—'} / {new Date().toISOString().split('T')[0]}
            </p>
          </div>

          {/* Student info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-xs text-muted-foreground">Курсант</span>
              <p className="font-medium text-foreground">{pilotName}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Таб. №</span>
              <p className="font-mono text-foreground">{pilot?.employeeNumber}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Программа</span>
              <p className="text-foreground">{program?.code} — {program?.name}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Тип ВС</span>
              <p className="text-foreground">{pilot?.aircraftType}</p>
            </div>
          </div>

          <hr className="border-border" />

          {/* Topic/Session details */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">
              {type === 'topic' ? 'Данные темы' : 'Данные сессии'}
            </h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {topic && (
                <>
                  <div>
                    <span className="text-xs text-muted-foreground">Код темы</span>
                    <p className="font-mono text-foreground">{topic.code}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Название</span>
                    <p className="font-medium text-foreground">{topic.title}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Модуль</span>
                    <p className="text-foreground">{mod ? `${mod.code} — ${mod.title}` : '—'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Категория</span>
                    <p className="text-foreground">{TOPIC_CATEGORY_LABELS[topic.category]}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Тип занятия</span>
                    <p className="text-foreground">{LESSON_TYPE_LABELS[topic.lessonType]}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Форма контроля</span>
                    <p className="text-foreground">{CONTROL_TYPE_LABELS[topic.controlType]}</p>
                  </div>
                </>
              )}
            </div>
          </div>

          <hr className="border-border" />

          {/* Results */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">Результаты</h4>
            {assign && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground">Статус</span>
                  <p><span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", STATUS_COLORS[assign.status])}>{STATUS_LABELS[assign.status]}</span></p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Оценка</span>
                  <p className="font-bold text-foreground text-lg">{assign.score ?? '—'}%</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Результат</span>
                  <p className={cn("font-semibold", assign.result === 'pass' ? 'text-success' : assign.result === 'fail' ? 'text-destructive' : 'text-warning')}>
                    {assign.result === 'pass' ? 'PASS' : assign.result === 'fail' ? 'FAIL' : assign.result || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Попытка</span>
                  <p className="text-foreground">#{assign.attemptNo}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Плановые часы</span>
                  <p className="text-foreground">{assign.plannedHours}ч</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Фактические часы</span>
                  <p className="text-foreground">{assign.actualHours ?? '—'}ч</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Дата назначения</span>
                  <p className="text-foreground">{assign.assignedDate}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Дата завершения</span>
                  <p className="text-foreground">{assign.completionDate || '—'}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Валидировано</span>
                  <p className={cn("font-semibold", assign.validated ? "text-success" : "text-muted-foreground")}>{assign.validated ? '✓ Да' : '✗ Нет'}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Место</span>
                  <p className="text-foreground">{assign.location || '—'}{assign.simulatorCode ? ` (${assign.simulatorCode})` : ''}</p>
                </div>
              </div>
            )}
            {session && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground">Тип</span>
                  <p className="text-foreground">{session.sessionType}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Результат</span>
                  <p className={cn("font-semibold", session.result === 'pass' ? 'text-success' : session.result === 'fail' ? 'text-destructive' : 'text-warning')}>
                    {session.result.toUpperCase()}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Дата</span>
                  <p className="text-foreground">{session.sessionDate}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Время</span>
                  <p className="text-foreground">{session.startTime}—{session.endTime}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Длительность</span>
                  <p className="text-foreground">{session.durationHours}ч</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Тренажер</span>
                  <p className="text-foreground font-mono">{session.simulatorCode || '—'}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Валидировано</span>
                  <p className={cn("font-semibold", session.validated ? "text-success" : "text-muted-foreground")}>{session.validated ? '✓ Да' : '✗ Нет'}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Сценарий</span>
                  <p className="text-foreground">{session.scenarioName}</p>
                </div>
              </div>
            )}
          </div>

          {/* Instructor section */}
          <hr className="border-border" />
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">Инструктор</h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground">ФИО</span>
                <p className="text-foreground">{instructor?.fullName || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Должность</span>
                <p className="text-foreground">{instructor?.position || '—'}</p>
              </div>
            </div>
            {(assign?.instructorComment || session?.comment) && (
              <div>
                <span className="text-xs text-muted-foreground">Комментарий инструктора</span>
                <p className="text-sm text-foreground bg-muted/50 rounded-lg p-3 mt-1">{assign?.instructorComment || session?.comment}</p>
              </div>
            )}
            <div className="border border-border rounded-lg p-3">
              <p className="text-xs text-muted-foreground mb-2">Подпись инструктора</p>
              <div className="h-12 flex items-center justify-center text-sm text-muted-foreground italic">
                {instructor?.fullName || '—'} — подписано электронно
              </div>
            </div>
          </div>

          {/* Cadet comment & signature */}
          <hr className="border-border" />
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">Курсант</h4>
            {assign?.internalNote && (
              <div>
                <span className="text-xs text-muted-foreground">Предыдущие комментарии</span>
                <p className="text-sm text-foreground bg-muted/50 rounded-lg p-3 mt-1 whitespace-pre-line">{assign.internalNote}</p>
              </div>
            )}
            {isCadet && (
              <>
                <div>
                  <label className="text-xs font-medium text-foreground mb-1 block">Ваш комментарий</label>
                  <Textarea
                    value={cadetComment}
                    onChange={e => setCadetComment(e.target.value)}
                    placeholder="Напишите ваш комментарий..."
                    className="rounded-xl text-sm min-h-[80px]"
                  />
                </div>
                <SignaturePad label="Подпись курсанта" onChange={setCadetSignature} />
                <Button className="w-full rounded-xl" disabled={!cadetSignature} onClick={handleSign}>
                  Подписать и сохранить
                </Button>
              </>
            )}
            {!isCadet && (
              <div className="border border-border rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-2">Подпись курсанта</p>
                <div className="h-12 flex items-center justify-center text-sm text-muted-foreground italic">
                  Ожидает подписи курсанта
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileReportDrawer;
