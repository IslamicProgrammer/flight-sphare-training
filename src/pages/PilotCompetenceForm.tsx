import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import SignaturePad from '@/components/SignaturePad';
import { ArrowLeft, Download, Save, Search, FileCheck2, ClipboardList, HelpCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { exportElementToPdf, exportLongFormToPdf } from '@/lib/pdfExport';

/* ───── Grading logic ─────
 * Per block with N indicators:
 *  - checked < 3   → Not yet Competent (no numeric grade, shown as N/O or 1/2)
 *  - checked >= 3  → grade in [3..5] proportional to N:
 *      threshold4 = 3 + ceil((N-3)/3)
 *      threshold5 = 3 + ceil(2*(N-3)/3)
 *      grade = checked >= threshold5 ? 5 : checked >= threshold4 ? 4 : 3
 */
export function gradeBlock(checked: number, total: number): { grade: number | null; competent: boolean; label: string } {
  if (total === 0) return { grade: null, competent: false, label: 'N/O' };
  if (checked === 0) return { grade: null, competent: false, label: 'N/O' };
  if (checked < 3) {
    // 1-2 отмеченных — ниже стандарта
    return { grade: checked, competent: false, label: String(checked) };
  }
  if (total <= 3) return { grade: 3, competent: true, label: '3' };
  const range = total - 3;
  const t4 = 3 + Math.ceil(range / 3);
  const t5 = 3 + Math.ceil((2 * range) / 3);
  const g = checked >= t5 ? 5 : checked >= t4 ? 4 : 3;
  return { grade: g, competent: true, label: String(g) };
}

/* ───── Competence sections ───── */
type CompetenceSection = {
  id: string;
  title: string;
  items: { code: string; text: string }[];
};

export const NON_TECHNICAL: CompetenceSection[] = [
  {
    id: 'com',
    title: '1. Коммуникация (Communication, COM)',
    items: [
      { code: 'OB1.1', text: 'Определяет, как, когда, кому и в каком объёме передавать информацию' },
      { code: 'OB1.2', text: 'Убеждается в том, что получатель готов и способен принимать информацию, правильно её понимает' },
      { code: 'OB1.3', text: 'Передаёт информацию, не спеша, чётко, по существу' },
      { code: 'OB1.4', text: 'Использует жесты, зрительный контакт и регулирует тон и громкость голоса в соответствии с ситуацией, правильно интерпретирует невербальную коммуникацию в экипаже' },
      { code: 'OB1.5', text: 'Слушает активно, демонстрирует понимание' },
      { code: 'OB1.6', text: 'Правильно понимает документы и сообщения ВС' },
    ],
  },
  {
    id: 'ltw',
    title: '2. Лидерство и работа в команде (Leadership and Teamwork, LTW)',
    items: [
      { code: 'OB2.1', text: 'Принимает и соглашается с ролями в экипаже' },
      { code: 'OB2.2', text: 'Доступен, мотивирует к сотрудничеству' },
      { code: 'OB2.3', text: 'Проявляет инициативу, берёт на себя ответственность, когда это необходимо' },
      { code: 'OB2.4', text: 'Предвидит потребности других. Предлагает помощь' },
      { code: 'OB2.5', text: 'Открыт и честен в своих намерениях' },
      { code: 'OB2.6', text: 'Хвалит, благодарит за помощь. Конструктивно критикует. Признаёт ошибки' },
      { code: 'OB2.7', text: 'Уверенно говорит и делает то, что важно для безопасности полёта' },
      { code: 'OB2.8', text: 'Вовлекает других в работу, с учётом их возможностей и опыта' },
      { code: 'OB2.9', text: 'Учитывает чужое мнение. Ищет конструктивное решение' },
    ],
  },
  {
    id: 'sa',
    title: '3. Ситуационная осведомлённость и управление вниманием (Situational Awareness, SA)',
    items: [
      { code: 'OB3.1', text: 'Осведомлён о состоянии воздушного судна и его систем' },
      { code: 'OB3.2', text: 'Осведомлён о том, где находится воздушное судно и окружающей среде' },
      { code: 'OB3.3', text: 'Осведомлён о состоянии людей, участвующих в выполнении полёта, включая пассажиров' },
      { code: 'OB3.4', text: 'Разрабатывает сценарии и планы «что, если» на случай непредвиденных обстоятельств' },
      { code: 'OB3.5', text: 'Выявляет угрозы и реагирует на них' },
    ],
  },
  {
    id: 'psd',
    title: '4. Принятие решений и решение проблем (Problem Solving and Decision Making, PSD)',
    items: [
      { code: 'OB4.1', text: 'Выявляет и проверяет, почему что-то пошло не так, и не делает поспешных выводов и предположений' },
      { code: 'OB4.2', text: 'Настойчиво прорабатывает проблему, не снижая безопасности' },
      { code: 'OB4.3', text: 'Использует системный процесс принятия решений' },
      { code: 'OB4.4', text: 'Рассматривает как можно больше возможных вариантов' },
      { code: 'OB4.5', text: 'Принимает решения, по мере необходимости пересматривает и изменяет их' },
      { code: 'OB4.6', text: 'Оценивает риски и не принимает ненужных рисков' },
      { code: 'OB4.7', text: 'Учитывает необходимые и желательные критерии (условия) при принятии решения' },
      { code: 'OB4.8', text: 'Импровизирует надлежащим образом, когда сталкивается с непредвиденными обстоятельствами, чтобы достичь наиболее безопасного результата' },
    ],
  },
  {
    id: 'wlm',
    title: '5. Управление рабочей нагрузкой (Workload Management, WLM)',
    items: [
      { code: 'OB5.1', text: 'Сохраняет спокойствие, не импульсивен' },
      { code: 'OB5.2', text: 'Планирует задачи, расставляет приоритеты' },
      { code: 'OB5.3', text: 'Следит за временем при выполнении задач' },
      { code: 'OB5.4', text: 'Контролирует и осознанно проверяет действия' },
      { code: 'OB5.5', text: 'Эффективно управляет прерываниями, отвлекающими факторами' },
      { code: 'OB5.6', text: 'Предлагает и принимает помощь. Перераспределяет выполняемые задачи, когда необходимо. Своевременно обращается за помощью' },
      { code: 'OB5.7', text: 'Восстанавливает работоспособность при чрезмерной нагрузке' },
    ],
  },
];

export const TECHNICAL: CompetenceSection[] = [
  {
    id: 'fpa',
    title: 'Управление траекторией полёта — Автоматика (Aeroplane flight path management – automation, FPA)',
    items: [
      { code: 'OB6.1', text: 'Управляет самолётом с помощью автоматики с точностью и плавностью в зависимости от ситуации' },
      { code: 'OB6.2', text: 'Обнаруживает отклонения от заданной траектории самолёта и принимает соответствующие меры' },
      { code: 'OB6.3', text: 'Удерживает воздушное судно в пределах нормальных параметров полёта' },
      { code: 'OB6.4', text: 'Управляет траекторией полёта, достигая оптимальных эксплуатационных характеристик' },
      { code: 'OB6.5', text: 'Поддерживает желаемую траекторию полёта во время полёта с помощью автоматизации, управляя другими задачами и отвлекающими факторами' },
      { code: 'OB6.6', text: 'Выбирает оптимальный уровень и режим автоматизации с учётом фазы полёта и загруженности' },
      { code: 'OB6.7', text: 'Эффективно контролирует (мониторит) работу автоматических режимов, в том числе автоматические переходы из одного режима в другой' },
    ],
  },
  {
    id: 'fpm',
    title: 'Управление траекторией полёта — Ручное управление (Aeroplane flight path management – manual control, FPM)',
    items: [
      { code: 'OB7.1', text: 'Управляет самолётом вручную с точностью и плавностью в зависимости от ситуации' },
      { code: 'OB7.2', text: 'Обнаруживает отклонения от заданной траектории самолёта и принимает соответствующие меры' },
      { code: 'OB7.3', text: 'Удерживает воздушное судно в пределах нормальных параметров полёта (в пределах нормального эксплуатационного диапазона)' },
      { code: 'OB7.4', text: 'Безопасно управляет самолётом, используя только соотношение между тангажем и креном самолёта, скоростью и тягой' },
      { code: 'OB7.5', text: 'Управляет траекторией полёта, достигая оптимальных эксплуатационных характеристик' },
      { code: 'OB7.6', text: 'Поддерживает желаемую траекторию полёта во время ручного полёта, управляя другими задачами и отвлекающими факторами' },
      { code: 'OB7.7', text: 'Выбирает оптимальный уровень и режим систем директорного управления с учётом фазы полёта и загруженности' },
      { code: 'OB7.8', text: 'Эффективно контролирует (мониторит) работу систем директорного управления, а также включение и автоматические переходы из одного режима в другой' },
    ],
  },
  {
    id: 'pro',
    title: 'Применение процедур (Application of procedures, PRO)',
    items: [
      { code: 'OB8.1', text: 'Следует установленным процедурам и правилам, если только более высокая степень безопасности не диктует другое' },
      { code: 'OB8.2', text: 'Определяет и выполняет предписанные процедуры и правила, которые требует ситуация' },
      { code: 'OB8.3', text: 'Правильно использует системы самолёта, органы управления и приборы' },
      { code: 'OB8.4', text: 'Безопасно управляет воздушным судном для достижения оптимального результата эксплуатации, включая топливо, окружающую среду, комфорт пассажиров и пунктуальность' },
      { code: 'OB8.5', text: 'Находит источник процедур и инструкции по эксплуатации' },
    ],
  },
  {
    id: 'kno',
    title: 'Знания (Application of Knowledge, KNO)',
    items: [
      { code: 'OB9.1', text: 'Демонстрирует практические и применимые знания ограничений воздушного судна, систем и их взаимодействия' },
      { code: 'OB9.2', text: 'Демонстрирует требуемые знания опубликованных эксплуатационных инструкций' },
      { code: 'OB9.3', text: 'Демонстрирует знания условий эксплуатации, организации воздушного движения и эксплуатационной инфраструктуры (включая маршруты ОВД, метеоусловия и аэродромы)' },
      { code: 'OB9.4', text: 'Демонстрирует знание и требования нормативной документации' },
      { code: 'OB9.5', text: 'Знает источники получения необходимой информации' },
      { code: 'OB9.6', text: 'Проявляет заинтересованность в получении и обновлении знаний' },
      { code: 'OB9.7', text: 'Эффективно применяет знания на практике' },
    ],
  },
];

const ALL_SECTIONS = [...NON_TECHNICAL, ...TECHNICAL];

const PilotCompetenceForm: React.FC = () => {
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
    ALL_SECTIONS.forEach(s => s.items.forEach(i => { init[i.code] = false; }));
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
        fileName: `Pilot_Competence_Форма_${form.lastName || 'Document'}_${form.sessionDate}.pdf`,
        docNumber: 'MF.FLT3-03-01',
        headerTitle: 'PILOT COMPETENCE — ФОРМА ОЦЕНКИ',
        footerDate: undefined,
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
        fileName: `Pilot_Competence_Отчёт_${form.lastName || 'Document'}_${form.sessionDate}.pdf`,
        docNumber: 'MF.FLT3-03-01',
        headerTitle: 'PILOT COMPETENCE — ОТЧЁТ',
        footerDate: undefined,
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
          <Button variant="outline" size="sm" onClick={downloadReport} disabled={generating}>
            <FileText className="w-4 h-4 mr-1.5" /> {generating ? '...' : 'Скачать PDF'}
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
            <FileCheck2 className="w-4 h-4" /> Отчёт (Pilot Training)
          </TabsTrigger>
          <TabsTrigger value="hints" className="gap-1.5">
            <HelpCircle className="w-4 h-4" /> Подсказки
          </TabsTrigger>
        </TabsList>

        <TabsContent value="form" forceMount className="data-[state=inactive]:hidden">
      {/* Document */}
      <div ref={printRef} className="bg-white text-black mx-auto" style={{ width: '794px', padding: '32px' }}>
        {/* Header — Airbus style */}
        <div data-pdf-section className="flex items-stretch border border-black mb-3" style={{ minHeight: '110px' }}>
          {/* Left: Doc code + Pilot Training */}
          <div className="flex flex-col justify-center border-r border-black p-3" style={{ width: '260px' }}>
            <div className="border border-black px-3 py-2 inline-block self-start">
              <div className="text-lg font-bold">Pilot Training</div>
            </div>
          </div>

          {/* Middle: Remedial / Session type / Session date */}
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

          {/* Right: Trainee details */}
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

        {/* Student selector (print:hidden) */}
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

        {/* Title */}
        <div data-pdf-section className="text-center mb-3">
          <h1 className="text-base font-bold uppercase">Pilot Competence</h1>
          <p className="text-xs text-gray-700">Базовые компетенции пилота и поведенческие индикаторы</p>
        </div>

        {/* Non-technical block */}
        <SectionGroup
          title="Базовые нетехнические компетенции пилота и поведенческие индикаторы"
          sections={NON_TECHNICAL}
          checks={checks}
          onToggle={toggle}
        />

        <div data-page-break="true" />

        {/* Technical block */}
        <SectionGroup
          title="Базовые технические компетенции пилота и поведенческие индикаторы"
          sections={TECHNICAL}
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
    {sections.map((sec, sectionIndex) => (
      <table key={sec.id} data-pdf-section className={`w-full border-collapse border border-black ${sectionIndex === 0 ? 'border-t-0' : 'border-t-0'}`}>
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

/* ──────── Report View (Airbus Pilot Training scoring) ──────── */
const REPORT_ROWS: { id: string; label: string }[] = [
  { id: 'pro', label: 'Application of procedures' },
  { id: 'com', label: 'Communication' },
  { id: 'fpa', label: 'Flight path management - Automation' },
  { id: 'fpm', label: 'Flight path management - Manual' },
  { id: 'kno', label: 'Knowledge' },
  { id: 'ltw', label: 'Leadership and teamwork' },
  { id: 'psd', label: 'Problem solving and decision making' },
  { id: 'sa',  label: 'Situation awareness' },
  { id: 'wlm', label: 'Workload management' },
];

const ReportView: React.FC<{
  form: any;
  checks: Record<string, boolean>;
  comments: string;
}> = ({ form, checks, comments }) => {
  const sectionMap = useMemo(() => {
    const m: Record<string, CompetenceSection> = {};
    ALL_SECTIONS.forEach(s => { m[s.id] = s; });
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
            <div className="text-lg font-bold">Pilot Training</div>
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

      {/* Grading table */}
      <table className="w-full border-collapse border border-black">
        <thead>
          <tr>
            <th colSpan={8} className="border border-black bg-gray-100 text-xs font-bold py-1">Competency Grading</th>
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

/* ──────── Hints View — reference grading tables ──────── */
const SKILL_GRADING: { code: string; name: string; ex: string; as: string; s: string; bs: string; uns: string }[] = [
  {
    code: 'COM', name: 'Коммуникация (Communication)',
    ex: 'Передаёт информацию чётко, своевременно и уверенно. Предупреждает недопонимание, активно подтверждает понимание и обеспечивает эффективное взаимодействие экипажа.',
    as: 'Эффективно обменивается информацией. Своевременно уточняет и подтверждает понимание.',
    s: 'Передаёт и принимает информацию в соответствии с требованиями процедур.',
    bs: 'Коммуникация недостаточно чёткая или несвоевременная. Требуются повторения или уточнения.',
    uns: 'Отсутствие эффективной коммуникации приводит к потере ситуационной осведомлённости или угрозе безопасности.',
  },
  {
    code: 'LTW', name: 'Лидерство и работа в команде (Leadership and Teamwork)',
    ex: 'Демонстрирует уверенное лидерство, поддерживает эффективную командную работу, вовлекает членов экипажа и предотвращает ошибки.',
    as: 'Эффективно взаимодействует с экипажем и поддерживает сотрудничество.',
    s: 'Работает в команде в соответствии с установленными ролями.',
    bs: 'Недостаточно эффективно взаимодействует с экипажем. Требуется улучшение координации.',
    uns: 'Поведение нарушает взаимодействие экипажа или создаёт угрозу безопасности.',
  },
  {
    code: 'SA', name: 'Ситуационная осведомлённость (Situational Awareness)',
    ex: 'Постоянно контролирует состояние ВС, окружающую среду и развитие ситуации. Предвидит угрозы и предотвращает ошибки.',
    as: 'Поддерживает хорошую ситуационную осведомлённость и своевременно реагирует на изменения.',
    s: 'Осведомлён о состоянии ВС и окружающей среде на требуемом уровне.',
    bs: 'Осведомлённость неполная или нестабильная. Реакция на изменения запаздывает.',
    uns: 'Потеря ситуационной осведомлённости приводит к опасной ситуации.',
  },
  {
    code: 'PSD', name: 'Принятие решений и решение проблем (Problem Solving and Decision Making)',
    ex: 'Принимает своевременные и обоснованные решения, оценивает риски и предотвращает развитие угроз.',
    as: 'Принимает решения на основе анализа ситуации и доступной информации.',
    s: 'Принимает решения в соответствии с установленными процедурами.',
    bs: 'Решения принимаются с задержкой или без достаточного анализа.',
    uns: 'Ошибочное решение создаёт угрозу безопасности.',
  },
  {
    code: 'WLM', name: 'Управление рабочей нагрузкой (Workload Management)',
    ex: 'Эффективно управляет задачами и приоритетами, сохраняет контроль над ситуацией даже при высокой нагрузке.',
    as: 'Хорошо управляет рабочей нагрузкой и своевременно перераспределяет задачи.',
    s: 'Управляет рабочей нагрузкой на требуемом уровне.',
    bs: 'Управление нагрузкой недостаточно эффективно. Возможны задержки или ошибки.',
    uns: 'Потеря контроля над задачами приводит к опасной ситуации.',
  },
  {
    code: 'FPA', name: 'Управление траекторией полёта — автоматика (Flight Path Management – Automation)',
    ex: 'Уверенно управляет автоматическими системами, своевременно обнаруживает отклонения и поддерживает оптимальные параметры полёта.',
    as: 'Эффективно использует автоматизацию и контролирует режимы полёта.',
    s: 'Управляет автоматикой в соответствии с процедурами.',
    bs: 'Использование автоматизации нестабильно. Требуется вмешательство.',
    uns: 'Неправильное использование автоматизации приводит к потере контроля над траекторией полёта.',
  },
  {
    code: 'FPM', name: 'Управление траекторией полёта — ручное управление (Flight Path Management – Manual Control)',
    ex: 'Управляет самолётом вручную точно и уверенно, поддерживает стабильные параметры полёта и предотвращает отклонения.',
    as: 'Управляет самолётом вручную эффективно и своевременно корректирует отклонения.',
    s: 'Управляет самолётом вручную в пределах установленных параметров.',
    bs: 'Управление самолётом нестабильно. Требуется корректировка действий.',
    uns: 'Потеря контроля над воздушным судном или выход за пределы безопасных параметров.',
  },
  {
    code: 'PRO', name: 'Применение процедур (Application of Procedures)',
    ex: 'Последовательно применяет процедуры, демонстрирует глубокое понимание правил и предотвращает ошибки.',
    as: 'Правильно применяет процедуры и своевременно реагирует на изменения ситуации.',
    s: 'Следует установленным процедурам.',
    bs: 'Нарушает процедуры или применяет их непоследовательно.',
    uns: 'Игнорирование процедур приводит к опасной ситуации.',
  },
  {
    code: 'KNO', name: 'Знания (Application of Knowledge)',
    ex: 'Демонстрирует глубокие знания систем, ограничений и нормативных требований. Уверенно применяет знания на практике.',
    as: 'Обладает хорошими знаниями и эффективно использует их в работе.',
    s: 'Демонстрирует требуемый уровень знаний.',
    bs: 'Недостаточный уровень знаний влияет на выполнение задач.',
    uns: 'Отсутствие необходимых знаний приводит к угрозе безопасности.',
  },
];

const DECISION_FLOW: { manifestation: string; impact: string; action: string; decision: string; tone: string }[] = [
  {
    manifestation: 'Компетенции проявляются на образцовом уровне. Пилот демонстрирует высокий уровень профессионализма, уверенно управляет воздушным судном, предвидит угрозы и предотвращает ошибки. Обеспечивает безопасное и эффективное выполнение полёта.',
    impact: 'Полёт выполняется безопасно. Процедуры полностью соблюдаются. Угрозы и ошибки своевременно выявляются и эффективно управляются. Эффективность выполнения полёта высокая.',
    action: 'Поведение может служить эталоном для других пилотов. Дополнительные действия не требуются.',
    decision: 'ДА → EX',
    tone: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  },
  {
    manifestation: 'Компетенции проявляются стабильно и выше стандартных требований. Пилот уверенно управляет ситуацией, своевременно реагирует на изменения и эффективно взаимодействует с экипажем.',
    impact: 'Полёт выполняется безопасно. Процедуры соблюдаются. Возможны незначительные отклонения, которые корректируются самостоятельно.',
    action: 'Существенных замечаний нет. Рекомендуется поддерживать текущий уровень подготовки.',
    decision: 'ДА → AS',
    tone: 'bg-sky-50 border-sky-300 text-sky-900',
  },
  {
    manifestation: 'Компетенции проявляются на стандартном уровне. Основные требования выполняются. Пилот обеспечивает безопасное выполнение полёта и соблюдение процедур.',
    impact: 'Безопасность полёта обеспечена. Процедуры соблюдаются. Возможны отдельные незначительные недостатки, не влияющие на безопасность.',
    action: 'Даны рекомендации для повышения эффективности выполнения полёта.',
    decision: 'ДА → S',
    tone: 'bg-slate-50 border-slate-300 text-slate-900',
  },
  {
    manifestation: 'Наблюдаются повторяющиеся или значительные недостатки в выполнении пилотских задач или применении процедур. Требуется вмешательство проверяющего.',
    impact: 'Безопасность полёта поддерживается на минимально приемлемом уровне. Процедуры выполняются с отклонениями.',
    action: 'Требуется дополнительная подготовка, коучинг или стандартизация.',
    decision: 'ДА → BS',
    tone: 'bg-amber-50 border-amber-300 text-amber-900',
  },
  {
    manifestation: 'Проявляется критическое отсутствие необходимых компетенций. Пилот теряет контроль над ситуацией, допускает нарушение процедур или создаёт опасную ситуацию.',
    impact: 'Безопасность полёта нарушена или существует высокий риск возникновения опасной ситуации.',
    action: 'Пилот не продемонстрировал минимально необходимые навыки для безопасного выполнения полёта. Требуется немедленное вмешательство.',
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

export const HintsView: React.FC = () => (
  <div className="max-w-[1100px] mx-auto space-y-8">
    {/* Table 1 */}
    <section className="bg-card border border-border rounded-2xl overflow-hidden card-shadow">
      <div className="px-5 py-4 border-b border-border bg-muted/30">
        <h2 className="text-base font-bold text-foreground text-center">
          Оценка технических и нетехнических навыков пилота
        </h2>
        <p className="text-xs text-muted-foreground text-center mt-1">
          (оценка поведенческих индикаторов)
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground bg-muted/40 w-[180px]">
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
          Оценка компетенций пилота (наблюдаемое поведение)
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-muted/40">
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground w-[28%]">
                Проявление компетенций пилота (Что наблюдалось?)
              </th>
              <th className="border border-border px-3 py-2 text-left font-bold text-foreground w-[26%]">
                Влияние на безопасность выполнения полёта и соблюдение процедур (Каков результат?)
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

export default PilotCompetenceForm;
