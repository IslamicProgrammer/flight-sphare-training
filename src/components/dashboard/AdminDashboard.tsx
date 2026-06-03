import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { users, trainingPrograms, trainingGroups, scheduledLessons, programTopics } from '@/data/mockData';
import {
  Users, GraduationCap, Calendar, AlertTriangle, ShieldAlert, CheckCircle2,
  Clock, FileWarning, TrendingUp, ArrowRight, Shield, ClipboardCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

const AdminDashboard: React.FC<{ hideKpis?: boolean }> = ({ hideKpis = false }) => {
  const navigate = useNavigate();
  const { assignments, getPilotStats } = useData();

  const cadets = users.filter(u => u.role === 'cadet');
  const activePrograms = trainingPrograms.filter(p => p.status === 'active');
  const activeGroups = trainingGroups.filter(g => g.status === 'active');

  const today = new Date().toISOString().slice(0, 10);
  const upcomingLessons = scheduledLessons
    .filter(l => l.lessonDate >= today && l.status !== 'cancelled')
    .sort((a, b) => a.lessonDate.localeCompare(b.lessonDate))
    .slice(0, 5);

  const overdueAssignments = assignments.filter(a =>
    a.dueDate && a.status !== 'completed' && a.status !== 'exempted' && new Date(a.dueDate) < new Date()
  );
  const overdueCount = overdueAssignments.length;

  const riskCadets = cadets.filter(c => {
    const stats = getPilotStats(c.id);
    return stats.overdue > 0 || c.qualificationStatus === 'expired' || c.qualificationStatus === 'incomplete';
  });

  const pendingValidation = assignments.filter(a => a.status === 'completed' && !a.validated).length;
  const failedCount = assignments.filter(a => a.status === 'failed').length;
  const completedCount = assignments.filter(a => a.status === 'completed').length;
  const totalAssignments = assignments.length;
  const completionRate = totalAssignments ? Math.round((completedCount / totalAssignments) * 100) : 0;

  // Problematic competencies — topics with highest fail rate
  const topicFailRates = programTopics.map(topic => {
    const topicAssignments = assignments.filter(a => a.topicId === topic.id);
    const fails = topicAssignments.filter(a => a.status === 'failed').length;
    const total = topicAssignments.length;
    return { topic, fails, total, rate: total ? Math.round((fails / total) * 100) : 0 };
  }).filter(t => t.fails > 0).sort((a, b) => b.rate - a.rate).slice(0, 5);

  // Today actions
  const todayLessons = scheduledLessons.filter(l => l.lessonDate === today);
  const needsReview = assignments.filter(a => a.status === 'needs_review').length;

  const kpis = [
    { label: 'Курсантов', value: cadets.length, icon: Users, color: 'bg-primary/10 text-primary', link: '/users' },
    { label: 'Активных программ', value: activePrograms.length, icon: GraduationCap, color: 'bg-info/10 text-info', link: '/training' },
    { label: 'Прохождение', value: `${completionRate}%`, icon: TrendingUp, color: 'bg-success/10 text-success', link: '/reports' },
    { label: 'Просрочено', value: overdueCount, icon: AlertTriangle, color: overdueCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground', link: '/competencies' },
    { label: 'Курсанты с риском', value: riskCadets.length, icon: ShieldAlert, color: riskCadets.length > 0 ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success', link: '/competencies' },
    { label: 'Ожидает валидации', value: pendingValidation, icon: Clock, color: 'bg-accent/10 text-accent', link: '/assessment' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      {!hideKpis && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {kpis.map(kpi => (
            <div
              key={kpi.label}
              className="bg-card rounded-xl p-4 card-shadow cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all duration-200"
              onClick={() => navigate(kpi.link)}
            >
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
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today actions */}
        <div className="bg-card rounded-xl p-5 card-shadow lg:col-span-1">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            Требуют действий сегодня
          </h3>
          <div className="space-y-3">
            {todayLessons.length > 0 && (
              <ActionItem
                icon={Calendar}
                label={`${todayLessons.length} занятий запланировано`}
                status="info"
              />
            )}
            {needsReview > 0 && (
              <ActionItem
                icon={ClipboardCheck}
                label={`${needsReview} на проверке`}
                status="warning"
              />
            )}
            {pendingValidation > 0 && (
              <ActionItem
                icon={CheckCircle2}
                label={`${pendingValidation} ожидают валидации`}
                status="warning"
              />
            )}
            {failedCount > 0 && (
              <ActionItem
                icon={AlertTriangle}
                label={`${failedCount} провалено — требуется пересдача`}
                status="danger"
              />
            )}
            {riskCadets.length > 0 && (
              <ActionItem
                icon={ShieldAlert}
                label={`${riskCadets.length} курсантов с риском`}
                status="danger"
              />
            )}
            {todayLessons.length === 0 && needsReview === 0 && pendingValidation === 0 && (
              <p className="text-sm text-muted-foreground">Нет срочных действий</p>
            )}
          </div>
        </div>

        {/* Upcoming lessons */}
        <div className="bg-card rounded-xl p-5 card-shadow lg:col-span-2">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Ближайшие занятия
          </h3>
          <div className="space-y-2">
            {upcomingLessons.map(lesson => {
              const topic = programTopics.find(t => t.id === lesson.topicId);
              const group = trainingGroups.find(g => g.id === lesson.groupId);
              const instructor = users.find(u => u.id === lesson.instructorId);
              return (
                <div key={lesson.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">{topic?.title || lesson.topicId}</p>
                    <p className="text-xs text-muted-foreground">
                      {group?.name} · {instructor?.lastName} · {lesson.location}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-sm font-medium text-foreground">{lesson.lessonDate}</p>
                    <p className="text-xs text-muted-foreground">{lesson.startTime}–{lesson.endTime}</p>
                  </div>
                  <LessonStatusChip status={lesson.status} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Risk cadets */}
        <div className="bg-card rounded-xl p-5 card-shadow">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-destructive" />
            Курсанты с риском
          </h3>
          {riskCadets.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет курсантов с риском</p>
          ) : (
            <div className="space-y-3">
              {riskCadets.slice(0, 6).map(cadet => {
                const stats = getPilotStats(cadet.id);
                return (
                  <div
                    key={cadet.id}
                    className="flex items-center justify-between py-2 border-b border-border last:border-0 cursor-pointer hover:bg-muted/30 rounded-lg px-2 -mx-2 transition-colors"
                    onClick={() => navigate(`/competencies/${cadet.id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{cadet.fullName}</p>
                      <p className="text-xs text-muted-foreground">{cadet.position} · {cadet.aircraftType}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {stats.overdue > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium">
                          {stats.overdue} просроч.
                        </span>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded-full bg-warning/10 text-warning font-medium">
                        {stats.percent}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Problematic competencies */}
        <div className="bg-card rounded-xl p-5 card-shadow">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <FileWarning className="w-4 h-4 text-warning" />
            Проблемные компетенции
          </h3>
          {topicFailRates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет проблемных компетенций</p>
          ) : (
            <div className="space-y-3">
              {topicFailRates.map(item => (
                <div key={item.topic.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-foreground truncate flex-1 mr-2">{item.topic.title}</p>
                    <span className="text-xs font-medium text-destructive shrink-0">{item.rate}% провалов</span>
                  </div>
                  <Progress value={item.rate} className="h-1.5 bg-muted [&>div]:bg-destructive" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Groups overview */}
      <div className="bg-card rounded-xl p-5 card-shadow">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            Группы обучения
          </h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/training')} className="text-primary">
            Все группы <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeGroups.slice(0, 6).map(group => {
            const program = trainingPrograms.find(p => p.id === group.programId);
            return (
              <div key={group.id} className="border border-border rounded-lg p-3 hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => navigate('/training/detail')}>
                <p className="text-sm font-semibold text-foreground">{group.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{program?.name}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-muted-foreground">{group.studentsCount} курсантов</span>
                  <GroupStatusChip status={group.status} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

function ActionItem({ icon: Icon, label, status }: { icon: React.ElementType; label: string; status: 'info' | 'warning' | 'danger' }) {
  const colors = {
    info: 'bg-info/10 text-info',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-destructive/10 text-destructive',
  };
  return (
    <div className="flex items-center gap-3 py-1.5">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${colors[status]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-sm text-foreground">{label}</p>
    </div>
  );
}

function LessonStatusChip({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    planned: { label: 'Запланировано', cls: 'bg-info/10 text-info' },
    confirmed: { label: 'Подтверждено', cls: 'bg-primary/10 text-primary' },
    completed: { label: 'Завершено', cls: 'bg-success/10 text-success' },
    cancelled: { label: 'Отменено', cls: 'bg-destructive/10 text-destructive' },
    rescheduled: { label: 'Перенесено', cls: 'bg-warning/10 text-warning' },
  };
  const info = map[status] || { label: status, cls: 'bg-muted text-muted-foreground' };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 shrink-0 ${info.cls}`}>
      {info.label}
    </span>
  );
}

function GroupStatusChip({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    forming: { label: 'Формируется', cls: 'bg-info/10 text-info' },
    active: { label: 'Активна', cls: 'bg-success/10 text-success' },
    completed: { label: 'Завершена', cls: 'bg-muted text-muted-foreground' },
    archived: { label: 'Архив', cls: 'bg-muted text-muted-foreground' },
  };
  const info = map[status] || { label: status, cls: 'bg-muted text-muted-foreground' };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${info.cls}`}>
      {info.label}
    </span>
  );
}

export default AdminDashboard;
