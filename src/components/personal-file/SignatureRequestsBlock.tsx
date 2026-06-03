import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  FileSignature, ChevronRight, CheckCircle2, Clock, Save, Lock, ShieldCheck,
  AlertTriangle, History, FileCheck2, Download, Pen, BookmarkCheck,
} from 'lucide-react';
import InlineSignature from '@/components/InlineSignature';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { hashPayload, logSignatureEvent, getClientIp } from '@/lib/signatureAudit';
import { exportElementToPdf } from '@/lib/pdfExport';

interface Req {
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
  document_hash: string | null;
  signed_payload_hash: string | null;
  locked: boolean;
  pilot_ip: string | null;
  pilot_user_agent: string | null;
  first_viewed_at: string | null;
}

interface AuditRow {
  id: string;
  event_type: string;
  actor_name: string | null;
  actor_role: string | null;
  ip_address: string | null;
  user_agent: string | null;
  document_hash: string | null;
  meta: any;
  created_at: string;
}

interface Props { pilotName: string }

const SAVED_SIG_KEY = 'centrum:pilot_saved_signature';

export const SignatureRequestsBlock: React.FC<Props> = ({ pilotName }) => {
  const [items, setItems] = useState<Req[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<Req | null>(null);
  const [sig, setSig] = useState('');
  const [comment, setComment] = useState('');
  const [disagree, setDisagree] = useState(false);
  const [saveSigForReuse, setSaveSigForReuse] = useState(true);
  const [savedSig, setSavedSig] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [certOpen, setCertOpen] = useState(false);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [integrityOk, setIntegrityOk] = useState<boolean | null>(null);
  const blankRef = useRef<HTMLDivElement>(null);
  const certRef = useRef<HTMLDivElement>(null);
  const sigZoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { setSavedSig(localStorage.getItem(SAVED_SIG_KEY) || ''); } catch {}
  }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase as any)
      .from('form_signature_requests')
      .select('*')
      .eq('pilot_name', pilotName)
      .order('created_at', { ascending: false });
    setItems((data as Req[]) || []);
    setLoading(false);
  };

  useEffect(() => { if (pilotName) load(); /* eslint-disable-next-line */ }, [pilotName]);

  // Listen for sign events from embedded form (iframe)
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'signature-signed') {
        load();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line
  }, [pilotName]);

  const loadAudit = async (id: string) => {
    const { data } = await (supabase as any)
      .from('signature_audit_log')
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: true });
    setAudit((data as AuditRow[]) || []);
  };

  const openItem = async (r: Req) => {
    setActive(r);
    setSig(r.pilot_signature || '');
    setComment(r.pilot_comment || '');
    setDisagree(r.pilot_disagree);
    setIntegrityOk(null);

    try {
      const currentHash = await hashPayload(r.form_payload);
      setIntegrityOk(r.document_hash ? currentHash === r.document_hash : true);
    } catch { setIntegrityOk(null); }

    await logSignatureEvent({
      request_id: r.id, event_type: 'viewed',
      actor_name: pilotName, actor_role: 'pilot',
      document_hash: r.document_hash,
    });
    if (!r.first_viewed_at) {
      await (supabase as any)
        .from('form_signature_requests')
        .update({ first_viewed_at: new Date().toISOString() })
        .eq('id', r.id);
    }
    loadAudit(r.id);
  };

  const closeAll = () => {
    setActive(null); setOpen(false); setCertOpen(false); setConfirmOpen(false);
  };

  const performSign = async () => {
    if (!active) return;
    if (!sig) { toast({ title: 'Поставьте подпись', variant: 'destructive' as any }); return; }
    setSaving(true);
    try {
      const ip = await getClientIp();
      const signedHash = await hashPayload(active.form_payload);
      const nowIso = new Date().toISOString();
      const { error } = await (supabase as any)
        .from('form_signature_requests')
        .update({
          pilot_signature: sig,
          pilot_signed_at: nowIso,
          pilot_disagree: disagree,
          pilot_comment: comment || null,
          status: 'signed',
          signed_payload_hash: signedHash,
          locked: true,
          pilot_ip: ip,
          pilot_user_agent: navigator.userAgent,
        })
        .eq('id', active.id);
      if (error) throw error;

      if (saveSigForReuse) {
        try { localStorage.setItem(SAVED_SIG_KEY, sig); setSavedSig(sig); } catch {}
      }

      await logSignatureEvent({
        request_id: active.id, event_type: 'signed',
        actor_name: pilotName, actor_role: 'pilot',
        document_hash: signedHash,
        meta: { disagree, comment: comment || null },
      });
      await logSignatureEvent({
        request_id: active.id, event_type: 'locked',
        actor_name: 'system', actor_role: 'system',
        document_hash: signedHash,
      });

      toast({ title: 'Документ подписан', description: 'Заблокирован от изменений' });
      setConfirmOpen(false);
      // Refresh active to show signed state
      const { data: fresh } = await (supabase as any)
        .from('form_signature_requests').select('*').eq('id', active.id).maybeSingle();
      if (fresh) setActive(fresh as Req);
      await load();
      await loadAudit(active.id);
    } catch (e: any) {
      toast({ title: 'Ошибка', description: e?.message || '', variant: 'destructive' as any });
    } finally {
      setSaving(false);
    }
  };

  const pending = items.filter(i => i.status === 'pending').length;
  const signed = items.filter(i => i.status === 'signed').length;

  if (loading) return null;
  if (items.length === 0) return null;

  /* ───────── Paper-style renderer (mirrors module II creation) ───────── */
  const formatKey = (k: string) =>
    k.replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').replace(/^./, c => c.toUpperCase()).trim();
  const formatVal = (v: any): React.ReactNode => {
    if (v === true) return <span className="text-emerald-700">☑ Да</span>;
    if (v === false) return <span className="text-slate-400">☐ Нет</span>;
    if (v === null || v === undefined || v === '') return <span className="text-slate-300">—</span>;
    if (typeof v === 'string' && v.startsWith('data:image')) {
      return <img src={v} alt="" className="max-h-12 object-contain" />;
    }
    return String(v);
  };

  const renderPaperPayload = (p: any): React.ReactNode => {
    if (!p || typeof p !== 'object') return <div className="text-slate-500 italic text-sm">Нет данных</div>;
    const entries = Object.entries(p);
    return (
      <div className="space-y-3">
        {entries.map(([k, v]) => {
          if (v === null || v === undefined || v === '') return null;
          if (typeof v === 'object' && !Array.isArray(v)) {
            const sub = Object.entries(v as Record<string, any>).filter(([, vv]) => vv !== null && vv !== undefined && vv !== '' && vv !== false);
            if (!sub.length) return null;
            return (
              <div key={k} className="border border-slate-400 rounded-sm">
                <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-800 border-b border-slate-400">
                  {formatKey(k)}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 p-3 text-[12px]">
                  {sub.map(([sk, sv]) => (
                    <div key={sk}>
                      <div className="text-[9px] uppercase text-slate-500 tracking-wide">{formatKey(sk)}</div>
                      <div className="font-semibold border-b border-slate-400 pb-0.5 min-h-[20px]">{formatVal(sv)}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (Array.isArray(v)) {
            return (
              <div key={k} className="border border-slate-400 rounded-sm p-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-800 mb-2">{formatKey(k)}</div>
                <ul className="list-disc list-inside text-[12px] space-y-0.5">
                  {v.map((it, i) => <li key={i}>{typeof it === 'object' ? JSON.stringify(it) : String(it)}</li>)}
                </ul>
              </div>
            );
          }
          return (
            <div key={k} className="grid grid-cols-[200px_1fr] gap-3 text-[12px] items-baseline">
              <div className="text-[10px] uppercase text-slate-500 tracking-wide">{formatKey(k)}</div>
              <div className="font-semibold border-b border-slate-400 pb-0.5 min-h-[20px]">{formatVal(v)}</div>
            </div>
          );
        })}
      </div>
    );
  };

  const eventLabel = (t: string) => ({
    created: 'Документ создан',
    viewed: 'Документ открыт',
    opened: 'Открыт пилотом',
    signed: 'Подписан пилотом',
    declined: 'Отказ от подписи',
    locked: 'Документ заблокирован',
  } as any)[t] || t;

  /* ───────── PDF downloads ───────── */
  const downloadBlankPdf = async () => {
    if (!blankRef.current || !active) return;
    await exportElementToPdf(blankRef.current, {
      fileName: `${active.form_title.replace(/[^\w\dА-Яа-я]+/g, '_')}_${active.pilot_name}.pdf`,
      headerTitle: active.form_title,
      docNumber: active.form_type.toUpperCase(),
    });
  };
  const downloadCertPdf = async () => {
    if (!certRef.current || !active) return;
    await exportElementToPdf(certRef.current, {
      fileName: `Certificate_${active.id.slice(0, 8)}.pdf`,
      headerTitle: 'CERTIFICATE OF COMPLETION',
      docNumber: 'E-SIGN',
    });
  };

  return (
    <>
      <Card
        className={cn(
          'p-4 cursor-pointer hover:shadow-md hover:border-primary/40 transition-all',
          pending > 0 ? 'border-amber-300 bg-amber-50/40' : 'border-emerald-200 bg-emerald-50/30'
        )}
        onClick={() => setOpen(true)}
      >
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
            pending > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
          )}>
            <FileSignature className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-foreground">На подпись</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Электронная подпись · оригинал бланка · журнал действий
            </div>
            <div className="flex gap-2 mt-2">
              {pending > 0 && (
                <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                  <Clock className="w-3 h-3 mr-1" /> {pending} ожидают
                </Badge>
              )}
              {signed > 0 && (
                <Badge variant="outline" className="text-emerald-700 border-emerald-300">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> {signed} подписано
                </Badge>
              )}
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </div>
      </Card>

      <Dialog open={open} onOpenChange={o => { if (!o) closeAll(); else setOpen(true); }}>
        <DialogContent className={cn(
          'overflow-auto',
          active ? 'max-w-[98vw] w-[98vw] h-[95vh] sm:max-w-[98vw]' : 'max-w-3xl max-h-[85vh]'
        )}>
          <DialogHeader>
            <DialogTitle>
              {active ? `Оригинал бланка · ${active.form_title}` : 'Бланки на подпись'}
            </DialogTitle>
          </DialogHeader>

          {!active && (
            <div className="space-y-2">
              {items.map(r => (
                <button
                  key={r.id}
                  onClick={() => openItem(r)}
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
                    {r.locked && <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
                    {r.status === 'signed' ? (
                      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Подписано
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                        <Clock className="w-3 h-3 mr-1" /> Ожидает
                      </Badge>
                    )}
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {active && active.form_type === 'ffs-training' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => { setActive(null); setAudit([]); load(); }}>
                  К списку
                </Button>
                <div className="text-xs text-muted-foreground">
                  Подпишите бланк прямо в форме ниже — нажмите «Подписать» в верхней панели бланка.
                </div>
              </div>
              <div className="bg-white border border-slate-300 rounded-lg overflow-hidden">
                <iframe
                  title={active.form_title}
                  src={`/competencies/ffs-training/create?signView=${active.id}`}
                  className="w-full bg-white"
                  style={{ height: 'calc(95vh - 110px)', border: 0 }}
                />
              </div>
            </div>
          )}

          {active && active.form_type !== 'ffs-training' && (
            <div className="space-y-4">
              {/* Sticky action bar */}
              <div className="sticky top-0 z-20 -mt-2 pt-2 pb-3 bg-background border-b border-border flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => { setActive(null); setAudit([]); }}>
                  К списку
                </Button>
                {integrityOk === true && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" /> Целостность ОК
                  </span>
                )}
                {integrityOk === false && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-red-700">
                    <AlertTriangle className="w-3.5 h-3.5" /> Документ изменён
                  </span>
                )}
                <div className="ml-auto flex gap-2 flex-wrap">
                  {active.locked && (
                    <>
                      <Button variant="outline" size="sm" onClick={downloadBlankPdf}>
                        <Download className="w-4 h-4 mr-1" /> PDF бланка
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setCertOpen(true)}>
                        <FileCheck2 className="w-4 h-4 mr-1" /> Сертификат
                      </Button>
                    </>
                  )}
                  {!active.locked && (
                    <Button
                      size="sm"
                      onClick={() => {
                        if (!sig) {
                          sigZoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          toast({ title: 'Поставьте подпись внизу бланка', variant: 'destructive' as any });
                          return;
                        }
                        setConfirmOpen(true);
                      }}
                      disabled={saving}
                    >
                      <Save className="w-4 h-4 mr-1" /> Подписать
                    </Button>
                  )}
                </div>
              </div>

              {/* Signed banner */}
              {active.locked && (
                <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-emerald-700" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-emerald-800">Документ подписан</div>
                    <div className="text-xs text-emerald-700/80">
                      {active.pilot_signed_at && new Date(active.pilot_signed_at).toLocaleString('ru-RU')}
                      {active.pilot_ip ? ` · IP ${active.pilot_ip}` : ''}
                      {active.pilot_disagree ? ' · с пометкой «Не согласен»' : ''}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={downloadBlankPdf}>
                    <Download className="w-4 h-4 mr-1" /> Бланк
                  </Button>
                  <Button size="sm" onClick={downloadCertPdf}>
                    <Download className="w-4 h-4 mr-1" /> Сертификат
                  </Button>
                </div>
              )}

              <div ref={blankRef} className="bg-white border border-slate-300 rounded-lg p-6 shadow-sm mx-auto" style={{ maxWidth: 880 }}>
                {/* Header */}
                <div className="border-b-2 border-slate-800 pb-3 mb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Centrum Air · Форма проверки</div>
                      <h2 className="text-xl font-bold text-slate-900 mt-0.5">{active.form_title}</h2>
                    </div>
                    <div className="text-right text-[11px] text-slate-600">
                      <div><span className="text-slate-400">Тип:</span> {active.form_type}</div>
                      <div><span className="text-slate-400">ID:</span> {active.id.slice(0, 8)}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mt-3 text-[12px]">
                    <div>
                      <div className="text-[9px] uppercase text-slate-500">Пилот</div>
                      <div className="font-semibold">{active.pilot_name}{active.pilot_tab_number ? ` (№ ${active.pilot_tab_number})` : ''}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-slate-500">Инструктор</div>
                      <div className="font-semibold">{active.instructor_name || '—'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-slate-500">Дата</div>
                      <div className="font-semibold">
                        {active.session_date ? new Date(active.session_date).toLocaleDateString('ru-RU') : '—'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Body */}
                {renderPaperPayload(active.form_payload)}
              </div>

              {/* Pilot signature zone — highlighted */}
              <div
                ref={sigZoneRef}
                className={cn(
                  'mt-6 rounded-lg border-2 p-4 transition-all',
                  active.locked
                    ? 'border-emerald-400 bg-emerald-50/50'
                    : 'border-amber-400 bg-amber-50 ring-4 ring-amber-200/60 animate-pulse-once'
                )}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Pen className="w-4 h-4 text-amber-700" />
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    Зона подписи пилота
                  </div>
                  {!active.locked && (
                    <Badge className="bg-amber-200 text-amber-900 hover:bg-amber-200 ml-auto">Требуется ваша подпись</Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-[12px]">
                      <div>
                        <div className="text-[9px] uppercase text-slate-500">ФИО</div>
                        <div className="font-semibold border-b border-slate-400 pb-0.5">{active.pilot_name}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-slate-500">Дата подписи</div>
                        <div className="font-semibold border-b border-slate-400 pb-0.5">
                          {active.pilot_signed_at
                            ? new Date(active.pilot_signed_at).toLocaleDateString('ru-RU')
                            : new Date().toLocaleDateString('ru-RU')}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-[9px] uppercase text-slate-500 mb-1">Комментарий (необязательно)</div>
                      <Textarea
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        placeholder="Замечания, особое мнение..."
                        rows={2}
                        disabled={active.locked}
                        className="bg-white"
                      />
                    </div>

                    {!active.locked && (
                      <label className="flex items-center gap-2 text-[12px] cursor-pointer text-red-700 font-medium">
                        <input
                          type="checkbox"
                          checked={disagree}
                          onChange={e => setDisagree(e.target.checked)}
                          className="w-4 h-4"
                        />
                        Не согласен с результатами/содержанием
                      </label>
                    )}
                    {active.locked && active.pilot_disagree && (
                      <div className="text-[12px] text-red-700 font-semibold">⚠ Подписано с пометкой «Не согласен»</div>
                    )}
                    {active.locked && comment && (
                      <div className="text-[12px] text-slate-700 italic">«{comment}»</div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-[9px] uppercase text-slate-500">Подпись</div>
                    {active.locked ? (
                      <div className="border border-slate-400 rounded bg-white h-[100px] flex items-center justify-center">
                        {active.pilot_signature
                          ? <img src={active.pilot_signature} alt="подпись" className="max-h-full max-w-full object-contain" />
                          : <span className="text-slate-400 text-xs">— нет подписи —</span>}
                      </div>
                    ) : (
                      <>
                        <InlineSignature
                          value={sig}
                          onChange={setSig}
                          width={260}
                          height={100}
                          title="Подпись пилота"
                        />
                        <div className="flex flex-col gap-1.5 text-[11px] pt-1">
                          {savedSig && (
                            <button
                              type="button"
                              onClick={() => setSig(savedSig)}
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              <BookmarkCheck className="w-3 h-3" /> Использовать сохранённую
                            </button>
                          )}
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-600">
                            <input
                              type="checkbox"
                              checked={saveSigForReuse}
                              onChange={e => setSaveSigForReuse(e.target.checked)}
                            />
                            Сохранить подпись для будущих бланков
                          </label>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Audit trail */}
              {audit.length > 0 && (
                <div className="rounded-xl border bg-muted/20 p-3 mx-auto" style={{ maxWidth: 880 }}>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                    <History className="w-3.5 h-3.5" /> Журнал действий
                  </div>
                  <div className="space-y-1.5">
                    {audit.map(a => (
                      <div key={a.id} className="flex items-start gap-2 text-[11px]">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium">{eventLabel(a.event_type)}</div>
                          <div className="text-muted-foreground">
                            {new Date(a.created_at).toLocaleString('ru-RU')}
                            {a.actor_name ? ` · ${a.actor_name}` : ''}
                            {a.ip_address ? ` · IP ${a.ip_address}` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </DialogContent>
      </Dialog>

      {/* Intent confirmation */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Подтверждение подписи</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p>
              Нажимая <strong>«Подписать»</strong>, вы подтверждаете <strong>намерение</strong> подписать
              данный бланк электронной подписью. Это юридически эквивалентно собственноручной подписи.
            </p>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc pl-4">
              <li>Документ будет заблокирован от изменений</li>
              <li>Будут зафиксированы дата, время, IP и устройство</li>
              <li>Криптографический отпечаток (SHA-256) сохранится в журнале</li>
            </ul>
            {disagree && (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                Отмечено «Не согласен» — это будет зафиксировано в журнале.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Отмена</Button>
            <Button onClick={performSign} disabled={saving}>
              {saving ? 'Подписание…' : 'Подписать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Certificate of Completion */}
      <Dialog open={certOpen} onOpenChange={setCertOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Certificate of Completion</DialogTitle>
          </DialogHeader>
          {active && (
            <div ref={certRef} className="bg-white p-6 text-slate-900">
              <h1 className="text-xl font-bold mb-1">Сертификат завершения подписания</h1>
              <div className="text-xs text-slate-500 mb-4">
                Электронная подпись · {active.form_title}
              </div>

              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mt-4 mb-2">Документ</h2>
              <table className="w-full text-[12px]">
                <tbody>
                  <tr><td className="py-1 pr-3 text-slate-500 w-44">Название</td><td className="py-1 border-b border-slate-200">{active.form_title}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Тип</td><td className="py-1 border-b border-slate-200">{active.form_type}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">ID</td><td className="py-1 border-b border-slate-200 font-mono text-[11px] break-all">{active.id}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Создан</td><td className="py-1 border-b border-slate-200">{new Date(active.created_at).toLocaleString('ru-RU')}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">SHA-256 (исходный)</td><td className="py-1 border-b border-slate-200 font-mono text-[10px] break-all">{active.document_hash || '—'}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">SHA-256 (подписанный)</td><td className="py-1 border-b border-slate-200 font-mono text-[10px] break-all">{active.signed_payload_hash || '—'}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Целостность</td><td className="py-1 border-b border-slate-200">
                    <span className={cn('inline-block px-2 py-0.5 rounded text-[11px] font-bold',
                      integrityOk === false ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700')}>
                      {integrityOk === false ? 'НАРУШЕНА' : 'Подтверждена'}
                    </span>
                  </td></tr>
                </tbody>
              </table>

              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mt-5 mb-2">Стороны</h2>
              <table className="w-full text-[12px]">
                <tbody>
                  <tr><td className="py-1 pr-3 text-slate-500 w-44">Инструктор</td><td className="py-1 border-b border-slate-200">{active.instructor_name || '—'}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Пилот</td><td className="py-1 border-b border-slate-200">{active.pilot_name}{active.pilot_tab_number ? ` (таб. № ${active.pilot_tab_number})` : ''}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Дата подписания</td><td className="py-1 border-b border-slate-200">{active.pilot_signed_at ? new Date(active.pilot_signed_at).toLocaleString('ru-RU') : '— не подписано —'}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">IP-адрес</td><td className="py-1 border-b border-slate-200 font-mono text-[11px]">{active.pilot_ip || '—'}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Устройство</td><td className="py-1 border-b border-slate-200 font-mono text-[10px] break-all">{active.pilot_user_agent || '—'}</td></tr>
                  <tr><td className="py-1 pr-3 text-slate-500">Не согласен</td><td className="py-1 border-b border-slate-200">{active.pilot_disagree ? 'Да' : 'Нет'}</td></tr>
                  {active.pilot_signature && (
                    <tr><td className="py-1 pr-3 text-slate-500 align-top">Подпись</td>
                      <td className="py-1 border-b border-slate-200">
                        <img src={active.pilot_signature} alt="" className="h-12 object-contain" />
                      </td></tr>
                  )}
                </tbody>
              </table>

              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mt-5 mb-2">Журнал действий</h2>
              <table className="w-full text-[12px]">
                <tbody>
                  {audit.map(a => (
                    <tr key={a.id}>
                      <td className="py-1 pr-3 text-slate-500 w-44">{new Date(a.created_at).toLocaleString('ru-RU')}</td>
                      <td className="py-1 border-b border-slate-200">
                        <strong>{eventLabel(a.event_type)}</strong>
                        {a.actor_name ? ` · ${a.actor_name}` : ''}
                        {a.ip_address ? ` · IP ${a.ip_address}` : ''}
                      </td>
                    </tr>
                  ))}
                  {audit.length === 0 && <tr><td colSpan={2} className="py-2 text-slate-400">Записей нет</td></tr>}
                </tbody>
              </table>

              <div className="mt-6 text-[10px] text-slate-500">
                Сертификат сформирован автоматически системой Centrum Air. Журнал действий и
                криптографические отпечатки являются доказательством подписания.
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCertOpen(false)}>Закрыть</Button>
            <Button onClick={downloadCertPdf}>
              <Download className="w-4 h-4 mr-1" /> Скачать PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SignatureRequestsBlock;
