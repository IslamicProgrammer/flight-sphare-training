import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Download, Search } from 'lucide-react';
import { exportElementToPdf } from '@/lib/pdfExport';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import CompanyHeader from '@/components/CompanyHeader';
import InlineSignature from '@/components/InlineSignature';
import { useAuth } from '@/contexts/AuthContext';
import { usePilotsRoster } from '@/hooks/usePilotsRoster';
import { toast } from '@/hooks/use-toast';

type Person = { id: string; fullName: string; employeeNumber?: string; position?: string; aircraftType?: string };

/* ─── reusable person search ─── */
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
  useEffect(() => {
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

type Row = { key: string; en: string; ru: string; header?: boolean };

/* Page 1 — Normal procedures (left col) */
const NORMAL: Row[] = [
  { key: 'n_header',  en: 'Normal procedures',        ru: 'Нормальные процедуры', header: true },
  { key: 'cockpit',   en: 'Cockpit Preparation',      ru: 'Подготовка кабины' },
  { key: 'engine',    en: 'Engine Start',             ru: 'Запуск двигателей' },
  { key: 'taxi',      en: 'Taxi',                     ru: 'Руление' },
  { key: 'takeoff',   en: 'Takeoff',                  ru: 'Взлёт' },
  { key: 'climb',     en: 'Climb, Cruise, Descent',   ru: 'полёт по маршруту, снижение' },
  { key: 'approach',  en: 'Approach',                 ru: 'Заход на посадку' },
  { key: 'ga',        en: 'Go-Around',                ru: 'Уход на 2й круг' },
  { key: 'landing',   en: 'Landing',                  ru: 'Посадка' },
  { key: 'after',     en: 'After Landing & Shutdown', ru: 'После посадки, выключение двигателей' },
];
const SPECIAL: Row[] = [
  { key: 'sp_header', en: 'Special Training Subject', ru: 'Специальные задачи тренировки', header: true },
  { key: 'sp_rhs',    en: 'Right Hand Seat Ability (CP rh / CFI)', ru: 'Выполнение полётов с правого пилотского сиденья' },
];
const CAT: Row[] = [
  { key: 'c_header',  en: 'CAT - II/III, All Weather Operation', ru: 'Выполнение заходов на посадку и посадок в условиях II/III категории ICAO b и взлетов при видимости на ВПП менее 400 м', header: true },
  { key: 'c_rto',     en: 'RTO at Minimum RVR',                 ru: 'Процедура прерванного взлета при RVR равной минимальному значению для взлета' },
  { key: 'c_to',      en: 'Take off at Minimum RVR',            ru: 'Взлет при RVR равной минимуму для взлета' },
  { key: 'c_ils',     en: 'ILS Approach',                       ru: 'Инструментальный заход на посадку' },
  { key: 'c_ga',      en: 'Go-Arround',                         ru: 'Уход на второй круг' },
  { key: 'c_ldg',     en: 'Landing',                            ru: 'Посадка (автоматическая посадка)' },
];

/* Page 1 — right col */
const ABNORMAL: Row[] = [
  { key: 'a_header',  en: 'Abnormal / Emergency Procedures', ru: 'Нештатные / Аварийные процедуры', header: true },
  { key: 'rto',       en: 'Rejected Takeoff',         ru: 'Прерванный взлёт' },
  { key: 'evac',      en: 'Emergency Evacuation',     ru: 'Аварийная эвакуация' },
  { key: 'eov1',      en: 'Engine out Operation Shortly After V1', ru: 'Выполнение полёта при отказе двигателя после V1' },
  { key: 'efail',     en: 'Engine Fail',              ru: 'Отказ двигателя' },
  { key: 'efire',     en: 'Engine Fire',              ru: 'Пожар двигателя' },
  { key: 'oega',      en: 'One Engine Go-Around',     ru: 'Уход на 2й круг на одном двигателе' },
];
const NONNORM: Row[] = [
  { key: 'nn_header', en: 'Non-Normal Maneuvers', ru: 'Манёвры', header: true },
  { key: 'nn_ws',     en: 'Windshear Maneuvers',  ru: 'Действия при срабатывании сигнализации о сдвиге ветра' },
];
const HANDLING: Row[] = [
  { key: 'h_header',  en: 'Airplane handling and Flying Skills', ru: 'Управление ВС и навыки ручного пилотирования', header: true },
  { key: 'h_to',      en: 'Takeoff and Climb',     ru: 'Взлёт и набор высоты' },
  { key: 'h_appr',    en: 'Approach',              ru: 'Заход на посадку' },
  { key: 'h_prec',    en: 'Precision Approach',    ru: 'Точный заход на посадку' },
  { key: 'h_rnp',     en: 'RNP Approach',          ru: 'Навигационный заход на посадку' },
  { key: 'h_vis',     en: 'Visual Approach / Circle-to-land', ru: 'Визуальный заход / заход с применением визуального маневрирования' },
  { key: 'h_raw',     en: 'RAW DATA Approach',     ru: '' },
];
const ENG_OUT: Row[] = [
  { key: 'eo_header', en: 'Engine Out Operation', ru: 'Выполнение полёта на одном двигателе', header: true },
  { key: 'eo_to',     en: 'Takeoff',              ru: 'Взлёт' },
  { key: 'eo_ldg',    en: 'Approach and Landing', ru: 'Заход на посадку и посадка' },
];

/* Page 2 — CRM */
const COOP: Row[] = [
  { key: 'co_header', en: 'Cooperation', ru: 'Взаимодействие', header: true },
  { key: 'co_team',   en: 'Team Building and Maintaining', ru: 'Построение и поддержание команды' },
  { key: 'co_cons',   en: 'Considering Others', ru: 'Учёт мнения других участников команды' },
  { key: 'co_supp',   en: 'Supporting Others',  ru: 'Поддержка других участников команды' },
  { key: 'co_conf',   en: 'Conflict Solving',   ru: 'Разрешение конфликтных ситуаций' },
];
const LEAD: Row[] = [
  { key: 'le_header', en: 'Leadership and Management', ru: 'Лидерство и управление', header: true },
  { key: 'le_auth',   en: 'Use of Authority / Assertiveness', ru: 'Использование авторитета/настойчивость' },
  { key: 'le_std',    en: 'Providing and Maintaining Standards', ru: 'Обеспечение соответствия стандартам' },
  { key: 'le_plan',   en: 'Planning and Coordination', ru: 'Планирование и координация' },
  { key: 'le_load',   en: 'Workload Management', ru: 'Управление рабочей нагрузкой' },
];
const SITAW: Row[] = [
  { key: 'sa_header', en: 'Situational Awareness', ru: 'Ситуационная осведомлённость', header: true },
  { key: 'sa_sys',    en: 'System Awareness', ru: 'Осведомлённость о состоянии/статусе систем ВС' },
  { key: 'sa_env',    en: 'Environmental Awareness', ru: 'Осведомлённость об условиях полёта' },
  { key: 'sa_ant',    en: 'Anticipation', ru: 'Прогнозирование' },
];
const DECMAK: Row[] = [
  { key: 'dm_header', en: 'Decision Making', ru: 'Принятие решений', header: true },
  { key: 'dm_pd',     en: 'Problem Definition / Diagnosis', ru: 'Определение проблем и причин' },
  { key: 'dm_opt',    en: 'Option Generation', ru: 'Генерация вариантов действий' },
  { key: 'dm_risk',   en: 'Risk Assessment / Option Choice', ru: 'Оценка риска, выбор варианта действий (FRAT)' },
  { key: 'dm_out',    en: 'Outcome Review', ru: 'Контроль результатов' },
];
const OTHER_L: Row[] = [
  { key: 'ol_header', en: 'OTHER', ru: 'Другое', header: true },
  { key: 'ol_edto',   en: 'EDTO', ru: '' },
  { key: 'ol_rvsm',   en: 'RVSM/RNAV/RNP', ru: '' },
  { key: 'ol_fans',   en: 'FANS/CPDLC', ru: '' },
];
const OTHER_R: Row[] = [
  { key: 'or_header', en: 'OTHER', ru: 'Другое', header: true },
  { key: 'or_mvl',    en: 'МВЛ', ru: '' },
  { key: 'or_efb',    en: 'EFB', ru: '' },
];

/* helpers */
const Check: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode }> = ({ checked, onChange, label }) => (
  <label className="flex items-start gap-2 text-[12px] leading-snug cursor-pointer">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-1 w-3.5 h-3.5" />
    <span>{label}</span>
  </label>
);

const GradeSelect: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => (
  <select
    value={value || ''}
    onChange={e => onChange(e.target.value)}
    className="w-full h-7 text-center text-[12px] font-bold bg-transparent border-0 outline-none"
  >
    <option value="">—</option>
    <option value="EX">EX</option>
    <option value="AS">AS</option>
    <option value="S">S</option>
    <option value="BS">BS</option>
    <option value="UNS">UNS</option>
    <option value="N/A">N/A</option>
  </select>
);

const SectionTable: React.FC<{
  left: Row[];
  right: Row[];
  grades: Record<string, string>;
  setGrades: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}> = ({ left, right, grades, setGrades }) => {
  const max = Math.max(left.length, right.length);
  const rows: { l?: Row; r?: Row }[] = [];
  for (let i = 0; i < max; i++) rows.push({ l: left[i], r: right[i] });

  const RowCell: React.FC<{ row?: Row }> = ({ row }) => {
    if (!row) {
      return (
        <>
          <td className="border border-black px-2 py-1 align-top text-[11px]" />
          <td className="border border-black px-1 py-1 align-middle" />
        </>
      );
    }
    if (row.header) {
      return (
        <td colSpan={2} className="border border-black bg-gray-100 px-2 py-1 text-center align-middle">
          <div className="font-bold text-[12px]">{row.en}</div>
          {row.ru && <div className="italic text-[11px]">{row.ru}</div>}
        </td>
      );
    }
    return (
      <>
        <td className="border border-black px-2 py-1 align-top text-[11px]">
          <div className="font-bold">{row.en}</div>
          {row.ru && <div className="italic">{row.ru}</div>}
        </td>
        <td className="border border-black px-1 py-1 align-middle">
          <GradeSelect value={grades[row.key] || ''} onChange={v => setGrades(p => ({ ...p, [row.key]: v }))} />
        </td>
      </>
    );
  };

  return (
    <table className="w-full border-collapse text-[11px] table-fixed">
      <colgroup>
        <col style={{ width: '42%' }} />
        <col style={{ width: '8%' }} />
        <col style={{ width: '42%' }} />
        <col style={{ width: '8%' }} />
      </colgroup>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <RowCell row={r.l} />
            <RowCell row={r.r} />
          </tr>
        ))}
      </tbody>
    </table>
  );
};

