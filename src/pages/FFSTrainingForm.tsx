import React, { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Save, FileDown, Search, ShieldCheck, AlertTriangle, Pen, CheckCircle2, BookmarkCheck, Download } from 'lucide-react';
import { hashPayload, logSignatureEvent, getClientIp } from '@/lib/signatureAudit';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import CompanyHeader from '@/components/CompanyHeader';
import InlineSignature from '@/components/InlineSignature';
import { useAuth } from '@/contexts/AuthContext';
import { usePilotsRoster } from '@/hooks/usePilotsRoster';
import { toast } from '@/hooks/use-toast';
import { exportElementToPdf } from '@/lib/pdfExport';

/* ─── Тип строки оцениваемой процедуры ─── */
type Row = { key: string; code: string; en: string; section?: boolean };

type Person = { id: string; fullName: string; employeeNumber?: string; position?: string; aircraftType?: string };

/* ─── Поиск человека (повтор UI из SimulatorCheckA) ─── */
const PersonSearch: React.FC<{
  value: string;
  onChange: (name: string, person?: Person) => void;
  people: Person[];
  placeholder?: string;
  className?: string;
}> = ({ value, onChange, people, placeholder, className }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  const displayed = open ? query : value;
  const filtered = useMemo(() => {
    const q = (open ? query : '').toLowerCase().trim();
    if (!q) return people;
    return people.filter(p =>
      p.fullName.toLowerCase().includes(q) ||
      (p.employeeNumber || '').toLowerCase().includes(q) ||
      (p.position || '').toLowerCase().includes(q)
    );
  }, [people, query, open]);
  return (
    <div ref={ref} className={`relative ${className || ''}`}>
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        <Input
          value={displayed}
          onFocus={() => { setOpen(true); setQuery(''); }}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          placeholder={placeholder}
          className="h-7 pl-7 text-[12px]"
        />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 max-h-96 overflow-y-auto bg-popover border border-border rounded-md shadow-lg">
          <div className="sticky top-0 bg-popover/95 backdrop-blur px-2 py-1 text-[10px] text-muted-foreground border-b border-border">
            Найдено: {filtered.length}
          </div>
          {filtered.map(p => (
            <button
              key={p.id}
              type="button"
              onMouseDown={e => { e.preventDefault(); onChange(p.fullName, p); setOpen(false); setQuery(''); }}
              className="w-full text-left px-2 py-1.5 text-[12px] hover:bg-accent flex items-center justify-between gap-2"
            >
              <span className="truncate">{p.fullName}</span>
              <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                {p.employeeNumber}{p.position ? ` · ${p.position}` : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Mанёвры (как на фото 2-3) ─── */
const PROC: Row[] = [
  { key: 's1', code: '1', en: 'Flight preparation', section: true },
  { key: '1.1', code: '1.1', en: 'Performance calculation' },
  { key: '1.2', code: '1.2', en: 'Cockpit preparation' },
  { key: '1.3', code: '1.3', en: 'Use of checklist' },
  { key: '1.4', code: '1.4', en: 'Starting and taxi procedures' },
  { key: '1.5', code: '1.5', en: 'Before take-off checks' },

  { key: 's2', code: '2', en: 'Take off', section: true },
  { key: '2.1', code: '2.1', en: 'Normal take-off' },
  { key: '2.3', code: '2.3', en: 'Cross wind take-off' },
  { key: '2.5.1', code: '2.5.1', en: 'One ENG inoperative after V2' },
  { key: '2.5.2', code: '2.5.2', en: 'One ENG inoperative between V1 and V2' },
  { key: '2.6', code: '2.6', en: 'RTO before V1' },

  { key: 's3', code: '3', en: 'Flight Manoeuvres and Procedures', section: true },
  { key: '3.1', code: '3.1', en: 'Steep turns' },
  { key: '3.2', code: '3.2', en: 'Recovery from nose high/low' },
  { key: '3.4.0', code: '3.4.0', en: 'Engine' },
  { key: '3.4.1', code: '3.4.1', en: 'Pressurization / Air-conditioning / Pneumatic' },
  { key: '3.4.2', code: '3.4.2', en: 'Pitot / static' },
  { key: '3.4.3', code: '3.4.3', en: 'Fuel' },
  { key: '3.4.4', code: '3.4.4', en: 'Electrical' },
  { key: '3.4.5', code: '3.4.5', en: 'Hydraulic' },
  { key: '3.4.6', code: '3.4.6', en: 'Flight controls' },
  { key: '3.4.7', code: '3.4.7', en: 'Ice and rain protection' },
  { key: '3.4.8', code: '3.4.8', en: 'AP / A/THR / FD' },
  { key: '3.4.10', code: '3.4.10', en: 'Navigation (GPWS, WX, XPDR)' },
  { key: '3.4.11', code: '3.4.11', en: 'FMS, Navigation equipment' },
  { key: '3.4.12', code: '3.4.12', en: 'Landing gear and brake system' },
  { key: '3.4.13', code: '3.4.13', en: 'Slat and flap system' },
  { key: '3.4.14', code: '3.4.14', en: 'APU' },

  { key: 's3.6', code: '3.6', en: 'Abnormal and emergency procedures', section: true },
  { key: '3.6.1', code: '3.6.1', en: 'Fire drills, including evacuation' },
  { key: '3.6.2', code: '3.6.2', en: 'Smoke control and removal' },
  { key: '3.6.3', code: '3.6.3', en: 'Engine failures, shutdown and restart' },
  { key: '3.6.5', code: '3.6.5', en: 'Wind shear at take-off / landing' },
  { key: '3.6.6', code: '3.6.6', en: 'Decompression / Emergency descent' },
  { key: '3.6.7', code: '3.6.7', en: 'Incapacitation of flight crew member' },
  { key: '3.6.8', code: '3.6.8', en: 'Other emergency procedures' },
  { key: '3.6.9', code: '3.6.9', en: '(E)GPWS' },
  { key: '3.6.10', code: '3.6.10', en: 'TCAS/ACAS Event' },
  { key: '3.6.11', code: '3.6.11', en: 'Stall recovery' },

  { key: 's3.8', code: '3.8', en: 'Flight manoeuvres and approaches', section: true },
  { key: '3.8.1', code: '* 3.8.1', en: 'Adherence to SIDs, STARs and ATC instructions' },
  { key: '3.8.3', code: '* 3.8.3', en: '3D operations to DH/A' },
  { key: '3.8.3.1', code: '* 3.8.3.1', en: 'Manually, without FDs' },
  { key: '3.8.3.4', code: '* 3.8.3.4', en: 'Manually with OEI' },
  { key: '3.8.4', code: '* 3.8.4', en: '2D operations to MDH/A' },
  { key: '3.8.5', code: '3.8.5', en: 'Circling approach' },
  { key: '3.8.6', code: '3.8.6', en: 'Visual approach' },

  { key: 's4', code: '4', en: 'Missed Approach Procedures', section: true },
  { key: '4.1', code: '4.1', en: 'GA from DH/MDH / DA/MDA' },
  { key: '4.2', code: '4.2', en: 'Intermediate GA' },
  { key: '4.3', code: '4.3', en: 'OEI manual GA from MDA/DA' },
  { key: '4.4', code: '4.4', en: 'Rejected/Balked landing' },

  { key: 's5', code: '5', en: 'Landings', section: true },
  { key: '5.1', code: '5.1', en: 'Normal landing' },
  { key: '5.3', code: '5.3', en: 'Cross wind landing' },
  { key: '5.4', code: '5.4', en: 'Landing with abnormal flight controls' },
  { key: '5.5', code: '5.5', en: 'OEI Landing' },
  { key: '5.7', code: '5.7', en: 'Landing with abnormal landing gear/brakes' },
  { key: '5.8', code: '5.8', en: 'Overweight landing' },
];

/* Разбивка таблицы манёвров по страницам PDF.
   Страница 2 заканчивается на * 3.8.3.1 Manually, without FDs.
   Страница 3 продолжает с * 3.8.3.4 (повтор заголовка раздела 3.8). */
const PROC_PAGE2_END_KEY = '3.8.3.1';
const _p2EndIdx = PROC.findIndex(r => r.key === PROC_PAGE2_END_KEY);
const PROC_PAGE2: Row[] = PROC.slice(0, _p2EndIdx + 1);
const PROC_PAGE3: Row[] = [
  { key: 's3.8_cont', code: '3.8', en: 'Flight manoeuvres and approaches (продолжение)', section: true },
  ...PROC.slice(_p2EndIdx + 1),
];

const LVO: Row[] = [
  { key: 'lvo1', code: 'LVO 1', en: 'RTO at minimum authorized RVR' },
  { key: 'lvo2', code: 'LVO 2', en: 'CAT II/III approaches' },
  { key: 'lvo3', code: 'LVO 3', en: 'Go-around from DH' },
  { key: 'lvo4', code: 'LVO 4', en: 'Landing with visual at DH' },
];
const LVO_NOTES: Record<string, string> = {
  lvo2: 'In simulated instrument flight conditions down to the applicable DH, using flight guidance system.',
  lvo3: 'The training shall also include a go-around due to (simulated) insufficient RVR, wind shear, aeroplane deviation in excess of approach limits for a successful approach, and ground/airborne equipment failure prior to reaching DH and go-around with simulated airborne equipment failure.',
  lvo4: 'With visual reference established at DH following an instrument approach. Depending on the specific flight guidance system, an automatic landing shall be performed.',
};

const RHS_ROWS: Row[] = [
  { key: 'rhs1', code: 'RHS 1', en: 'Engine failure after V1' },
  { key: 'rhs2', code: 'RHS 2', en: 'Engine out G/A' },
  { key: 'rhs3', code: 'RHS 3', en: 'Engine out approach and landing' },
];

const NON_TECH: Row[] = [
  { key: '8.1', code: '8.1', en: 'Communication COM' },
  { key: '8.2', code: '8.2', en: 'Leadership & Teamwork LTW' },
  { key: '8.3', code: '8.3', en: 'Situational Awareness SA' },
  { key: '8.4', code: '8.4', en: 'Problem Solving and Decision Making PSD' },
  { key: '8.5', code: '8.5', en: 'Workload Management WLM' },
];

/* ─── Хелперы ─── */
type GradeCell = { repeat: boolean; a1: string; a2: string; a3: string };
const emptyCell = (): GradeCell => ({ repeat: false, a1: '', a2: '', a3: '' });

const GRADE_OPTIONS = ['', 'EX', 'AS', 'S', 'BS', 'UNS', 'N/A'];

const GradeInput: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => (
  <select
    value={value}
    onChange={e => onChange(e.target.value)}
    className="w-full h-7 text-center text-[12px] border-0 bg-transparent outline-none focus:ring-0"
  >
    {GRADE_OPTIONS.map(o => <option key={o} value={o}>{o === '' ? '—' : o}</option>)}
  </select>
);

const RepeatCheck: React.FC<{ value: boolean; onChange: (v: boolean) => void }> = ({ value, onChange }) => (
  <div className="flex items-center justify-center h-7">
    <input
      type="checkbox"
      checked={value}
      onChange={e => onChange(e.target.checked)}
      className="w-3.5 h-3.5 cursor-pointer"
    />
  </div>
);


const Check: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; bold?: boolean }> = ({ checked, onChange, label, bold }) => (
  <label className="flex items-start gap-2 text-[12px] leading-snug cursor-pointer">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-0.5 w-3.5 h-3.5" />
    <span className={bold ? 'font-bold' : ''}>{label}</span>
  </label>
);

/* ─── Главный компонент ─── */
const FFSTrainingForm: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { trainees, examiners } = usePilotsRoster();
  const printRef = useRef<HTMLDivElement>(null);

  const [docNumber, setDocNumber] = useState('MF.FLT3-03-01');

  /* PURPOSE / SPECIAL TRAINING */
  const [purpose, setPurpose] = useState<Record<string, boolean>>({});
  const togP = (k: string) => setPurpose(p => ({ ...p, [k]: !p[k] }));
  const [special, setSpecial] = useState<Record<string, boolean>>({});
  const togS = (k: string) => setSpecial(p => ({ ...p, [k]: !p[k] }));

  /* Trainee + Rank + Licence + Date */
  const [traineeId, setTraineeId] = useState('');
  const [traineeName, setTraineeName] = useState('');
  const [staffNo, setStaffNo] = useState('');
  const [rankCPT, setRankCPT] = useState(false);
  const [rankFO, setRankFO] = useState(false);
  const [license, setLicense] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  /* Operator / Aircraft / Hours / FSTD */
  const [operator] = useState('MY FREIGHTER');
  const [aircraftType, setAircraftType] = useState('');
  const [hours, setHours] = useState('');
  const [fstdId, setFstdId] = useState('');

  /* Seating + Duties + Result */
  const [seatLHS, setSeatLHS] = useState(false);
  const [seatRHS, setSeatRHS] = useState(false);
  const [seatBoth, setSeatBoth] = useState(false);
  const [dutyPF, setDutyPF] = useState(false);
  const [dutyPM, setDutyPM] = useState(false);
  const [dutyPFM, setDutyPFM] = useState(false);
  const [resPass, setResPass] = useState(false);
  const [resFail, setResFail] = useState(false);

  /* Instructor */
  const [instrName, setInstrName] = useState(user?.role === 'instructor' ? user.fullName : '');
  const [instrLicense, setInstrLicense] = useState('');
  const [instrSig, setInstrSig] = useState('');
  const [instrDate, setInstrDate] = useState(new Date().toISOString().split('T')[0]);
  const [instrReport, setInstrReport] = useState('');

  /* Grades */
  const [grades, setGrades] = useState<Record<string, GradeCell>>({});
  const setG = (k: string, field: keyof GradeCell, v: string | boolean) =>
    setGrades(p => ({ ...p, [k]: { ...(p[k] || emptyCell()), [field]: v } }));


  /* AOQ Low Visibility / CAT II/III */
  const [lvoInitial, setLvoInitial] = useState(false);
  const [lvoReval, setLvoReval] = useState(false);
  const [appMinFt, setAppMinFt] = useState('');
  const [appMinM, setAppMinM] = useState('');
  const [toRvr, setToRvr] = useState('');

  /* AOQ RHS */
  const [rhsInitial, setRhsInitial] = useState(false);
  const [rhsReval, setRhsReval] = useState(false);

  /* Non technical summary */
  const [ntSummary, setNtSummary] = useState('');

  /* Comments */
  const [comments, setComments] = useState('');

  /* Trainee block */
  const [tName, setTName] = useState('');
  const [tDate, setTDate] = useState(new Date().toISOString().split('T')[0]);
  const [tSig, setTSig] = useState('');
  const [tAgree, setTAgree] = useState(false);
  const [tDisagree, setTDisagree] = useState(false);

  /* Head of Training */
  const [hName, setHName] = useState('');
  const [hDate, setHDate] = useState(new Date().toISOString().split('T')[0]);
  const [hSig, setHSig] = useState('');
  const [hAuth, setHAuth] = useState(false);
  const [hNotAuth, setHNotAuth] = useState(false);

  /* ─── View-only (signature) hydration ─── */
  const [searchParams] = useSearchParams();
  const signViewId = searchParams.get('signView');
  const readOnly = !!signViewId;
  const [signRequest, setSignRequest] = useState<any>(null);
  const [integrityOk, setIntegrityOk] = useState<boolean | null>(null);
  const [signSaving, setSignSaving] = useState(false);
  const [saveSigForReuse, setSaveSigForReuse] = useState(true);
  const [savedSig, setSavedSig] = useState<string>('');
  const SAVED_SIG_KEY = 'centrum:pilot_saved_signature';
  React.useEffect(() => {
    try { setSavedSig(localStorage.getItem(SAVED_SIG_KEY) || ''); } catch {}
  }, []);
  React.useEffect(() => {
    if (!signViewId) return;
    (async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      const { data } = await (supabase as any)
        .from('form_signature_requests').select('*').eq('id', signViewId).maybeSingle();
      if (!data) return;
      setSignRequest(data);
      const p = data?.form_payload || {};
      setPurpose(p.purpose || {}); setSpecial(p.special || {});
      setLicense(p.license || ''); setDate(p.date || new Date().toISOString().split('T')[0]);
      setAircraftType(p.aircraftType || ''); setHours(p.hours || ''); setFstdId(p.fstdId || '');
      setRankCPT(!!p.rankCPT); setRankFO(!!p.rankFO);
      setSeatLHS(!!p.seatLHS); setSeatRHS(!!p.seatRHS); setSeatBoth(!!p.seatBoth);
      setDutyPF(!!p.dutyPF); setDutyPM(!!p.dutyPM); setDutyPFM(!!p.dutyPFM);
      setResPass(!!p.resPass); setResFail(!!p.resFail);
      setGrades(p.grades || {});
      setLvoInitial(!!p.lvoInitial); setLvoReval(!!p.lvoReval);
      setAppMinFt(p.appMinFt || ''); setAppMinM(p.appMinM || ''); setToRvr(p.toRvr || '');
      setRhsInitial(!!p.rhsInitial); setRhsReval(!!p.rhsReval);
      setNtSummary(p.ntSummary || ''); setComments(p.comments || '');
      setInstrReport(p.instrReport || '');
      const ins = p.instructor || {};
      setInstrName(ins.name || ''); setInstrLicense(ins.license || '');
      setInstrDate(ins.date || ''); setInstrSig(ins.signature || '');
      const h = p.head || {};
      setHName(h.name || ''); setHDate(h.date || ''); setHSig(h.signature || '');
      setHAuth(!!h.auth); setHNotAuth(!!h.notAuth);
      setTraineeName(data?.pilot_name || '');
      setStaffNo(data?.pilot_tab_number || '');
      // Pre-fill pilot signature block
      setTName(data?.pilot_name || '');
      setTDate(new Date().toISOString().split('T')[0]);
      if (data?.pilot_signature) setTSig(data.pilot_signature);
      if (data?.pilot_disagree) setTDisagree(true);

      // Integrity check
      try {
        const currentHash = await hashPayload(p);
        setIntegrityOk(data.document_hash ? currentHash === data.document_hash : true);
      } catch { setIntegrityOk(null); }

      // Log viewed
      await logSignatureEvent({
        request_id: data.id, event_type: 'viewed',
        actor_name: data.pilot_name, actor_role: 'pilot',
        document_hash: data.document_hash,
      });
      if (!data.first_viewed_at) {
        await (supabase as any)
          .from('form_signature_requests')
          .update({ first_viewed_at: new Date().toISOString() })
          .eq('id', data.id);
      }
    })();
  }, [signViewId]);

  const handlePilotSign = async () => {
    if (!signRequest) return;
    if (!tSig) { toast({ title: 'Поставьте подпись', variant: 'destructive' as any }); return; }
    setSignSaving(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const ip = await getClientIp();
      const signedHash = await hashPayload(signRequest.form_payload);
      const { data: updated, error } = await (supabase as any)
        .from('form_signature_requests')
        .update({
          pilot_signature: tSig,
          pilot_signed_at: new Date().toISOString(),
          pilot_disagree: tDisagree,
          pilot_comment: comments || null,
          status: 'signed',
          signed_payload_hash: signedHash,
          locked: true,
          pilot_ip: ip,
          pilot_user_agent: navigator.userAgent,
        })
        .eq('id', signRequest.id)
        .select('*').single();
      if (error) throw error;
      if (saveSigForReuse) {
        try { localStorage.setItem(SAVED_SIG_KEY, tSig); setSavedSig(tSig); } catch {}
      }
      await logSignatureEvent({
        request_id: signRequest.id, event_type: 'signed',
        actor_name: signRequest.pilot_name, actor_role: 'pilot',
        document_hash: signedHash,
        meta: { disagree: tDisagree, comment: comments || null },
      });
      await logSignatureEvent({
        request_id: signRequest.id, event_type: 'locked',
        actor_name: 'system', actor_role: 'system',
        document_hash: signedHash,
      });
      setSignRequest(updated);
      toast({ title: 'Документ подписан' });
      try { window.parent?.postMessage({ type: 'signature-signed', id: signRequest.id }, '*'); } catch {}
    } catch (e: any) {
      toast({ title: 'Ошибка', description: e?.message || '', variant: 'destructive' as any });
    } finally {
      setSignSaving(false);
    }
  };




  const onSelectTrainee = (id: string) => {
    setTraineeId(id);
    const t = trainees.find(x => x.id === id);
    if (t) {
      setTraineeName(t.fullName);
      setStaffNo(t.employeeNumber || '');
      setAircraftType(t.aircraftType || '');
      setLicense((t as any).licenseNumber || '');
    }
  };

  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    if (!traineeName) { toast({ title: 'Укажите Trainee', variant: 'destructive' as any }); return; }
    setSaving(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const payload = {
        purpose, special, license, date, aircraftType, hours, fstdId,
        rankCPT, rankFO, seatLHS, seatRHS, seatBoth, dutyPF, dutyPM, dutyPFM,
        resPass, resFail, grades, lvoInitial, lvoReval, appMinFt, appMinM, toRvr,
        rhsInitial, rhsReval, ntSummary, comments, instrReport,
        instructor: { name: instrName, license: instrLicense, date: instrDate, signature: instrSig },
        head: { name: hName, date: hDate, signature: hSig, auth: hAuth, notAuth: hNotAuth },
      };
      const { hashPayload, logSignatureEvent } = await import('@/lib/signatureAudit');
      const documentHash = await hashPayload(payload);
      const { data: inserted, error } = await (supabase as any).from('form_signature_requests').insert({
        pilot_name: traineeName,
        pilot_tab_number: staffNo || null,
        form_type: 'ffs-training',
        form_title: 'FFS TRAINING (ППЧЛЭ)',
        instructor_name: instrName || null,
        session_date: date || null,
        form_payload: payload,
        document_hash: documentHash,
        status: 'pending',
      }).select('id').single();
      if (error) throw error;
      if (inserted?.id) {
        await logSignatureEvent({
          request_id: inserted.id,
          event_type: 'created',
          actor_name: instrName || null,
          actor_role: 'instructor',
          document_hash: documentHash,
          meta: { form_type: 'ffs-training' },
        });
      }
      toast({ title: 'Бланк сохранён', description: 'Отправлен пилоту на подпись' });
    } catch (e: any) {
      toast({ title: 'Ошибка сохранения', description: e?.message || '', variant: 'destructive' as any });
    } finally {
      setSaving(false);
    }
  };

  const [exporting, setExporting] = useState(false);
  const handleExport = async () => {
    if (!printRef.current) return;
    setExporting(true);
    try {
      const safe = (traineeName || 'trainee').replace(/\s+/g, '_');
      await exportElementToPdf(printRef.current, {
        fileName: `FFS_Training_${safe}_${date}.pdf`,
        docNumber,
        headerTitle: 'ЗАДАНИЯ НА ТРЕНИРОВКУ ППЧЛЭ',
        footerDate: date,
      });
      toast({ title: 'PDF выгружен' });
    } catch (e: any) {
      toast({ title: 'Ошибка экспорта', description: e?.message || '', variant: 'destructive' as any });
    } finally {
      setExporting(false);
    }
  };

  /* ─── UI: таблица процедур с Repeat + 3 Attempts ─── */
  const ProcTable: React.FC<{ rows: Row[]; widthCode?: string }> = ({ rows, widthCode = '60px' }) => (
    <table className="w-full border-collapse text-[11px] table-fixed">
      <colgroup>
        <col style={{ width: widthCode }} />
        <col />
        <col style={{ width: '60px' }} />
        <col style={{ width: '70px' }} />
        <col style={{ width: '70px' }} />
        <col style={{ width: '70px' }} />
      </colgroup>
      <thead>
        <tr>
          <th className="border border-black bg-gray-100 px-1 py-1" />
          <th className="border border-black bg-gray-100 px-1 py-1" />
          <th className="border border-black bg-gray-100 px-1 py-1 text-center font-bold">Repeat</th>
          <th className="border border-black bg-gray-100 px-1 py-1 text-center"><div className="font-bold">Attempt 1</div><div>Grade</div></th>
          <th className="border border-black bg-gray-100 px-1 py-1 text-center"><div className="font-bold">Attempt 2</div><div>Grade</div></th>
          <th className="border border-black bg-gray-100 px-1 py-1 text-center"><div className="font-bold">Attempt 3</div><div>Grade</div></th>
        </tr>
      </thead>
      <tbody>
        {rows.map(r => {
          if (r.section) {
            return (
              <tr key={r.key}>
                <td className="border border-black bg-gray-100 px-1 py-1 text-center font-bold">{r.code}</td>
                <td className="border border-black bg-gray-100 px-2 py-1 font-bold" colSpan={5}>{r.en}</td>
              </tr>
            );
          }
          const g = grades[r.key] || emptyCell();
          return (
            <tr key={r.key}>
              <td className="border border-black px-1 py-1 text-center text-[11px]">{r.code}</td>
              <td className="border border-black px-2 py-1 text-[11px]">{r.en}</td>
              <td className="border border-black p-0"><RepeatCheck value={g.repeat} onChange={v => setG(r.key, 'repeat', v)} /></td>

              <td className="border border-black p-0"><GradeInput value={g.a1} onChange={v => setG(r.key, 'a1', v)} /></td>
              <td className="border border-black p-0"><GradeInput value={g.a2} onChange={v => setG(r.key, 'a2', v)} /></td>
              <td className="border border-black p-0"><GradeInput value={g.a3} onChange={v => setG(r.key, 'a3', v)} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div className={readOnly ? 'bg-white py-2' : 'min-h-screen bg-muted/30 py-6'}>
      <div className="max-w-[850px] mx-auto px-4">
        {!readOnly && (
          <div className="flex items-center justify-between mb-4 print:hidden">
            <Button variant="ghost" size="sm" onClick={() => navigate('/competencies')}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Назад
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
                <FileDown className="w-4 h-4 mr-1" /> {exporting ? 'Готовится...' : 'Скачать PDF'}
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Save className="w-4 h-4 mr-1" /> Сохранить
              </Button>
            </div>
          </div>
        )}

        {readOnly && (
          <div className="sticky top-0 z-30 bg-white/95 text-slate-900 backdrop-blur border-b border-border -mx-4 px-4 py-2 mb-3 flex items-center gap-3 print:hidden">
            <div className="text-[13px] font-semibold text-foreground">Оригинал бланка · FFS TRAINING (ППЧЛЭ)</div>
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
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
                <Download className="w-4 h-4 mr-1" /> PDF
              </Button>
              {signRequest?.locked ? (
                <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Подписано
                </Badge>
              ) : (
                <Button size="sm" onClick={handlePilotSign} disabled={signSaving}>
                  <Pen className="w-4 h-4 mr-1" /> {signSaving ? 'Подписание…' : 'Подписать'}
                </Button>
              )}
            </div>
          </div>
        )}

        <fieldset disabled={readOnly && signRequest?.locked} className={readOnly ? 'contents' : 'contents'}>
        {/* In sign mode, lock everything except #pilot-sign-zone via pointer-events */}
        {readOnly && (
          <style>{`#ffs-form-root *{pointer-events:none}#ffs-form-root #pilot-sign-zone, #ffs-form-root #pilot-sign-zone *{pointer-events:auto}`}</style>
        )}

        <div ref={printRef} id="ffs-form-root">
          {/* ───────── Страница 1 ───────── */}
          <Card data-pdf-section className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
            <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
            <div className="p-4 space-y-3">
              <div className="text-center">
                <div className="inline-block px-6 py-1 font-bold text-[14px]">FFS TRAINING</div>
              </div>

              {/* PURPOSE / SPECIAL TRAINING */}
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '66%' }}>PURPOSE</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold">SPECIAL TRAINING</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-3 py-2 align-top">
                      <div className="space-y-1.5">
                        <Check checked={!!purpose.reccurent} onChange={() => togP('reccurent')} label="RECCURENT" />
                        <Check checked={!!purpose.upgrade} onChange={() => togP('upgrade')} label="UPGRADE TRAINING" />
                        <Check checked={!!purpose.remedial} onChange={() => togP('remedial')} label="REMEDIAL TRAINING" />
                        <Check checked={!!purpose.conversion} onChange={() => togP('conversion')} label="CONVERSION TRAINING" />
                        <Check checked={!!purpose.renewal} onChange={() => togP('renewal')} label="TYPE RATING RENEWAL" />
                      </div>
                    </td>
                    <td className="border border-black px-3 py-2 align-top">
                      <div className="space-y-1.5">
                        <Check checked={!!special.rhs} onChange={() => togS('rhs')} label="RHS" />
                        <Check checked={!!special.cat23} onChange={() => togS('cat23')} label="CAT II/III" />
                        <Check checked={!!special.nathla} onChange={() => togS('nathla')} label="NAT HLA" />
                        <Check checked={!!special.edto} onChange={() => togS('edto')} label="EDTO" />
                        <Check checked={!!special.efb} onChange={() => togS('efb')} label="EFB" />
                        <Check checked={!!special.pbn} onChange={() => togS('pbn')} label="PBN" />
                        <Check checked={!!special.aerodromeC} onChange={() => togS('aerodromeC')} label="AERODROME C" />
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Trainee / Rank / Licence / Date */}
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '34%' }}>Trainee Name<br />and Staff No.</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '17%' }}>Rank</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '29%' }}>Licence number and state of issue</th>

                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-1 align-top">
                      <PersonSearch
                        value={traineeName}
                        people={trainees}
                        placeholder="ФИО, таб.№"
                        onChange={(name, p) => { if (p) onSelectTrainee(p.id); else { setTraineeName(name); setTraineeId(''); } }}
                      />
                      {staffNo && <div className="text-[10px] text-muted-foreground mt-0.5 truncate">Таб.№ {staffNo}</div>}
                    </td>
                    <td className="border border-black p-2 align-middle">
                      <div className="flex items-center gap-4 justify-center">
                        <label className="flex items-center gap-1 text-[12px] cursor-pointer">
                          <span className="font-bold">CPT</span>
                          <input type="checkbox" checked={rankCPT} onChange={e => setRankCPT(e.target.checked)} className="w-3.5 h-3.5" />
                        </label>
                        <label className="flex items-center gap-1 text-[12px] cursor-pointer">
                          <span className="font-bold">FO</span>
                          <input type="checkbox" checked={rankFO} onChange={e => setRankFO(e.target.checked)} className="w-3.5 h-3.5" />
                        </label>
                      </div>
                    </td>
                    <td className="border border-black p-1">
                      <Input value={license} onChange={e => setLicense(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                    </td>
                    <td className="border border-black p-1">
                      <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Operator / Type / Hours / FSTD */}
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '22%' }}>Operator</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '24%' }}>Type / Variant of aircraft</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '14%' }}>Hours</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold">FSTD company ID<br /><span className="italic font-normal text-[10px]">OM-D Part D, Chapter 3 / Approved Training Programme</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-2 text-center">
                      <span className="text-red-600 font-bold text-[12px]">{operator}</span>
                    </td>
                    <td className="border border-black p-1">
                      <Input value={aircraftType} onChange={e => setAircraftType(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                    </td>
                    <td className="border border-black p-1">
                      <Input value={hours} onChange={e => setHours(e.target.value)} className="h-7 text-[12px] border-0 p-0 text-center rounded-none" />
                    </td>
                    <td className="border border-black p-1">
                      <Input value={fstdId} onChange={e => setFstdId(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Seating / Flight Duties / Result */}
              <div className="grid grid-cols-[1fr_1fr_220px] gap-4 items-start">
                <div>
                  <div className="font-bold text-[12px] mb-1">Seating position</div>
                  <div className="space-y-1">
                    <Check checked={seatLHS} onChange={setSeatLHS} label="LHS" />
                    <Check checked={seatRHS} onChange={setSeatRHS} label="RHS" />
                    <Check checked={seatBoth} onChange={setSeatBoth} label="LHS & RHS" />
                  </div>
                </div>
                <div>
                  <div className="font-bold text-[12px] mb-1">Flight Duties</div>
                  <div className="space-y-1">
                    <Check checked={dutyPF} onChange={setDutyPF} label="PF" />
                    <Check checked={dutyPM} onChange={setDutyPM} label="PM" />
                    <Check checked={dutyPFM} onChange={setDutyPFM} label="PF & PM" />
                  </div>
                </div>
                <div className="border border-black p-2 text-center">
                  <div className="font-bold text-[12px] mb-1">RESULT</div>
                  <div className="flex justify-center gap-4">
                    <label className="flex items-center gap-1 text-[12px] cursor-pointer">
                      <input type="checkbox" checked={resPass} onChange={e => setResPass(e.target.checked)} className="w-3.5 h-3.5" />
                      <span className="font-bold">PASS</span>
                    </label>
                    <label className="flex items-center gap-1 text-[12px] cursor-pointer">
                      <input type="checkbox" checked={resFail} onChange={e => setResFail(e.target.checked)} className="w-3.5 h-3.5" />
                      <span className="font-bold">FAIL <sup>(1)</sup></span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Instructor */}
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '30%' }}>Instructor name</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '28%' }}>Licence number and state of issue</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold" style={{ width: '22%' }}>Signature</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-center font-bold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-1 align-middle">
                      <PersonSearch value={instrName} people={examiners} placeholder="ФИО инструктора" onChange={n => setInstrName(n)} />
                    </td>
                    <td className="border border-black p-1">
                      <Input value={instrLicense} onChange={e => setInstrLicense(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                    </td>
                    <td className="border border-black p-1 text-center align-middle">
                      <InlineSignature value={instrSig} onChange={setInstrSig} title="Подпись инструктора" />
                    </td>
                    <td className="border border-black p-1">
                      <Input type="date" value={instrDate} onChange={e => setInstrDate(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Report */}
              <div>
                <div className="font-bold text-[12px] mb-1">Instructor Report and Recommendation</div>
                <Textarea value={instrReport} onChange={e => setInstrReport(e.target.value)} className="min-h-[60px] text-[12px]" />
              </div>
            </div>
          </Card>

          {/* ───────── Страница 2: Manoeuvres (до * 3.8.3.1) ───────── */}
          <Card data-pdf-section className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
            <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <div className="font-bold">Manoeuvres / Procedures</div>
                <div className="font-bold">TO BE COMPLETED BY INSTRUCTOR</div>
              </div>
              <ProcTable rows={PROC_PAGE2} />
            </div>
          </Card>

          {/* ───────── Страница 3: Manoeuvres (продолжение) ───────── */}
          <Card data-pdf-section className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
            <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <div className="font-bold">Manoeuvres / Procedures (продолжение)</div>
                <div className="font-bold">TO BE COMPLETED BY INSTRUCTOR</div>
              </div>
              <ProcTable rows={PROC_PAGE3} />
            </div>
          </Card>

          {/* ───────── Страница 3: AOQ ───────── */}
          <Card data-pdf-section className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
            <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
            <div className="p-4 space-y-4">
              <div className="font-bold text-[13px]">ADDITIONAL OPERATOR QUALIFICATION</div>

              <div className="grid grid-cols-[1fr_220px] gap-4 items-start">
                <div className="space-y-1">
                  <div className="font-bold text-[12px]">Low Visibility operations / CAT II/III</div>
                  <Check checked={lvoInitial} onChange={setLvoInitial} label="Initial Qualification" />
                  <Check checked={lvoReval} onChange={setLvoReval} label="Revalidation" />
                </div>
                <div className="space-y-2 text-[12px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold">Approach minima:</span>
                    <Input value={appMinFt} onChange={e => setAppMinFt(e.target.value)} className="h-6 w-16 text-[12px] border-0 border-b border-dashed rounded-none p-0 text-center" /> ft. /
                    <Input value={appMinM} onChange={e => setAppMinM(e.target.value)} className="h-6 w-16 text-[12px] border-0 border-b border-dashed rounded-none p-0 text-center" /> m
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">Take off RVR:</span>
                    <Input value={toRvr} onChange={e => setToRvr(e.target.value)} className="h-6 w-20 text-[12px] border-0 border-b border-dashed rounded-none p-0 text-center" /> m
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse text-[11px] table-fixed">
                <colgroup>
                  <col style={{ width: '60px' }} />
                  <col />
                  <col style={{ width: '60px' }} />
                  <col style={{ width: '70px' }} />
                  <col style={{ width: '70px' }} />
                  <col style={{ width: '70px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-1 py-1" />
                    <th className="border border-black bg-gray-100 px-1 py-1" />
                    <th className="border border-black bg-gray-100 px-1 py-1 text-center font-bold">Repeat</th>
                    <th className="border border-black bg-gray-100 px-1 py-1 text-center"><div className="font-bold">Attempt 1</div><div>Grade</div></th>
                    <th className="border border-black bg-gray-100 px-1 py-1 text-center"><div className="font-bold">Attempt 2</div><div>Grade</div></th>
                    <th className="border border-black bg-gray-100 px-1 py-1 text-center"><div className="font-bold">Attempt 3</div><div>Grade</div></th>
                  </tr>
                </thead>
                <tbody>
                  {LVO.map(r => {
                    const g = grades[r.key] || emptyCell();
                    return (
                      <React.Fragment key={r.key}>
                        <tr>
                          <td className="border border-black px-1 py-1 text-center text-[11px] font-bold">{r.code}</td>
                          <td className="border border-black px-2 py-1 text-[11px]">{r.en}</td>
                          <td className="border border-black p-0"><RepeatCheck value={g.repeat} onChange={v => setG(r.key, 'repeat', v)} /></td>

                          <td className="border border-black p-0"><GradeInput value={g.a1} onChange={v => setG(r.key, 'a1', v)} /></td>
                          <td className="border border-black p-0"><GradeInput value={g.a2} onChange={v => setG(r.key, 'a2', v)} /></td>
                          <td className="border border-black p-0"><GradeInput value={g.a3} onChange={v => setG(r.key, 'a3', v)} /></td>
                        </tr>
                        {LVO_NOTES[r.key] && (
                          <tr>
                            <td className="border border-black px-1 py-1" />
                            <td className="border border-black px-2 py-1 italic text-[10px]" colSpan={5}>{LVO_NOTES[r.key]}</td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>

              <div className="font-bold text-[13px] pt-2">ADDITIONAL OPERATOR QUALIFICATION</div>
              <div className="space-y-1">
                <div className="font-bold text-[12px]">RHS operation</div>
                <Check checked={rhsInitial} onChange={setRhsInitial} label="Initial Qualification" />
                <Check checked={rhsReval} onChange={setRhsReval} label="Revalidation" />
                <div className="text-[10px] italic mt-1">
                  When operating in the RHS, the checks required for operating in the LHS must, in addition, be valid and current.
                </div>
              </div>

              <ProcTable rows={RHS_ROWS} widthCode="70px" />
            </div>
          </Card>

          {/* ───────── Страница 4: Non-tech + комментарии + подписи ───────── */}
          <Card data-pdf-section className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
            <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
            <div className="p-4 space-y-4">
              <div className="font-bold text-[13px]">Non technical skills</div>

              <table className="w-full border-collapse text-[11px] table-fixed">
                <colgroup>
                  <col style={{ width: '60px' }} />
                  <col />
                  <col style={{ width: '60px' }} />
                  <col style={{ width: '70px' }} />
                  <col style={{ width: '70px' }} />
                  <col style={{ width: '70px' }} />
                </colgroup>
                <tbody>
                  {NON_TECH.map(r => {
                    const g = grades[r.key] || emptyCell();
                    return (
                      <tr key={r.key}>
                        <td className="border border-black px-1 py-1 text-center text-[11px]">{r.code}</td>
                        <td className="border border-black px-2 py-1 text-[11px]">{r.en}</td>
                        <td className="border border-black p-0"><RepeatCheck value={g.repeat} onChange={v => setG(r.key, 'repeat', v)} /></td>
                        <td className="border border-black p-0"><GradeInput value={g.a1} onChange={v => setG(r.key, 'a1', v)} /></td>
                        <td className="border border-black p-0"><GradeInput value={g.a2} onChange={v => setG(r.key, 'a2', v)} /></td>
                        <td className="border border-black p-0"><GradeInput value={g.a3} onChange={v => setG(r.key, 'a3', v)} /></td>
                      </tr>
                    );
                  })}
                  <tr>
                    <td className="border border-black px-1 py-1" />
                    <td className="border border-black px-2 py-1 font-bold text-[11px]">Non technical summary average grade</td>
                    <td className="border border-black p-0" colSpan={4}>
                      <Input value={ntSummary} onChange={e => setNtSummary(e.target.value)} className="h-7 text-center text-[12px] border-0 p-0 rounded-none" />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Additional Comments */}
              <div>
                <div className="font-bold text-[12px] mb-1">Additional COMMENTS</div>
                <Textarea value={comments} onChange={e => setComments(e.target.value)} className="min-h-[160px] text-[12px]" />
              </div>

              {/* Trainee block — pilot signature zone in sign mode */}
              <fieldset disabled={readOnly && signRequest?.locked ? true : false} className={readOnly ? 'contents [&_*]:!pointer-events-auto [&_input]:!cursor-text [&_textarea]:!cursor-text' : 'contents'}>
              <div
                className={
                  readOnly
                    ? (signRequest?.locked
                        ? 'border-2 border-emerald-400 bg-emerald-50/40 rounded-sm'
                        : 'border-2 border-amber-400 bg-amber-50 ring-4 ring-amber-200/60 rounded-sm scroll-mt-20')
                    : 'border border-black'
                }
                id="pilot-sign-zone"
              >
                <div className={readOnly
                  ? 'px-3 py-1.5 font-bold text-[12px] border-b border-amber-300 flex items-center gap-2 ' + (signRequest?.locked ? 'bg-emerald-100/60' : 'bg-amber-100')
                  : 'bg-gray-100 px-2 py-1 font-bold text-[12px] border-b border-black'
                }>
                  {readOnly && <Pen className="w-3.5 h-3.5" />}
                  Trainee {readOnly && (signRequest?.locked
                    ? <span className="text-emerald-700 ml-1">· Подписано</span>
                    : <Badge className="bg-amber-200 text-amber-900 hover:bg-amber-200 ml-auto">Требуется ваша подпись</Badge>
                  )}
                </div>
                <table className="w-full border-collapse text-[12px]">
                  <tbody>
                    <tr>
                      <td className="border-r border-black p-1 align-top" style={{ width: '46%' }}>
                        <div className="text-[10px] text-muted-foreground">Name:</div>
                        {readOnly ? (
                          <div className="font-semibold text-[12px] py-1">{tName || traineeName}</div>
                        ) : (
                          <PersonSearch value={tName || traineeName} people={trainees} placeholder="ФИО" onChange={n => setTName(n)} />
                        )}
                      </td>
                      <td className="border-r border-black p-1 align-top" style={{ width: '24%' }}>
                        <div className="text-[10px] text-muted-foreground">Date</div>
                        <Input type="date" value={tDate} onChange={e => setTDate(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                      </td>
                      <td className="p-1 align-top">
                        <div className="text-[10px] text-muted-foreground">Signature</div>
                        <InlineSignature value={tSig} onChange={setTSig} title="Подпись слушателя" />
                        {readOnly && !signRequest?.locked && (
                          <div className="flex flex-col gap-1 text-[10px] pt-1">
                            {savedSig && (
                              <button
                                type="button"
                                onClick={() => setTSig(savedSig)}
                                className="inline-flex items-center gap-1 text-primary hover:underline pointer-events-auto"
                              >
                                <BookmarkCheck className="w-3 h-3" /> Использовать сохранённую
                              </button>
                            )}
                            <label className="flex items-center gap-1 cursor-pointer text-slate-600 pointer-events-auto">
                              <input
                                type="checkbox"
                                checked={saveSigForReuse}
                                onChange={e => setSaveSigForReuse(e.target.checked)}
                              />
                              Сохранить подпись
                            </label>
                          </div>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
                {readOnly && (
                  <div className="p-3 border-t border-amber-300 space-y-2 bg-amber-50/60">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 mb-1">Комментарий (необязательно)</div>
                      <Textarea
                        value={comments}
                        onChange={e => setComments(e.target.value)}
                        placeholder="Замечания, особое мнение..."
                        rows={2}
                        className="bg-white text-[12px]"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-[12px] cursor-pointer text-red-700 font-medium pointer-events-auto">
                      <input
                        type="checkbox"
                        checked={tDisagree}
                        onChange={e => setTDisagree(e.target.checked)}
                        className="w-4 h-4"
                      />
                      Не согласен с результатами/содержанием
                    </label>
                  </div>
                )}
              </div>
              </fieldset>
              {!readOnly && (
                <div className="space-y-1.5">
                  <Check checked={tAgree} onChange={setTAgree} label="I confirm that I have been informed of the result of this training/check and agree with the assessment" />
                  <Check checked={tDisagree} onChange={setTDisagree} label="I confirm that I have been informed of the result of this training/check; however, I do not agree with the assessment" />
                </div>
              )}


              {/* Head of Training */}
              <div className="border border-black mt-3">
                <div className="bg-gray-100 px-2 py-1 font-bold text-[12px] border-b border-black">Head of Training</div>
                <table className="w-full border-collapse text-[12px]">
                  <tbody>
                    <tr>
                      <td className="border-r border-black p-1 align-top" style={{ width: '46%' }}>
                        <div className="text-[10px] text-muted-foreground">Name:</div>
                        <PersonSearch value={hName} people={examiners} placeholder="ФИО" onChange={n => setHName(n)} />
                      </td>
                      <td className="border-r border-black p-1 align-top" style={{ width: '24%' }}>
                        <div className="text-[10px] text-muted-foreground">Date</div>
                        <Input type="date" value={hDate} onChange={e => setHDate(e.target.value)} className="h-7 text-[12px] border-0 p-0 rounded-none" />
                      </td>
                      <td className="p-1 align-top">
                        <div className="text-[10px] text-muted-foreground">Signature</div>
                        <InlineSignature value={hSig} onChange={setHSig} title="Подпись Head of Training" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="space-y-1.5">
                <Check checked={hAuth} onChange={setHAuth} label="The pilot is authorized to proceed to the next phase of training in accordance with the approved training programme" />
                <Check checked={hNotAuth} onChange={setHNotAuth} label="The pilot is not authorized to proceed to the next phase of training (reason and/or remedial actions to be specified)" />
              </div>
            </div>
          </Card>
        </div>
        </fieldset>
      </div>
    </div>
  );
};

export default FFSTrainingForm;
