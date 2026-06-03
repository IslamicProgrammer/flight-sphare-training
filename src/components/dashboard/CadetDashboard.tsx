import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { users, trainingPrograms, trainingGroups, scheduledLessons, programTopics } from '@/data/mockData';
import {
  TrendingUp, CheckCircle2, AlertTriangle, Clock, Calendar,
  FileText, Target, ArrowRight, BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

const CadetDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { assignments, getPilotStats } = useData();

  const myId = user?.id || '';
  const stats = getPilotStats(myId);
  const myAssignments = assignments.filter(a => a.userId === myId);
  const cadet = users.find(u => u.id === myId);
  const program = trainingPrograms.find(p => p.id === cadet?.assignedProgramId);
  const group = trainingGroups.find(g => g.id === cadet?.groupId);

  const today = new Date().toISOString().slice(0, 10);

  // Upcoming lessons for my group
  const myLessons = scheduledLessons
    .filter(l => l.groupId === cadet?.groupId && l.lessonDate >= today && l.status !== 'cancelled')
    .sort((a, b) => a.lessonDate.localeCompare(b.lessonDate))
    .slice(0, 5);

  // Competency statuses
  const completedTopics = myAssignments.filter(a => a.status === 'completed');
  const inProgressTopics = myAssignments.filter(a => a.status === 'in_progress');
  const failedTopics = myAssignments.filter(a => a.status === 'failed');
  const overdueTopics = myAssignments.filter(a =>
    a.dueDate && a.status !== 'completed' && a.status !== 'exempted' && new Date(a.dueDate) < new Date()
  );

  // Test results
  const withScore = myAssignments.filter(a => a.score !== null);
  const avgScore = withScore.length ? Math.round(withScore.reduce((s, a) => s + (a.score || 0), 0) / withScore.length) : 0;

  // Next actions
  const nextActions: { label: string; status: 'info' | 'warning' | 'danger' }[] = [];
  if (overdueTopics.length > 0) nextActions.push({ label: `${overdueTopics.length} просроченных тем — необходимо завершить`, status: 'danger' });
  if (failedTopics.length > 0) nextActions.push({ label: `${failedTopics.length} тем требуют пересдачи`, status: 'danger' });
  if (inProgressTopics.length > 0) nextActions.push({ label: `${inProgressTopics.length} тем в процессе`, status: 'info' });
  const notStarted = myAssignments.filter(a => a.status === 'not_started' || a.status === 'assigned');
  if (notStarted.length > 0) nextActions.push({ label: `${notStarted.length} тем ожидают начала`, status: 'info' });

  const kpis = [
    { label: 'Прогресс', value: `${stats.percent}%`, icon: TrendingUp, color: 'bg-primary/10 text-primary' },
    { label: 'Завершено', value: stats.completed, icon: CheckCircle2, color: 'bg-success/10 text-success' },
    { label: 'Всего тем', value: stats.total, icon: Target, color: 'bg-info/10 text-info' },
    { label: 'Средний балл', value: avgScore || '—', icon: BookOpen, color: 'bg-primary/10 text-primary' },
    { label: 'Просрочено', value: stats.overdue, icon: AlertTriangle, color: stats.overdue > 0 ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success' },
    { label: 'На проверке', value: stats.needsValidation, icon: Clock, color: stats.needsValidation > 0 ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground' },
  ];

  return (
    <div className="space-y-6">
      {/* Program header */}
      {program && (
        <div className="bg-card rounded-xl p-5 card-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">{program.name}</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Группа: {group?.name} · Тип ВС: {cadet?.aircraftType}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">{stats.percent}%</p>
              <p className="text-xs text-muted-foreground">общий прогресс</p>
            </div>
          </div>
          <Progress value={stats.percent} className="mt-3 h-2" />
        </div>
      )}

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map(kpi => (
          <div key={kpi.label} className="bg-card rounded-xl p-4 card-shadow">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${kpi.color}`}>
                <kpi.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold text-foreground">{kpi.value}</p>
                <p className="text-xs text-muted-foreground truncate">{kpi.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alerts */}
      {(overdueTopics.length > 0 || failedTopics.length > 0) && (
        <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4">
          <h4 className="text-sm font-semibold text-destructive flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4" />
            Внимание
          </h4>
          <div className="space-y-1">
            {overdueTopics.length > 0 && (
              <p className="text-sm text-destructive/80">{overdueTopics.length} тем просрочено — необходимо срочно завершить</p>
            )}
            {failedTopics.length > 0 && (
              <p className="text-sm text-destructive/80">{failedTopics.length} тем провалено — запланируйте пересдачу</p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Next actions */}
        <div className="bg-card rounded-xl p-5 card-shadow">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Что нужно сделать
          </h3>
          {nextActions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Все задачи выполнены</p>
          ) : (
            <div className="space-y-3">
              {nextActions.map((action, i) => {
                const colors = { info: 'text-info', warning: 'text-warning', danger: 'text-destructive' };
                return (
                  <div key={i} className="flex items-start gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${action.status === 'danger' ? 'bg-destructive' : action.status === 'warning' ? 'bg-warning' : 'bg-info'}`} />
                    <p className={`text-sm ${colors[action.status]}`}>{action.label}</p>
                  </div>
                );
              })}
            </div>
          )}
          <Button variant="outline" size="sm" className="w-full mt-4" onClick={() => navigate('/competencies')}>
            Мои компетенции <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>

        {/* Schedule */}
        <div className="bg-card rounded-xl p-5 card-shadow lg:col-span-2">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Ближайшие занятия
          </h3>
          {myLessons.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет запланированных занятий</p>
          ) : (
            <div className="space-y-2">
              {myLessons.map(lesson => {
                const topic = programTopics.find(t => t.id === lesson.topicId);
                const instructor = users.find(u => u.id === lesson.instructorId);
                return (
                  <div key={lesson.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{topic?.title}</p>
                      <p className="text-xs text-muted-foreground">{instructor?.lastName} · {lesson.location}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-sm font-medium text-foreground">{lesson.lessonDate}</p>
                      <p className="text-xs text-muted-foreground">{lesson.startTime}–{lesson.endTime}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Competencies breakdown */}
      <div className="bg-card rounded-xl p-5 card-shadow">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Мои компетенции
          </h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/competencies')} className="text-primary">
            Подробнее <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <CompetencyStatusCard label="Завершено" count={completedTopics.length} total={stats.total} color="bg-success/10 text-success" />
          <CompetencyStatusCard label="В процессе" count={inProgressTopics.length} total={stats.total} color="bg-info/10 text-info" />
          <CompetencyStatusCard label="Провалено" count={failedTopics.length} total={stats.total} color="bg-destructive/10 text-destructive" />
          <CompetencyStatusCard label="Просрочено" count={overdueTopics.length} total={stats.total} color="bg-warning/10 text-warning" />
        </div>

        {/* Recent scores */}
        {withScore.length > 0 && (
          <>
            <h4 className="text-sm font-medium text-foreground mt-5 mb-3">Последние результаты</h4>
            <div className="space-y-2">
              {withScore.sort((a, b) => (b.completionDate || '').localeCompare(a.completionDate || '')).slice(0, 5).map(a => {
                const topic = programTopics.find(t => t.id === a.topicId);
                return (
                  <div key={a.id} className="flex items-center justify-between py-1.5">
                    <p className="text-sm text-foreground truncate flex-1 mr-2">{topic?.title}</p>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-sm font-semibold ${a.result === 'pass' ? 'text-success' : 'text-destructive'}`}>
                        {a.score}%
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.result === 'pass' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                        {a.result === 'pass' ? 'Сдано' : 'Не сдано'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function CompetencyStatusCard({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  return (
    <div className="border border-border rounded-lg p-3 text-center">
      <p className="text-2xl font-bold text-foreground">{count}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1.5">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${color}`}>
          {total ? Math.round((count / total) * 100) : 0}%
        </span>
      </div>
    </div>
  );
}

export default CadetDashboard;
