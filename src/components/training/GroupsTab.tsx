import React from 'react';
import { useNavigate } from 'react-router-dom';
import { trainingPrograms, trainingGroups, scheduledLessons, programTopics, users } from '@/data/mockData';
import { useData } from '@/contexts/DataContext';
import { Users as UsersIcon, Calendar, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface Props {
  search: string;
  filterAircraft: string;
}

const GROUP_STATUS: Record<string, { label: string; cls: string }> = {
  forming: { label: 'Формируется', cls: 'bg-info/10 text-info' },
  active: { label: 'Активна', cls: 'bg-success/10 text-success' },
  completed: { label: 'Завершена', cls: 'bg-muted text-muted-foreground' },
  archived: { label: 'Архив', cls: 'bg-muted text-muted-foreground' },
};

const GroupsTab: React.FC<Props> = ({ search, filterAircraft }) => {
  const navigate = useNavigate();
  const { assignments, getPilotStats } = useData();

  const filtered = trainingGroups.filter(g => {
    if (search && !g.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterAircraft && g.aircraftType !== filterAircraft) return false;
    return true;
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {filtered.map(g => {
        const program = trainingPrograms.find(p => p.id === g.programId);
        const curator = users.find(u => u.id === g.curatorId);
        const status = GROUP_STATUS[g.status] || GROUP_STATUS.forming;

        // Group students
        const groupStudents = users.filter(u => u.groupId === g.id);
        
        // Calculate group metrics
        const studentStats = groupStudents.map(s => getPilotStats(s.id));
        const avgProgress = studentStats.length > 0
          ? Math.round(studentStats.reduce((sum, s) => sum + s.percent, 0) / studentStats.length)
          : 0;
        
        // Calculate avg score from assignments
        const groupAssignments = groupStudents.flatMap(s => 
          assignments.filter(a => a.userId === s.id && a.score !== null)
        );
        const avgScore = groupAssignments.length > 0
          ? Math.round(groupAssignments.reduce((sum, a) => sum + (a.score || 0), 0) / groupAssignments.length)
          : 0;
        const riskCount = studentStats.filter(s => s.overdue > 0).length;

        // Upcoming lessons
        const today = new Date().toISOString().slice(0, 10);
        const upcoming = scheduledLessons
          .filter(l => l.groupId === g.id && l.lessonDate >= today && l.status !== 'cancelled')
          .sort((a, b) => a.lessonDate.localeCompare(b.lessonDate))
          .slice(0, 2);

        return (
          <div
            key={g.id}
            className="bg-card rounded-xl card-shadow overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => navigate(`/training/detail?id=${g.programId}`)}
          >
            {/* Header */}
            <div className="p-4 pb-3">
              <div className="flex items-start justify-between mb-1">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{g.name}</h3>
                  <p className="text-xs text-muted-foreground">{program?.name}</p>
                </div>
                <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full shrink-0", status.cls)}>
                  {status.label}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                <span>{g.aircraftType}</span>
                <span>·</span>
                <span>{g.startDate} — {g.endDate}</span>
              </div>
              {curator && (
                <p className="text-xs text-muted-foreground mt-1">Куратор: {curator.fullName}</p>
              )}
            </div>

            {/* Progress */}
            <div className="px-4 pb-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground">Средний прогресс</span>
                <span className="text-xs font-bold text-foreground">{avgProgress}%</span>
              </div>
              <Progress value={avgProgress} className="h-1.5" />
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 border-t border-border">
              <div className="px-3 py-2 text-center border-r border-border">
                <div className="flex items-center justify-center gap-1">
                  <UsersIcon className="w-3 h-3 text-primary" />
                  <span className="text-sm font-bold text-foreground">{groupStudents.length || g.studentsCount}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">Курсантов</p>
              </div>
              <div className="px-3 py-2 text-center border-r border-border">
                <div className="flex items-center justify-center gap-1">
                  <TrendingUp className="w-3 h-3 text-info" />
                  <span className="text-sm font-bold text-foreground">{avgScore || '—'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">Ср. балл</p>
              </div>
              <div className="px-3 py-2 text-center">
                <div className="flex items-center justify-center gap-1">
                  <AlertTriangle className={cn("w-3 h-3", riskCount > 0 ? "text-destructive" : "text-success")} />
                  <span className={cn("text-sm font-bold", riskCount > 0 ? "text-destructive" : "text-foreground")}>{riskCount}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">С риском</p>
              </div>
            </div>

            {/* Upcoming lessons */}
            {upcoming.length > 0 && (
              <div className="border-t border-border px-4 py-2.5 bg-muted/20">
                <p className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase">Ближайшие занятия</p>
                {upcoming.map(l => {
                  const topic = programTopics.find(t => t.id === l.topicId);
                  return (
                    <div key={l.id} className="flex items-center justify-between py-0.5">
                      <span className="text-xs text-foreground truncate flex-1 mr-2">{topic?.title || '—'}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">{l.lessonDate} {l.startTime}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {filtered.length === 0 && (
        <div className="col-span-3 text-center py-12 text-muted-foreground">
          Группы не найдены
        </div>
      )}
    </div>
  );
};

export default GroupsTab;
