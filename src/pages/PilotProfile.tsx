import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { users, programTopics, trainingPrograms, trainingGroups, trainingSessions, qualificationChecks, auditLogs, programModules } from '@/data/mockData';
import { UserTopicAssignment, TopicStatus, STATUS_LABELS, STATUS_COLORS, QUALIFICATION_LABELS, QUALIFICATION_COLORS, TOPIC_CATEGORY_LABELS, LESSON_TYPE_LABELS, CONTROL_TYPE_LABELS } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Pencil, Check, X, Plus, Mail, Phone, MapPin, Calendar, Award, AlertTriangle, FileCheck, Clock, Eye, Camera, Upload, FileText, Download, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import AddRecordForm from '@/components/AddRecordForm';
import SignaturePad from '@/components/SignaturePad';
import { toast } from 'sonner';
import ProfileTopicsTab from '@/components/profile/ProfileTopicsTab';
import ProfileTrainingTab from '@/components/profile/ProfileTrainingTab';
import ProfileDocumentsTab from '@/components/profile/ProfileDocumentsTab';
import ProfileReportDrawer from '@/components/profile/ProfileReportDrawer';

const statuses: TopicStatus[] = ['not_started', 'assigned', 'in_progress', 'completed', 'failed', 'needs_review', 'deferred', 'exempted'];
const tabs = ['Обзор', 'Темы обучения', 'Тренировки', 'Проверки и допуски', 'Документы', 'История'];

const PilotProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { getAssignmentsForUser, getPilotStats, updateAssignment, addAssignment } = useData();

  const [activeTab, setActiveTab] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [reportItem, setReportItem] = useState<{ type: 'topic' | 'session'; id: string } | null>(null);

  const pilot = users.find(u => u.id === id);
  const pilotAssignments = getAssignmentsForUser(id || '');
  const stats = getPilotStats(id || '');
  const canEdit = currentUser?.role === 'admin' || currentUser?.role === 'instructor';
  const isCadet = currentUser?.role === 'cadet';
  const group = trainingGroups.find(g => g.id === pilot?.groupId);
  const program = trainingPrograms.find(p => p.id === pilot?.assignedProgramId);
  const pilotSessions = trainingSessions.filter(s => s.userId === id);
  const pilotChecks = qualificationChecks.filter(c => c.userId === id);
  const pilotAudit = auditLogs.filter(a => a.entityId && pilotAssignments.some(pa => pa.id === a.entityId));

  if (isCadet && currentUser?.id !== id) {
    return <div className="p-8 text-foreground">Доступ запрещён.</div>;
  }
  if (!pilot) return <div className="p-8 text-foreground">Пилот не найден</div>;

  const handlePhotoUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          setPhotoUrl(ev.target?.result as string);
          toast.success('Фото загружено');
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Назад
      </button>

      {/* Profile header */}
      <div className="bg-card rounded-xl card-shadow p-5 mb-5">
        <div className="flex flex-col lg:flex-row gap-5">
          <div className="flex items-start gap-4 flex-1">
            {/* Avatar with photo upload */}
            <div className="relative group">
              {photoUrl ? (
                <img src={photoUrl} alt={pilot.fullName} className="w-20 h-20 rounded-xl object-cover" />
              ) : (
                <div className="w-20 h-20 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
                  {pilot.firstName[0]}{pilot.lastName[0]}
                </div>
              )}
              <button
                onClick={handlePhotoUpload}
                className="absolute inset-0 rounded-xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <Camera className="w-5 h-5 text-white" />
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-xl font-bold text-foreground">{pilot.fullName}</h1>
                <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", QUALIFICATION_COLORS[pilot.qualificationStatus])}>
                  {QUALIFICATION_LABELS[pilot.qualificationStatus]}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-2">{pilot.position} • {pilot.personnelType}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{pilot.email}</span>
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{pilot.phone}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{pilot.baseLocation}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:gap-4">
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Тип ВС</p>
              <p className="font-bold text-foreground">{pilot.aircraftType}</p>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Группа</p>
              <p className="font-bold text-foreground text-sm">{group?.name || '—'}</p>
            </div>
            <div className="text-center p-3 bg-primary/5 rounded-lg border border-primary/20">
              <p className="text-xs text-muted-foreground mb-1">Программа</p>
              <p className="font-bold text-primary text-sm truncate" title={program?.name}>{program?.code || '—'}</p>
              {program && <p className="text-[10px] text-muted-foreground truncate">{program.name}</p>}
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Таб. №</p>
              <p className="font-bold text-foreground font-mono">{pilot.employeeNumber}</p>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 flex items-center gap-4">
          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${stats.percent}%` }} />
          </div>
          <span className="text-lg font-bold text-primary">{stats.percent}%</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-success" /> Завершено: {stats.completed}</span>
          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-info" /> Всего: {stats.total}</span>
          <span className="flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-warning" /> Просрочено: {stats.overdue}</span>
          <span className="flex items-center gap-1"><FileCheck className="w-3.5 h-3.5 text-accent" /> Ожид. валидации: {stats.needsValidation}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 border-b border-border overflow-x-auto">
        {tabs.map((tab, i) => (
          <button key={tab} onClick={() => setActiveTab(i)}
            className={cn("px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap",
              activeTab === i ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {tab}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card rounded-xl card-shadow p-5">
            <h3 className="font-semibold text-foreground mb-3">Личная информация</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">ФИО</span><span className="text-foreground">{pilot.fullName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Должность</span><span className="text-foreground">{pilot.position}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Подразделение</span><span className="text-foreground">{pilot.department}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Дата приёма</span><span className="text-foreground">{pilot.hireDate}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Начало подготовки</span><span className="text-foreground">{pilot.trainingStartDate || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Окончание подготовки</span><span className="text-foreground">{pilot.trainingEndDate || '—'}</span></div>
            </div>
          </div>
          <div className="bg-card rounded-xl card-shadow p-5">
            <h3 className="font-semibold text-foreground mb-3">Программа обучения</h3>
            {program ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Код</span><span className="text-foreground font-mono">{program.code}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Название</span><span className="text-foreground">{program.name}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Тип</span><span className="text-foreground">{program.trainingType}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Всего часов</span><span className="text-foreground">{program.totalHours}ч</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Теория</span><span className="text-foreground">{program.theoryHours}ч</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Тренажер</span><span className="text-foreground">{program.simulatorHours}ч</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Практика</span><span className="text-foreground">{program.practiceHours}ч</span></div>
              </div>
            ) : <p className="text-sm text-muted-foreground">Программа не назначена</p>}
          </div>
        </div>
      )}

      {/* Tab: Topics */}
      {activeTab === 1 && (
        <ProfileTopicsTab
          pilotAssignments={pilotAssignments}
          canEdit={canEdit}
          isCadet={isCadet}
          pilot={pilot}
          onShowAddForm={() => setShowAddForm(true)}
          onViewReport={(id) => setReportItem({ type: 'topic', id })}
          updateAssignment={updateAssignment}
        />
      )}

      {/* Tab: Training Sessions */}
      {activeTab === 2 && (
        <ProfileTrainingTab
          sessions={pilotSessions}
          onViewReport={(id) => setReportItem({ type: 'session', id })}
        />
      )}

      {/* Tab: Qualification Checks */}
      {activeTab === 3 && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип проверки</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Валидно до</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Проверяющий</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Результат</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Документ</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Комментарий</th>
                </tr>
              </thead>
              <tbody>
                {pilotChecks.map(c => {
                  const examiner = users.find(u => u.id === c.examinerId);
                  return (
                    <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-2.5 text-sm text-foreground font-medium">{c.checkType}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.checkDate}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.validUntil}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{examiner?.lastName || '—'}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                          c.result === 'pass' ? 'bg-success/10 text-success' : c.result === 'fail' ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning'
                        )}>{c.result}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                          c.status === 'valid' ? 'bg-success/10 text-success' : c.status === 'expiring' ? 'bg-warning/10 text-warning' : c.status === 'expired' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
                        )}>{c.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground font-mono">{c.documentNumber || '—'}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.comment || '—'}</td>
                    </tr>
                  );
                })}
                {pilotChecks.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">Нет проверок</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Documents */}
      {activeTab === 4 && (
        <ProfileDocumentsTab
          pilotId={id || ''}
          pilotName={pilot.fullName}
          isCadet={isCadet}
        />
      )}

      {/* Tab: Audit History */}
      {activeTab === 5 && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Кто изменил</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Действие</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Поле</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Было</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Стало</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Комментарий</th>
                </tr>
              </thead>
              <tbody>
                {pilotAudit.map(log => (
                  <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(log.changedAt).toLocaleString('ru-RU')}</td>
                    <td className="px-4 py-2.5 text-sm text-foreground">{log.changedBy}</td>
                    <td className="px-4 py-2.5">
                      <span className={cn("text-xs px-2 py-0.5 rounded-full",
                        log.actionType === 'create' ? 'bg-success/10 text-success' : log.actionType === 'update' ? 'bg-info/10 text-info' : 'bg-destructive/10 text-destructive'
                      )}>{log.actionType}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground font-mono">{log.fieldName || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{log.oldValue || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-foreground font-medium">{log.newValue || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{log.comment || '—'}</td>
                  </tr>
                ))}
                {pilotAudit.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Нет записей в истории</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Record Form */}
      {showAddForm && (
        <AddRecordForm
          userId={id || ''}
          programId={pilot.assignedProgramId || 'prog-1'}
          onClose={() => setShowAddForm(false)}
          onSave={(assignment) => {
            addAssignment(assignment);
            setShowAddForm(false);
            toast.success('Запись добавлена');
          }}
        />
      )}

      {/* Report Drawer */}
      {reportItem && (
        <ProfileReportDrawer
          type={reportItem.type}
          itemId={reportItem.id}
          pilotId={id || ''}
          pilotName={pilot.fullName}
          isCadet={isCadet}
          onClose={() => setReportItem(null)}
          updateAssignment={updateAssignment}
        />
      )}
    </div>
  );
};

export default PilotProfile;
