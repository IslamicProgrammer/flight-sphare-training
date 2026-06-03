import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { users } from '@/data/mockData';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Search, Calendar, FileText, Eye, CheckCircle2, XCircle,
  User as UserIcon, GraduationCap, FileCheck2, Wrench, Upload, Plus, FilePlus2,
  Archive, ArchiveRestore, Trash2, ChevronDown, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';

/* ───── Form types & mock data ───── */
type FormType = 'OPCLPC' | 'Pilot Competence' | 'Instructor Competence' | 'Custom';

const FORM_TYPE_META: Record<FormType, { color: string; viewPath: string }> = {
  'OPCLPC':                { color: 'bg-sky-100 text-sky-700 border-sky-200',           viewPath: '/competencies/exam/create' },
  'Pilot Competence':      { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', viewPath: '/competencies/pilot-competence/create' },
  'Instructor Competence': { color: 'bg-violet-100 text-violet-700 border-violet-200',   viewPath: '/competencies/instructor-competence/create' },
  'Custom':                { color: 'bg-amber-100 text-amber-700 border-amber-200',     viewPath: '/competencies/custom' },
};

type FilledForm = {
  id: string;
  pilotId: string;
  pilotName: string;
  employeeNumber: string;
  date: string;
  instructorId: string;
  instructorName: string;
  formType: FormType;
  result: 'PASS' | 'FAIL';
  customFormId?: string;
  customFormName?: string;
};

function generateForms(): FilledForm[] {
  const cadets = users.filter(u => u.role === 'cadet').slice(0, 18);
  const instructors = users.filter(u => u.role === 'instructor').slice(0, 6);
  if (!cadets.length || !instructors.length) return [];
  const types: FormType[] = ['OPCLPC', 'Pilot Competence', 'Instructor Competence'];
  const dates = [
    '2026-04-12', '2026-03-28', '2026-03-15', '2026-02-22', '2026-02-04', '2026-01-19',
    '2025-12-11', '2025-11-23', '2025-11-05', '2025-10-18', '2025-09-29', '2025-09-08',
    '2025-08-14', '2025-07-21', '2025-06-30', '2025-05-17', '2025-04-09', '2025-03-12',
  ];
  const out: FilledForm[] = [];
  let id = 1;
  cadets.forEach((p, pi) => {
    dates.forEach((d, di) => {
      if ((pi + di) % 2 !== 0) return;
      const inst = instructors[(pi * 2 + di) % instructors.length];
      const ft = types[(pi + di * 2) % types.length];
      const fail = (pi * 3 + di * 5) % 11 === 0;
      out.push({
        id: `FRM-${String(id++).padStart(4, '0')}`,
        pilotId: p.id,
        pilotName: p.fullName,
        employeeNumber: p.employeeNumber,
        date: d,
        instructorId: inst.id,
        instructorName: inst.fullName,
        formType: ft,
        result: fail ? 'FAIL' : 'PASS',
      });
    });
  });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

const Competencies: React.FC = () => {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();

  const isExaminer = /\bП(И)?Э\b|экзаменатор/i.test(currentUser?.position || '');
  useEffect(() => {
    if (currentUser?.role === 'cadet' && !isExaminer) {
      navigate(`/competencies/${currentUser.id}`, { replace: true });
    }
  }, [currentUser, navigate, isExaminer]);

  const initialTab = (new URLSearchParams(window.location.search).get('tab') as 'create' | 'history' | 'builder') || 'create';
  const [tab, setTab] = useState<'create' | 'history' | 'builder'>(initialTab);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | FormType>('all');
  const [filterInstructor, setFilterInstructor] = useState<string>('all');
  const [from, setFrom] = useState('2025-01-01');
  const [to, setTo] = useState('2026-12-31');
  const [customForms, setCustomForms] = useState<{ id: string; name: string; description: string | null; archived?: boolean }[]>([]);
  const [overlayForms, setOverlayForms] = useState<{ id: string; name: string; pages: number; fields: number; archived?: boolean }[]>([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'custom' | 'overlay'; id: string; name: string } | null>(null);

  const loadForms = async () => {
    const { data } = await (supabase as any)
      .from('custom_forms')
      .select('id, name, description, archived')
      .order('created_at', { ascending: false });
    if (data) setCustomForms(data);

    const { data: ov } = await (supabase as any)
      .from('overlay_forms')
      .select('id, name, pages, fields, archived')
      .order('created_at', { ascending: false });
    if (ov) {
      setOverlayForms(ov.map((f: any) => ({
        id: f.id, name: f.name,
        pages: Array.isArray(f.pages) ? f.pages.length : 0,
        fields: Array.isArray(f.fields) ? f.fields.length : 0,
        archived: !!f.archived,
      })));
    }
  };

  useEffect(() => { loadForms(); }, []);

  const setCustomArchived = async (id: string, archived: boolean) => {
    const { error } = await (supabase as any).from('custom_forms').update({ archived }).eq('id', id);
    if (error) { toast({ title: 'Ошибка', description: error.message, variant: 'destructive' }); return; }
    toast({ title: archived ? 'Бланк в архиве' : 'Бланк восстановлен' });
    await loadForms();
  };
  const setOverlayArchived = async (id: string, archived: boolean) => {
    const { error } = await (supabase as any).from('overlay_forms').update({ archived }).eq('id', id);
    if (error) { toast({ title: 'Ошибка', description: error.message, variant: 'destructive' }); return; }
    toast({ title: archived ? 'Бланк в архиве' : 'Бланк восстановлен' });
    await loadForms();
  };
  const deleteForm = async () => {
    if (!confirmDelete) return;
    const table = confirmDelete.kind === 'custom' ? 'custom_forms' : 'overlay_forms';
    const { error } = await (supabase as any).from(table).delete().eq('id', confirmDelete.id);
    if (error) { toast({ title: 'Ошибка удаления', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Бланк удалён' });
    setConfirmDelete(null);
    await loadForms();
  };

  const activeCustom = useMemo(() => customForms.filter(f => !f.archived), [customForms]);
  const activeOverlay = useMemo(() => overlayForms.filter(f => !f.archived), [overlayForms]);
  const archivedCustom = useMemo(() => customForms.filter(f => f.archived), [customForms]);
  const archivedOverlay = useMemo(() => overlayForms.filter(f => f.archived), [overlayForms]);
  const archivedCount = archivedCustom.length + archivedOverlay.length;

  const baseForms = useMemo(() => generateForms(), []);

  const allForms = useMemo(() => {
    if (customForms.length === 0) return baseForms;
    const cadets = users.filter(u => u.role === 'cadet').slice(0, 6);
    const instructors = users.filter(u => u.role === 'instructor').slice(0, 3);
    const extra: FilledForm[] = [];
    let id = 9000;
    customForms.forEach((cf, ci) => {
      cadets.slice(0, 2).forEach((p, pi) => {
        const inst = instructors[(ci + pi) % Math.max(instructors.length, 1)];
        if (!inst) return;
        extra.push({
          id: `CF-${String(id++).padStart(4, '0')}`,
          pilotId: p.id,
          pilotName: p.fullName,
          employeeNumber: p.employeeNumber,
          date: '2026-04-20',
          instructorId: inst.id,
          instructorName: inst.fullName,
          formType: 'Custom',
          result: (ci + pi) % 5 === 0 ? 'FAIL' : 'PASS',
          customFormId: cf.id,
          customFormName: cf.name,
        });
      });
    });
    return [...extra, ...baseForms].sort((a, b) => b.date.localeCompare(a.date));
  }, [baseForms, customForms]);

  const instructorOptions = useMemo(() => {
    const map = new Map<string, string>();
    allForms.forEach(f => map.set(f.instructorId, f.instructorName));
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, [allForms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allForms.filter(f => {
      if (f.date < from || f.date > to) return false;
      if (filterType !== 'all' && f.formType !== filterType) return false;
      if (filterInstructor !== 'all' && f.instructorId !== filterInstructor) return false;
      if (q && !(
        f.pilotName.toLowerCase().includes(q) ||
        f.employeeNumber.toLowerCase().includes(q) ||
        f.instructorName.toLowerCase().includes(q)
      )) return false;
      return true;
    });
  }, [allForms, search, filterType, filterInstructor, from, to]);

  const passCount = filtered.filter(f => f.result === 'PASS').length;
  const failCount = filtered.length - passCount;

  if (currentUser?.role === 'cadet' && !isExaminer) return null;

  /* ───── Reusable card for "Создать" ───── */
  const TypeCard: React.FC<{ title: string; sub: string; onClick: () => void; tone?: 'default' | 'amber' | 'sky' }> = ({ title, sub, onClick, tone = 'default' }) => (
    <button
      onClick={onClick}
      className={cn(
        'text-left p-4 rounded-lg border transition-colors w-full',
        tone === 'amber' && 'border-amber-200 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50',
        tone === 'sky' && 'border-sky-200 bg-sky-50/40 hover:border-sky-400 hover:bg-sky-50',
        tone === 'default' && 'border-border hover:border-primary hover:bg-primary/5',
      )}
    >
      <p className="font-bold text-sm text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </button>
  );

  /* ───── Black pill section header ───── */
  const PillHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={cn('flex', className)}>
      <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-foreground text-background text-[11px] font-bold uppercase tracking-wider">
        {children}
      </span>
    </div>
  );

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-foreground">II. Цифровой модуль заполнения бланков</h1>
        <p className="text-muted-foreground mt-1 text-sm">Реестр заполненных бланков проверок и оценивания</p>
      </div>

      <Tabs value={tab} onValueChange={v => setTab(v as any)}>
        <TabsList className="mb-4">
          <TabsTrigger value="create" className="gap-1.5"><Plus className="w-4 h-4" /> Создать</TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5"><FileCheck2 className="w-4 h-4" /> История</TabsTrigger>
          <TabsTrigger value="builder" className="gap-1.5"><Wrench className="w-4 h-4" /> Конструктор</TabsTrigger>
        </TabsList>

        {/* ───── Создать ───── */}
        <TabsContent value="create">
          <Card className="p-5">
            <PillHeader className="mb-3">Актуальные</PillHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <TypeCard title="OPC/LPC v2" sub="Обновлённая версия с расширенными квалификациями"
                onClick={() => navigate('/competencies/exam/create?docType=OPCLPCV2')} />
              <TypeCard title="Pilot Competence" sub="Базовые технические и нетехнические компетенции пилота с поведенческими индикаторами"
                onClick={() => navigate('/competencies/pilot-competence/create')} />
              <TypeCard title="Pilot Training (non-tech)" sub="Только базовые нетехнические компетенции пилота с альтернативной логикой оценивания (1 = FAIL)"
                onClick={() => navigate('/competencies/pilot-competence-nontech/create')} />
              <TypeCard title="Instructor Competence" sub="Дополнительные компетенции пилота-инструктора (IEC1–IEC4) с индикаторами и оценкой"
                onClick={() => navigate('/competencies/instructor-competence/create')} />
              <TypeCard title="FFS TRAINING (ППЧЛЭ)" sub="Тренировка на FFS — задания на тренировку ППЧЛЭ с оценкой манёвров и нетехнических навыков"
                onClick={() => navigate('/competencies/ffs-training/create')} />
            </div>

            <PillHeader className="mt-6 mb-3">Устаревшие</PillHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <TypeCard title="OPC/LPC" sub="Operator's Proficiency Check / License Proficiency Check"
                onClick={() => navigate('/competencies/exam/create?docType=OPCLPC')} />
              <TypeCard title="21.1.1 Ground Training and Check FFS A" sub="Наземная подготовка и проверка уровня знаний перед тренировкой и проверкой на FFS"
                onClick={() => navigate('/competencies/ground-training-ffs/create')} />
              <TypeCard title="21.1.2 SIMULATOR REFRESH_А" sub="Тренировка на FFS сценарий А — задания на тренировку ППЧЛЭ"
                onClick={() => navigate('/competencies/simulator-refresh-a/create')} />
              <TypeCard title="21.1.3 SIMULATOR CHECK_А" sub="Проверка на FFS сценарий А — задания на проверку ППЧЛЭ"
                onClick={() => navigate('/competencies/simulator-check-a/create')} />
            </div>


            {activeCustom.length > 0 && (
              <>
                <PillHeader className="mt-6 mb-3">Пользовательские бланки (конструктор)</PillHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeCustom.map(cf => (
                    <TypeCard key={cf.id} title={cf.name} sub={cf.description || 'Бланк, созданный в конструкторе'}
                      tone="amber" onClick={() => navigate(`/competencies/custom/${cf.id}/fill`)} />
                  ))}
                </div>
              </>
            )}

            {activeOverlay.length > 0 && (
              <>
                <PillHeader className="mt-6 mb-3">Бланки на основе файлов</PillHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeOverlay.map(of => (
                    <TypeCard key={of.id} title={of.name} sub={`Страниц: ${of.pages} · Полей: ${of.fields}`}
                      tone="sky" onClick={() => navigate(`/competencies/overlay/${of.id}/fill`)} />
                  ))}
                </div>
              </>
            )}

            <div className="mt-6 pt-4 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setArchiveOpen(o => !o)}
                className="gap-1.5"
              >
                {archiveOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                <Archive className="w-4 h-4" />
                Архив
                <span className="ml-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-muted text-[11px] font-semibold">
                  {archivedCount}
                </span>
              </Button>

              {archiveOpen && (
                <div className="mt-3 space-y-2">
                  {archivedCount === 0 && (
                    <p className="text-xs text-muted-foreground italic">Архив пуст</p>
                  )}
                  {archivedCustom.map(cf => (
                    <div key={cf.id} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-border bg-muted/30">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{cf.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{cf.description || 'Бланк, созданный в конструкторе'}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setCustomArchived(cf.id, false)} className="shrink-0">
                        <ArchiveRestore className="w-3.5 h-3.5 mr-1" /> Восстановить
                      </Button>
                    </div>
                  ))}
                  {archivedOverlay.map(of => (
                    <div key={of.id} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-border bg-muted/30">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{of.name}</p>
                        <p className="text-xs text-muted-foreground truncate">Страниц: {of.pages} · Полей: {of.fields}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setOverlayArchived(of.id, false)} className="shrink-0">
                        <ArchiveRestore className="w-3.5 h-3.5 mr-1" /> Восстановить
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* ───── История ───── */}
        <TabsContent value="history">
          <Card className="p-4 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-3">
                <label className="text-xs text-muted-foreground mb-1 block">Поиск (ФИО, табельный №)</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Начните вводить..." className="h-9 pl-8" />
                </div>
              </div>
              <div className="md:col-span-3">
                <label className="text-xs text-muted-foreground mb-1 block">Тип бланка</label>
                <select value={filterType} onChange={e => setFilterType(e.target.value as any)}
                  className="h-9 w-full px-3 rounded-md border border-input bg-card text-sm">
                  <option value="all">Все типы</option>
                  <option value="OPCLPC">OPC/LPC</option>
                  <option value="Pilot Competence">Pilot Competence</option>
                  <option value="Instructor Competence">Instructor Competence</option>
                  <option value="Custom">Custom (конструктор)</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="text-xs text-muted-foreground mb-1 block">Экзаменатор</label>
                <select value={filterInstructor} onChange={e => setFilterInstructor(e.target.value)}
                  className="h-9 w-full px-3 rounded-md border border-input bg-card text-sm">
                  <option value="all">Все экзаменаторы</option>
                  {instructorOptions.map(i => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-1">
                <label className="text-xs text-muted-foreground mb-1 block flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> с
                </label>
                <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="h-9" />
              </div>
              <div className="md:col-span-1">
                <label className="text-xs text-muted-foreground mb-1 block flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> по
                </label>
                <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="h-9" />
              </div>
              <div className="md:col-span-1 flex items-end">
                <Button variant="ghost" size="sm" className="h-9 w-full text-xs"
                  onClick={() => { setSearch(''); setFilterType('all'); setFilterInstructor('all'); setFrom('2025-01-01'); setTo('2026-12-31'); }}>
                  Сброс
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border text-xs">
              <span className="text-muted-foreground">Найдено: <strong className="text-foreground">{filtered.length}</strong> бланков</span>
              <div className="flex gap-3">
                <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Pass: {passCount}</span>
                <span className="text-red-600 flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Fail: {failCount}</span>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 text-xs text-muted-foreground uppercase tracking-wider">
                    <th className="text-left px-4 py-3 font-semibold">№</th>
                    <th className="text-left px-4 py-3 font-semibold">Пилот</th>
                    <th className="text-left px-4 py-3 font-semibold">Табельный №</th>
                    <th className="text-left px-4 py-3 font-semibold">Дата</th>
                    <th className="text-left px-4 py-3 font-semibold">Экзаменатор</th>
                    <th className="text-left px-4 py-3 font-semibold">Тип бланка</th>
                    <th className="text-center px-4 py-3 font-semibold">Результат</th>
                    <th className="text-right px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((f, i) => {
                    const meta = FORM_TYPE_META[f.formType];
                    return (
                      <tr key={f.id} className={cn('border-t border-border hover:bg-muted/20 transition-colors', i % 2 === 0 && 'bg-card')}>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{f.id}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-foreground">{f.pilotName}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-foreground">{f.employeeNumber}</td>
                        <td className="px-4 py-3 text-foreground">{new Date(f.date).toLocaleDateString('ru-RU')}</td>
                        <td className="px-4 py-3">
                          <span className="text-foreground">{f.instructorName}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={cn('text-[11px]', meta.color)}>
                            <FileText className="w-3 h-3 mr-1" />
                            {f.formType === 'Custom' ? (f.customFormName || 'Custom') : f.formType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {f.result === 'PASS' ? (
                            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
                              <CheckCircle2 className="w-3 h-3 mr-1" /> PASS
                            </Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">
                              <XCircle className="w-3 h-3 mr-1" /> FAIL
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button size="sm" variant="outline"
                            onClick={() => {
                              if (f.formType === 'Custom' && f.customFormId) {
                                navigate(`/competencies/custom/${f.customFormId}/fill`);
                              } else {
                                navigate(`${meta.viewPath}?formId=${f.id}&pilotId=${f.pilotId}&date=${f.date}`);
                              }
                            }}>
                            <Eye className="w-3.5 h-3.5 mr-1" /> Открыть
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <FileCheck2 className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-40" />
                        <p className="text-sm text-muted-foreground">Бланки не найдены — попробуйте изменить фильтры</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* ───── Конструктор ───── */}
        <TabsContent value="builder">
          <Card className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/competencies/overlay/new')}
                className="text-left p-5 rounded-lg border border-sky-200 bg-sky-50/40 hover:border-sky-400 hover:bg-sky-50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Upload className="w-5 h-5 text-sky-700" />
                  <p className="font-bold text-sm text-foreground">Конструктор из файла</p>
                </div>
                <p className="text-xs text-muted-foreground">Загрузите PDF или изображение бланка и расставьте поля поверх изображения</p>
              </button>
              <button
                onClick={() => navigate('/competencies/custom/builder')}
                className="text-left p-5 rounded-lg border border-amber-200 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Wrench className="w-5 h-5 text-amber-700" />
                  <p className="font-bold text-sm text-foreground">Конструктор</p>
                </div>
                <p className="text-xs text-muted-foreground">Соберите бланк с нуля из готовых секций и компонентов</p>
              </button>
            </div>

            {(activeCustom.length > 0 || activeOverlay.length > 0) && (
              <div className="mt-6 pt-5 border-t border-border">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                  <FilePlus2 className="w-3.5 h-3.5" /> Созданные бланки
                </div>
                <div className="space-y-2">
                  {activeCustom.map(cf => (
                    <div key={cf.id} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-amber-200 bg-amber-50/40">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-foreground truncate">{cf.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{cf.description || 'Бланк, созданный в конструкторе'}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button size="sm" variant="outline" onClick={() => navigate(`/competencies/custom/${cf.id}/fill`)}>
                          <Eye className="w-3.5 h-3.5 mr-1" /> Открыть
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setCustomArchived(cf.id, true)} title="Архивировать">
                          <Archive className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setConfirmDelete({ kind: 'custom', id: cf.id, name: cf.name })} title="Удалить">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {activeOverlay.map(of => (
                    <div key={of.id} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-sky-200 bg-sky-50/40">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-foreground truncate">{of.name}</p>
                        <p className="text-xs text-muted-foreground truncate">Страниц: {of.pages} · Полей: {of.fields}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button size="sm" variant="outline" onClick={() => navigate(`/analytics-module/form-analytics?form=overlay:${of.id}`)}>
                          Аналитика
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigate(`/competencies/overlay/${of.id}`)}>
                          <Wrench className="w-3.5 h-3.5 mr-1" /> Редактировать
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigate(`/competencies/overlay/${of.id}/fill`)}>
                          <Eye className="w-3.5 h-3.5 mr-1" /> Открыть
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setOverlayArchived(of.id, true)} title="Архивировать">
                          <Archive className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setConfirmDelete({ kind: 'overlay', id: of.id, name: of.name })} title="Удалить">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить бланк?</AlertDialogTitle>
            <AlertDialogDescription>
              Бланк «{confirmDelete?.name}» будет удалён без возможности восстановления.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={deleteForm} className="bg-red-600 hover:bg-red-700">
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Competencies;
