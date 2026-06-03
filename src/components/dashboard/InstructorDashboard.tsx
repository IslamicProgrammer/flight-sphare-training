import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { users, trainingGroups, scheduledLessons, programTopics } from '@/data/mockData';
import {
  Users, Calendar, AlertTriangle, CheckCircle2, Clock,
  ClipboardCheck, MessageSquare, Shield, ArrowRight, FileCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const InstructorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { assignments, getPilotStats } = useData();

  const myId = user?.id || '';
  const today = new Date().toISOString().slice(0, 10);

  // My groups
  const myGroups = trainingGroups.filter(g => g.curatorId === myId && g.status === 'active');
  const myGroupIds = myGroups.map(g => g.id);

  // My cadets
  const myCadets = users.filter(u => u.role === 'cadet' && u.groupId && myGroupIds.includes(u.groupId));

  // Today's lessons
  const todayLessons = scheduledLessons
    .filter(l => l.instructorId === myId && l.lessonDate === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Upcoming lessons
  const upcomingLessons = scheduledLessons
    .filter(l => l.instructorId === myId && l.lessonDate > today && l.status !== 'cancelled')
    .sort((a, b) => a.lessonDate.localeCompare(b.lessonDate))
    .slice(0, 5);

  // Cadets at risk
  const riskCadets = myCadets.filter(c => {
    const stats = getPilotStats(c.id);
    return stats.overdue > 0;
  });

  // Awaiting evaluation
  const awaitingEvaluation = assignments.filter(a =>
    a.status === 'needs_review' && a.instructorId === myId
  );

  // Awaiting competency confirmation
  const awaitingValidation = assignments.filter(a =>
    a.status === 'completed' && !a.validated && a.instructorId === myId
  );

  const kpis = [
    { label: 'Мои группы', value: myGroups.length, icon: Users, color: 'bg-primary/10 text-primary' },
    { label: 'Мои курсанты', value: myCadets.length, icon: Shield, color: 'bg-info/10 text-info' },
    { label: 'Занятий сегодня', value: todayLessons.length, icon: Calendar, color: 'bg-success/10 text-success' },
    { label: 'Ожидают оценки', value: awaitingEvaluation.length, icon: ClipboardCheck, color: awaitingEvaluation.length > 0 ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground' },
    { label: 'Ожидают валидации', value: awaitingValidation.length, icon: FileCheck, color: awaitingValidation.length > 0 ? 'bg-accent/10 text-accent' : 'bg-muted text-muted-foreground' },
    { label: 'Курсанты с риском', value: riskCadets.length, icon: AlertTriangle, color: riskCadets.length > 0 ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success' },
  ];

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today schedule */}
        <div className="bg-card rounded-xl p-5 card-shadow lg:col-span-2">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Мои занятия сегодня
          </h3>
          {todayLessons.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет занятий на сегодня</p>
          ) : (
            <div className="space-y-2">
              {todayLessons.map(lesson => {
                const topic = programTopics.find(t => t.id === lesson.topicId);
                const group = trainingGroups.find(g => g.id === lesson.groupId);
                return (
                  <div key={lesson.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{topic?.title}</p>
                      <p className="text-xs text-muted-foreground">{group?.name} · {lesson.location}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-sm font-semibold text-foreground">{lesson.startTime}–{lesson.endTime}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Upcoming */}
          <h4 className="font-medium text-foreground mt-6 mb-3 text-sm">Ближайшие занятия</h4>
          <div className="space-y-2">
            {upcomingLessons.map(lesson => {
              const topic = programTopics.find(t => t.id === lesson.topicId);
              const group = trainingGroups.find(g => g.id === lesson.groupId);
              return (
                <div key={lesson.id} className="flex items-center justify-between py-1.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-foreground truncate">{topic?.title}</p>
                    <p className="text-xs text-muted-foreground">{group?.name}</p>
                  </div>
                  <p className="text-xs text-muted-foreground shrink-0 ml-2">{lesson.lessonDate} {lesson.startTime}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick actions */}
        <div className="bg-card rounded-xl p-5 card-shadow space-y-4">
          <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            Быстрые действия
          </h3>
          <Button variant="outline" className="w-full justify-start gap-2" size="sm"
            onClick={() => navigate('/assessment')}>
            <ClipboardCheck className="w-4 h-4" /> Внести оценку
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2" size="sm"
            onClick={() => navigate('/competencies')}>
            <CheckCircle2 className="w-4 h-4" /> Подтвердить компетенцию
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2" size="sm"
            onClick={() => navigate('/discussion')}>
            <MessageSquare className="w-4 h-4" /> Добавить комментарий
          </Button>

          {/* Risk cadets */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
              Курсанты с риском
            </h4>
            {riskCadets.length === 0 ? (
              <p className="text-xs text-muted-foreground">Нет курсантов с риском</p>
            ) : (
              <div className="space-y-2">
                {riskCadets.slice(0, 4).map(cadet => {
                  const stats = getPilotStats(cadet.id);
                  return (
                    <div key={cadet.id}
                      className="flex items-center justify-between cursor-pointer hover:bg-muted/30 rounded-lg px-2 py-1.5 -mx-2 transition-colors"
                      onClick={() => navigate(`/competencies/${cadet.id}`)}>
                      <p className="text-sm text-foreground">{cadet.lastName} {cadet.firstName}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium">
                        {stats.overdue} просроч.
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* My groups */}
      <div className="bg-card rounded-xl p-5 card-shadow">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            Мои группы
          </h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/training')} className="text-primary">
            Все группы <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {myGroups.map(group => (
            <div key={group.id} className="border border-border rounded-lg p-3 hover:bg-muted/30 transition-colors cursor-pointer"
              onClick={() => navigate('/training/detail')}>
              <p className="text-sm font-semibold text-foreground">{group.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{group.aircraftType}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-muted-foreground">{group.studentsCount} курсантов</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">Активна</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InstructorDashboard;
