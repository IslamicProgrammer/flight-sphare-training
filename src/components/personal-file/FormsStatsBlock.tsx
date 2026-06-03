import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { FileText, GitCompare, CheckCircle2, XCircle, TrendingUp, FileCheck2, ChevronLeft, FileSignature, Clock, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import InlineSignature from '@/components/InlineSignature';
import { toast } from '@/hooks/use-toast';


const FORMS = [
  { id: 'opclpc', title: 'OPC/LPC', color: 'sky' },
  { id: 'opclpc-v2', title: 'OPC/LPC v2', color: 'sky' },
  { id: 'pilot', title: 'Pilot Competence', color: 'emerald' },
  { id: 'pilot-nontech', title: 'Pilot Training (non-tech)', color: 'emerald' },
  { id: 'instructor', title: 'Instructor Competence', color: 'violet' },
  { id: 'ground-ffs', title: '21.1.1 Ground Training FFS A', color: 'amber' },
  { id: 'sim-refresh-a', title: '21.1.2 SIMULATOR REFRESH_А', color: 'amber' },
  { id: 'sim-check-a', title: '21.1.3 SIMULATOR CHECK_А', color: 'amber' },
];

const COLOR: Record<string, string> = {
  sky: 'bg-sky-50 text-sky-600 border-sky-200',
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  violet: 'bg-violet-50 text-violet-600 border-violet-200',
  amber: 'bg-amber-50 text-amber-600 border-amber-200',
};

// Deterministic PRNG from string
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const rng = (seed: number) => {
  let s = seed || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0xffffffff; };
};

const SECTIONS = ['Brief', 'Engine start', 'Taxi', 'Take-off', 'Climb', 'Cruise', 'Approach', 'Landing'];
const EXAMINERS = ['Иванов И.И.', 'Петров П.П.', 'Сидоров С.С.', 'Кузнецов А.В.'];

