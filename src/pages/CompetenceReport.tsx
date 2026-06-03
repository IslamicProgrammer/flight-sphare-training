import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import CompanyHeader from '@/components/CompanyHeader';

type RowDef = { id: string; label: string };

const PILOT_ROWS: RowDef[] = [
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

const INSTRUCTOR_ROWS: RowDef[] = [
  { id: 'iec1', label: 'Management of the Learning Environment (IEC1)' },
  { id: 'iec2', label: 'Instruction (IEC2)' },
  { id: 'iec3', label: 'Interaction with the Trainees (IEC3)' },
  { id: 'iec4', label: 'Assessment and Evaluation (IEC4)' },
];

const CONFIG = {
  pilot: {
    title: 'Отчёт по форме Pilot Competence',
    subtitle: 'Сводный отчёт по базовым компетенциям пилота',
    rows: PILOT_ROWS,
  },
  instructor: {
    title: 'Отчёт по форме Instructor Competence',
    subtitle: 'Сводный отчёт по дополнительным компетенциям пилота-инструктора',
    rows: INSTRUCTOR_ROWS,
  },
} as const;

type FormKind = keyof typeof CONFIG;

type AssessmentRecord = {
  id: string;
  date: string;
  result: 'PASS' | 'FAIL';
  grades: Record<string, { grade: string }>;
};

const GRADE_OPTIONS = ['EX', 'AS', 'S', 'BS', 'UNS'];

function generateMockAssessments(userId: string, rows: RowDef[]): AssessmentRecord[] {
  const hash = userId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const make = (seed: number) => {
    const g: Record<string, { grade: string }> = {};
    rows.forEach((r, i) => {
      const idx = (hash + seed + i) % GRADE_OPTIONS.length;
      g[r.id] = { grade: GRADE_OPTIONS[idx] };
    });
    return g;
  };
  return [
    { id: `${userId}-2025-1`, date: '2025-03-15', result: hash % 4 === 0 ? 'FAIL' : 'PASS', grades: make(1) },
    { id: `${userId}-2025-2`, date: '2025-09-20', result: 'PASS', grades: make(2) },
    { id: `${userId}-2024-1`, date: '2024-04-10', result: 'PASS', grades: make(3) },
    { id: `${userId}-2024-2`, date: '2024-10-05', result: hash % 5 === 0 ? 'FAIL' : 'PASS', grades: make(4) },
  ];
}

const CompetenceReport: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const kind = (params.get('type') as FormKind) || 'pilot';
  const cfg = CONFIG[kind] || CONFIG.pilot;

  const cadets = useMemo(() => users.filter(u => u.role === 'cadet'), []);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [yearFrom, setYearFrom] = useState('2024');
  const [yearTo, setYearTo] = useState('2025');
  const [search, setSearch] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

  const selectedUser = cadets.find(u => u.id === selectedUserId);
  const history = useMemo(
    () => selectedUserId ? generateMockAssessments(selectedUserId, cfg.rows) : [],
    [selectedUserId, cfg.rows]
  );

  const filtered = useMemo(() => history.filter(e => {
    const y = parseInt(e.date.split('-')[0]);
    return y >= parseInt(yearFrom) && y <= parseInt(yearTo);
  }), [history, yearFrom, yearTo]);

  const filteredCadets = useMemo(() => {
    if (!search) return cadets;
    const s = search.toLowerCase();
    return cadets.filter(u => u.fullName.toLowerCase().includes(s) || u.employeeNumber.toLowerCase().includes(s));
  }, [cadets, search]);

  const generatePDF = useCallback(async () => {
    if (!printRef.current) return;
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const imgH = (canvas.height * pdfW) / canvas.width;
      let yOffset = 0, page = 0;
      while (yOffset < imgH) {
        if (page > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, -yOffset, pdfW, imgH);
        yOffset += pdfH;
        page++;
      }
      const fileName = `${cfg.title}-${selectedUser?.fullName || 'report'}.pdf`;
      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      try { window.open(url, '_blank', 'noopener'); } catch {}
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success('PDF сохранён');
    } catch (err: any) {
      console.error('PDF error:', err);
      toast.error(`Ошибка генерации PDF: ${err?.message || ''}`);
    }
  }, [cfg.title, selectedUser]);

  const colorFor = (v: string) => {
    if (v === 'EX' || v === 'AS') return 'text-green-600';
    if (v === 'UNS') return 'text-red-600';
    if (v === 'S' || v === 'BS') return 'text-yellow-600';
    return 'text-gray-700';
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{cfg.title}</h1>
            <p className="text-muted-foreground text-sm">{cfg.subtitle}</p>
          </div>
        </div>
        {selectedUserId && (
          <Button size="sm" onClick={generatePDF}>
            <Download className="w-4 h-4 mr-1.5" /> Скачать PDF
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-card rounded-xl p-4 mb-5 flex flex-wrap items-center gap-3 card-shadow">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Поиск студента..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <select
          value={selectedUserId}
          onChange={e => setSelectedUserId(e.target.value)}
          className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground min-w-[250px]"
        >
          <option value="">Выберите студента</option>
          {filteredCadets.map(u => (
            <option key={u.id} value={u.id}>{u.fullName} ({u.employeeNumber})</option>
          ))}
        </select>
        <span className="text-sm text-muted-foreground">Период:</span>
        <Input type="number" min="2020" max="2030" value={yearFrom} onChange={e => setYearFrom(e.target.value)} className="h-9 w-24 text-sm" />
        <span className="text-sm text-muted-foreground">—</span>
        <Input type="number" min="2020" max="2030" value={yearTo} onChange={e => setYearTo(e.target.value)} className="h-9 w-24 text-sm" />
      </div>

      {!selectedUserId && (
        <div className="bg-card rounded-xl p-12 text-center text-muted-foreground card-shadow">
          Выберите студента для просмотра отчёта
        </div>
      )}

      {selectedUserId && selectedUser && (
        <div ref={printRef} className="bg-white text-black rounded-xl shadow-lg overflow-x-auto" style={{ padding: '24px' }}>
          <CompanyHeader className="mb-4" />

          <div className="mb-4">
            <h2 className="text-lg font-bold">{selectedUser.fullName}</h2>
            <p className="text-xs text-gray-500">Табельный №: {selectedUser.employeeNumber} | Тип ВС: {selectedUser.aircraftType} | Должность: {selectedUser.position}</p>
            <p className="text-xs text-gray-500">Период: {yearFrom} — {yearTo} | Проверок за период: {filtered.length}</p>
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">Нет данных за выбранный период</p>
          ) : (
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr>
                  <th className="border border-gray-400 bg-gray-200 px-2 py-1.5 text-left font-bold sticky left-0 min-w-[260px]">Компетенция</th>
                  {filtered.map(r => (
                    <th key={r.id} className="border border-gray-400 bg-gray-200 px-2 py-1.5 text-center font-bold min-w-[110px]">
                      <div>{r.date}</div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${r.result === 'PASS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {r.result}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cfg.rows.map(row => (
                  <tr key={row.id}>
                    <td className="border border-gray-300 px-2 py-1 sticky left-0 bg-white font-medium">{row.label}</td>
                    {filtered.map(r => {
                      const v = r.grades[row.id]?.grade || '—';
                      return (
                        <td key={r.id} className={`border border-gray-300 px-2 py-1 text-center font-semibold ${colorFor(v)}`}>
                          {v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="mt-4 pt-2 border-t border-gray-300 text-center text-[9px] text-gray-400">
            {cfg.title} — Generated {new Date().toLocaleDateString()}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetenceReport;
