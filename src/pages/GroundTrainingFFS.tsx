import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Download, Search } from 'lucide-react';
import { exportElementToPdf } from '@/lib/pdfExport';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import CompanyHeader from '@/components/CompanyHeader';
import SignaturePad from '@/components/SignaturePad';
import InlineSignature from '@/components/InlineSignature';
import { useAuth } from '@/contexts/AuthContext';
import { usePilotsRoster } from '@/hooks/usePilotsRoster';
import { toast } from '@/hooks/use-toast';

type Person = { id: string; fullName: string; employeeNumber?: string; position?: string; aircraftType?: string };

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
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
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


const CHECKLIST: { n: string; title: string; sub: string }[] = [
  { n: '1.',  title: 'SOP',                                                   sub: 'Выполнение нормальных процедур' },
  { n: '2.',  title: 'Aircraft Systems Knowledge',                            sub: 'Знание систем воздушного судна' },
  { n: '3.',  title: 'Instrument and Visual Approach',                        sub: 'Схемы визуальных полетов и полетов по приборам' },
  { n: '4.',  title: 'Emergency Procedures',                                  sub: 'Действия в аварийных ситуациях.' },
  { n: '5.',  title: 'Hot/Cold Weather Operations',                           sub: 'Сезонные метеорологические особенности' },
  { n: '6.',  title: 'Crew Resource Management',                              sub: 'Подготовка в области ЧФ и CRM' },
  { n: '7.',  title: 'Adverse Weather Operations (Thunderstorm activity)',    sub: 'Выполнение полетов в особых условиях (Грозовой деятельности)' },
  { n: '8.',  title: 'Raw data',                                              sub: 'Выполнение полетов без использования FD и AP' },
  { n: '9.',  title: 'Captain Right Seat Flying',                             sub: 'Полеты КВС с правого пилотского кресла' },
  { n: '10.', title: 'TCAS Events',                                           sub: 'Выполнение маневров и действий при срабатывании БСПС' },
  { n: '11.', title: 'Upset and Stall Recovery',                              sub: 'Выполнение маневров и действий по выводу ВС из сложного пространственного положения' },
  { n: '12.', title: 'Windshear Conditions',                                  sub: 'Выполнение полетов в условиях сдвига ветра' },
  { n: '13.', title: 'Rejected Takeoff',                                      sub: 'Прерванный взлет' },
  { n: '15.', title: 'Use of EFB, Performance Calculation, Weight and Balance Calculation', sub: 'Использование электронных планшетов, умение определять летные характеристики ВС, расчет веса и центровки.' },
  { n: '16.', title: 'Additional items:',                                     sub: 'Дополнительные элементы' },
];

const Field: React.FC<{ label: string; sub?: string; children: React.ReactNode }> = ({ label, sub, children }) => (
  <div className="flex flex-col gap-1">
    <div className="text-[11px] font-bold leading-tight">{label}{sub && <div className="font-normal italic text-[10px]">{sub}</div>}</div>
    {children}
  </div>
);

const Check: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode }> = ({ checked, onChange, label }) => (
  <label className="flex items-start gap-2 text-[12px] leading-snug cursor-pointer">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-1 w-3.5 h-3.5" />
    <span>{label}</span>
  </label>
);