const buildAttempts = (pilotName: string, formId: string) => {
  const r = rng(hash(pilotName + '|' + formId));
  const count = Math.floor(r() * 6); // 0..5
  if (!count) return null;
  const attempts = [];
  const baseYear = 2024;
  for (let i = 0; i < count; i++) {
    const m = 1 + Math.floor(r() * 12);
    const d = 1 + Math.floor(r() * 27);
    const sections: Record<string, number> = {};
    let sum = 0;
    for (const s of SECTIONS) {
      const grade = Math.max(2, Math.min(5, Math.round(3 + r() * 2)));
      sections[s] = grade; sum += grade;
    }
    const avg = sum / SECTIONS.length;
    const failed = avg < 3 || r() < 0.12;
    attempts.push({
      date: `${baseYear + Math.floor(i / 3)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      examiner: EXAMINERS[Math.floor(r() * EXAMINERS.length)],
      avg, passed: !failed, sections,
    });
  }
  return attempts.sort((a, b) => b.date.localeCompare(a.date));
};

interface SigReq {
  id: string;
  pilot_name: string;
  pilot_tab_number: string | null;
  form_type: string;
  form_title: string;
  instructor_name: string | null;
  session_date: string | null;
  form_payload: any;
  status: string;
  pilot_signature: string | null;
  pilot_signed_at: string | null;
  pilot_disagree: boolean;
  pilot_comment: string | null;
  created_at: string;
}

interface Props { pilotName: string }

export const FormsStatsBlock: React.FC<Props> = ({ pilotName }) => {
  const [compareForm, setCompareForm] = useState<string | null>(null);
  const [blanksForm, setBlanksForm] = useState<string | null>(null);
  const [openBlankId, setOpenBlankId] = useState<string | null>(null);

  // Signature requests
  const [sigReqs, setSigReqs] = useState<SigReq[]>([]);
  const [signForm, setSignForm] = useState<string | null>(null);
  const [activeSig, setActiveSig] = useState<SigReq | null>(null);
  const [sig, setSig] = useState('');
  const [comment, setComment] = useState('');
  const [disagree, setDisagree] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSigs = async () => {
    const { data } = await (supabase as any)
      .from('form_signature_requests')
      .select('*')
      .eq('pilot_name', pilotName)
      .order('created_at', { ascending: false });
    setSigReqs((data as SigReq[]) || []);
  };

  useEffect(() => { if (pilotName) loadSigs(); /* eslint-disable-next-line */ }, [pilotName]);

  const data = useMemo(() => FORMS.map(f => ({ ...f, attempts: buildAttempts(pilotName, f.id) }))
    .filter(f => f.attempts && f.attempts.length > 0), [pilotName]);

  const sigsByForm = useMemo(() => {
    const map = new Map<string, SigReq[]>();
    for (const f of FORMS) {
      const matched = sigReqs.filter(r =>
        r.form_type === f.id ||
        (r.form_title && f.title && r.form_title.toLowerCase().includes(f.title.toLowerCase())) ||
        (f.title && r.form_type && r.form_type.toLowerCase().includes(f.id.toLowerCase()))
      );
      map.set(f.id, matched);
    }
    return map;
  }, [sigReqs]);

  const compareData = useMemo(() => {
    if (!compareForm) return null;
    const f = data.find(x => x.id === compareForm);
    return f ? { form: f, attempts: f.attempts! } : null;
  }, [compareForm, data]);

  const blanksData = useMemo(() => {
    if (!blanksForm) return null;
    const f = FORMS.find(x => x.id === blanksForm);
    if (!f) return null;
    return { form: f, items: sigsByForm.get(f.id) || [] };
  }, [blanksForm, sigsByForm]);

  const openBlank = useMemo(() => {
    if (!openBlankId || !blanksData) return null;
    return blanksData.items.find(r => r.id === openBlankId) || null;
  }, [openBlankId, blanksData]);


  const signData = useMemo(() => {
    if (!signForm) return null;
    const f = FORMS.find(x => x.id === signForm);
    if (!f) return null;
    return { form: f, items: sigsByForm.get(f.id) || [] };
  }, [signForm, sigsByForm]);

  const openSigItem = (r: SigReq) => {
    setActiveSig(r);
    setSig(r.pilot_signature || '');
    setComment(r.pilot_comment || '');
    setDisagree(r.pilot_disagree);
  };

  const saveSig = async (target?: SigReq) => {
    const t = target || activeSig;
    if (!t) return;
    if (!sig) { toast({ title: 'Поставьте подпись', variant: 'destructive' as any }); return; }
    setSaving(true);
    const { error } = await (supabase as any)
      .from('form_signature_requests')
      .update({
        pilot_signature: sig,
        pilot_signed_at: new Date().toISOString(),
        pilot_disagree: disagree,
        pilot_comment: comment || null,
        status: 'signed',
      })
      .eq('id', t.id);
    setSaving(false);
    if (error) { toast({ title: 'Ошибка', description: error.message, variant: 'destructive' as any }); return; }
    toast({ title: 'Подпись сохранена' });
    setActiveSig(null);
    await loadSigs();
  };

  // Sync signature state when switching the open blank
  useEffect(() => {
    if (openBlankId) {
      const r = sigReqs.find(x => x.id === openBlankId);
      if (r) {
        setSig(r.pilot_signature || '');
        setComment(r.pilot_comment || '');
        setDisagree(r.pilot_disagree);
      }
    }
  }, [openBlankId, sigReqs]);

  if (!data.length && sigReqs.length === 0) {
    return <p className="text-sm text-muted-foreground">У пилота нет записей по формам Модуля III</p>;
  }

  // Display all forms that either have attempts or have signature requests
  const displayForms = useMemo(() => {
    const ids = new Set<string>();
    data.forEach(f => ids.add(f.id));
    FORMS.forEach(f => { if ((sigsByForm.get(f.id) || []).length) ids.add(f.id); });
    return FORMS.filter(f => ids.has(f.id)).map(f => {
      const fromData = data.find(x => x.id === f.id);
      return { ...f, attempts: fromData?.attempts ?? null };
    });
  }, [data, sigsByForm]);

  const renderPayload = (p: any) => {
    if (!p || typeof p !== 'object') return null;
    const entries = Object.entries(p).slice(0, 24);
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[12px]">
        {entries.map(([k, v]) => {
          if (v === null || v === undefined || v === '' || v === false) return null;
          let display: string;
          if (typeof v === 'object') display = JSON.stringify(v).slice(0, 80);
          else display = String(v);
          return (
            <div key={k} className="flex gap-2 border-b border-dashed border-border/60 py-0.5">
              <span className="text-muted-foreground shrink-0">{k}:</span>
              <span className="font-medium truncate">{display}</span>
            </div>
          );
        })}
      </div>
    );
  };

  // Renders payload as a paper-style form (sections, fields, sub-objects)
  const renderPayloadOriginal = (p: any): React.ReactNode => {
    if (!p || typeof p !== 'object') {
      return <div className="text-[12px] text-slate-500 italic">Нет данных</div>;
    }
    const formatKey = (k: string) =>
      k.replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').replace(/^./, c => c.toUpperCase()).trim();
    const formatVal = (v: any): string => {
      if (v === true) return '☑ Да';
      if (v === false) return '☐ Нет';
      if (v === null || v === undefined || v === '') return '—';
      return String(v);
    };
    const entries = Object.entries(p);
    return (
      <div className="space-y-4">
        {entries.map(([k, v]) => {
          if (v === null || v === undefined || v === '') return null;
          // Sub-object: render as bordered section
          if (typeof v === 'object' && !Array.isArray(v)) {
            const subEntries = Object.entries(v as Record<string, any>).filter(([, vv]) => vv !== null && vv !== undefined && vv !== '' && vv !== false);
            if (!subEntries.length) return null;
            return (
              <div key={k} className="border border-slate-300 rounded">
                <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-700 border-b border-slate-300">
                  {formatKey(k)}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 p-3 text-[12px]">
                  {subEntries.map(([sk, sv]) => (
                    <div key={sk}>
                      <div className="text-[10px] uppercase text-slate-500">{formatKey(sk)}</div>
                      <div className="font-semibold border-b border-slate-300 pb-0.5">{formatVal(sv)}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (Array.isArray(v)) {
            return (
              <div key={k} className="border border-slate-300 rounded p-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-700 mb-2">{formatKey(k)}</div>
                <ul className="list-disc list-inside text-[12px] space-y-0.5">
                  {v.map((item, i) => (
                    <li key={i}>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</li>
                  ))}
                </ul>
              </div>
            );
          }
          return (
            <div key={k} className="grid grid-cols-[180px_1fr] gap-3 text-[12px] items-baseline">
              <div className="text-[10px] uppercase text-slate-500">{formatKey(k)}</div>
              <div className="font-semibold border-b border-slate-300 pb-0.5">{formatVal(v)}</div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayForms.map(f => {
          const attempts = f.attempts || [];
          const total = attempts.length;
          const passed = attempts.filter(a => a.passed).length;
          const failed = total - passed;
          const avg = total ? attempts.reduce((s, a) => s + a.avg, 0) / total : 0;
          const reqs = sigsByForm.get(f.id) || [];
          const pendingSigs = reqs.filter(r => r.status === 'pending').length;
          return (
            <Card key={f.id} className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', COLOR[f.color])}>
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-foreground">{f.title}</h4>
                  <p className="text-xs text-muted-foreground">Попыток: {total}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="rounded-lg bg-emerald-50 p-2 text-center">
                  <div className="flex items-center justify-center gap-1 text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span className="text-lg font-bold">{passed}</span>
                  </div>
                  <p className="text-[10px] text-emerald-700/80 mt-0.5">Сдано</p>
                </div>
                <div className="rounded-lg bg-red-50 p-2 text-center">
                  <div className="flex items-center justify-center gap-1 text-red-700">
                    <XCircle className="w-3.5 h-3.5" />
                    <span className="text-lg font-bold">{failed}</span>
                  </div>
                  <p className="text-[10px] text-red-700/80 mt-0.5">Не сдано</p>
                </div>
                <div className="rounded-lg bg-muted p-2 text-center">
                  <div className="flex items-center justify-center gap-1 text-foreground">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span className="text-lg font-bold">{total ? avg.toFixed(1) : '—'}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Ср. балл</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" size="sm" onClick={() => setCompareForm(f.id)} disabled={total < 1}>
                  <GitCompare className="w-3.5 h-3.5 mr-1" /> В сравнении
                </Button>
                <Button variant="outline" size="sm"
                  onClick={() => { setBlanksForm(f.id); setOpenBlankId(null); }} disabled={reqs.length < 1}>
                  <FileCheck2 className="w-3.5 h-3.5 mr-1" /> Бланки ({reqs.length})
                </Button>
                <Button
                  variant={pendingSigs > 0 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setSignForm(f.id); setActiveSig(null); }}
                  disabled={reqs.length === 0}
                  className={pendingSigs > 0 ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500' : ''}
                >
                  <FileSignature className="w-3.5 h-3.5 mr-1" /> На подпись ({reqs.length})
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Comparison dialog */}
      <Dialog open={!!compareForm} onOpenChange={o => !o && setCompareForm(null)}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>
              Сравнение попыток пилота · {compareData?.form.title}
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Все попытки {pilotName} по этому бланку — сопоставление оценок по разделам
            </p>
          </DialogHeader>
          {compareData && (
            <div className="rounded-lg border border-border overflow-auto max-h-[70vh]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Дата</TableHead>
                    <TableHead>Экзаменатор</TableHead>
                    <TableHead className="text-center">Итог</TableHead>
                    <TableHead className="text-center">Ср. балл</TableHead>
                    {SECTIONS.map(s => (
                      <TableHead key={s} className="text-center text-[11px]">{s}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {compareData.attempts.map((a, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-sm">{new Date(a.date).toLocaleDateString('ru-RU')}</TableCell>
                      <TableCell className="text-sm">{a.examiner}</TableCell>
                      <TableCell className="text-center">
                        {a.passed
                          ? <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Сдано</Badge>
                          : <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Не сдано</Badge>}
                      </TableCell>
                      <TableCell className="text-center font-semibold">{a.avg.toFixed(2)}</TableCell>
                      {SECTIONS.map(s => {
                        const g = a.sections[s];
                        const cls = g >= 4 ? 'text-emerald-600' : g >= 3 ? 'text-amber-600' : 'text-red-600';
                        return <TableCell key={s} className={cn('text-center font-semibold', cls)}>{g}</TableCell>;
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Blanks dialog — full-screen original blank view + sign */}
      <Dialog open={!!blanksForm} onOpenChange={o => { if (!o) { setBlanksForm(null); setOpenBlankId(null); } }}>
        <DialogContent className={cn(
          'overflow-auto',
          openBlank ? 'max-w-[98vw] w-[98vw] h-[95vh] sm:max-w-[98vw]' : 'max-w-4xl max-h-[85vh]'
        )}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {openBlank && (
                <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setOpenBlankId(null)}>
                  <ChevronLeft className="w-4 h-4 mr-1" /> К списку
                </Button>
              )}
              <span>
                {openBlank ? `Оригинал бланка · ${openBlank.form_title}` : `Все бланки · ${blanksData?.form.title}`}
              </span>
            </DialogTitle>
          </DialogHeader>

          {blanksData && !openBlank && (
            blanksData.items.length === 0 ? (
              <p className="text-sm text-muted-foreground p-4">Нет бланков</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {blanksData.items.map(r => (
                  <button
                    key={r.id}
                    onClick={() => setOpenBlankId(r.id)}
                    className="text-left p-4 rounded-xl border hover:border-primary hover:bg-primary/5 transition"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-foreground">
                        {r.session_date
                          ? new Date(r.session_date).toLocaleDateString('ru-RU')
                          : new Date(r.created_at).toLocaleDateString('ru-RU')}
                      </span>
                      {r.status === 'signed' ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Подписано
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                          <Clock className="w-3 h-3 mr-1" /> Ожидает подписи
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Инструктор: {r.instructor_name || '—'}
                    </p>
                    <p className="text-[11px] text-primary mt-2 font-medium">Открыть оригинал →</p>
                  </button>
                ))}
              </div>
            )
          )}

          {openBlank && (
            <div className="space-y-4">
              {/* Action bar */}
              <div className="sticky top-0 z-10 -mt-2 pt-2 pb-3 bg-background border-b border-border flex flex-wrap items-center gap-3">
                <div className="text-[12px] text-muted-foreground">Ваша подпись:</div>
                <InlineSignature value={sig} onChange={setSig} width={200} height={48} title="Подпись пилота" />
                <label className="flex items-center gap-1.5 text-[12px] cursor-pointer">
                  <input type="checkbox" checked={disagree} onChange={e => setDisagree(e.target.checked)} />
                  Не согласен
                </label>
                <div className="ml-auto flex items-center gap-2">
                  {openBlank.status === 'signed' && (
                    <span className="text-[11px] text-emerald-700">
                      Подписано {openBlank.pilot_signed_at ? new Date(openBlank.pilot_signed_at).toLocaleString('ru-RU') : ''}
                    </span>
                  )}
                  <Button size="sm" onClick={() => saveSig(openBlank)} disabled={saving}>
                    <Save className="w-4 h-4 mr-1" /> {saving ? 'Сохранение...' : openBlank.status === 'signed' ? 'Обновить подпись' : 'Подписать'}
                  </Button>
                </div>
              </div>

              {/* A4-style original */}
              <div className="mx-auto bg-white shadow-md border border-border rounded-md max-w-[900px] p-8 text-[13px] text-slate-900">
                <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-start justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-slate-500">Centrum Air · Бланк</div>
                    <div className="text-xl font-bold mt-1">{openBlank.form_title}</div>
                  </div>
                  <div className="text-right text-[11px] text-slate-600">
                    <div>Дата: <span className="font-semibold text-slate-900">
                      {openBlank.session_date ? new Date(openBlank.session_date).toLocaleDateString('ru-RU') : '—'}
                    </span></div>
                    <div>№ {openBlank.id.slice(0, 8).toUpperCase()}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-5 text-[12px]">
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Пилот</div>
                    <div className="font-semibold border-b border-slate-300 pb-0.5">{openBlank.pilot_name}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Таб. номер</div>
                    <div className="font-semibold border-b border-slate-300 pb-0.5">{openBlank.pilot_tab_number || '—'}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Инструктор / экзаменатор</div>
                    <div className="font-semibold border-b border-slate-300 pb-0.5">{openBlank.instructor_name || '—'}</div>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-300 pb-1">
                    Содержание бланка
                  </div>
                  {renderPayloadOriginal(openBlank.form_payload)}
                </div>

                <div className="grid grid-cols-2 gap-6 mt-8 pt-4 border-t border-slate-300">
                  <div>
                    <div className="text-[10px] uppercase text-slate-500 mb-6">Подпись инструктора</div>
                    <div className="border-b border-slate-900 h-8" />
                    <div className="text-[11px] text-slate-600 mt-1">{openBlank.instructor_name || ''}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500 mb-2">Подпись пилота</div>
                    {openBlank.pilot_signature ? (
                      <img src={openBlank.pilot_signature} alt="signature" className="h-12 object-contain" />
                    ) : (
                      <div className="h-12 flex items-center text-[11px] text-slate-400 italic">— не подписано —</div>
                    )}
                    <div className="border-b border-slate-900 mt-1" />
                    <div className="text-[11px] text-slate-600 mt-1">{openBlank.pilot_name}</div>
                  </div>
                </div>

                {openBlank.pilot_disagree && (
                  <div className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-[12px] text-red-800">
                    <strong>Особое мнение пилота:</strong> не согласен с содержанием бланка.
                    {openBlank.pilot_comment && <div className="mt-1 italic">«{openBlank.pilot_comment}»</div>}
                  </div>
                )}
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  Комментарий пилота (необязательно)
                </div>
                <Textarea
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Замечания, особое мнение..."
                  rows={3}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>


      {/* Signature dialog */}
      <Dialog open={!!signForm} onOpenChange={o => { if (!o) { setSignForm(null); setActiveSig(null); } }}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {activeSig && (
                <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setActiveSig(null)}>
                  <ChevronLeft className="w-4 h-4 mr-1" /> К списку
                </Button>
              )}
              <span>
                {activeSig ? `Подпись бланка · ${activeSig.form_title}` : `На подпись · ${signData?.form.title}`}
              </span>
            </DialogTitle>
          </DialogHeader>

          {signData && !activeSig && (
            signData.items.length === 0 ? (
              <p className="text-sm text-muted-foreground p-4">Нет бланков на подпись</p>
            ) : (
              <div className="space-y-2">
                {signData.items.map(r => (
                  <button
                    key={r.id}
                    onClick={() => openSigItem(r)}
                    className="w-full text-left p-3 rounded-lg border hover:border-primary hover:bg-primary/5 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-foreground">{r.form_title}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {r.instructor_name ? `Инструктор: ${r.instructor_name} · ` : ''}
                          {r.session_date ? new Date(r.session_date).toLocaleDateString('ru-RU') : new Date(r.created_at).toLocaleDateString('ru-RU')}
                        </div>
                      </div>
                      {r.status === 'signed' ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Подписано
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                          <Clock className="w-3 h-3 mr-1" /> Ожидает
                        </Badge>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )
          )}

          {activeSig && (
            <div className="space-y-4">
              <div className="sticky top-0 z-10 -mt-2 pt-2 pb-3 bg-background border-b border-border">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-[12px] text-muted-foreground">Ваша подпись:</div>
                  <InlineSignature value={sig} onChange={setSig} width={200} height={48} title="Подпись пилота" />
                  <label className="flex items-center gap-1.5 text-[12px] cursor-pointer">
                    <input type="checkbox" checked={disagree} onChange={e => setDisagree(e.target.checked)} />
                    Не согласен
                  </label>
                  <div className="ml-auto">
                    <Button size="sm" onClick={() => saveSig()} disabled={saving}>
                      <Save className="w-4 h-4 mr-1" /> {saving ? 'Сохранение...' : 'Сохранить подпись'}
                    </Button>
                  </div>
                </div>
                {activeSig.status === 'signed' && (
                  <div className="mt-2 text-[11px] text-emerald-700">
                    Подписано {activeSig.pilot_signed_at ? new Date(activeSig.pilot_signed_at).toLocaleString('ru-RU') : ''}
                  </div>
                )}
              </div>

              <div className="rounded-xl border bg-muted/30 p-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">Пилот</div>
                  <div className="font-semibold">{activeSig.pilot_name}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">Дата</div>
                  <div className="font-semibold">
                    {activeSig.session_date ? new Date(activeSig.session_date).toLocaleDateString('ru-RU') : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">Инструктор</div>
                  <div className="font-semibold">{activeSig.instructor_name || '—'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">Бланк</div>
                  <div className="font-semibold">{activeSig.form_title}</div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Данные бланка
                </div>
                {renderPayload(activeSig.form_payload)}
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  Комментарий пилота (необязательно)
                </div>
                <Textarea
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Замечания, особое мнение..."
                  rows={3}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
