import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import SignaturePad from '@/components/SignaturePad';
import { ArrowLeft, Save, Search, FileCheck2, ClipboardList, FileText, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { exportElementToPdf, exportLongFormToPdf } from '@/lib/pdfExport';
import { NON_TECHNICAL, HintsView } from './PilotCompetenceForm';

/* ───── Grading logic for non-tech form ─────
 * Per section with N indicators and K checked:
 *  - K === 0  → не оценено (N/O)
 *  - K === 1  → оценка 1 (low)
 *  - K === 2  → оценка 2 (low)
 *  - K >= 3   → оценка 3, далее пропорционально (4, 5)
 *
 * Итоговый статус формы (правила):
 *  - Хотя бы одна оценка 1 → FAIL
 *  - 2+ низких оценок (<3) → FAIL
 *  - Ровно одна оценка 2 (и нет единиц) → PASS, «Требуется корригирующее действие»
 *  - Иначе → PASS
 */
export function gradeBlockNonTech(checked: number, total: number): { grade: number | null; competent: boolean; label: string; isLow: boolean } {
  if (total === 0) return { grade: null, competent: false, label: 'N/O', isLow: false };
  if (checked === 0) return { grade: null, competent: false, label: 'N/O', isLow: false };
  if (checked === 1) return { grade: 1, competent: false, label: '1', isLow: true };
  if (checked === 2) return { grade: 2, competent: false, label: '2', isLow: true };
  if (total <= 3) return { grade: 3, competent: true, label: '3', isLow: false };
  const range = total - 3;
  const t4 = 3 + Math.ceil(range / 3);
  const t5 = 3 + Math.ceil((2 * range) / 3);
  const g = checked >= t5 ? 5 : checked >= t4 ? 4 : 3;
  return { grade: g, competent: true, label: String(g), isLow: false };
}

const SECTIONS = NON_TECHNICAL;

const PilotCompetenceFormNonTech: React.FC = () => {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);

  const cadets = useMemo(() => users.filter(u => u.role === 'cadet'), []);
  const [studentSearch, setStudentSearch] = useState('');
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);

  const [form, setForm] = useState({
    customer: '',
    lastName: '',
    firstName: '',
    position: 'Captain',
    courseNumber: '',
    courseType: '',
    fromTo: '',
    sessionDate: new Date().toISOString().slice(0, 10),
    sessionType: '',
    remedial: false,
  });

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    SECTIONS.forEach(s => s.items.forEach(i => { init[i.code] = false; }));
    return init;
  });
  const [traineeSignature, setTraineeSignature] = useState('');
  const [headSignature, setHeadSignature] = useState('');
  const [comments, setComments] = useState('');

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));
  const toggle = (code: string) => setChecks(p => ({ ...p, [code]: !p[code] }));

  const filteredCadets = useMemo(() => {
    if (!studentSearch) return cadets;
    const s = studentSearch.toLowerCase();
    return cadets.filter(u => u.fullName.toLowerCase().includes(s) || u.employeeNumber.toLowerCase().includes(s));
  }, [cadets, studentSearch]);

  const selectStudent = (u: typeof cadets[0]) => {
    const parts = u.fullName.split(' ');
    setForm(p => ({
      ...p,
      lastName: parts[0] || '',
      firstName: parts.slice(1).join(' ') || '',
      customer: u.employeeNumber,
    }));
    setShowStudentDropdown(false);
    setStudentSearch('');
  };

  const downloadForm = useCallback(async () => {
    if (!printRef.current) return;
    setGenerating(true);
    try {
      await exportLongFormToPdf(printRef.current, {
        fileName: `Pilot_Training_NonTech_Форма_${form.lastName || 'Document'}_${form.sessionDate}.pdf`,
        docNumber: 'MF.FLT3-03-02',
        headerTitle: 'PILOT TRAINING (NON-TECH) — ФОРМА ОЦЕНКИ',
      });
      toast.success('PDF формы успешно сгенерирован');
    } catch (err: any) {
      console.error(err);
      toast.error(`Ошибка генерации PDF: ${err?.message || ''}`);
    } finally {
      setGenerating(false);
    }
  }, [form.lastName, form.sessionDate]);

  const downloadReport = useCallback(async () => {
    if (!reportRef.current) return;
    setGenerating(true);
    try {
      await exportElementToPdf(reportRef.current, {
        fileName: `Pilot_Training_NonTech_Отчёт_${form.lastName || 'Document'}_${form.sessionDate}.pdf`,
        docNumber: 'MF.FLT3-03-02',
        headerTitle: 'PILOT TRAINING (NON-TECH) — ОТЧЁТ',
      });
      toast.success('PDF отчёта успешно сгенерирован');
    } catch (err: any) {
      console.error(err);
      toast.error(`Ошибка генерации PDF: ${err?.message || ''}`);
    } finally {
      setGenerating(false);
    }
  }, [form.lastName, form.sessionDate]);

  const checkedCount = Object.values(checks).filter(Boolean).length;
  const totalCount = Object.keys(checks).length;

  return (
    <div className="p-4 max-w-5xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-4 print:hidden">
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        <div className="flex gap-2 items-center">
          <div className="text-xs text-muted-foreground mr-2">
            Отмечено: <span className="font-bold text-foreground">{checkedCount}</span> / {totalCount}
          </div>
          <Button variant="outline" size="sm" onClick={downloadForm} disabled={generating}>
            <ClipboardList className="w-4 h-4 mr-1.5" /> {generating ? '...' : 'Скачать форму'}
          </Button>
          <Button variant="outline" size="sm" onClick={downloadReport} disabled={generating}>
            <FileText className="w-4 h-4 mr-1.5" /> {generating ? '...' : 'Скачать отчёт'}
          </Button>
          <Button size="sm" onClick={() => toast.success('Сохранено')}>
            <Save className="w-4 h-4 mr-1.5" /> Сохранить
          </Button>
        </div>
      </div>

      <Tabs defaultValue="form" className="w-full">
        <TabsList className="mb-4 print:hidden">
          <TabsTrigger value="form" className="gap-1.5">
            <ClipboardList className="w-4 h-4" /> Заполнение формы
          </TabsTrigger>
          <TabsTrigger value="report" className="gap-1.5">
            <FileCheck2 className="w-4 h-4" /> Отчёт (Pilot Training non-tech)
          </TabsTrigger>
          <TabsTrigger value="hints" className="gap-1.5">
            <HelpCircle className="w-4 h-4" /> Подсказки
          </TabsTrigger>
        </TabsList>

        <TabsContent value="form" forceMount className="data-[state=inactive]:hidden">
          <div ref={printRef} className="bg-white text-black mx-auto" style={{ width: '794px', padding: '32px' }}>
            {/* Header */}
            <div data-pdf-section className="flex items-stretch border border-black mb-3" style={{ minHeight: '110px' }}>
              <div className="flex flex-col justify-center border-r border-black p-3" style={{ width: '260px' }}>
                <div className="border border-black px-3 py-2 inline-block self-start">
                  <div className="text-lg font-bold">Pilot Training (non-tech)</div>
                </div>
              </div>

              <div className="flex flex-col border-r border-black" style={{ width: '230px' }}>
                <label className="flex items-center gap-2 px-3 py-1 border-b border-black text-xs">
                  <input type="checkbox" checked={form.remedial} onChange={e => set('remedial', e.target.checked)} className="w-3 h-3" />
                  <span>Remedial</span>
                </label>
                <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Session type</div>
                <select
                  value={form.sessionType}
                  onChange={e => set('sessionType', e.target.value)}
                  className="text-xs px-2 py-1 border-b border-black bg-white outline-none"
                >
                  <option value="">(выбрать)</option>
                  <option>OPC</option>
                  <option>LPC</option>
                  <option>Line Check</option>
                  <option>Recurrent</option>
                  <option>Initial</option>
                </select>
                <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Session date</div>
                <input
                  type="date"
                  value={form.sessionDate}
                  onChange={e => set('sessionDate', e.target.value)}
                  className="text-xs px-2 py-1 bg-white outline-none flex-1"
                />
              </div>

              <div className="flex-1">
                <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Trainee's details</div>
                {[
                  { label: 'Customer', key: 'customer' },
                  { label: 'Lastname', key: 'lastName' },
                  { label: 'Firstname', key: 'firstName' },
                  { label: 'Position', key: 'position' },
                  { label: 'Course Number', key: 'courseNumber' },
                  { label: 'Course Type', key: 'courseType' },
                  { label: 'From/To', key: 'fromTo' },
                ].map((row, idx, arr) => (
                  <div key={row.key} className={`flex ${idx < arr.length - 1 ? 'border-b border-black' : ''}`}>
                    <div className="bg-gray-100 px-2 py-1 text-xs font-bold border-r border-black" style={{ width: '110px' }}>
                      {row.label}
                    </div>
                    <input
                      value={(form as any)[row.key]}
                      onChange={e => set(row.key, e.target.value)}
                      className="flex-1 text-xs px-2 py-1 bg-white outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Student selector */}
            <div className="mb-3 print:hidden relative" data-pdf-hide="true">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  placeholder="Быстрый выбор курсанта..."
                  value={studentSearch}
                  onFocus={() => setShowStudentDropdown(true)}
                  onChange={e => { setStudentSearch(e.target.value); setShowStudentDropdown(true); }}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg outline-none"
                />
              </div>
              {showStudentDropdown && filteredCadets.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredCadets.slice(0, 10).map(u => (
                    <button key={u.id} type="button" onClick={() => selectStudent(u)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-gray-100 border-b border-gray-100">
                      <div className="font-semibold">{u.fullName}</div>
                      <div className="text-gray-500">{u.employeeNumber}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div data-pdf-section className="text-center mb-3">
              <h1 className="text-base font-bold uppercase">Pilot Training (non-tech)</h1>
              <p className="text-xs text-gray-700">Базовые нетехнические компетенции пилота и поведенческие индикаторы</p>
            </div>

            {/* Non-technical block only */}
            <div className="mt-4">
              <div data-pdf-section className="bg-[#00205B] text-white text-xs font-bold px-3 py-1.5 border border-black">
                Базовые нетехнические компетенции пилота и поведенческие индикаторы
              </div>
              {SECTIONS.map((sec) => (
                <table key={sec.id} data-pdf-section className="w-full border-collapse border border-black border-t-0">
                  <thead>
                    <tr className="bg-gray-200">
                      <th className="border border-black px-2 py-1 text-xs font-bold text-left" style={{ width: '32%' }}>Компетенция</th>
                      <th className="border border-black px-2 py-1 text-xs font-bold text-left">Наблюдаемое поведение</th>
                      <th className="border border-black px-2 py-1 text-xs font-bold text-center" style={{ width: '50px' }}>✓</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec.items.map((item, idx) => (
                      <tr key={item.code}>
                        {idx === 0 && (
                          <td rowSpan={sec.items.length}
                            className="border border-black px-2 py-1 text-xs align-top font-semibold bg-gray-50">
                            {sec.title}
                          </td>
                        )}
                        <td className="border border-black px-2 py-1 text-xs align-top">
                          <span className="font-semibold">{item.code}</span> — {item.text}
                        </td>
                        <td className="border border-black px-1 py-1 text-center align-middle">
                          <input
                            type="checkbox"
                            checked={!!checks[item.code]}
                            onChange={() => toggle(item.code)}
                            className="w-4 h-4 cursor-pointer accent-[#00205B]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </div>

            <div data-page-break="true" />

            <div data-pdf-section className="mt-4">
              <div className="text-xs font-bold mb-1">Additional Comments / Дополнительные комментарии</div>
              <textarea
                value={comments}
                onChange={e => setComments(e.target.value)}
                rows={3}
                className="w-full border border-black px-2 py-1 text-xs outline-none bg-white"
              />
            </div>

            <div data-pdf-section className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <div className="text-xs font-bold mb-1">Trainee Signature</div>
                <SignaturePad value={traineeSignature} onChange={setTraineeSignature} label="Trainee" />
              </div>
              <div>
                <div className="text-xs font-bold mb-1">Head of Training Signature</div>
                <SignaturePad value={headSignature} onChange={setHeadSignature} label="Head of Training" />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="report" forceMount className="data-[state=inactive]:hidden">
          <div ref={reportRef}>
            <ReportView form={form} checks={checks} comments={comments} />
          </div>
        </TabsContent>

        <TabsContent value="hints">
          <HintsView />
        </TabsContent>
      </Tabs>
    </div>
  );
};

/* ──────── Report View ──────── */
const REPORT_ROWS: { id: string; label: string }[] = [
  { id: 'com', label: 'Communication' },
  { id: 'ltw', label: 'Leadership and teamwork' },
  { id: 'sa',  label: 'Situation awareness' },
  { id: 'psd', label: 'Problem solving and decision making' },
  { id: 'wlm', label: 'Workload management' },
];

const ReportView: React.FC<{
  form: any;
  checks: Record<string, boolean>;
  comments: string;
}> = ({ form, checks, comments }) => {
  const sectionMap = useMemo(() => {
    const m: Record<string, typeof SECTIONS[number]> = {};
    SECTIONS.forEach(s => { m[s.id] = s; });
    return m;
  }, []);

  const grades = useMemo(() => {
    return REPORT_ROWS.map(r => {
      const sec = sectionMap[r.id];
      const total = sec?.items.length ?? 0;
      const checked = sec?.items.filter(i => checks[i.code]).length ?? 0;
      const g = gradeBlockNonTech(checked, total);
      return { ...g, total, checked, id: r.id, label: r.label };
    });
  }, [sectionMap, checks]);

  const numericGrades = grades.filter(g => g.grade !== null).map(g => g.grade as number);
  const avgGrade = numericGrades.length > 0
    ? (numericGrades.reduce((a, b) => a + b, 0) / numericGrades.length)
    : null;
  const lowCount = grades.filter(g => g.isLow).length;
  const onesCount = grades.filter(g => g.grade === 1).length;
  const twosCount = grades.filter(g => g.grade === 2).length;
  const allRated = grades.every(g => g.grade !== null);
  const overallStatus: 'PASS' | 'FAIL' | 'N/O' =
    onesCount >= 1 ? 'FAIL'
    : lowCount >= 2 ? 'FAIL'
    : !allRated && lowCount === 0 ? 'N/O'
    : 'PASS';
  const needsCorrective = overallStatus === 'PASS' && twosCount === 1 && onesCount === 0;

  return (
    <div className="bg-white text-black mx-auto" style={{ width: '794px', padding: '24px' }}>
      <div className="flex items-stretch border border-black mb-2" style={{ minHeight: '110px' }}>
        <div className="flex flex-col justify-center border-r border-black p-3" style={{ width: '260px' }}>
          <div className="border border-black px-3 py-2 inline-block self-start">
            <div className="text-lg font-bold">Pilot Training (non-tech)</div>
          </div>
        </div>

        <div className="flex flex-col border-r border-black" style={{ width: '230px' }}>
          <label className="flex items-center gap-2 px-3 py-1 border-b border-black text-xs">
            <input type="checkbox" readOnly checked={!!form.remedial} className="w-3 h-3" />
            <span>Remedial</span>
          </label>
          <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Session type</div>
          <div className="text-xs px-2 py-1 border-b border-black bg-white">{form.sessionType || '(выбрать)'}</div>
          <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Session date</div>
          <div className="text-xs px-2 py-1 bg-white flex-1">{form.sessionDate}</div>
        </div>

        <div className="flex-1">
          <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Trainee's details</div>
          {[
            ['Customer', form.customer],
            ['Lastname', form.lastName],
            ['Firstname', form.firstName],
            ['Position', form.position],
            ['Course Number', form.courseNumber],
            ['Course Type', form.courseType],
            ['From/To', form.fromTo],
          ].map(([label, val], idx, arr) => (
            <div key={label as string} className={`flex ${idx < arr.length - 1 ? 'border-b border-black' : ''}`}>
              <div className="bg-gray-100 px-2 py-1 text-xs font-bold border-r border-black" style={{ width: '110px' }}>
                {label}
              </div>
              <div className="flex-1 text-xs px-2 py-1 bg-white">{(val as string) || ''}</div>
            </div>
          ))}
        </div>
      </div>

      <table className="w-full border-collapse border border-black">
        <thead>
          <tr>
            <th colSpan={8} className="border border-black bg-gray-100 text-xs font-bold py-1">Non-Technical Competency Grading</th>
          </tr>
          <tr className="bg-gray-50">
            <th className="border border-black px-2 py-1 text-xs text-left">Competencies</th>
            {[1, 2, 3, 4, 5].map(n => (
              <th key={n} className="border border-black px-2 py-1 text-xs text-center" style={{ width: '46px' }}>{n}</th>
            ))}
            <th className="border border-black px-2 py-1 text-xs text-center" style={{ width: '46px' }}>N/O</th>
            <th className="border border-black px-2 py-1 text-xs text-center" style={{ width: '120px' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {grades.map(row => {
            const isNO = row.grade === null;
            return (
              <tr key={row.id}>
                <td className="border border-black px-2 py-1 text-xs text-right bg-[#fde2e2]/40">{row.label}</td>
                {[1, 2, 3, 4, 5].map(n => (
                  <td
                    key={n}
                    className={`border border-black px-2 py-1 text-center text-xs ${
                      row.grade === n
                        ? (row.isLow ? 'bg-amber-500 text-white font-bold' : 'bg-[#00205B] text-white font-bold')
                        : 'bg-[#fde2e2]/40'
                    }`}
                  >
                    {row.grade === n ? '✓' : ''}
                  </td>
                ))}
                <td className={`border border-black px-2 py-1 text-center text-xs ${isNO ? 'bg-[#00205B] text-white font-bold' : ''}`}>
                  {isNO ? '✓' : ''}
                </td>
                <td className="border border-black px-2 py-1 text-xs text-center">
                  {isNO
                    ? '—'
                    : row.isLow
                      ? <span className="font-bold text-amber-700">Низкая</span>
                      : row.competent
                        ? 'Competent'
                        : 'Not yet'}
                  <div className="text-[10px] text-gray-500">{row.checked}/{row.total}</div>
                </td>
              </tr>
            );
          })}
          {/* Average + overall status row */}
          <tr className="bg-gray-100">
            <td className="border border-black px-2 py-1 text-xs text-right font-bold">
              Средняя оценка / Итоговый статус
            </td>
            <td colSpan={6} className="border border-black px-2 py-1 text-center text-sm font-bold">
              {avgGrade !== null ? avgGrade.toFixed(2) : '—'}
            </td>
            <td className={`border border-black px-2 py-1 text-center text-sm font-bold ${
              overallStatus === 'PASS' ? 'bg-emerald-600 text-white'
              : overallStatus === 'FAIL' ? 'bg-red-700 text-white'
              : 'bg-gray-200'
            }`}>
              {overallStatus}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="border border-black border-t-0">
        <div className="px-2 py-1 text-xs font-bold border-b border-black bg-gray-50">Free text</div>
        <div className="px-2 py-2 text-xs min-h-[80px] whitespace-pre-wrap">{comments || '—'}</div>
      </div>

      {overallStatus === 'FAIL' && (
        <div className="mt-3 border-2 border-red-700 bg-red-50 px-3 py-2 text-xs text-red-900">
          <strong>Внимание:</strong>{' '}
          {onesCount >= 1
            ? <>как минимум одна секция получила оценку <strong>1</strong> — итоговый статус формы установлен как <strong>FAIL</strong>.</>
            : <>две или более секции получили оценку ниже 3 — итоговый статус формы установлен как <strong>FAIL</strong>.</>
          }
        </div>
      )}
      {needsCorrective && (
        <div className="mt-3 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <strong>PASS — Требуется корригирующее действие:</strong> одна секция получила оценку 2. Назначьте корригирующее мероприятие до следующей сессии.
        </div>
      )}

      <div className="mt-3 space-y-1 text-xs">
        <div className="flex items-start gap-2">
          <input type="checkbox" readOnly className="mt-0.5" />
          <span className="italic text-gray-700">
            I confirm that all the required manoeuvres and exercises for this session are either completed or listed in the free text box.
          </span>
        </div>
        <div className="flex items-start gap-2">
          <input type="checkbox" readOnly className="mt-0.5" />
          <span className="italic text-gray-700">
            I confirm that the reporting has been presented to the trainee and validated in his/her presence.
          </span>
        </div>
        <div className="text-gray-600 italic mt-2">
          Note: Any missing/unsatisfied exercise will be notified to the next instructor.
        </div>
      </div>
    </div>
  );
};

export default PilotCompetenceFormNonTech;
