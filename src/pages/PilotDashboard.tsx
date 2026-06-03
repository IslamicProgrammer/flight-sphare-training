import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { supabase } from '@/integrations/supabase/client';
import { users, trainingPrograms, qualificationChecks } from '@/data/mockData';
import { STATUS_LABELS, STATUS_COLORS, QUALIFICATION_LABELS, QUALIFICATION_COLORS } from '@/types';
import { FileText, GraduationCap, ClipboardCheck, Sparkles, ChevronRight, Plane, Calendar, Award } from 'lucide-react';
import { cn } from '@/lib/utils';

type PersonalSource = 'airbus' | 'boeing' | 'cabin';
type PersonalTable = 'pilot_documents_airbus' | 'pilot_documents_boeing' | 'cabin_documents';
type PersonalRow = Record<string, string | number | boolean | null | undefined>;
type PersonalRecord = { source: PersonalSource; row: PersonalRow };

const SOURCE_TABLES: Array<{ source: PersonalSource; table: PersonalTable; aircraft: string }> = [
  { source: 'airbus', table: 'pilot_documents_airbus', aircraft: 'Airbus A320/A330' },
  { source: 'boeing', table: 'pilot_documents_boeing', aircraft: 'Boeing B757/B767' },
  { source: 'cabin', table: 'cabin_documents', aircraft: 'Кабинный экипаж' },
];

const DOC_PREFIXES: Record<PersonalSource, Array<{ prefix: string; label: string }>> = {
  airbus: [
    { prefix: 'certificate', label: 'Свидетельство' }, { prefix: 'validation', label: 'Валидация' },
    { prefix: 'sim_check_320', label: 'Проверка на тренажёре 320' }, { prefix: 'sim_check_330', label: 'Проверка на тренажёре 330' },
    { prefix: 'line_check_320', label: 'Линейная проверка 320' }, { prefix: 'line_check_330', label: 'Линейная проверка 330' },
    { prefix: 'vlek_uzb', label: 'ВЛЭК узб' }, { prefix: 'vlek_ros', label: 'ВЛЭК рос' },
    { prefix: 'crm', label: 'CRM' }, { prefix: 'subp', label: 'СУБП' }, { prefix: 'preflight', label: 'Предполётная подготовка' },
  ],
  boeing: [
    { prefix: 'certificate', label: 'Свидетельство' }, { prefix: 'validation', label: 'Валидация' },
    { prefix: 'id_card', label: 'ID' }, { prefix: 'sim_check', label: 'Проверка на тренажёре' },
    { prefix: 'line_check_767', label: 'Линейная проверка Б-767' }, { prefix: 'line_check_757', label: 'Линейная проверка Б-757' },
    { prefix: 'vlek_uzb', label: 'ВЛЭК узб' }, { prefix: 'vlek_ros', label: 'ВЛЭК рос' },
    { prefix: 'crm', label: 'CRM' }, { prefix: 'subp', label: 'СУБП' }, { prefix: 'preflight', label: 'Предполётная подготовка' },
  ],
  cabin: [
    { prefix: 'certificate', label: 'Свидетельство' }, { prefix: 'validation', label: 'Валидация' },
    { prefix: 'sim_check_320', label: 'Проверка на тренажёре 320' }, { prefix: 'sim_check_330', label: 'Проверка на тренажёре 330' },
    { prefix: 'line_check_320', label: 'Линейная проверка 320' }, { prefix: 'line_check_330', label: 'Линейная проверка 330' },
    { prefix: 'vlek_uzb', label: 'ВЛЭК узб' }, { prefix: 'vlek_ros', label: 'ВЛЭК рос' },
    { prefix: 'crm', label: 'CRM' }, { prefix: 'subp', label: 'СУБП' }, { prefix: 'preflight', label: 'Предполётная подготовка' },
  ],
};

const formatDate = (value?: string | number | boolean | null) => value ? new Date(String(value)).toLocaleDateString('ru-RU') : '—';

const PilotDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { getAssignmentsForUser, getPilotStats } = useData();
  const [personalRecord, setPersonalRecord] = useState<PersonalRecord | null>(null);
  const [personalLoading, setPersonalLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setPersonalLoading(true);
      const normalizedName = user.fullName.trim().toLowerCase();
      const normalizedEmail = user.email.trim().toLowerCase();
      const results = await Promise.all(SOURCE_TABLES.map(async cfg => {
        const query = supabase.from(cfg.table).select('*').limit(1);
        if (user.id) query.eq('auth_user_id', user.id);
        const byId = await query.maybeSingle();
        if (byId.data) return { source: cfg.source, row: byId.data as PersonalRow } as PersonalRecord;

        const byEmail = await supabase.from(cfg.table).select('*').ilike('email', normalizedEmail).limit(1).maybeSingle();
        if (byEmail.data) return { source: cfg.source, row: byEmail.data as PersonalRow } as PersonalRecord;

        const byName = await supabase.from(cfg.table).select('*').ilike('full_name', normalizedName).limit(1).maybeSingle();
        return byName.data ? ({ source: cfg.source, row: byName.data as PersonalRow } as PersonalRecord) : null;
      }));
      setPersonalRecord(results.find(Boolean) || null);
      setPersonalLoading(false);
    })();
  }, [user]);

  // Find pilot record (mock or current user)
  const pilot = useMemo(() => {
    if (!user) return null;
    return users.find(u => u.email === user.email) || user;
  }, [user]);

  if (!pilot) return <div className="p-8">Загрузка...</div>;

  const assignments = getAssignmentsForUser(pilot.id);
  const stats = getPilotStats(pilot.id);
  const program = trainingPrograms.find(p => p.id === pilot.assignedProgramId);
  const checks = qualificationChecks.filter(c => c.userId === pilot.id);

  // Documents (mock — based on qualification checks as documents)
  const documents = personalRecord
    ? DOC_PREFIXES[personalRecord.source].map(d => ({
      id: d.prefix,
      name: d.label,
      date: personalRecord.row[`${d.prefix}_issue_date`],
      status: personalRecord.row[`${d.prefix}_expiry_date`] ? 'pass' : 'pending',
      expires: personalRecord.row[`${d.prefix}_expiry_date`],
    })).filter(d => d.date || d.expires)
    : checks.map(c => ({
      id: c.id,
      name: c.checkType,
      date: c.checkDate,
      status: c.result,
      expires: c.validUntil,
    }));

  // Tests (mock — assignments with control)
  const completedTests = assignments.filter(a => a.status === 'completed');
  const pendingTests = assignments.filter(a => a.status === 'in_progress' || a.status === 'assigned');

  // Forms (mock — completed assignments treated as forms)
  const filledForms = assignments.filter(a => a.status === 'completed').slice(0, 5);

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Добро пожаловать, {pilot.firstName}</h1>
          <p className="text-muted-foreground mt-1">
            {personalRecord ? `${personalRecord.row.position || pilot.position} · ${SOURCE_TABLES.find(s => s.source === personalRecord.source)?.aircraft}` : `${pilot.position} · ${pilot.aircraftType} · база ${pilot.baseLocation}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn('px-3 py-1.5 rounded-full text-xs font-medium', QUALIFICATION_COLORS[pilot.qualificationStatus])}>
            {QUALIFICATION_LABELS[pilot.qualificationStatus]}
          </span>
          <button
            onClick={() => navigate('/e-market')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition"
          >
            <Sparkles className="w-4 h-4" /> E-Market
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard icon={FileText} label="Документы" value={documents.length} accent="info" />
        <KpiCard icon={GraduationCap} label="Программы обучения" value={program ? 1 : 0} accent="primary" />
        <KpiCard icon={ClipboardCheck} label="Пройденные тесты" value={completedTests.length} accent="success" />
        <KpiCard icon={Award} label="Заполненные бланки" value={filledForms.length} accent="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Documents */}
        <Section title="Мои документы" icon={FileText}>
          {personalLoading ? (
            <Empty text="Загрузка документов..." />
          ) : documents.length === 0 ? (
            <Empty text="Данные личного дела не найдены" />
          ) : (
            <ul className="divide-y divide-border">
              {documents.slice(0, 6).map(d => (
                <li key={d.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium text-foreground">{d.name}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <Calendar className="w-3 h-3" /> {formatDate(d.date)}
                      {d.expires && <span>· действителен до {formatDate(d.expires)}</span>}
                    </div>
                  </div>
                  <span className={cn(
                    'text-xs px-2 py-0.5 rounded-full font-medium',
                    d.status === 'pass' ? 'bg-success/10 text-success' :
                    d.status === 'fail' ? 'bg-destructive/10 text-destructive' :
                    'bg-muted text-muted-foreground'
                  )}>
                    {d.status === 'pass' ? 'Действует' : d.status === 'fail' ? 'Не сдан' : 'Ожидает'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {/* Programs */}
        <Section title="Программа обучения" icon={GraduationCap}>
          {!program ? (
            <Empty text="Программа не назначена" />
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-border p-4 bg-muted/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-foreground">{program.name}</span>
                  <span className="text-xs text-muted-foreground">{program.code}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-3">{program.description}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Прогресс</span>
                  <span className="font-medium">{stats.percent}%</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${stats.percent}%` }} />
                </div>
                <div className="flex gap-3 mt-3 text-xs text-muted-foreground">
                  <span>Тем: {stats.total}</span>
                  <span>Завершено: {stats.completed}</span>
                  <span>В процессе: {pendingTests.length}</span>
                </div>
              </div>
            </div>
          )}
        </Section>

        {/* Tests */}
        <Section title="Пройденные тесты" icon={ClipboardCheck}>
          {completedTests.length === 0 ? (
            <Empty text="Нет завершённых тестов" />
          ) : (
            <ul className="divide-y divide-border">
              {completedTests.slice(0, 6).map(t => (
                <li key={t.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium text-foreground">Тест #{t.topicId}</div>
                    <div className="text-xs text-muted-foreground">{t.completionDate || '—'}</div>
                  </div>
                  <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', STATUS_COLORS[t.status])}>
                    {STATUS_LABELS[t.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {/* Forms */}
        <Section title="Заполненные бланки" icon={Award}>
          {filledForms.length === 0 ? (
            <Empty text="Бланки не заполнены" />
          ) : (
            <ul className="divide-y divide-border">
              {filledForms.map(f => (
                <li key={f.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium text-foreground">Бланк по теме #{f.topicId}</div>
                    <div className="text-xs text-muted-foreground">{f.completionDate || f.assignedDate}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {/* E-Market quick access */}
      <div
        onClick={() => navigate('/e-market')}
        className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-6 cursor-pointer hover:shadow-lg transition group"
      >
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
              <Plane className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="text-lg font-bold text-foreground">E-Market</div>
              <p className="text-sm text-muted-foreground">Обмен рейсами и заявки на отпуск</p>
            </div>
          </div>
          <ChevronRight className="w-6 h-6 text-muted-foreground group-hover:translate-x-1 transition" />
        </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{ icon: React.ElementType; label: string; value: number; accent: 'info' | 'primary' | 'success' | 'warning' }> = ({ icon: Icon, label, value, accent }) => {
  const accentMap = {
    info: 'bg-info/10 text-info',
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
  };
  return (
    <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3">
      <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center', accentMap[accent])}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-2xl font-bold text-foreground leading-tight">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
};

const Section: React.FC<{ title: string; icon: React.ElementType; children: React.ReactNode }> = ({ title, icon: Icon, children }) => (
  <div className="rounded-2xl border border-border bg-card p-5">
    <div className="flex items-center gap-2 mb-4">
      <Icon className="w-4 h-4 text-muted-foreground" />
      <h3 className="font-semibold text-foreground">{title}</h3>
    </div>
    {children}
  </div>
);

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <div className="text-sm text-muted-foreground text-center py-6">{text}</div>
);

export default PilotDashboard;
