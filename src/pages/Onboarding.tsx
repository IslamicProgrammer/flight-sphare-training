import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Plus, Copy, Download, FileText, Image as ImageIcon, X, Search,
  Users, FileCheck, Brain, Shield, Plane, KeyRound, Briefcase, LayoutDashboard,
  CheckCircle2, XCircle, Clock, Eye,
} from 'lucide-react';
import { toast } from 'sonner';
import { exportLongFormToPdf } from '@/lib/pdfExport';
import { supabase } from '@/integrations/supabase/client';

/* ============================================================================
   ТИПЫ И КОНСТАНТЫ
   ========================================================================== */

type Stage = 'resume' | 'crm' | 'psych' | 'sb' | 'pa' | 'permit' | 'employment' | 'done';

const STAGE_LABELS: Record<Stage, string> = {
  resume: 'Резюме',
  crm: 'CRM',
  psych: 'Психолог',
  sb: 'СБ',
  pa: 'Pilot Assessment',
  permit: 'Разрешение',
  employment: 'Трудоустройство',
  done: 'Завершено',
};

const STAGE_ORDER: Stage[] = ['resume', 'crm', 'psych', 'sb', 'pa', 'permit', 'employment', 'done'];

const POSITIONS_KEY = 'onboarding_positions_v1';
const DEFAULT_POSITIONS = [
  'Пилот A-319/320/321/A-330',
  'Пилот Boeing 757/767',
  'Бортпроводник',
];

const loadPositions = (): string[] => {
  try {
    const raw = localStorage.getItem(POSITIONS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_POSITIONS;
  } catch {
    return DEFAULT_POSITIONS;
  }
};
const savePositions = (p: string[]) => {
  try { localStorage.setItem(POSITIONS_KEY, JSON.stringify(p)); } catch { /* noop */ }
};

interface Candidate {
  id: string;
  full_name: string;
  position: string;
  current_stage: Stage;
  resume_status: string | null;
  resume_date: string | null;
  resume_form_url: string | null;
  resume_cv_url: string | null;
  crm_status: string | null;
  crm_date: string | null;
  crm_test_result: string | null;
  crm_interview_result: string | null;
  crm_interview_at: string | null;
  crm_interviewer: string | null;
  psych_status: string | null;
  psych_date: string | null;
  psych_record_id: string | null;
  sb_status: string | null;
  sb_date: string | null;
  sb_notes: string | null;
  pa_status: string | null;
  pa_date: string | null;
  pa_theory_score: string | null;
  pa_practice_score: string | null;
  permit_status: string | null;
  permit_date: string | null;
  permit_notes: string | null;
  employment_status: string | null;
  employment_date: string | null;
  employment_contract_url: string | null;
  created_at: string;
  updated_at: string;
}

/* ============================================================================
   ПСИХОЛОГ — типы (как было)
   ========================================================================== */

type SectionKey = 'main' | 's11' | 's12' | 's13' | 's14' | 's15' | 's16' | 's17';
interface NeuroRow { name: string; score: number | ''; }
interface PsychRecord {
  id: string;
  createdAt: string;
  pilotId: string;
  pilotName: string;
  date: string;
  aircraftType: string;
  flightHours: string;
  sections: Record<SectionKey, string>;
  images: Record<SectionKey, string[]>;
  neuro: NeuroRow[];
  conclusion: 'recommended' | 'not_recommended' | '';
  conclusionText: string;
  candidateId?: string;
}

const SECTION_LABELS: Record<SectionKey, string> = {
  main: '1. Основная характеристика',
  s11: '1.1. Характеристика уровня развития когнитивных профессионально важных качеств',
  s12: '1.2. Оценка характерологических особенностей и личностных профессионально важных качеств. Коммуникативные способности',
  s13: '1.3. Оценка мотивации',
  s14: '1.4. Прогноз успешности',
  s15: '1.5. Особенности поведения в стрессовых ситуациях',
  s16: '1.6. Оценка операторских способностей',
  s17: '1.7. Особенности формирования двигательных навыков',
};
const DEFAULT_NEURO: NeuroRow[] = [
  { name: 'Демонстративность', score: 0 },
  { name: 'Застревание', score: 0 },
  { name: 'Педантичность', score: 0 },
  { name: 'Возбудимость', score: 0 },
  { name: 'Гипертимность', score: 0 },
  { name: 'Дистимность', score: 0 },
  { name: 'Тревожность', score: 0 },
  { name: 'Экзальтированность', score: 0 },
  { name: 'Эмотивность', score: 0 },
  { name: 'Циклотимность', score: 0 },
];
const PSYCH_STORAGE = 'onboarding_psych_records_v1';
const loadPsych = (): PsychRecord[] => {
  try { const r = localStorage.getItem(PSYCH_STORAGE); return r ? JSON.parse(r) : []; } catch { return []; }
};
const savePsych = (rs: PsychRecord[]) => { try { localStorage.setItem(PSYCH_STORAGE, JSON.stringify(rs)); } catch { /* noop */ } };
const emptySections = (): Record<SectionKey, string> => ({ main: '', s11: '', s12: '', s13: '', s14: '', s15: '', s16: '', s17: '' });
const emptyImages = (): Record<SectionKey, string[]> => ({ main: [], s11: [], s12: [], s13: [], s14: [], s15: [], s16: [], s17: [] });

/* ============================================================================
   УТИЛИТЫ
   ========================================================================== */

const todayIso = () => new Date().toISOString().slice(0, 10);
const formatDateRu = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('ru-RU');
};
const formatDateTimeRu = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const stageBadgeClass = (s: Stage) => {
  switch (s) {
    case 'done': return 'bg-green-500/15 text-green-600 border-green-500/30';
    case 'employment': return 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30';
    case 'permit': return 'bg-blue-500/15 text-blue-600 border-blue-500/30';
    case 'pa': return 'bg-indigo-500/15 text-indigo-600 border-indigo-500/30';
    case 'sb': return 'bg-amber-500/15 text-amber-600 border-amber-500/30';
    case 'psych': return 'bg-violet-500/15 text-violet-600 border-violet-500/30';
    case 'crm': return 'bg-cyan-500/15 text-cyan-600 border-cyan-500/30';
    default: return 'bg-muted text-muted-foreground border-border';
  }
};

const advanceStage = (current: Stage): Stage => {
  const idx = STAGE_ORDER.indexOf(current);
  if (idx < 0 || idx >= STAGE_ORDER.length - 1) return current;
  return STAGE_ORDER[idx + 1];
};

/* ============================================================================
   ОСНОВНОЙ КОМПОНЕНТ
   ========================================================================== */

