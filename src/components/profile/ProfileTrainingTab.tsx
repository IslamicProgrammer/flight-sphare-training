import React from 'react';
import { users, programTopics, programModules } from '@/data/mockData';
import { TrainingSession } from '@/types';
import { Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  sessions: TrainingSession[];
  onViewReport: (sessionId: string) => void;
}

const ProfileTrainingTab: React.FC<Props> = ({ sessions, onViewReport }) => {
  return (
    <div className="bg-card rounded-xl card-shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Название</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Модуль</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Сценарий</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Длит.</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Инструктор</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тренажер</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Результат</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Валид.</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Комментарий</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {sessions.map(s => {
              const instr = users.find(u => u.id === s.instructorId);
              const topic = programTopics.find(t => t.id === s.topicId);
              const mod = topic ? programModules.find(m => m.id === topic.moduleId) : null;
              return (
                <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-2.5 text-xs"><span className="bg-info/10 text-info px-2 py-0.5 rounded-full">{s.sessionType}</span></td>
                  <td className="px-4 py-2.5 text-sm text-foreground font-medium">{s.sessionName}</td>
                  <td className="px-4 py-2.5 text-xs">
                    {mod ? (
                      <span className="text-primary font-mono font-medium">{mod.code}</span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-[180px] truncate">{s.scenarioName}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{s.sessionDate}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{s.durationHours}ч</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{instr?.lastName || '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground font-mono">{s.simulatorCode || '—'}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                      s.result === 'pass' ? 'bg-success/10 text-success' : s.result === 'fail' ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning'
                    )}>{s.result}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{s.validated ? <span className="text-success font-bold">✓</span> : '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-[120px] truncate">{s.comment || '—'}</td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => onViewReport(s.id)} className="text-muted-foreground hover:text-primary transition-colors" title="Просмотреть отчёт">
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {sessions.length === 0 && (
              <tr><td colSpan={12} className="px-4 py-8 text-center text-muted-foreground">Нет тренировочных сессий</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProfileTrainingTab;
