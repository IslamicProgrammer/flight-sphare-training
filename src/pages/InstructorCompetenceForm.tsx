import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import SignaturePad from '@/components/SignaturePad';
import { ArrowLeft, Download, Save, Search, FileCheck2, ClipboardList, HelpCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { exportElementToPdf, exportLongFormToPdf } from '@/lib/pdfExport';
import { gradeBlock } from './PilotCompetenceForm';

/* ───── Instructor competence sections ───── */
type CompetenceSection = {
  id: string;
  title: string;
  items: { code: string; text: string }[];
};

const INSTRUCTOR_SECTIONS: CompetenceSection[] = [
  {
    id: 'iec1',
    title: '1. Организация учебного процесса (Management of the Learning Environment) (IEC1)',
    items: [
      { code: 'OB1.1', text: 'Применяет принципы Threat and Error Management при проведении подготовки' },
      { code: 'OB1.2', text: 'Проводит инструктаж по вопросам безопасности перед началом подготовки' },
      { code: 'OB1.3', text: 'Обеспечивает безопасные условия подготовки' },
      { code: 'OB1.4', text: 'Контролирует развитие ситуации во время подготовки' },
      { code: 'OB1.5', text: 'Своевременно вмешивается при необходимости' },
      { code: 'OB1.6', text: 'Выбирает правильный уровень вмешательства' },
      { code: 'OB1.7', text: 'Восстанавливает контроль над ситуацией после вмешательства' },
      { code: 'OB1.8', text: 'Продолжает подготовку после стабилизации ситуации' },
      { code: 'OB1.9', text: 'Планирует подготовку и ресурсы' },
      { code: 'OB1.10', text: 'Учитывает ограничения тренажёра или воздушного судна' },
      { code: 'OB1.11', text: 'Управляет временем подготовки' },
      { code: 'OB1.12', text: 'Адаптируется к изменениям условий' },
      { code: 'OB1.13', text: 'Предотвращает развитие небезопасной ситуации' },
    ],
  },
  {
    id: 'iec2',
    title: '2. Инструктирование (Instruction) (IEC2)',
    items: [
      { code: 'OB2.1', text: 'Использует утверждённые руководства и стандарты' },
      { code: 'OB2.2', text: 'Чётко формулирует цели подготовки' },
      { code: 'OB2.3', text: 'Объясняет задачи подготовки' },
      { code: 'OB2.4', text: 'Следует утверждённой программе подготовки' },
      { code: 'OB2.5', text: 'Применяет соответствующие методы обучения' },
      { code: 'OB2.6', text: 'Демонстрирует упражнения' },
      { code: 'OB2.7', text: 'Обеспечивает реалистичность подготовки' },
      { code: 'OB2.8', text: 'Адаптирует методы обучения к ситуации' },
      { code: 'OB2.9', text: 'Корректирует действия обучаемого' },
      { code: 'OB2.10', text: 'Обеспечивает достижение целей подготовки' },
      { code: 'OB2.11', text: 'Поддерживает темп подготовки' },
      { code: 'OB2.12', text: 'Обеспечивает эффективное обучение' },
    ],
  },
  {
    id: 'iec3',
    title: '3. Взаимодействие с обучаемыми (Interaction with the Trainees) (IEC3)',
    items: [
      { code: 'OB3.1', text: 'Демонстрирует уважительное отношение к обучаемым' },
      { code: 'OB3.2', text: 'Поддерживает профессиональное поведение' },
      { code: 'OB3.3', text: 'Создаёт безопасную учебную атмосферу' },
      { code: 'OB3.4', text: 'Поощряет участие обучаемых' },
      { code: 'OB3.5', text: 'Поддерживает открытое взаимодействие' },
      { code: 'OB3.6', text: 'Активно слушает обучаемых' },
      { code: 'OB3.7', text: 'Учитывает опыт обучаемых' },
      { code: 'OB3.8', text: 'Демонстрирует терпение' },
      { code: 'OB3.9', text: 'Предоставляет конструктивную обратную связь' },
      { code: 'OB3.10', text: 'Поддерживает мотивацию обучаемых' },
      { code: 'OB3.11', text: 'Действует как пример профессионального поведения' },
    ],
  },
  {
    id: 'iec4',
    title: '4. Оценивание и проверка (Assessment and Evaluation) (IEC4)',
    items: [
      { code: 'OB4.1', text: 'Применяет стандарты оценки' },
      { code: 'OB4.2', text: 'Оценивает действия обучаемого' },
      { code: 'OB4.3', text: 'Принимает решения по результатам оценки' },
      { code: 'OB4.4', text: 'Обеспечивает объективность оценки' },
      { code: 'OB4.5', text: 'Использует критерии оценки' },
      { code: 'OB4.6', text: 'Обеспечивает последовательность оценки' },
      { code: 'OB4.7', text: 'Предоставляет чёткую обратную связь' },
      { code: 'OB4.8', text: 'Объясняет результаты оценки' },
      { code: 'OB4.9', text: 'Документирует результаты оценки' },
      { code: 'OB4.10', text: 'Выявляет недостатки подготовки' },
      { code: 'OB4.11', text: 'Предлагает корректирующие действия' },
      { code: 'OB4.12', text: 'Обеспечивает соответствие требованиям программы подготовки' },
    ],
  },
];

const InstructorCompetenceForm: React.FC = () => {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);

  const instructors = useMemo(
    () => users.filter(u => u.role === 'instructor'),
    [],
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);

  const [form, setForm] = useState({
    customer: '',
    lastName: '',
    firstName: '',
    position: 'Instructor',
    courseNumber: '',
    courseType: '',
    fromTo: '',
    sessionDate: new Date().toISOString().slice(0, 10),
    sessionType: '',
    remedial: false,
  });

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    INSTRUCTOR_SECTIONS.forEach(s => s.items.forEach(i => { init[i.code] = false; }));
    return init;
  });
  const [traineeSignature, setTraineeSignature] = useState('');
  const [headSignature, setHeadSignature] = useState('');
  const [comments, setComments] = useState('');

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));
  const toggle = (code: string) => setChecks(p => ({ ...p, [code]: !p[code] }));

  const filteredInstructors = useMemo(() => {
    if (!studentSearch) return instructors;
    const s = studentSearch.toLowerCase();
    return instructors.filter(u => u.fullName.toLowerCase().includes(s) || u.employeeNumber.toLowerCase().includes(s));
  }, [instructors, studentSearch]);

  const selectStudent = (u: typeof instructors[0]) => {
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
        fileName: `Instructor_Competence_Форма_${form.lastName || 'Document'}_${form.sessionDate}.pdf`,
        docNumber: 'MF.FLT3-03-01',
        headerTitle: 'INSTRUCTOR COMPETENCE — ФОРМА ОЦЕНКИ',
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
        fileName: `Instructor_Competence_Отчёт_${form.lastName || 'Document'}_${form.sessionDate}.pdf`,
        docNumber: 'MF.FLT3-03-01',
        headerTitle: 'INSTRUCTOR COMPETENCE — ОТЧЁТ',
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
      {/* toolbar */}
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
            <FileCheck2 className="w-4 h-4" /> Отчёт (Instructor Training)
          </TabsTrigger>
          <TabsTrigger value="hints" className="gap-1.5">
            <HelpCircle className="w-4 h-4" /> Подсказки
          </TabsTrigger>
        </TabsList>

        <TabsContent value="form" forceMount className="data-[state=inactive]:hidden">
          <div ref={printRef} className="bg-white text-black mx-auto" style={{ width: '794px', padding: '32px' }}>
            {/* Header — Airbus style */}
            <div data-pdf-section className="flex items-stretch border border-black mb-3" style={{ minHeight: '110px' }}>
              <div className="flex flex-col justify-center border-r border-black p-3" style={{ width: '260px' }}>
                <div className="border border-black px-3 py-2 inline-block self-start">
                  <div className="text-lg font-bold">Instructor Training</div>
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
                  <option>TRI</option>
                  <option>TRE</option>
                  <option>SFI</option>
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
                <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Instructor's details</div>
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

            {/* Instructor selector */}
            <div className="mb-3 print:hidden relative" data-pdf-hide="true">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  placeholder="Быстрый выбор инструктора..."
                  value={studentSearch}
                  onFocus={() => setShowStudentDropdown(true)}
                  onChange={e => { setStudentSearch(e.target.value); setShowStudentDropdown(true); }}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg outline-none"
                />
              </div>
              {showStudentDropdown && filteredInstructors.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredInstructors.slice(0, 10).map(u => (
                    <button key={u.id} type="button" onClick={() => selectStudent(u)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-gray-100 border-b border-gray-100">
                      <div className="font-semibold">{u.fullName}</div>
                      <div className="text-gray-500">{u.employeeNumber}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title */}
            <div data-pdf-section className="text-center mb-3">
              <h1 className="text-base font-bold uppercase">Instructor Competence</h1>
              <p className="text-xs text-gray-700">Дополнительные компетенции пилота-инструктора и поведенческие индикаторы</p>
            </div>

            <SectionGroup
              title="Дополнительные компетенции пилота-инструктора"
              sections={INSTRUCTOR_SECTIONS}
              checks={checks}
              onToggle={toggle}
            />

            <div data-page-break="true" />

            {/* Comments */}
            <div data-pdf-section className="mt-4">
              <div className="text-xs font-bold mb-1">Additional Comments / Дополнительные комментарии</div>
              <textarea
                value={comments}
                onChange={e => setComments(e.target.value)}
                rows={3}
                className="w-full border border-black px-2 py-1 text-xs outline-none bg-white"
              />
            </div>

            {/* Signatures */}
            <div data-pdf-section className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <div className="text-xs font-bold mb-1">Instructor Signature</div>
                <SignaturePad value={traineeSignature} onChange={setTraineeSignature} label="Instructor" />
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

/* ──────── Section Group ──────── */
const SectionGroup: React.FC<{
  title: string;
  sections: CompetenceSection[];
  checks: Record<string, boolean>;
  onToggle: (code: string) => void;
}> = ({ title, sections, checks, onToggle }) => (
  <div className="mt-4">
    <div data-pdf-section className="bg-[#00205B] text-white text-xs font-bold px-3 py-1.5 border border-black">
      {title}
    </div>
    {sections.map(sec => (
      <table key={sec.id} data-pdf-section className="w-full border-collapse border border-black border-t-0">
        <thead>
          <tr className="bg-gray-200">
            <th className="border border-black px-2 py-1 text-xs font-bold text-left" style={{ width: '32%' }}>
              Компетенция
            </th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-left">
              Наблюдаемое поведение
            </th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-center" style={{ width: '50px' }}>
              ✓
            </th>
          </tr>
        </thead>
        <tbody>
          {sec.items.map((item, idx) => (
            <tr key={item.code}>
              {idx === 0 && (
                <td
                  rowSpan={sec.items.length}
                  className="border border-black px-2 py-1 text-xs align-top font-semibold bg-gray-50"
                >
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
                  onChange={() => onToggle(item.code)}
                  className="w-4 h-4 cursor-pointer accent-[#00205B]"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ))}
  </div>
);

/* ──────── Report View ──────── */
const REPORT_ROWS: { id: string; label: string }[] = [
  { id: 'iec1', label: 'Management of the Learning Environment (IEC1)' },
  { id: 'iec2', label: 'Instruction (IEC2)' },
  { id: 'iec3', label: 'Interaction with the Trainees (IEC3)' },
  { id: 'iec4', label: 'Assessment and Evaluation (IEC4)' },
];

const ReportView: React.FC<{
  form: any;
  checks: Record<string, boolean>;
  comments: string;
}> = ({ form, checks, comments }) => {
  const sectionMap = useMemo(() => {
    const m: Record<string, CompetenceSection> = {};
    INSTRUCTOR_SECTIONS.forEach(s => { m[s.id] = s; });
    return m;
  }, []);

  const grades = useMemo(() => {
    return REPORT_ROWS.map(r => {
      const sec = sectionMap[r.id];
      const total = sec?.items.length ?? 0;
      const checked = sec?.items.filter(i => checks[i.code]).length ?? 0;
      const g = gradeBlock(checked, total);
      return { ...g, total, checked, id: r.id, label: r.label };
    });
  }, [sectionMap, checks]);

  const allCompetent = grades.every(g => g.competent);

  return (
    <div className="bg-white text-black mx-auto" style={{ width: '794px', padding: '24px' }}>
      {/* Header */}
      <div className="flex items-stretch border border-black mb-2" style={{ minHeight: '110px' }}>
        <div className="flex flex-col justify-center border-r border-black p-3" style={{ width: '260px' }}>
          <div className="border border-black px-3 py-2 inline-block self-start">
            <div className="text-lg font-bold">Instructor Training</div>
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
          <div className="px-3 py-1 border-b border-black bg-gray-100 text-xs font-bold text-center">Instructor's details</div>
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

      {/* Grading table */}
      <table className="w-full border-collapse border border-black">
        <thead>
          <tr>
            <th colSpan={8} className="border border-black bg-gray-100 text-xs font-bold py-1">Instructor Competency Grading</th>
          </tr>
          <tr className="bg-gray-50">
            <th className="border border-black px-2 py-1 text-xs text-left">Competencies</th>
            {[1, 2, 3, 4, 5].map(n => (
              <th key={n} className="border border-black px-2 py-1 text-xs text-center" style={{ width: '46px' }}>{n}</th>
            ))}
            <th className="border border-black px-2 py-1 text-xs text-center" style={{ width: '46px' }}>N/O</th>
            <th className="border border-black px-2 py-1 text-xs text-center" style={{ width: '120px' }}>
              {allCompetent ? 'Competent' : 'Not yet Competent'}
            </th>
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
                      row.grade === n ? 'bg-[#00205B] text-white font-bold' : 'bg-[#fde2e2]/40'
                    }`}
                  >
                    {row.grade === n ? '✓' : ''}
                  </td>
                ))}
                <td className={`border border-black px-2 py-1 text-center text-xs ${isNO ? 'bg-[#00205B] text-white font-bold' : ''}`}>
                  {isNO ? '✓' : ''}
                </td>
                <td className="border border-black px-2 py-1 text-xs text-center">
                  {isNO ? '—' : row.competent ? 'Competent' : 'Not yet'}
                  <div className="text-[10px] text-gray-500">{row.checked}/{row.total}</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Free text */}
      <div className="border border-black border-t-0">
        <div className="px-2 py-1 text-xs font-bold border-b border-black bg-gray-50">Free text</div>
        <div className="px-2 py-2 text-xs min-h-[80px] whitespace-pre-wrap">{comments || '—'}</div>
      </div>

      {/* Confirmations */}
      <div className="mt-3 space-y-1 text-xs">
        <div className="flex items-start gap-2">
          <input type="checkbox" readOnly className="mt-0.5" />
          <span className="italic text-gray-700">
            I confirm that all the required instructional activities for this session are either completed or listed in the free text box.
          </span>
        </div>
        <div className="flex items-start gap-2">
          <input type="checkbox" readOnly className="mt-0.5" />
          <span className="italic text-gray-700">
            I confirm that the reporting has been presented to the instructor and validated in his/her presence.
          </span>
        </div>
        <div className="text-gray-600 italic mt-2">
          Note: Any missing/unsatisfied competence will be notified to the next assessor.
        </div>
      </div>

    </div>
  );
};

/* ──────── Hints View — reference grading tables for instructor ──────── */
const SKILL_GRADING: { code: string; name: string; ex: string; as: string; s: string; bs: string; uns: string }[] = [
  {
    code: 'Pilot Competence', name: 'Базовые компетенции пилота',
    ex: 'Демонстрирует образцовые профессиональные навыки пилота. Полностью контролирует ситуацию, предотвращает ошибки и обеспечивает безопасное выполнение подготовки.',
    as: 'Демонстрирует высокий уровень профессиональных навыков пилота. Уверенно управляет ситуацией и своевременно реагирует на изменения.',
    s: 'Демонстрирует требуемый уровень профессиональных навыков пилота. Обеспечивает безопасное выполнение подготовки.',
    bs: 'Наблюдаются недостатки в выполнении пилотских задач. Требуется корректировка действий.',
    uns: 'Потеря контроля над ситуацией, нарушение процедур или создание опасной ситуации.',
  },
  {
    code: 'IEC1', name: 'Организация учебного процесса (Management of the Learning Environment)',
    ex: 'Обеспечивает полностью безопасную и контролируемую среду подготовки. Предупреждает развитие угроз и ошибок.',
    as: 'Эффективно управляет условиями подготовки. Своевременно вмешивается при необходимости.',
    s: 'Обеспечивает безопасные условия подготовки. Контролирует развитие ситуации.',
    bs: 'Контроль подготовки нестабилен. Вмешательство запаздывает.',
    uns: 'Потеря контроля над подготовкой или развитие опасной ситуации.',
  },
  {
    code: 'IEC2', name: 'Инструктирование (Instruction)',
    ex: 'Проводит обучение на высоком уровне. Обеспечивает достижение целей подготовки и предотвращает ошибки обучаемых.',
    as: 'Эффективно применяет методы обучения. Обеспечивает достижение целей подготовки.',
    s: 'Проводит обучение в соответствии с программой подготовки.',
    bs: 'Обучение недостаточно эффективно. Требуется корректировка.',
    uns: 'Не обеспечивает достижение целей подготовки или допускает опасные ошибки обучаемого.',
  },
  {
    code: 'IEC3', name: 'Взаимодействие с обучаемыми (Interaction with the Trainees)',
    ex: 'Создаёт безопасную и поддерживающую учебную атмосферу. Демонстрирует высокий уровень профессионального взаимодействия.',
    as: 'Поддерживает эффективное взаимодействие и мотивацию обучаемых.',
    s: 'Взаимодействует с обучаемыми на требуемом уровне.',
    bs: 'Взаимодействие недостаточно эффективно. Требуется улучшение.',
    uns: 'Поведение нарушает безопасную учебную атмосферу.',
  },
  {
    code: 'IEC4', name: 'Оценивание и проверка (Assessment and Evaluation)',
    ex: 'Обеспечивает объективную и последовательную оценку. Предупреждает ошибки и риски.',
    as: 'Применяет стандарты оценки. Принимает обоснованные решения.',
    s: 'Проводит оценку в соответствии с требованиями программы.',
    bs: 'Оценка проводится с недостатками. Требуется корректировка.',
    uns: 'Ошибочная оценка приводит к угрозе безопасности.',
  },
];

const DECISION_FLOW: { manifestation: string; impact: string; action: string; decision: string; tone: string }[] = [
  {
    manifestation: 'Компетенции проявляются на образцовом уровне. Инструктор демонстрирует высокий уровень профессионализма, эффективно управляет подготовкой, предотвращает ошибки и поддерживает безопасную учебную среду.',
    impact: 'Подготовка проводится безопасно. Процедуры полностью соблюдаются. Риски предотвращаются. Эффективность подготовки высокая.',
    action: 'Поведение может служить эталоном для других инструкторов. Дополнительные действия не требуются.',
    decision: 'ДА → EX',
    tone: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  },
  {
    manifestation: 'Компетенции проявляются стабильно и выше стандартных требований. Инструктор уверенно управляет подготовкой и своевременно вмешивается при необходимости.',
    impact: 'Подготовка проводится безопасно. Процедуры соблюдаются. Небольшие отклонения корректируются самостоятельно.',
    action: 'Существенных замечаний нет. Рекомендуется поддерживать текущий уровень подготовки.',
    decision: 'ДА → AS',
    tone: 'bg-sky-50 border-sky-300 text-sky-900',
  },
  {
    manifestation: 'Компетенции проявляются на стандартном уровне. Основные требования выполняются. Инструктор обеспечивает безопасное проведение подготовки.',
    impact: 'Безопасность проведения подготовки обеспечена. Процедуры соблюдаются. Возможны отдельные незначительные недостатки.',
    action: 'Даны рекомендации для повышения эффективности подготовки.',
    decision: 'ДА → S',
    tone: 'bg-slate-50 border-slate-300 text-slate-900',
  },
  {
    manifestation: 'Наблюдаются повторяющиеся или значительные недостатки в управлении подготовкой или обучении. Требуется вмешательство проверяющего.',
    impact: 'Безопасность проведения подготовки поддерживается на минимально приемлемом уровне. Процедуры выполняются с отклонениями.',
    action: 'Требуется дополнительная подготовка, коучинг или стандартизация.',
    decision: 'ДА → BS',
    tone: 'bg-amber-50 border-amber-300 text-amber-900',
  },
  {
    manifestation: 'Проявляется критическое отсутствие необходимых компетенций. Инструктор теряет контроль над подготовкой или допускает нарушение процедур.',
    impact: 'Безопасность проведения подготовки нарушена или существует высокий риск возникновения опасной ситуации.',
    action: 'Инструктор не продемонстрировал минимально необходимые навыки для безопасного проведения подготовки. Требуется немедленное вмешательство.',
    decision: 'ДА → UNS',
    tone: 'bg-red-50 border-red-300 text-red-900',
  },
];

const LEVEL_HEADERS: { key: 'ex' | 'as' | 's' | 'bs' | 'uns'; label: string; sub: string; tone: string }[] = [
  { key: 'ex', label: 'EX', sub: 'Exemplary', tone: 'bg-emerald-100 text-emerald-900' },
  { key: 'as', label: 'AS', sub: 'Above Standard', tone: 'bg-sky-100 text-sky-900' },
  { key: 's', label: 'S', sub: 'Standard', tone: 'bg-slate-100 text-slate-900' },
  { key: 'bs', label: 'BS', sub: 'Below Standard', tone: 'bg-amber-100 text-amber-900' },
  { key: 'uns', label: 'UNS', sub: 'Unsafe', tone: 'bg-red-100 text-red-900' },
];

const HintsView: React.FC = () => (
  <div className="max-w-[1100px] mx-auto space-y-8">
    {/* Table 1 */}
    <section className="bg-card border border-border rounded-2xl overflow-hidden card-shadow">
      <div className="px-5 py-4 border-b border-border bg-muted/30">
        <h2 className="text-base font-bold text-foreground text-center">
          Оценка технических и нетехнических навыков пилота-инструктора
        </h2>
        <p className="text-xs text-muted-foreground text-center mt-1">
          (оценка поведенческих индикаторов)
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground bg-muted/40 w-[200px]">
                Компетенция
              </th>
              {LEVEL_HEADERS.map(h => (
                <th key={h.key} className={`border border-border px-3 py-2 text-center font-bold ${h.tone}`}>
                  <div className="text-sm">{h.label}</div>
                  <div className="text-[10px] font-normal opacity-80">{h.sub}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SKILL_GRADING.map(row => (
              <tr key={row.code} className="align-top">
                <td className="border border-border px-3 py-2 font-semibold text-foreground bg-muted/20">
                  <div className="text-sm">{row.code}</div>
                  <div className="text-[11px] text-muted-foreground font-normal mt-0.5">{row.name}</div>
                </td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.ex}</td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.as}</td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.s}</td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.bs}</td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.uns}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    {/* Table 2 */}
    <section className="bg-card border border-border rounded-2xl overflow-hidden card-shadow">
      <div className="px-5 py-4 border-b border-border bg-muted/30">
        <h2 className="text-base font-bold text-foreground text-center">
          Оценка компетенций пилота-инструктора (наблюдаемое поведение)
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-muted/40">
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground w-[28%]">
                Проявление компетенций инструктора/экзаменатора (Что наблюдалось?)
              </th>
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground w-[26%]">
                Влияние на безопасность проведения подготовки и соблюдение процедур (Каков результат?)
              </th>
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground w-[26%]">
                Действия и вывод проверяющего (Что требуется?)
              </th>
              <th className="border border-border px-3 py-2 text-center font-bold text-foreground w-[120px]">
                Решение
              </th>
            </tr>
          </thead>
          <tbody>
            {DECISION_FLOW.map((row, i) => (
              <tr key={i} className="align-top">
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.manifestation}</td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.impact}</td>
                <td className="border border-border px-3 py-2 text-foreground/90 leading-snug">{row.action}</td>
                <td className={`border border-border px-3 py-2 text-center font-bold ${row.tone}`}>
                  <div className="whitespace-pre-line">{row.decision}</div>
                  {i < DECISION_FLOW.length - 1 && (
                    <div className="text-[10px] font-normal opacity-70 mt-1">НЕТ ↓</div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </div>
);

export default InstructorCompetenceForm;