const Onboarding: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [positions, setPositions] = useState<string[]>(loadPositions());

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('onboarding_candidates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast.error('Ошибка загрузки: ' + error.message);
      setLoading(false);
      return;
    }
    setCandidates((data || []) as Candidate[]);
    setLoading(false);
  };

  const updateCandidate = async (id: string, patch: Partial<Candidate>) => {
    const { error } = await supabase.from('onboarding_candidates').update(patch).eq('id', id);
    if (error) { toast.error('Ошибка сохранения: ' + error.message); return false; }
    await fetchCandidates();
    return true;
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">IV. Onboarding</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Управление процессом приёма кандидатов: от резюме до трудоустройства
        </p>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="dashboard"><LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />Dashboard</TabsTrigger>
          <TabsTrigger value="resume"><FileCheck className="w-3.5 h-3.5 mr-1.5" />Резюме</TabsTrigger>
          <TabsTrigger value="psych"><Brain className="w-3.5 h-3.5 mr-1.5" />Психолог</TabsTrigger>
          <TabsTrigger value="crm"><Users className="w-3.5 h-3.5 mr-1.5" />CRM</TabsTrigger>
          <TabsTrigger value="sb"><Shield className="w-3.5 h-3.5 mr-1.5" />СБ</TabsTrigger>
          <TabsTrigger value="pa"><Plane className="w-3.5 h-3.5 mr-1.5" />Pilot Assessment</TabsTrigger>
          <TabsTrigger value="permit"><KeyRound className="w-3.5 h-3.5 mr-1.5" />Разрешение</TabsTrigger>
          <TabsTrigger value="employment"><Briefcase className="w-3.5 h-3.5 mr-1.5" />Трудоустройство</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <DashboardTab candidates={candidates} loading={loading} />
        </TabsContent>
        <TabsContent value="resume">
          <ResumeTab
            candidates={candidates}
            positions={positions}
            setPositions={(p) => { setPositions(p); savePositions(p); }}
            onChange={fetchCandidates}
            onUpdate={updateCandidate}
          />
        </TabsContent>
        <TabsContent value="psych">
          <PsychTab candidates={candidates} onUpdate={updateCandidate} />
        </TabsContent>
        <TabsContent value="crm">
          <CrmTab candidates={candidates} onUpdate={updateCandidate} />
        </TabsContent>
        <TabsContent value="sb">
          <StageGenericTab
            candidates={candidates}
            stage="sb"
            title="Служба безопасности (СБ)"
            statusField="sb_status"
            dateField="sb_date"
            notesField="sb_notes"
            notesLabel="Комментарий СБ"
            requiredPrevStage="psych"
            onUpdate={updateCandidate}
          />
        </TabsContent>
        <TabsContent value="pa">
          <PilotAssessmentTab candidates={candidates} onUpdate={updateCandidate} />
        </TabsContent>
        <TabsContent value="permit">
          <PermitTab candidates={candidates} onUpdate={updateCandidate} />
        </TabsContent>
        <TabsContent value="employment">
          <EmploymentTab candidates={candidates} onUpdate={updateCandidate} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Onboarding;

/* ============================================================================
   DASHBOARD
   ========================================================================== */

const DashboardTab: React.FC<{ candidates: Candidate[]; loading: boolean }> = ({ candidates, loading }) => {
  const [search, setSearch] = useState('');
  const [openCandidate, setOpenCandidate] = useState<Candidate | null>(null);

  const counts = useMemo(() => {
    const c: Record<Stage, number> = { resume: 0, crm: 0, psych: 0, sb: 0, pa: 0, permit: 0, employment: 0, done: 0 };
    candidates.forEach(x => { c[x.current_stage] = (c[x.current_stage] || 0) + 1; });
    return c;
  }, [candidates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(c => c.full_name.toLowerCase().includes(q) || c.position.toLowerCase().includes(q));
  }, [candidates, search]);

  const STAGE_ICONS: Record<Stage, React.ElementType> = {
    resume: FileCheck, crm: Users, psych: Brain, sb: Shield, pa: Plane, permit: KeyRound, employment: Briefcase, done: CheckCircle2,
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {STAGE_ORDER.map(s => {
          const Icon = STAGE_ICONS[s];
          return (
            <Card key={s} className="p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{STAGE_LABELS[s]}</span>
              </div>
              <div className="text-2xl font-bold text-foreground">{counts[s] || 0}</div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-foreground">Все кандидаты</h3>
          <div className="relative w-72 max-w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Поиск по ФИО или должности..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        {loading ? (
          <div className="text-sm text-muted-foreground py-8 text-center">Загрузка...</div>
        ) : filtered.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">Кандидатов не найдено</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 px-2">ФИО</th>
                  <th className="py-2 px-2">Должность</th>
                  <th className="py-2 px-2">Текущий этап</th>
                  <th className="py-2 px-2">Обновлено</th>
                  <th className="py-2 px-2 text-right">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id} className="border-b border-border hover:bg-muted/30">
                    <td className="py-2 px-2 font-medium text-foreground">{c.full_name}</td>
                    <td className="py-2 px-2 text-muted-foreground">{c.position}</td>
                    <td className="py-2 px-2">
                      <Badge variant="outline" className={stageBadgeClass(c.current_stage)}>
                        {STAGE_LABELS[c.current_stage]}
                      </Badge>
                    </td>
                    <td className="py-2 px-2 text-muted-foreground text-xs">{formatDateTimeRu(c.updated_at)}</td>
                    <td className="py-2 px-2 text-right">
                      <Button size="sm" variant="outline" onClick={() => setOpenCandidate(c)}>
                        <Eye className="w-3.5 h-3.5 mr-1.5" />Открыть досье
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CandidateDossier candidate={openCandidate} onClose={() => setOpenCandidate(null)} />
    </div>
  );
};

/* досье */
const CandidateDossier: React.FC<{ candidate: Candidate | null; onClose: () => void }> = ({ candidate, onClose }) => {
  if (!candidate) return null;
  const stages: { key: Stage; status: string | null; date: string | null }[] = [
    { key: 'resume', status: candidate.resume_status, date: candidate.resume_date },
    { key: 'crm', status: candidate.crm_status, date: candidate.crm_date },
    { key: 'psych', status: candidate.psych_status, date: candidate.psych_date },
    { key: 'sb', status: candidate.sb_status, date: candidate.sb_date },
    { key: 'pa', status: candidate.pa_status, date: candidate.pa_date },
    { key: 'permit', status: candidate.permit_status, date: candidate.permit_date },
    { key: 'employment', status: candidate.employment_status, date: candidate.employment_date },
  ];
  const renderStatusIcon = (s: string | null) => {
    if (!s) return <Clock className="w-4 h-4 text-muted-foreground" />;
    if (s === 'passed' || s === 'matched' || s === 'approved' || s === 'recommended' || s === 'hired')
      return <CheckCircle2 className="w-4 h-4 text-green-600" />;
    if (s === 'failed' || s === 'rejected' || s === 'not_matched' || s === 'not_recommended')
      return <XCircle className="w-4 h-4 text-red-600" />;
    return <Clock className="w-4 h-4 text-amber-600" />;
  };
  return (
    <Dialog open={!!candidate} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Досье: {candidate.full_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">{candidate.position}</div>
          <Badge variant="outline" className={stageBadgeClass(candidate.current_stage)}>
            Текущий этап: {STAGE_LABELS[candidate.current_stage]}
          </Badge>
          <div className="mt-4 space-y-2">
            {stages.map(s => (
              <div key={s.key} className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div className="flex items-center gap-3">
                  {renderStatusIcon(s.status)}
                  <div>
                    <p className="text-sm font-medium text-foreground">{STAGE_LABELS[s.key]}</p>
                    <p className="text-xs text-muted-foreground">{s.status || 'Не пройден'}</p>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">{formatDateRu(s.date)}</div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ============================================================================
   РЕЗЮМЕ
   ========================================================================== */

const ResumeTab: React.FC<{
  candidates: Candidate[];
  positions: string[];
  setPositions: (p: string[]) => void;
  onChange: () => void;
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, positions, setPositions, onChange, onUpdate }) => {
  const [open, setOpen] = useState(false);
  const [posMgr, setPosMgr] = useState(false);
  const [newPos, setNewPos] = useState('');
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    positions.forEach(p => c[p] = 0);
    candidates.forEach(x => { c[x.position] = (c[x.position] || 0) + 1; });
    return c;
  }, [candidates, positions]);

  const uploadFile = async (file: File, prefix: string): Promise<string | null> => {
    const path = `${prefix}/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage.from('onboarding').upload(path, file);
    if (error) { toast.error('Ошибка загрузки файла: ' + error.message); return null; }
    const { data } = supabase.storage.from('onboarding').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Введите ФИО'); return; }
    if (!position) { toast.error('Выберите должность'); return; }
    setSaving(true);
    let formUrl: string | null = null;
    let cvUrl: string | null = null;
    if (formFile) formUrl = await uploadFile(formFile, 'forms');
    if (cvFile) cvUrl = await uploadFile(cvFile, 'cv');
    const { error } = await supabase.from('onboarding_candidates').insert({
      full_name: name.trim(),
      position,
      current_stage: 'resume',
      resume_status: 'pending',
      resume_date: new Date().toISOString(),
      resume_form_url: formUrl,
      resume_cv_url: cvUrl,
    });
    setSaving(false);
    if (error) { toast.error('Ошибка: ' + error.message); return; }
    toast.success('Кандидат добавлен');
    setOpen(false);
    setName(''); setPosition(''); setFormFile(null); setCvFile(null);
    onChange();
  };

  const setStatus = async (c: Candidate, status: 'matched' | 'not_matched') => {
    const patch: Partial<Candidate> = { resume_status: status, resume_date: new Date().toISOString() };
    if (status === 'matched') patch.current_stage = c.current_stage === 'resume' ? 'crm' : c.current_stage;
    await onUpdate(c.id, patch);
    toast.success(status === 'matched' ? 'Соответствует — переведён в CRM' : 'Отмечено: не соответствует');
  };

  const list = candidates;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {positions.map(p => (
          <Card key={p} className="p-4">
            <p className="text-xs text-muted-foreground mb-1">{p}</p>
            <p className="text-2xl font-bold text-foreground">{counts[p] || 0}</p>
            <p className="text-xs text-muted-foreground mt-1">резюме всего</p>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Все резюме</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPosMgr(true)}>Должности</Button>
          <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1.5" />Добавить запись</Button>
        </div>
      </div>

      <Card className="p-4">
        {list.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">Резюме не добавлены</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 px-2">ФИО</th>
                  <th className="py-2 px-2">Должность</th>
                  <th className="py-2 px-2">Файлы</th>
                  <th className="py-2 px-2">Статус</th>
                  <th className="py-2 px-2 text-right">Действия</th>
                </tr>
              </thead>
              <tbody>
                {list.map(c => (
                  <tr key={c.id} className="border-b border-border hover:bg-muted/30">
                    <td className="py-2 px-2 font-medium text-foreground">{c.full_name}</td>
                    <td className="py-2 px-2 text-muted-foreground">{c.position}</td>
                    <td className="py-2 px-2 space-x-2">
                      {c.resume_form_url && <a href={c.resume_form_url} target="_blank" rel="noreferrer" className="text-primary hover:underline text-xs">Форма</a>}
                      {c.resume_cv_url && <a href={c.resume_cv_url} target="_blank" rel="noreferrer" className="text-primary hover:underline text-xs">Резюме</a>}
                      {!c.resume_form_url && !c.resume_cv_url && <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                    <td className="py-2 px-2">
                      {c.resume_status === 'matched' ? (
                        <Badge className="bg-green-500/15 text-green-600 border-green-500/30" variant="outline">Соответствует</Badge>
                      ) : c.resume_status === 'not_matched' ? (
                        <Badge className="bg-red-500/15 text-red-600 border-red-500/30" variant="outline">Не соответствует</Badge>
                      ) : (
                        <Badge variant="outline">На рассмотрении</Badge>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => setStatus(c, 'matched')}>
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setStatus(c, 'not_matched')}>
                        <XCircle className="w-3.5 h-3.5 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Новое резюме</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>ФИО</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Иванов Иван Иванович" />
            </div>
            <div>
              <Label>Должность</Label>
              <Select value={position} onValueChange={setPosition}>
                <SelectTrigger><SelectValue placeholder="Выберите должность" /></SelectTrigger>
                <SelectContent>
                  {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Форма (файл)</Label>
              <Input type="file" onChange={e => setFormFile(e.target.files?.[0] || null)} />
            </div>
            <div>
              <Label>Резюме (файл)</Label>
              <Input type="file" onChange={e => setCvFile(e.target.files?.[0] || null)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Positions manager */}
      <Dialog open={posMgr} onOpenChange={setPosMgr}>
        <DialogContent>
          <DialogHeader><DialogTitle>Должности</DialogTitle></DialogHeader>
          <div className="space-y-2">
            {positions.map((p, i) => (
              <div key={i} className="flex items-center justify-between border border-border rounded-lg px-3 py-2">
                <span className="text-sm">{p}</span>
                <Button size="sm" variant="ghost" onClick={() => setPositions(positions.filter((_, idx) => idx !== i))}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <Input value={newPos} onChange={e => setNewPos(e.target.value)} placeholder="Новая должность" />
              <Button onClick={() => { if (newPos.trim()) { setPositions([...positions, newPos.trim()]); setNewPos(''); } }}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ============================================================================
   CRM
   ========================================================================== */

const CrmTab: React.FC<{
  candidates: Candidate[];
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, onUpdate }) => {
  const eligible = candidates.filter(c => c.resume_status === 'matched');
  const inCrm = candidates.filter(c => c.crm_status || c.current_stage === 'crm');
  const [open, setOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [pickId, setPickId] = useState('');
  const [test, setTest] = useState('');
  const [interview, setInterview] = useState('');
  const [pass, setPass] = useState<'passed' | 'failed' | ''>('');

  // Schedule dialog state
  const [schPickId, setSchPickId] = useState('');
  const [schDate, setSchDate] = useState('');
  const [schInterviewer, setSchInterviewer] = useState('');

  const handleSave = async () => {
    if (!pickId) { toast.error('Выберите кандидата'); return; }
    if (!pass) { toast.error('Укажите итоговый результат'); return; }
    const c = candidates.find(x => x.id === pickId);
    if (!c) return;
    const patch: Partial<Candidate> = {
      crm_status: pass,
      crm_date: new Date().toISOString(),
      crm_test_result: test,
      crm_interview_result: interview,
    };
    if (pass === 'passed') patch.current_stage = 'psych';
    await onUpdate(c.id, patch);
    toast.success('CRM-запись сохранена');
    setOpen(false);
    setPickId(''); setTest(''); setInterview(''); setPass('');
  };

  const handleSchedule = async () => {
    if (!schPickId) { toast.error('Выберите кандидата'); return; }
    if (!schDate) { toast.error('Укажите дату и время'); return; }
    if (!schInterviewer.trim()) { toast.error('Укажите интервьюера'); return; }
    await onUpdate(schPickId, {
      crm_interview_at: new Date(schDate).toISOString(),
      crm_interviewer: schInterviewer.trim(),
    });
    toast.success('Собеседование запланировано');
    setScheduleOpen(false);
    setSchPickId(''); setSchDate(''); setSchInterviewer('');
  };

  const upcoming = candidates
    .filter(c => c.crm_interview_at && new Date(c.crm_interview_at) >= new Date(Date.now() - 86400000))
    .sort((a, b) => new Date(a.crm_interview_at!).getTime() - new Date(b.crm_interview_at!).getTime());

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Доступно для CRM</p>
          <p className="text-2xl font-bold text-foreground">{eligible.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Прошли CRM</p>
          <p className="text-2xl font-bold text-green-600">{candidates.filter(c => c.crm_status === 'passed').length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Не прошли</p>
          <p className="text-2xl font-bold text-red-600">{candidates.filter(c => c.crm_status === 'failed').length}</p>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">CRM</h3>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setScheduleOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />Запланировать встречу
          </Button>
          <Button onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />Добавить запись
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <h4 className="text-xs font-semibold text-muted-foreground mb-3">Расписание собеседований</h4>
        {upcoming.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">Нет запланированных</p>
        ) : (
          <div className="space-y-2">
            {upcoming.map(c => (
              <div key={c.id} className="flex items-center justify-between p-2 border border-border rounded-lg">
                <div>
                  <p className="text-sm font-medium">{c.full_name}</p>
                  <p className="text-xs text-muted-foreground">Интервьюер: {c.crm_interviewer || '—'}</p>
                </div>
                <div className="text-xs text-muted-foreground">{formatDateTimeRu(c.crm_interview_at)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h4 className="text-xs font-semibold text-muted-foreground mb-3">Записи</h4>
        {inCrm.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Нет записей</p>
        ) : (
          <div className="divide-y divide-border">
            {inCrm.map(c => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{c.full_name}</p>
                  <p className="text-xs text-muted-foreground">{c.position} • {formatDateRu(c.crm_date)}</p>
                </div>
                <Badge variant="outline" className={c.crm_status === 'passed' ? 'bg-green-500/15 text-green-600 border-green-500/30' : c.crm_status === 'failed' ? 'bg-red-500/15 text-red-600 border-red-500/30' : ''}>
                  {c.crm_status === 'passed' ? 'Прошёл' : c.crm_status === 'failed' ? 'Не прошёл' : 'В процессе'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>CRM — новая запись</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Кандидат (из тех, кто соответствует требованиям HR)</Label>
              <Select value={pickId} onValueChange={setPickId}>
                <SelectTrigger><SelectValue placeholder="Выберите кандидата" /></SelectTrigger>
                <SelectContent>
                  {eligible.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name} — {c.position}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Результаты теста</Label>
              <Textarea rows={3} value={test} onChange={e => setTest(e.target.value)} />
            </div>
            <div>
              <Label>Результаты собеседования</Label>
              <Textarea rows={3} value={interview} onChange={e => setInterview(e.target.value)} />
            </div>
            <div>
              <Label>Итог</Label>
              <Select value={pass} onValueChange={(v) => setPass(v as 'passed' | 'failed')}>
                <SelectTrigger><SelectValue placeholder="Выберите результат" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="passed">Прошёл</SelectItem>
                  <SelectItem value="failed">Не прошёл</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Запланировать собеседование</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Кандидат</Label>
              <Select value={schPickId} onValueChange={setSchPickId}>
                <SelectTrigger><SelectValue placeholder="Выберите кандидата" /></SelectTrigger>
                <SelectContent>
                  {eligible.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">Нет доступных</div>}
                  {eligible.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name} — {c.position}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Дата и время</Label>
              <Input type="datetime-local" value={schDate} onChange={e => setSchDate(e.target.value)} />
            </div>
            <div>
              <Label>Интервьюер</Label>
              <Input value={schInterviewer} onChange={e => setSchInterviewer(e.target.value)} placeholder="ФИО сотрудника CRM" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleOpen(false)}>Отмена</Button>
            <Button onClick={handleSchedule}>Запланировать</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ============================================================================
   ПСИХОЛОГ (старый функционал + интеграция с кандидатами)
   ========================================================================== */

const PsychTab: React.FC<{
  candidates: Candidate[];
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, onUpdate }) => {
  const eligible = candidates.filter(c => c.crm_status === 'passed');
  const [records, setRecords] = useState<PsychRecord[]>(() => loadPsych());
  const [open, setOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const [pickCandidateId, setPickCandidateId] = useState('');
  const [pilotName, setPilotName] = useState('');
  const [date, setDate] = useState(todayIso());
  const [aircraftType, setAircraftType] = useState('');
  const [flightHours, setFlightHours] = useState('');
  const [sections, setSections] = useState<Record<SectionKey, string>>(emptySections());
  const [images, setImages] = useState<Record<SectionKey, string[]>>(emptyImages());
  const [neuro, setNeuro] = useState<NeuroRow[]>(DEFAULT_NEURO.map(n => ({ ...n })));
  const [conclusion, setConclusion] = useState<'recommended' | 'not_recommended' | ''>('');
  const [conclusionText, setConclusionText] = useState('');

  const reportRef = useRef<HTMLDivElement>(null);
  const previewRecord = records.find(r => r.id === previewId) || null;

  const resetForm = () => {
    setPickCandidateId(''); setPilotName(''); setDate(todayIso()); setAircraftType(''); setFlightHours('');
    setSections(emptySections()); setImages(emptyImages());
    setNeuro(DEFAULT_NEURO.map(n => ({ ...n })));
    setConclusion(''); setConclusionText('');
  };

  const handleAddImage = (key: SectionKey, files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = e => {
        const url = e.target?.result as string;
        setImages(prev => ({ ...prev, [key]: [...prev[key], url] }));
      };
      reader.readAsDataURL(file);
    });
  };
  const removeImage = (key: SectionKey, idx: number) => {
    setImages(prev => ({ ...prev, [key]: prev[key].filter((_, i) => i !== idx) }));
  };

  const handleSave = async () => {
    if (!pickCandidateId) { toast.error('Выберите кандидата'); return; }
    if (!conclusion) { toast.error('Укажите вывод'); return; }
    const c = candidates.find(x => x.id === pickCandidateId);
    if (!c) return;
    const rec: PsychRecord = {
      id: `psy-${Date.now()}`,
      createdAt: new Date().toISOString(),
      pilotId: c.id,
      pilotName: c.full_name,
      candidateId: c.id,
      date, aircraftType, flightHours,
      sections, images, neuro, conclusion, conclusionText,
    };
    const next = [rec, ...records];
    setRecords(next); savePsych(next);

    const patch: Partial<Candidate> = {
      psych_status: conclusion,
      psych_date: new Date().toISOString(),
      psych_record_id: rec.id,
    };
    if (conclusion === 'recommended') patch.current_stage = 'sb';
    await onUpdate(c.id, patch);

    toast.success('Запись сохранена');
    setOpen(false);
    resetForm();
  };

  const buildPlainText = (r: PsychRecord) => {
    const lines: string[] = [];
    lines.push('РЕЗУЛЬТАТЫ ПСИХОЛОГИЧЕСКОГО ОБСЛЕДОВАНИЯ КАНДИДАТА', '');
    lines.push(`ФИО: ${r.pilotName}`);
    lines.push(`Дата: ${formatDateRu(r.date)}`);
    lines.push(`Тип: ${r.aircraftType}`);
    lines.push(`Налет: ${r.flightHours}`, '');
    (Object.keys(SECTION_LABELS) as SectionKey[]).forEach(k => {
      lines.push(SECTION_LABELS[k]); lines.push(r.sections[k] || '—'); lines.push('');
    });
    lines.push('2. Дополнительная характеристика', '2.1. Нейропсихологическая диагностика');
    r.neuro.forEach(n => lines.push(`${n.name} — ${n.score}`));
    lines.push('', `Вывод: ${r.conclusion === 'recommended' ? 'Рекомендован' : 'Не рекомендован'}`);
    if (r.conclusionText) lines.push(r.conclusionText);
    return lines.join('\n');
  };

  const handleCopy = async (r: PsychRecord) => {
    try { await navigator.clipboard.writeText(buildPlainText(r)); toast.success('Скопировано'); } catch { toast.error('Не удалось'); }
  };

  const handleGeneratePdf = async (r: PsychRecord) => {
    setPreviewId(r.id);
    await new Promise(res => setTimeout(res, 250));
    const el = reportRef.current;
    if (!el) { toast.error('Не удалось'); return; }
    try {
      await exportLongFormToPdf(el, {
        fileName: `Психологическое_обследование_${r.pilotName.replace(/\s+/g, '_')}.pdf`,
        docNumber: 'MF.FLT3-03-01',
        headerTitle: 'РЕЗУЛЬТАТЫ ПСИХОЛОГИЧЕСКОГО ОБСЛЕДОВАНИЯ КАНДИДАТА',
      });
      toast.success('PDF сформирован');
    } catch (e) { console.error(e); toast.error('Ошибка генерации PDF'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Психологическое обследование</h3>
        <Button onClick={() => { resetForm(); setOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Создать новую запись
        </Button>
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">Архив последних записей</h3>
        {records.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">Записей пока нет</div>
        ) : (
          <div className="divide-y divide-border">
            {records.map(r => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{r.pilotName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateRu(r.date)} • {r.aircraftType || '—'} • Налёт: {r.flightHours || '—'} •{' '}
                      <span className={r.conclusion === 'recommended' ? 'text-green-600' : 'text-red-600'}>
                        {r.conclusion === 'recommended' ? 'Рекомендован' : 'Не рекомендован'}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline" onClick={() => handleCopy(r)}>
                    <Copy className="w-3.5 h-3.5 mr-1.5" /> Копировать
                  </Button>
                  <Button size="sm" onClick={() => handleGeneratePdf(r)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" /> PDF
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-center">РЕЗУЛЬТАТЫ ПСИХОЛОГИЧЕСКОГО ОБСЛЕДОВАНИЯ КАНДИДАТА</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>ФИО (из CRM-прошедших)</Label>
                <Select value={pickCandidateId} onValueChange={setPickCandidateId}>
                  <SelectTrigger><SelectValue placeholder="Выберите кандидата" /></SelectTrigger>
                  <SelectContent>
                    {eligible.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">Нет кандидатов с пройденным CRM</div>}
                    {eligible.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Дата</Label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div>
                <Label>Тип ВС</Label>
                <Select value={aircraftType} onValueChange={setAircraftType}>
                  <SelectTrigger><SelectValue placeholder="Тип ВС" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A320">A-320</SelectItem>
                    <SelectItem value="A321">A-321</SelectItem>
                    <SelectItem value="B737">B-737</SelectItem>
                    <SelectItem value="B777">B-777</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Налёт, часов</Label>
                <Input value={flightHours} onChange={e => setFlightHours(e.target.value)} placeholder="Введите налёт" />
              </div>
            </div>

            {(Object.keys(SECTION_LABELS) as SectionKey[]).map(key => (
              <div key={key} className="border border-border rounded-lg p-4 space-y-3 bg-muted/20">
                <h4 className="text-sm font-semibold text-foreground">{SECTION_LABELS[key]}</h4>
                <Textarea rows={3} value={sections[key]} onChange={e => setSections(prev => ({ ...prev, [key]: e.target.value }))} placeholder="Введите текст..." />
                {key === 's11' && (
                  <div>
                    <label className="inline-flex items-center gap-2 text-xs text-primary cursor-pointer hover:underline">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Добавить фото / скриншот
                      <input type="file" accept="image/*" multiple className="hidden" onChange={e => { handleAddImage(key, e.target.files); e.target.value = ''; }} />
                    </label>
                    {images[key].length > 0 && (
                      <div className="mt-2 grid grid-cols-3 md:grid-cols-4 gap-2">
                        {images[key].map((src, i) => (
                          <div key={i} className="relative group">
                            <img src={src} alt="" className="w-full h-24 object-cover rounded border border-border" />
                            <button onClick={() => removeImage(key, i)} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            <div className="border border-border rounded-lg p-4 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">2. Дополнительная характеристика</h4>
              <div>
                <Label className="text-xs">2.1. Нейропсихологическая диагностика</Label>
                <table className="w-full mt-2 border border-border text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Показатель</th>
                      <th className="px-3 py-2 text-right font-semibold w-32">Оценка</th>
                    </tr>
                  </thead>
                  <tbody>
                    {neuro.map((n, idx) => (
                      <tr key={n.name} className="border-t border-border">
                        <td className="px-3 py-2">{n.name}</td>
                        <td className="px-3 py-2 text-right">
                          <Input
                            type="number"
                            value={n.score}
                            onChange={e => {
                              const v = e.target.value === '' ? '' : Number(e.target.value);
                              setNeuro(prev => prev.map((row, i) => i === idx ? { ...row, score: v } : row));
                            }}
                            className="w-20 ml-auto text-right"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border border-border rounded-lg p-4 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">Вывод</h4>
              <div className="flex gap-3">
                <label className={`flex-1 border rounded-lg p-3 cursor-pointer ${conclusion === 'recommended' ? 'border-green-500 bg-green-500/10' : 'border-border hover:bg-muted/30'}`}>
                  <input type="radio" name="concl" className="mr-2" checked={conclusion === 'recommended'} onChange={() => setConclusion('recommended')} />
                  Рекомендован
                </label>
                <label className={`flex-1 border rounded-lg p-3 cursor-pointer ${conclusion === 'not_recommended' ? 'border-red-500 bg-red-500/10' : 'border-border hover:bg-muted/30'}`}>
                  <input type="radio" name="concl" className="mr-2" checked={conclusion === 'not_recommended'} onChange={() => setConclusion('not_recommended')} />
                  Не рекомендован
                </label>
              </div>
              <Textarea rows={2} placeholder="Комментарий к выводу" value={conclusionText} onChange={e => setConclusionText(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave}>Сохранить запись</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {previewRecord && (
        <div style={{ position: 'fixed', left: '-10000px', top: 0, width: '794px', background: '#fff' }}>
          <div ref={reportRef} style={{ padding: '32px', background: '#fff', color: '#000', fontFamily: 'Segoe UI, Arial, sans-serif', fontSize: '12px', lineHeight: '1.6' }}>
            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '14px', marginBottom: '16px', lineHeight: '1.5', paddingBottom: '4px' }}>
              РЕЗУЛЬТАТЫ ПСИХОЛОГИЧЕСКОГО ОБСЛЕДОВАНИЯ КАНДИДАТА
            </div>
            <div style={{ marginBottom: '16px', lineHeight: '1.8' }}>
              <div style={{ paddingBottom: '2px' }}><b>ФИО:</b> {previewRecord.pilotName}</div>
              <div style={{ paddingBottom: '2px' }}><b>Дата:</b> {formatDateRu(previewRecord.date)}</div>
              <div style={{ paddingBottom: '2px' }}><b>Тип:</b> {previewRecord.aircraftType}</div>
              <div style={{ paddingBottom: '2px' }}><b>Налёт:</b> {previewRecord.flightHours}</div>
            </div>
            {(Object.keys(SECTION_LABELS) as SectionKey[]).map(key => (
              <div key={key} style={{ marginBottom: '16px' }}>
                <div style={{ fontWeight: 700, marginBottom: '6px', lineHeight: '1.5', paddingBottom: '2px' }}>{SECTION_LABELS[key]}</div>
                <div style={{ whiteSpace: 'pre-wrap', textAlign: 'justify', lineHeight: '1.7', paddingBottom: '2px' }}>{previewRecord.sections[key] || '—'}</div>
                {previewRecord.images[key].length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {previewRecord.images[key].map((src, i) => (
                      <img key={i} src={src} alt="" style={{ maxWidth: '300px', maxHeight: '200px', border: '1px solid #ccc' }} />
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div style={{ fontWeight: 700, marginTop: '16px', marginBottom: '8px' }}>2. Дополнительная характеристика</div>
            <div style={{ fontWeight: 700, marginBottom: '6px' }}>2.1. Нейропсихологическая диагностика</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '14px' }}>
              <thead>
                <tr>
                  <th style={{ border: '1px solid #000', padding: '4px 8px', textAlign: 'left', background: '#f0f0f0' }}>Показатель</th>
                  <th style={{ border: '1px solid #000', padding: '4px 8px', textAlign: 'right', background: '#f0f0f0', width: '100px' }}>Оценка</th>
                </tr>
              </thead>
              <tbody>
                {previewRecord.neuro.map(n => (
                  <tr key={n.name}>
                    <td style={{ border: '1px solid #000', padding: '4px 8px' }}>{n.name}</td>
                    <td style={{ border: '1px solid #000', padding: '4px 8px', textAlign: 'right' }}>{n.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: '20px', fontWeight: 700 }}>
              Вывод: {previewRecord.conclusion === 'recommended' ? 'Рекомендован' : 'Не рекомендован'}
            </div>
            {previewRecord.conclusionText && (
              <div style={{ marginTop: '6px', whiteSpace: 'pre-wrap' }}>{previewRecord.conclusionText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   ОБЩАЯ ВКЛАДКА «СТАТУС + ДАТА + КОММЕНТАРИЙ» (для СБ)
   ========================================================================== */

const StageGenericTab: React.FC<{
  candidates: Candidate[];
  stage: Stage;
  title: string;
  statusField: keyof Candidate;
  dateField: keyof Candidate;
  notesField: keyof Candidate;
  notesLabel: string;
  requiredPrevStage: Stage;
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, stage, title, statusField, dateField, notesField, notesLabel, requiredPrevStage, onUpdate }) => {
  const eligible = candidates.filter(c => {
    if (requiredPrevStage === 'psych') return c.psych_status === 'recommended';
    return true;
  });
  const inStage = candidates.filter(c => (c as any)[statusField]);
  const passed = candidates.filter(c => (c as any)[statusField] === 'approved').length;
  const rejected = candidates.filter(c => (c as any)[statusField] === 'rejected').length;

  const [open, setOpen] = useState(false);
  const [pickId, setPickId] = useState('');
  const [status, setStatus] = useState<'approved' | 'rejected' | ''>('');
  const [notes, setNotes] = useState('');
  const [dateTime, setDateTime] = useState('');

  const handleSave = async () => {
    if (!pickId || !status) { toast.error('Заполните поля'); return; }
    if (!dateTime) { toast.error('Укажите дату и время'); return; }
    const c = candidates.find(x => x.id === pickId)!;
    const patch: any = {
      [statusField]: status,
      [dateField]: new Date(dateTime).toISOString(),
      [notesField]: notes,
    };
    if (status === 'approved') patch.current_stage = advanceStage(stage);
    await onUpdate(c.id, patch);
    toast.success('Сохранено');
    setOpen(false); setPickId(''); setStatus(''); setNotes(''); setDateTime('');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Доступно для проверки</p>
          <p className="text-2xl font-bold text-foreground">{eligible.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Одобрено</p>
          <p className="text-2xl font-bold text-green-600">{passed}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Отклонено</p>
          <p className="text-2xl font-bold text-red-600">{rejected}</p>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1.5" />Добавить запись</Button>
      </div>

      <Card className="p-4">
        {inStage.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Нет записей</p>
        ) : (
          <div className="divide-y divide-border">
            {inStage.map(c => {
              const st = (c as any)[statusField] as string;
              return (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{c.full_name}</p>
                    <p className="text-xs text-muted-foreground">{c.position} • {formatDateRu((c as any)[dateField])}</p>
                    {(c as any)[notesField] && <p className="text-xs text-muted-foreground mt-1">{(c as any)[notesField]}</p>}
                  </div>
                  <Badge variant="outline" className={st === 'approved' ? 'bg-green-500/15 text-green-600 border-green-500/30' : 'bg-red-500/15 text-red-600 border-red-500/30'}>
                    {st === 'approved' ? 'Одобрено' : 'Отклонено'}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{title} — новая запись</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Кандидат</Label>
              <Select value={pickId} onValueChange={setPickId}>
                <SelectTrigger><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {eligible.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">Нет доступных</div>}
                  {eligible.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Решение</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as 'approved' | 'rejected')}>
                <SelectTrigger><SelectValue placeholder="Решение" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">Одобрено</SelectItem>
                  <SelectItem value="rejected">Отклонено</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Дата и время</Label>
              <Input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)} />
            </div>
            <div>
              <Label>{notesLabel}</Label>
              <Textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ============================================================================
   PILOT ASSESSMENT
   ========================================================================== */

const PilotAssessmentTab: React.FC<{
  candidates: Candidate[];
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, onUpdate }) => {
  const eligible = candidates.filter(c => c.sb_status === 'approved');
  const inStage = candidates.filter(c => c.pa_status);
  const [open, setOpen] = useState(false);
  const [pickId, setPickId] = useState('');
  const [theory, setTheory] = useState('');
  const [practice, setPractice] = useState('');
  const [status, setStatus] = useState<'passed' | 'failed' | ''>('');
  const [date, setDate] = useState(todayIso());

  const handleSave = async () => {
    if (!pickId || !status) { toast.error('Заполните поля'); return; }
    const c = candidates.find(x => x.id === pickId)!;
    const patch: Partial<Candidate> = {
      pa_status: status,
      pa_date: new Date(date).toISOString(),
      pa_theory_score: theory,
      pa_practice_score: practice,
    };
    if (status === 'passed') patch.current_stage = 'permit';
    await onUpdate(c.id, patch);
    toast.success('Сохранено');
    setOpen(false); setPickId(''); setTheory(''); setPractice(''); setStatus(''); setDate(todayIso());
  };

  const upcoming = candidates.filter(c => c.sb_status === 'approved' && !c.pa_status);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Запланировано</p>
          <p className="text-2xl font-bold">{upcoming.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Прошли</p>
          <p className="text-2xl font-bold text-green-600">{candidates.filter(c => c.pa_status === 'passed').length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Не прошли</p>
          <p className="text-2xl font-bold text-red-600">{candidates.filter(c => c.pa_status === 'failed').length}</p>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Pilot Assessment</h3>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1.5" />Добавить запись</Button>
      </div>

      <Card className="p-4">
        <h4 className="text-xs font-semibold text-muted-foreground mb-3">Расписание (ожидают оценки)</h4>
        {upcoming.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">Нет записей</p>
        ) : (
          <div className="space-y-2">
            {upcoming.map(c => (
              <div key={c.id} className="flex items-center justify-between p-2 border border-border rounded-lg">
                <div>
                  <p className="text-sm font-medium">{c.full_name}</p>
                  <p className="text-xs text-muted-foreground">{c.position}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h4 className="text-xs font-semibold text-muted-foreground mb-3">Записи</h4>
        {inStage.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Нет записей</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 px-2">ФИО</th>
                  <th className="py-2 px-2">Дата</th>
                  <th className="py-2 px-2">Теория</th>
                  <th className="py-2 px-2">Практика</th>
                  <th className="py-2 px-2">Итог</th>
                </tr>
              </thead>
              <tbody>
                {inStage.map(c => (
                  <tr key={c.id} className="border-b border-border">
                    <td className="py-2 px-2 font-medium">{c.full_name}</td>
                    <td className="py-2 px-2 text-muted-foreground">{formatDateRu(c.pa_date)}</td>
                    <td className="py-2 px-2">{c.pa_theory_score || '—'}</td>
                    <td className="py-2 px-2">{c.pa_practice_score || '—'}</td>
                    <td className="py-2 px-2">
                      <Badge variant="outline" className={c.pa_status === 'passed' ? 'bg-green-500/15 text-green-600 border-green-500/30' : 'bg-red-500/15 text-red-600 border-red-500/30'}>
                        {c.pa_status === 'passed' ? 'Прошёл' : 'Не прошёл'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Pilot Assessment — запись</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Кандидат (прошедшие СБ)</Label>
              <Select value={pickId} onValueChange={setPickId}>
                <SelectTrigger><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {eligible.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">Нет доступных</div>}
                  {eligible.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Дата</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Теория</Label>
                <Input value={theory} onChange={e => setTheory(e.target.value)} placeholder="Например: 85" />
              </div>
              <div>
                <Label>Практика</Label>
                <Input value={practice} onChange={e => setPractice(e.target.value)} placeholder="Например: Зачёт" />
              </div>
            </div>
            <div>
              <Label>Итог</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as 'passed' | 'failed')}>
                <SelectTrigger><SelectValue placeholder="Итог" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="passed">Прошёл</SelectItem>
                  <SelectItem value="failed">Не прошёл</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ============================================================================
   РАЗРЕШЕНИЕ
   ========================================================================== */

const PermitTab: React.FC<{
  candidates: Candidate[];
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, onUpdate }) => {
  const eligible = candidates.filter(c => c.pa_status === 'passed');
  const inStage = candidates.filter(c => c.permit_status);
  const passed = candidates.filter(c => c.permit_status === 'approved').length;
  const rejected = candidates.filter(c => c.permit_status === 'rejected').length;
  const pending = eligible.filter(c => !c.permit_status).length;

  const [open, setOpen] = useState(false);
  const [pickId, setPickId] = useState('');
  const [status, setStatus] = useState<'approved' | 'rejected' | ''>('');
  const [notes, setNotes] = useState('');
  const [dateTime, setDateTime] = useState('');

  const handleSave = async () => {
    if (!pickId || !status) { toast.error('Заполните поля'); return; }
    if (!dateTime) { toast.error('Укажите дату и время'); return; }
    const patch: Partial<Candidate> = {
      permit_status: status,
      permit_date: new Date(dateTime).toISOString(),
      permit_notes: notes,
    };
    if (status === 'approved') patch.current_stage = 'employment';
    await onUpdate(pickId, patch);
    toast.success('Сохранено');
    setOpen(false); setPickId(''); setStatus(''); setNotes(''); setDateTime('');
  };

  const candidatesForSelect = eligible.filter(c => !c.permit_status);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Ожидают разрешения</p>
          <p className="text-2xl font-bold">{pending}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Получили разрешение</p>
          <p className="text-2xl font-bold text-green-600">{passed}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Отказано</p>
          <p className="text-2xl font-bold text-red-600">{rejected}</p>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Разрешение</h3>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1.5" />Добавить запись</Button>
      </div>

      <Card className="p-4">
        {inStage.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Нет записей</p>
        ) : (
          <div className="divide-y divide-border">
            {inStage.map(c => {
              const st = c.permit_status;
              return (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{c.full_name}</p>
                    <p className="text-xs text-muted-foreground">{c.position} • {formatDateTimeRu(c.permit_date)}</p>
                    {c.permit_notes && <p className="text-xs text-muted-foreground mt-1">{c.permit_notes}</p>}
                  </div>
                  <Badge variant="outline" className={st === 'approved' ? 'bg-green-500/15 text-green-600 border-green-500/30' : 'bg-red-500/15 text-red-600 border-red-500/30'}>
                    {st === 'approved' ? 'Получено' : 'Отказано'}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Разрешение — новая запись</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Кандидат (прошедшие Pilot Assessment)</Label>
              <Select value={pickId} onValueChange={setPickId}>
                <SelectTrigger><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {candidatesForSelect.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">Нет доступных</div>}
                  {candidatesForSelect.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Решение</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as 'approved' | 'rejected')}>
                <SelectTrigger><SelectValue placeholder="Решение" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">Получено</SelectItem>
                  <SelectItem value="rejected">Отказано</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Дата и время</Label>
              <Input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)} />
            </div>
            <div>
              <Label>Комментарий</Label>
              <Textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ============================================================================
   ТРУДОУСТРОЙСТВО
   ========================================================================== */

const EmploymentTab: React.FC<{
  candidates: Candidate[];
  onUpdate: (id: string, p: Partial<Candidate>) => Promise<boolean>;
}> = ({ candidates, onUpdate }) => {
  const eligible = candidates.filter(c => c.permit_status === 'approved');
  const hired = candidates.filter(c => c.employment_status === 'hired').length;

  const [open, setOpen] = useState(false);
  const [pickId, setPickId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [contract, setContract] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!pickId) { toast.error('Выберите кандидата'); return; }
    setSaving(true);
    let url: string | null = null;
    if (contract) {
      const path = `contracts/${Date.now()}_${contract.name}`;
      const { error } = await supabase.storage.from('onboarding').upload(path, contract);
      if (!error) {
        const { data } = supabase.storage.from('onboarding').getPublicUrl(path);
        url = data.publicUrl;
      }
    }
    await onUpdate(pickId, {
      employment_status: 'hired',
      employment_date: new Date(date).toISOString(),
      employment_contract_url: url,
      current_stage: 'done',
    });
    setSaving(false);
    toast.success('Кандидат принят на работу');
    setOpen(false); setPickId(''); setDate(todayIso()); setContract(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Готовы к трудоустройству</p>
          <p className="text-2xl font-bold">{eligible.filter(c => !c.employment_status).length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Приняты на работу</p>
          <p className="text-2xl font-bold text-green-600">{hired}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Всего на этапе</p>
          <p className="text-2xl font-bold">{eligible.length}</p>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Трудоустройство</h3>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1.5" />Принять на работу</Button>
      </div>

      <Card className="p-4">
        {eligible.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Нет кандидатов</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 px-2">ФИО</th>
                  <th className="py-2 px-2">Должность</th>
                  <th className="py-2 px-2">Дата приёма</th>
                  <th className="py-2 px-2">Договор</th>
                  <th className="py-2 px-2">Статус</th>
                </tr>
              </thead>
              <tbody>
                {eligible.map(c => (
                  <tr key={c.id} className="border-b border-border">
                    <td className="py-2 px-2 font-medium">{c.full_name}</td>
                    <td className="py-2 px-2 text-muted-foreground">{c.position}</td>
                    <td className="py-2 px-2">{formatDateRu(c.employment_date)}</td>
                    <td className="py-2 px-2">
                      {c.employment_contract_url ? (
                        <a href={c.employment_contract_url} target="_blank" rel="noreferrer" className="text-primary hover:underline text-xs">
                          Открыть
                        </a>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                    <td className="py-2 px-2">
                      {c.employment_status === 'hired' ? (
                        <Badge variant="outline" className="bg-green-500/15 text-green-600 border-green-500/30">Принят</Badge>
                      ) : (
                        <Badge variant="outline">Ожидает</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Трудоустройство</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Кандидат</Label>
              <Select value={pickId} onValueChange={setPickId}>
                <SelectTrigger><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {eligible.filter(c => c.employment_status !== 'hired').length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">Нет доступных</div>
                  )}
                  {eligible.filter(c => c.employment_status !== 'hired').map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Дата приёма</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div>
              <Label>Договор (файл)</Label>
              <Input type="file" onChange={e => setContract(e.target.files?.[0] || null)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Сохранение...' : 'Принять'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