/* ─── main component ─── */
const SimulatorCheckA: React.FC = () => {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const { user } = useAuth();
  const { trainees, examiners } = usePilotsRoster();

  const [docNumber, setDocNumber] = useState('MF.FLT3-03-01');

  const [traineeId, setTraineeId] = useState('');
  const [staffNo, setStaffNo] = useState('');
  const [rank, setRank] = useState('');
  const [license, setLicense] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [aircraftType, setAircraftType] = useState('');
  const [rhs, setRhs] = useState(false);
  const [lhs, setLhs] = useState(false);
  const [totalTime, setTotalTime] = useState('');

  const [grades, setGrades] = useState<Record<string, string>>({});

  const [loftRoute, setLoftRoute] = useState('');
  const [loftTime, setLoftTime] = useState('');

  const [comments, setComments] = useState('');

  const [treName, setTreName] = useState(user?.role === 'instructor' ? user.fullName : '');
  const [treDay, setTreDay] = useState('');
  const [treMonth, setTreMonth] = useState('');
  const [treYear, setTreYear] = useState('');
  const [sigTre, setSigTre] = useState('');

  const [og, setOg] = useState<Record<string, boolean>>({});
  const togOg = (k: string) => setOg(p => ({ ...p, [k]: !p[k] }));

  const [aircraftMod, setAircraftMod] = useState('');
  const [aircraftModEn, setAircraftModEn] = useState('');

  const [numLowVis, setNumLowVis] = useState('');
  const [numVisAppr, setNumVisAppr] = useState('');
  const [catI, setCatI] = useState(false);
  const [catII, setCatII] = useState(false);
  const [catIII, setCatIII] = useState(false);
  const [numCat, setNumCat] = useState('');
  const [numNight, setNumNight] = useState('');
  const [numNpaPa, setNumNpaPa] = useState('');
  const [numRhs, setNumRhs] = useState('');

  const [recTheoryChk, setRecTheoryChk] = useState(false);
  const [recFfsChk, setRecFfsChk] = useState(false);
  const [recOthersChk, setRecOthersChk] = useState(false);
  const [recCockpitChk, setRecCockpitChk] = useState(false);
  const [recMftdChk, setRecMftdChk] = useState(false);

  const [headOk, setHeadOk] = useState(false);
  const [headExtra, setHeadExtra] = useState(false); const [headExtraAmt, setHeadExtraAmt] = useState('');
  const [headOkEn, setHeadOkEn] = useState(false);
  const [headExtraEn, setHeadExtraEn] = useState(false); const [headExtraEnAmt, setHeadExtraEnAmt] = useState('');
  const [headPos, setHeadPos] = useState('');
  const [headName, setHeadName] = useState('');
  const [headDate, setHeadDate] = useState(new Date().toISOString().split('T')[0]);
  const [sigHead, setSigHead] = useState('');

  const [sigTrainee, setSigTrainee] = useState('');
  const [traineeAckDate, setTraineeAckDate] = useState(new Date().toISOString().split('T')[0]);

  const traineeName = useMemo(() => trainees.find(t => t.id === traineeId)?.fullName || '', [trainees, traineeId]);

  const onSelectTrainee = (id: string) => {
    setTraineeId(id);
    const t = trainees.find(x => x.id === id);
    if (t) {
      setStaffNo(t.employeeNumber || '');
      setAircraftType(t.aircraftType || '');
      setLicense((t as any).licenseNumber || '');
      setRank((t as any).position || '');
    }
  };

  const PageFooter: React.FC<{ page: string }> = ({ page }) => (
    <div className="flex justify-between text-[11px] text-muted-foreground pt-2 border-t border-foreground/20">
      <span>01.01.2026</span>
      <span>Страница D-B-21/1/3-{page}</span>
      <span>Издание 4, Ревизия 0</span>
    </div>
  );

  const handleExportPdf = async () => {
    if (!printRef.current) return;
    setExporting(true);
    try {
      const safe = (traineeName || 'trainee').replace(/\s+/g, '_');
      await exportElementToPdf(printRef.current, {
        fileName: `Simulator_Check_A_${safe}_${date}.pdf`,
        docNumber,
        headerTitle: 'ПРОВЕРКА НА FFS ППЧЛЭ',
        footerDate: date,
      });
      toast({ title: 'PDF выгружен' });
    } catch (e: any) {
      toast({ title: 'Ошибка экспорта', description: e?.message || '', variant: 'destructive' as any });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 py-6">
      <div className="max-w-[850px] mx-auto px-4">
        <div className="flex items-center justify-between mb-4 print:hidden">
          <Button variant="ghost" size="sm" onClick={() => navigate('/competencies')}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Назад
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={exporting}>
              <Download className="w-4 h-4 mr-1" /> {exporting ? 'Генерация…' : 'Скачать PDF'}
            </Button>
            <Button size="sm" onClick={() => toast({ title: 'Бланк сохранён' })}>
              <Save className="w-4 h-4 mr-1" /> Сохранить
            </Button>
          </div>
        </div>

        <div ref={printRef}>
        <Card className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
          <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
          <div className="p-4 space-y-3">
            <div className="border border-foreground/80 px-3 py-2 text-center">
              <div className="text-base font-bold">SIMULATOR CHECK</div>
              <div className="text-[12px] italic">Проверка на FFS сценарий А</div>
            </div>

            <div className="border border-foreground/80 grid grid-cols-[120px_1fr_140px_180px_120px] text-[12px]">
              <div className="border-r border-b border-foreground/40 p-1.5">
                <div className="font-bold">Airline</div>
                <div className="text-red-600 font-bold text-[11px]">MY FREIGHTER</div>
              </div>
              <div className="border-r border-b border-foreground/40 p-1.5">
                <div className="font-bold text-center">Name and Staff No</div>
                <div className="italic text-[10px] text-center">Ф И.О. и табельный номер</div>
              </div>
              <div className="border-r border-b border-foreground/40 p-1.5">
                <div className="font-bold text-center">Rank</div>
                <div className="italic text-[10px] text-center">Обязанности</div>
              </div>
              <div className="border-r border-b border-foreground/40 p-1.5">
                <div className="font-bold text-center">№ License.</div>
                <div className="italic text-[10px] text-center">№ свидетельства</div>
              </div>
              <div className="border-b border-foreground/40 p-1.5">
                <div className="font-bold text-center">Date</div>
                <div className="italic text-[10px] text-center">Дата</div>
              </div>

              <div className="border-r border-b border-foreground/40 p-1.5">
                <div className="font-bold">TRAINEE</div>
                <div className="italic text-[10px]">Тренируемый</div>
              </div>
              <div className="border-r border-b border-foreground/40 p-1 relative">
                <PersonSearch
                  value={traineeName}
                  people={trainees}
                  placeholder="Поиск по ФИО, таб.№"
                  onChange={(name, p) => { if (p) onSelectTrainee(p.id); else setTraineeId(''); }}
                />
                {staffNo && <div className="text-[10px] text-muted-foreground mt-0.5 truncate">Таб.№ {staffNo}</div>}
              </div>
              <div className="border-r border-b border-foreground/40 p-1">
                <Input value={rank} onChange={e => setRank(e.target.value)} className="h-7 text-[12px] border-0 border-b border-dashed rounded-none" />
              </div>
              <div className="border-r border-b border-foreground/40 p-1">
                <Input value={license} onChange={e => setLicense(e.target.value)} className="h-7 text-[12px] border-0 border-b border-dashed rounded-none" />
              </div>
              <div className="border-b border-foreground/40 p-1">
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-7 text-[12px] border-0 border-b border-dashed rounded-none" />
              </div>

              <div className="border-r border-foreground/40 p-1.5">
                <div className="font-bold">FCTP 21.1.3.</div>
                <div className="italic text-[10px]">ППЧЛЭ 21.1.3.</div>
              </div>
              <div className="border-r border-foreground/40 p-1.5">
                <div className="font-bold text-center">Type of aircraft/mod.</div>
                <div className="italic text-[10px] text-center">Тип ВС/мод.</div>
                <Input value={aircraftType} onChange={e => setAircraftType(e.target.value)} className="h-7 mt-1 text-[12px] border-0 border-b border-dashed rounded-none" />
              </div>
              <div className="border-r border-foreground/40 p-1.5">
                <label className="flex items-center gap-2 text-[12px] font-bold">
                  RH/S <input type="checkbox" checked={rhs} onChange={e => setRhs(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 text-[12px] font-bold mt-1">
                  LH/S <input type="checkbox" checked={lhs} onChange={e => setLhs(e.target.checked)} />
                </label>
              </div>
              <div className="col-span-2 p-1.5">
                <div className="font-bold text-center">Total time</div>
                <div className="italic text-[10px] text-center">время</div>
                <Input value={totalTime} onChange={e => setTotalTime(e.target.value)} className="h-7 mt-1 text-[12px] border-0 border-b border-dashed rounded-none" />
              </div>
            </div>

            <div className="border border-black px-2 py-1 text-center bg-gray-50">
              <div className="font-bold">Contents</div>
              <div className="italic text-[11px]">Содержание элементов</div>
            </div>

            <SectionTable
              left={[...NORMAL, ...SPECIAL, ...CAT.slice(0, 5)]}
              right={[...ABNORMAL, ...NONNORM, ...HANDLING, ...ENG_OUT.slice(0, 2)]}
              grades={grades}
              setGrades={setGrades}
            />

            <PageFooter page="1" />
          </div>
        </Card>

        <Card className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
          <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
          <div className="p-4 space-y-3">
            <SectionTable
              left={CAT.slice(5)}
              right={[ENG_OUT[2]]}
              grades={grades}
              setGrades={setGrades}
            />

            <div className="border border-black px-2 py-1 text-center bg-gray-50">
              <div className="font-bold">CRM (NON-TECHNICAL SKILLS)</div>
              <div className="italic text-[11px]">Человеческий фактор и управление ресурсами экипажа</div>
            </div>

            <SectionTable left={COOP} right={LEAD} grades={grades} setGrades={setGrades} />
            <SectionTable left={SITAW} right={DECMAK} grades={grades} setGrades={setGrades} />

            <div className="border border-black px-2 py-1 text-center bg-gray-50">
              <div className="font-bold">LOFT</div>
              <div className="italic text-[11px]">Полеты по сценарию LOFT</div>
            </div>
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr>
                  <th className="border border-black bg-gray-100 px-2 py-1 text-center" style={{ width: '40%' }}>
                    <div className="font-bold">Route</div>
                    <div className="italic">Маршрут полета</div>
                  </th>
                  <th className="border border-black bg-gray-100 px-2 py-1 text-center" style={{ width: '30%' }}>
                    <div className="font-bold">Time</div>
                    <div className="italic">Время</div>
                  </th>
                  <th className="border border-black bg-gray-100 px-2 py-1 text-center" style={{ width: '30%' }}>
                    <div className="font-bold">Grade</div>
                    <div className="italic">Оценка</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1">
                    <Input value={loftRoute} onChange={e => setLoftRoute(e.target.value)} className="h-7 text-[12px] border-0 p-0" />
                  </td>
                  <td className="border border-black px-2 py-1">
                    <Input value={loftTime} onChange={e => setLoftTime(e.target.value)} className="h-7 text-[12px] border-0 p-0" />
                  </td>
                  <td className="border border-black px-1 py-1">
                    <GradeSelect value={grades['loft'] || ''} onChange={v => setGrades(p => ({ ...p, loft: v }))} />
                  </td>
                </tr>
              </tbody>
            </table>

            <SectionTable left={OTHER_L} right={OTHER_R} grades={grades} setGrades={setGrades} />

            <div>
              <div className="font-bold text-[13px] mb-1">Comments /Комментарии</div>
              <Textarea value={comments} onChange={e => setComments(e.target.value)} className="min-h-[100px] text-[12px]" />
            </div>

            <PageFooter page="2" />
          </div>
        </Card>

        <Card className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
          <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
          <div className="p-4 space-y-4 text-[12px]">
            <div>
              <div className="bg-gray-100 px-2 py-1 font-bold">Conclusion of the TRE:</div>
              <div className="italic text-[11px] mt-1 mb-2">Заключение пилота-экзаменатора</div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '60%' }}>ФИО инструктора</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Подпись / Signature</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Дата / Date</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <PersonSearch value={treName} people={examiners} placeholder="ФИО TRE" onChange={n => setTreName(n)} className="w-full" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigTre} onChange={setSigTre} title="Подпись пилота-экзаменатора" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <div className="flex items-center gap-1 text-[11px]">
                        «<Input value={treDay} onChange={e => setTreDay(e.target.value)} className="h-6 w-8 text-center text-[11px] border-0 border-b border-dashed rounded-none p-0" />»
                        <Input value={treMonth} onChange={e => setTreMonth(e.target.value)} placeholder="мес" className="h-6 w-12 text-center text-[11px] border-0 border-b border-dashed rounded-none p-0" />
                        20<Input value={treYear} onChange={e => setTreYear(e.target.value)} className="h-6 w-8 text-center text-[11px] border-0 border-b border-dashed rounded-none p-0" />г.
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="font-bold">Общая оценка:</div>
              {['EX', 'AS', 'S', 'BS', 'UNS'].map(k => (
                <label key={k} className="flex items-center gap-1 cursor-pointer text-[12px]">
                  <input type="checkbox" checked={!!og[k]} onChange={() => togOg(k)} className="w-3.5 h-3.5" />
                  <span className="font-bold">{k}</span>
                </label>
              ))}
            </div>

            <ul className="space-y-2 pl-4 list-disc text-[12px]">
              <li>
                <span className="flex flex-wrap items-center gap-2">
                  Удовлетворяет
                  <input type="checkbox" checked={!!og.satRu} onChange={() => togOg('satRu')} className="w-3.5 h-3.5" />, не удовлетворяет
                  <input type="checkbox" checked={!!og.notSatRu} onChange={() => togOg('notSatRu')} className="w-3.5 h-3.5" /> требованиям АП РУз, предъявляемым к обладателю свидетельства линейного
                  <input type="checkbox" checked={!!og.lineRu} onChange={() => togOg('lineRu')} className="w-3.5 h-3.5" />, коммерческого
                  <input type="checkbox" checked={!!og.commRu} onChange={() => togOg('commRu')} className="w-3.5 h-3.5" /> пилота.
                </span>
              </li>
              <li>
                <span className="flex flex-wrap items-center gap-2">
                  Подтвердил квалификационные отметки и допуски: Тип ВС/мод
                  <Input value={aircraftMod} onChange={e => setAircraftMod(e.target.value)} className="h-6 w-40 text-[12px] border-0 border-b border-dashed rounded-none p-0" />,
                  КВС <input type="checkbox" checked={!!og.pic} onChange={() => togOg('pic')} className="w-3.5 h-3.5" />,
                  Второй пилот <input type="checkbox" checked={!!og.fo} onChange={() => togOg('fo')} className="w-3.5 h-3.5" />:
                </span>
              </li>
            </ul>
            <ul className="space-y-2 pl-8 text-[12px]">
              <li className="flex flex-wrap items-center gap-2">
                — к выполнению полетов на правом пилотском сиденье
                <input type="checkbox" checked={!!og.seatRight} onChange={() => togOg('seatRight')} className="w-3.5 h-3.5" />, левом сиденье
                <input type="checkbox" checked={!!og.seatLeft} onChange={() => togOg('seatLeft')} className="w-3.5 h-3.5" />.
              </li>
              <li className="flex flex-wrap items-center gap-2">
                — к полетам по приборам на посадку:
                CAT-I <input type="checkbox" checked={!!og.catIru} onChange={() => togOg('catIru')} className="w-3.5 h-3.5" />,
                CAT-II <input type="checkbox" checked={!!og.catIIru} onChange={() => togOg('catIIru')} className="w-3.5 h-3.5" />,
                CAT-IIIa <input type="checkbox" checked={!!og.catIIIaRu} onChange={() => togOg('catIIIaRu')} className="w-3.5 h-3.5" />,
                на взлет: 400 м RVR <input type="checkbox" checked={!!og.rvr400} onChange={() => togOg('rvr400')} className="w-3.5 h-3.5" />,
                200 м RVR <input type="checkbox" checked={!!og.rvr200} onChange={() => togOg('rvr200')} className="w-3.5 h-3.5" />,
                150 м RVR <input type="checkbox" checked={!!og.rvr150} onChange={() => togOg('rvr150')} className="w-3.5 h-3.5" />,
                125 м RVR <input type="checkbox" checked={!!og.rvr125} onChange={() => togOg('rvr125')} className="w-3.5 h-3.5" />,
              </li>
              <li className="flex flex-wrap items-center gap-2">
                — ведению радиообмена на английском языке
                <input type="checkbox" checked={!!og.radioRu} onChange={() => togOg('radioRu')} className="w-3.5 h-3.5" />,
              </li>
              <li className="flex flex-wrap items-center gap-2">
                — визуальным заходам на посадку
                <input type="checkbox" checked={!!og.visApprRu} onChange={() => togOg('visApprRu')} className="w-3.5 h-3.5" />, визуальному маневрированию
                <input type="checkbox" checked={!!og.visManRu} onChange={() => togOg('visManRu')} className="w-3.5 h-3.5" />.
              </li>
            </ul>

            <ul className="space-y-2 pl-4 list-disc text-[12px]">
              <li className="flex flex-wrap items-center gap-2">
                Satisfies <input type="checkbox" checked={!!og.satEn} onChange={() => togOg('satEn')} className="w-3.5 h-3.5" />,
                does not satisfy <input type="checkbox" checked={!!og.notSatEn} onChange={() => togOg('notSatEn')} className="w-3.5 h-3.5" /> the requirements to the owner of
                ATPL <input type="checkbox" checked={!!og.atpl} onChange={() => togOg('atpl')} className="w-3.5 h-3.5" />,
                CPL <input type="checkbox" checked={!!og.cpl} onChange={() => togOg('cpl')} className="w-3.5 h-3.5" />.
              </li>
              <li className="flex flex-wrap items-center gap-2">
                Confirmed the qualifying marks and approvals: aircraft type/mod
                <Input value={aircraftModEn} onChange={e => setAircraftModEn(e.target.value)} className="h-6 w-40 text-[12px] border-0 border-b border-dashed rounded-none p-0" />
                PIC <input type="checkbox" checked={!!og.picEn} onChange={() => togOg('picEn')} className="w-3.5 h-3.5" />,
                FO <input type="checkbox" checked={!!og.foEn} onChange={() => togOg('foEn')} className="w-3.5 h-3.5" />:
              </li>
            </ul>
            <ul className="space-y-2 pl-8 text-[12px]">
              <li className="flex flex-wrap items-center gap-2">
                — authorized to operate in the right-hand pilot seat
                <input type="checkbox" checked={!!og.rhSeatEn} onChange={() => togOg('rhSeatEn')} className="w-3.5 h-3.5" />, left-hand pilot seat
                <input type="checkbox" checked={!!og.lhSeatEn} onChange={() => togOg('lhSeatEn')} className="w-3.5 h-3.5" />.
              </li>
              <li className="flex flex-wrap items-center gap-2">
                — to instrument flights for landing:
                CAT-I <input type="checkbox" checked={!!og.catIen} onChange={() => togOg('catIen')} className="w-3.5 h-3.5" />,
                CAT-II <input type="checkbox" checked={!!og.catIIen} onChange={() => togOg('catIIen')} className="w-3.5 h-3.5" />,
                CAT-IIIa <input type="checkbox" checked={!!og.catIIIaEn} onChange={() => togOg('catIIIaEn')} className="w-3.5 h-3.5" />,
                for take off: 400 m RVR <input type="checkbox" checked={!!og.rvr400En} onChange={() => togOg('rvr400En')} className="w-3.5 h-3.5" />,
                200 m RVR <input type="checkbox" checked={!!og.rvr200En} onChange={() => togOg('rvr200En')} className="w-3.5 h-3.5" />,
                150 м RVR <input type="checkbox" checked={!!og.rvr150En} onChange={() => togOg('rvr150En')} className="w-3.5 h-3.5" />,
                125 м RVR <input type="checkbox" checked={!!og.rvr125En} onChange={() => togOg('rvr125En')} className="w-3.5 h-3.5" />,
              </li>
              <li className="flex flex-wrap items-center gap-2">
                — radio communications in English <input type="checkbox" checked={!!og.radioEn} onChange={() => togOg('radioEn')} className="w-3.5 h-3.5" />,
                visual approach <input type="checkbox" checked={!!og.visApprEn} onChange={() => togOg('visApprEn')} className="w-3.5 h-3.5" />,
                C-T-L <input type="checkbox" checked={!!og.ctl} onChange={() => togOg('ctl')} className="w-3.5 h-3.5" />.
              </li>
            </ul>

            <table className="w-full border-collapse text-[11px]">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 align-top" style={{ width: '40%' }}>
                    <div className="font-bold">Number of Low Visibility Take-Offs</div>
                    <div className="italic">Количество взлетов по категории (2)</div>
                  </td>
                  <td className="border border-black px-1 py-1 align-middle text-center" style={{ width: '10%' }}>
                    <input type="checkbox" checked={!!numLowVis} onChange={e => setNumLowVis(e.target.checked ? '1' : '')} className="w-4 h-4" />
                  </td>
                  <td className="border border-black px-2 py-1 align-top" style={{ width: '40%' }}>
                    <div className="font-bold">Number of Visual Approaches/C-T-L</div>
                    <div className="italic">Количество визуальных заходов (1/1)</div>
                  </td>
                  <td className="border border-black px-1 py-1 align-middle text-center" style={{ width: '10%' }}>
                    <input type="checkbox" checked={!!numVisAppr} onChange={e => setNumVisAppr(e.target.checked ? '1' : '')} className="w-4 h-4" />
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 align-top">
                    <div className="font-bold flex items-center gap-2 flex-wrap">
                      Number of CAT-
                      <label className="inline-flex items-center gap-1 font-normal">I <input type="checkbox" checked={catI} onChange={e => setCatI(e.target.checked)} /></label>
                      <label className="inline-flex items-center gap-1 font-normal">II <input type="checkbox" checked={catII} onChange={e => setCatII(e.target.checked)} /></label>
                      <label className="inline-flex items-center gap-1 font-normal">III <input type="checkbox" checked={catIII} onChange={e => setCatIII(e.target.checked)} /></label>
                    </div>
                    <div className="font-bold">Approaches and Landings</div>
                    <div className="italic">Количество заходов по САТ (3/2)</div>
                  </td>
                  <td className="border border-black px-1 py-1 align-middle text-center">
                    <input type="checkbox" checked={!!numCat} onChange={e => setNumCat(e.target.checked ? '1' : '')} className="w-4 h-4" />
                  </td>
                  <td className="border border-black px-2 py-1 align-top">
                    <div className="font-bold">Number of night TO / landing</div>
                    <div className="italic">Количество ночных взлетов и посадок (2/1)</div>
                  </td>
                  <td className="border border-black px-1 py-1 align-middle text-center">
                    <input type="checkbox" checked={!!numNight} onChange={e => setNumNight(e.target.checked ? '1' : '')} className="w-4 h-4" />
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 align-top">
                    <div className="font-bold">NPA and PA</div>
                    <div className="italic">Количество инструментальных заходов<br/>(по точной и не точной системе захода)<br/>4/4 ILS/NDB/VOR/RNP</div>
                  </td>
                  <td className="border border-black px-1 py-1 align-middle text-center">
                    <input type="checkbox" checked={!!numNpaPa} onChange={e => setNumNpaPa(e.target.checked ? '1' : '')} className="w-4 h-4" />
                  </td>
                  <td className="border border-black px-2 py-1 align-top">
                    <div className="font-bold">Number of RHS (right hand seat) for PIC.</div>
                    <div className="italic">Количество заходов с правого пилотского сиденья для КВС с допуском справа.</div>
                  </td>
                  <td className="border border-black px-1 py-1 align-middle text-center">
                    <input type="checkbox" checked={!!numRhs} onChange={e => setNumRhs(e.target.checked ? '1' : '')} className="w-4 h-4" />
                  </td>
                </tr>
              </tbody>
            </table>

            <div>
              <div className="font-bold text-[13px] mb-1">RECOMMENDATIONS <span className="italic font-normal">/ Рекомендации</span></div>
              <table className="w-full border-collapse text-[11px]">
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-top" style={{ width: '32%' }}>
                      <div className="font-bold">Theory Refresher</div>
                      <div className="italic">Теоретическое занятие</div>
                    </td>
                    <td className="border border-black px-1 py-1 text-center align-middle" style={{ width: '8%' }}>
                      <input type="checkbox" checked={recTheoryChk} onChange={e => setRecTheoryChk(e.target.checked)} className="w-4 h-4" />
                    </td>
                    <td className="border border-black px-2 py-1 align-top" style={{ width: '32%' }}>
                      <div className="font-bold">Additional FFS</div>
                      <div className="italic">Дополнительный тренажер</div>
                    </td>
                    <td className="border border-black px-1 py-1 text-center align-middle" style={{ width: '8%' }}>
                      <input type="checkbox" checked={recFfsChk} onChange={e => setRecFfsChk(e.target.checked)} className="w-4 h-4" />
                    </td>
                    <td className="border border-black px-2 py-1 align-top" style={{ width: '15%' }}>
                      <div className="font-bold">Others</div>
                      <div className="italic">Другое</div>
                    </td>
                    <td className="border border-black px-1 py-1 text-center align-middle" style={{ width: '5%' }}>
                      <input type="checkbox" checked={recOthersChk} onChange={e => setRecOthersChk(e.target.checked)} className="w-4 h-4" />
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 align-top">
                      <div className="font-bold">Cockpit training</div>
                      <div className="italic">Тренаж в кабине</div>
                    </td>
                    <td className="border border-black px-1 py-1 text-center align-middle">
                      <input type="checkbox" checked={recCockpitChk} onChange={e => setRecCockpitChk(e.target.checked)} className="w-4 h-4" />
                    </td>
                    <td className="border border-black px-2 py-1 align-top">
                      <div className="font-bold">Additional MFTD</div>
                      <div className="italic">Дополнительный тренажер</div>
                    </td>
                    <td className="border border-black px-1 py-1 text-center align-middle">
                      <input type="checkbox" checked={recMftdChk} onChange={e => setRecMftdChk(e.target.checked)} className="w-4 h-4" />
                    </td>
                    <td className="border border-black px-2 py-1" />
                    <td className="border border-black px-1 py-1" />
                  </tr>
                </tbody>
              </table>
            </div>

            <PageFooter page="3" />
          </div>
        </Card>

        <Card className="p-0 overflow-hidden bg-white text-slate-900">
          <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
          <div className="p-4 space-y-4 text-[12px]">
            <div>
              <div className="bg-gray-100 px-2 py-1 font-bold">Derivation of the head unit / <span className="italic font-normal">Вывод руководителя подразделения</span></div>
              <div className="space-y-1.5 pl-3 mt-2">
                <Check checked={headOk} onChange={setHeadOk} label="Подготовка проведена согласно установленных стандартов" />
                <div className="flex items-center gap-2 flex-wrap">
                  <Check checked={headExtra} onChange={setHeadExtra} label="Провести дополнительную подготовку на КПТ/FFS в объеме" />
                  <Input value={headExtraAmt} onChange={e => setHeadExtraAmt(e.target.value)} className="h-6 w-32 text-[12px] border-0 border-b border-dashed rounded-none" /> час.
                </div>
                <Check checked={headOkEn} onChange={setHeadOkEn} label="Preparation was carried out in accordance with established standards" />
                <div className="flex items-center gap-2 flex-wrap">
                  <Check checked={headExtraEn} onChange={setHeadExtraEn} label="Conduct additional training on FFS in the amount of" />
                  <Input value={headExtraEnAmt} onChange={e => setHeadExtraEnAmt(e.target.value)} className="h-6 w-32 text-[12px] border-0 border-b border-dashed rounded-none" /> hour.
                </div>
              </div>

              <table className="w-full border-collapse mt-3">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '25%' }}>Должность<br/><span className="italic font-normal">(Position)</span></th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '30%' }}>Ф.И.О. руководителя<br/><span className="italic font-normal">(Head's Name)</span></th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '25%' }}>Подпись<br/><span className="italic font-normal">(Signature)</span></th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Дата<br/><span className="italic font-normal">(Date)</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input value={headPos} onChange={e => setHeadPos(e.target.value)} className="h-7 text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <PersonSearch value={headName} people={examiners} placeholder="ФИО руководителя" onChange={n => setHeadName(n)} className="w-full" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigHead} onChange={setSigHead} title="Подпись руководителя" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input type="date" value={headDate} onChange={e => setHeadDate(e.target.value)} className="h-7 text-[12px] border-0 p-0" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-2 font-bold">М.П.</div>
            </div>

            <div className="pt-3 border-t border-foreground/20">
              <div className="font-bold text-[11px] mb-1">
                С результатом тренировки ознакомлен
                <span className="italic font-normal"> / I familiarized with the result of the training</span>
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '45%' }}>ФИО тренируемого</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '25%' }}>Дата / Date</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '30%' }}>Подпись / Signature</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input value={traineeName} readOnly className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input type="date" value={traineeAckDate} onChange={e => setTraineeAckDate(e.target.value)} className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigTrainee} onChange={setSigTrainee} title="Подпись проверяемого пилота" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <PageFooter page="4" />
          </div>
        </Card>
        </div>
      </div>
    </div>
  );
};

export default SimulatorCheckA;