const GroundTrainingFFS: React.FC = () => {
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
  const [fctp, setFctp] = useState('');
  const [grades, setGrades] = useState<Record<string, string>>({});
  const [comments, setComments] = useState('');

  // Page 2
  const [instructorName, setInstructorName] = useState(user?.role === 'instructor' ? user.fullName : '');
  const [instructorDate, setInstructorDate] = useState(new Date().toISOString().split('T')[0]);
  const [c1a, setC1a] = useState(false);
  const [c1b, setC1b] = useState(false);
  const [c1c, setC1c] = useState(false);
  const [c1d, setC1d] = useState(false);
  const [examinerName, setExaminerName] = useState('');
  const [examinerDate, setExaminerDate] = useState(new Date().toISOString().split('T')[0]);
  const [pass, setPass] = useState(false);
  const [fail, setFail] = useState(false);
  const [c2a, setC2a] = useState(false);
  const [c2b, setC2b] = useState(false); const [c2bAmt, setC2bAmt] = useState('');
  const [c2c, setC2c] = useState(false);
  const [c2d, setC2d] = useState(false); const [c2dAmt, setC2dAmt] = useState('');
  const [headName, setHeadName] = useState('');
  const [headDate, setHeadDate] = useState(new Date().toISOString().split('T')[0]);
  const [h1, setH1] = useState(false);
  const [h2, setH2] = useState(false);
  const [h3, setH3] = useState(false); const [h3Amt, setH3Amt] = useState('');
  const [h4, setH4] = useState(false);
  const [h5, setH5] = useState(false); const [h5Amt, setH5Amt] = useState('');
  const [sigInstr, setSigInstr] = useState('');
  const [sigExam, setSigExam] = useState('');
  const [sigHead, setSigHead] = useState('');
  const [sigTrainee, setSigTrainee] = useState('');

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

  const handleExportPdf = async () => {
    if (!printRef.current) return;
    setExporting(true);
    try {
      const safe = (traineeName || 'trainee').replace(/\s+/g, '_');
      await exportElementToPdf(printRef.current, {
        fileName: `Ground_Training_FFS_${safe}_${date}.pdf`,
        docNumber,
        headerTitle: 'НАЗЕМНАЯ ПОДГОТОВКА ППЧЛЭ',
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
        {/* Toolbar */}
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
        {/* ============ PAGE 1 ============ */}
        <Card className="p-0 overflow-hidden mb-6 bg-white text-slate-900">
          <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
          <div className="p-4 space-y-3">
            {/* Title block */}
            <div className="border border-foreground/80 px-3 py-2 text-center">
              <div className="text-base font-bold">GROUND TRAINING FOR FFS</div>
              <div className="text-[12px] italic">Наземная подготовка и проверка уровня знаний перед тренировкой и проверкой на FFS</div>
            </div>

            {/* Header table */}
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
                  onChange={(name, p) => {
                    if (p) {
                      onSelectTrainee(p.id);
                    } else {
                      setTraineeId('');
                    }
                  }}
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
                <div className="font-bold">FCTP 21.1.1.</div>
                <div className="italic text-[10px]">ППЧЛЭ 21.1.1.</div>
                <Input value={fctp} onChange={e => setFctp(e.target.value)} placeholder="..." className="h-6 mt-1 text-[11px] border-0 border-b border-dashed rounded-none" />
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

            {/* Checklist table */}
            <div className="border border-foreground/80 text-[12px]">
              <div className="grid grid-cols-[60px_1fr_120px] bg-gray-50 border-b border-foreground/40 font-bold">
                <div className="p-2 text-center border-r border-foreground/40">№</div>
                <div className="p-2 text-center border-r border-foreground/40">
                  Content of check<div className="italic font-normal text-[11px]">Элементы проверки</div>
                </div>
                <div className="p-2 text-center">
                  Grade<div className="italic font-normal text-[11px]">Оценка</div>
                </div>
              </div>
              {CHECKLIST.map(row => (
                <div key={row.n} className="grid grid-cols-[60px_1fr_120px] border-b border-foreground/30 last:border-b-0">
                  <div className="p-2 text-center font-bold border-r border-foreground/30">{row.n}</div>
                  <div className="p-2 border-r border-foreground/30">
                    <div className="font-bold">{row.title}</div>
                    <div className="italic text-[11px]">{row.sub}</div>
                  </div>
                  <div className="p-1">
                    <select
                      value={grades[row.n] || ''}
                      onChange={e => setGrades(p => ({ ...p, [row.n]: e.target.value }))}
                      className="w-full h-8 text-center text-[13px] font-bold bg-transparent border-0 border-b border-dashed rounded-none outline-none"
                    >
                      <option value="">—</option>
                      <option value="EX">EX</option>
                      <option value="AS">AS</option>
                      <option value="S">S</option>
                      <option value="BS">BS</option>
                      <option value="UNS">UNS</option>
                      <option value="N/A">N/A</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {/* Comments */}
            <div>
              <div className="font-bold text-[13px] mb-1">Comments /Комментарии</div>
              <Textarea value={comments} onChange={e => setComments(e.target.value)} className="min-h-[100px] text-[12px]" />
            </div>

            <div className="flex justify-between text-[11px] text-muted-foreground pt-2 border-t border-foreground/20">
              <span>01.01.2026</span>
              <span>Страница D-B-21/1/1-1</span>
              <span>Издание 4, Ревизия 0</span>
            </div>
          </div>
        </Card>

        {/* ============ PAGE 2 ============ */}
        <Card className="p-0 overflow-hidden bg-white text-slate-900">
          <CompanyHeader documentNumber={docNumber} onNumberChange={setDocNumber} />
          <div className="p-4 space-y-4 text-[12px]">
            {/* Conclusion of TRI/SFI */}
            <div>
              <div className="bg-gray-100 px-2 py-1 font-bold">Conclusion of the TRI/SFI:</div>
              <div className="italic text-[11px] mt-2 mb-1">Заключение пилота-инструктора</div>
              <table className="w-full border-collapse mb-2">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '45%' }}>ФИО / Name</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Дата / Date</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '35%' }}>Подпись / Signature</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <PersonSearch value={instructorName} people={examiners} placeholder="ФИО инструктора" onChange={n => setInstructorName(n)} className="w-full" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input type="date" value={instructorDate} onChange={e => setInstructorDate(e.target.value)} className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigInstr} onChange={setSigInstr} title="Подпись инструктора" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="space-y-1.5 pl-3">
                <Check checked={c1a} onChange={setC1a} label="Замечания есть ☐, нет ☐, оформлен лист замечаний ☐, допустить к контрольному опросу" />
                <Check checked={c1b} onChange={setC1b} label="Необходима дополнительная подготовка" />
                <Check checked={c1c} onChange={setC1c} label="Notes ☐, have not ☐, decorated sheet of the comments ☐, to allow quizzes" />
                <Check checked={c1d} onChange={setC1d} label="Need more training" />
              </div>
            </div>

            {/* Conclusion examiner */}
            <div>
              <div className="bg-gray-100 px-2 py-1 font-bold">Conclusion examiner:</div>
              <div className="italic text-[11px] mt-2 mb-1">Вывод пилота-экзаменатора</div>
              <table className="w-full border-collapse mb-2">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '45%' }}>ФИО / Name</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Дата / Date</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '35%' }}>Подпись / Signature</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <PersonSearch value={examinerName} people={examiners} placeholder="ФИО экзаменатора" onChange={n => setExaminerName(n)} className="w-full" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input type="date" value={examinerDate} onChange={e => setExaminerDate(e.target.value)} className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigExam} onChange={setSigExam} title="Подпись экзаменатора" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="flex items-center gap-10 my-3 pl-3 font-bold text-[13px]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={pass} onChange={e => setPass(e.target.checked)} className="w-4 h-4" />
                  <span>PASS (сдал)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={fail} onChange={e => setFail(e.target.checked)} className="w-4 h-4" />
                  <span>FAIL (не сдал)</span>
                </label>
              </div>
              <div className="space-y-1.5 pl-3">
                <Check checked={c2a} onChange={setC2a} label="Можно допустить к тренажерной подготовке" />
                <div className="flex items-center gap-2">
                  <Check checked={c2b} onChange={setC2b} label="Нуждается в дополнительной подготовке в объеме" />
                  <Input value={c2bAmt} onChange={e => setC2bAmt(e.target.value)} className="h-6 w-48 text-[12px] border-0 border-b border-dashed rounded-none" />
                </div>
                <Check checked={c2c} onChange={setC2c} label="May be allowed to FFS" />
                <div className="flex items-center gap-2">
                  <Check checked={c2d} onChange={setC2d} label="Need for additional training in the amount of training" />
                  <Input value={c2dAmt} onChange={e => setC2dAmt(e.target.value)} className="h-6 w-48 text-[12px] border-0 border-b border-dashed rounded-none" />
                </div>
              </div>
            </div>

            {/* Derivation of the head unit */}
            <div>
              <div className="bg-gray-100 px-2 py-1 font-bold">Derivation of the head unit / Вывод руководителя подразделения</div>
              <div className="space-y-1.5 pl-3 mt-2">
                <Check checked={h1} onChange={setH1} label="Подготовка проведена согласно установленных стандартов" />
                <Check checked={h2} onChange={setH2} label="Можно допустить к дальнейшей подготовке на FFS" />
                <div className="flex items-center gap-2">
                  <Check checked={h3} onChange={setH3} label="Провести дополнительную наземную подготовку в объеме" />
                  <Input value={h3Amt} onChange={e => setH3Amt(e.target.value)} className="h-6 w-32 text-[12px] border-0 border-b border-dashed rounded-none" /> час.
                </div>
                <Check checked={h4} onChange={setH4} label="The training passed" />
                <div className="flex items-center gap-2">
                  <Check checked={h5} onChange={setH5} label="Receive additional training in the amount of" />
                  <Input value={h5Amt} onChange={e => setH5Amt(e.target.value)} className="h-6 w-32 text-[12px] border-0 border-b border-dashed rounded-none" /> hour.
                </div>
              </div>

              <div className="mt-3 font-bold text-[11px] mb-1">FD/or Chief pilot/</div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '45%' }}>ФИО / Name</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Дата / Date</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '35%' }}>Подпись / Signature</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <PersonSearch value={headName} people={examiners} placeholder="ФИО руководителя" onChange={n => setHeadName(n)} className="w-full" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input type="date" value={headDate} onChange={e => setHeadDate(e.target.value)} className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigHead} onChange={setSigHead} title="Подпись руководителя" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-2 font-bold">М.П.</div>
            </div>

            {/* Acknowledged */}
            <div className="pt-3 border-t border-foreground/20">
              <div className="font-bold text-[11px] mb-1">Ознакомлен / Acknowledged:</div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '45%' }}>ФИО / Name</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '20%' }}>Дата / Date</th>
                    <th className="border border-black bg-gray-100 px-2 py-1 text-[11px] font-bold text-center" style={{ width: '35%' }}>Подпись / Signature</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input value={traineeName} readOnly className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle">
                      <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-7 w-full text-[12px] border-0 p-0" />
                    </td>
                    <td className="border border-black px-2 py-1 align-middle text-center">
                      <InlineSignature value={sigTrainee} onChange={setSigTrainee} title="Подпись проверяемого пилота" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-between text-[11px] text-muted-foreground pt-2 border-t border-foreground/20">
              <span>01.01.2026</span>
              <span>Страница D-B-21/1/1-2</span>
              <span>Издание 4, Ревизия 0</span>
            </div>
          </div>
        </Card>
        </div>
      </div>
    </div>
  );
};

export default GroundTrainingFFS;
