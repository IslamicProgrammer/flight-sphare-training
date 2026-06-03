import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import CompanyHeader from '@/components/CompanyHeader';

/* ── Section structure (same as exam form) ── */
const SECTIONS = [
  { id: 1, title: 'SECTION 1 — PRE-FLIGHT OPERATIONS', items: ['1.1 Flight planning', '1.2 Mass & balance', '1.3 Aircraft inspection', '1.4 ATC procedures', '1.5 Pre-flight check', '1.6 Departure procedures'] },
  { id: 2, title: 'SECTION 2 — FLIGHT MANOEUVRES', items: ['2.1 Climbing/descending turns', '2.2 Steep turns', '2.3 Stall recovery', '2.4 UPRT awareness'] },
  { id: 3, title: 'SECTION 3 — EN-ROUTE IFR', items: ['3.1 Tracking/intercepting', '3.2 Altitude/speed/heading', '3.3 Power/fuel mgmt', '3.4 FMS/RNAV', '3.5 PBN procedures'] },
  { id: 4, title: 'SECTION 4 — 3D OPERATIONS', items: ['4.1 Precision approach', '4.2 Non-precision approach', '4.3 Circling approach', '4.4 Go-around'] },
  { id: 5, title: 'SECTION 5 — 2D OPERATIONS', items: ['5.1 LOC only', '5.2 VOR/NDB w/o vert guidance', '5.3 Visual approach'] },
  { id: 6, title: 'SECTION 6 — ABNORMAL/EMERGENCY', items: ['6.1 Engine failure', '6.2 Fire drills', '6.3 Systems failures', '6.4 Evacuation', '6.5 TCAS/EGPWS/Windshear'] },
  { id: 7, title: 'SECTION 7 — LANDING', items: ['7.1 Normal landing', '7.2 Crosswind landing', '7.3 Landing w/ engine failure', '7.4 Rejected landing'] },
  { id: 8, title: 'SECTION 8 — CRM & MCC', items: ['8.1 Leadership', '8.2 Communication', '8.3 Situational awareness', '8.4 Decision making', '8.5 Workload mgmt', '8.6 Resilience'] },
];

type ExamRecord = {
  id: string;
  date: string;
  result: 'PASS' | 'FAIL';
  grades: Record<string, { grade: string; attempt1: string; attempt2: string }>;
};

/* ── Generate mock exam history (2 per year) ── */
const generateMockExams = (userId: string): ExamRecord[] => {
  const gradeOptions = ['EX', 'AS', 'S', 'BS', 'PASS', 'N/A'];
  const makeGrades = () => {
    const g: Record<string, { grade: string; attempt1: string; attempt2: string }> = {};
    SECTIONS.forEach(s => s.items.forEach(item => {
      const r = gradeOptions[Math.floor(Math.random() * gradeOptions.length)];
      g[item] = { grade: String(Math.floor(Math.random() * 5) + 1), attempt1: r, attempt2: '' };
    }));
    return g;
  };
  const hash = userId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return [
    { id: `${userId}-2025-1`, date: '2025-03-15', result: hash % 3 === 0 ? 'FAIL' : 'PASS', grades: makeGrades() },
    { id: `${userId}-2025-2`, date: '2025-09-20', result: 'PASS', grades: makeGrades() },
    { id: `${userId}-2024-1`, date: '2024-04-10', result: 'PASS', grades: makeGrades() },
    { id: `${userId}-2024-2`, date: '2024-10-05', result: hash % 5 === 0 ? 'FAIL' : 'PASS', grades: makeGrades() },
  ];
};

const ExamReport: React.FC = () => {
  const navigate = useNavigate();
  const cadets = useMemo(() => users.filter(u => u.role === 'cadet'), []);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [yearFrom, setYearFrom] = useState('2024');
  const [yearTo, setYearTo] = useState('2025');
  const [search, setSearch] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

  const selectedUser = cadets.find(u => u.id === selectedUserId);
  const examHistory = useMemo(() => selectedUserId ? generateMockExams(selectedUserId) : [], [selectedUserId]);

  const filteredExams = useMemo(() => {
    return examHistory.filter(e => {
      const y = parseInt(e.date.split('-')[0]);
      return y >= parseInt(yearFrom) && y <= parseInt(yearTo);
    });
  }, [examHistory, yearFrom, yearTo]);

  const filteredCadets = useMemo(() => {
    if (!search) return cadets;
    const s = search.toLowerCase();
    return cadets.filter(u => u.fullName.toLowerCase().includes(s) || u.employeeNumber.toLowerCase().includes(s));
  }, [cadets, search]);

  const generatePDF = useCallback(async () => {
    if (!printRef.current) return;
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgH = (canvas.height * pdfW) / canvas.width;
      let yOffset = 0, page = 0;
      while (yOffset < imgH) {
        if (page > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, -yOffset, pdfW, imgH);
        yOffset += pdfH;
        page++;
      }
      const fileName = `Exam_Report_${selectedUser?.fullName?.replace(/\s/g, '_') || 'Report'}.pdf`;
      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      try { window.open(url, '_blank', 'noopener'); } catch {}
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success('PDF отчёт сгенерирован');
    } catch (err: any) {
      console.error('PDF error:', err);
      toast.error(`Ошибка генерации PDF: ${err?.message || ''}`);
    }
  }, [selectedUser]);

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Отчёт по экзаменам</h1>
            <p className="text-muted-foreground text-sm">Сводный отчёт по результатам проверок навыков</p>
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
          {/* Company Header */}
          <CompanyHeader className="mb-4" />
          
          {/* Student info */}
          <div className="mb-4">
            <h2 className="text-lg font-bold">{selectedUser.fullName}</h2>
            <p className="text-xs text-gray-500">Табельный №: {selectedUser.employeeNumber} | Тип ВС: {selectedUser.aircraftType} | Должность: {selectedUser.position}</p>
            <p className="text-xs text-gray-500">Период: {yearFrom} — {yearTo} | Экзаменов за период: {filteredExams.length}</p>
          </div>

          {filteredExams.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">Нет данных за выбранный период</p>
          ) : (
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr>
                  <th className="border border-gray-400 bg-gray-200 px-2 py-1.5 text-left font-bold sticky left-0 bg-gray-200 min-w-[220px]">Раздел / Пункт</th>
                  {filteredExams.map(exam => (
                    <th key={exam.id} className="border border-gray-400 bg-gray-200 px-2 py-1.5 text-center font-bold min-w-[100px]">
                      <div>{exam.date}</div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${exam.result === 'PASS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {exam.result}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SECTIONS.map(section => (
                  <React.Fragment key={section.id}>
                    <tr>
                      <td colSpan={filteredExams.length + 1} className="border border-gray-400 bg-gray-100 px-2 py-1 font-bold text-xs">
                        {section.title}
                      </td>
                    </tr>
                    {section.items.map(item => (
                      <tr key={item}>
                        <td className="border border-gray-300 px-2 py-1 sticky left-0 bg-white">{item}</td>
                        {filteredExams.map(exam => {
                          const g = exam.grades[item];
                          const val = g?.attempt1 || '—';
                          let color = '';
                          if (val === 'PASS' || val === 'EX' || val === 'AS') color = 'text-green-600';
                          else if (val === 'FAIL' || val === 'UNS') color = 'text-red-600';
                          else if (val === 'S' || val === 'BS') color = 'text-yellow-600';
                          return (
                            <td key={exam.id} className={`border border-gray-300 px-2 py-1 text-center font-medium ${color}`}>
                              {val} {g?.grade ? `(${g.grade})` : ''}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}

          <div className="mt-4 pt-2 border-t border-gray-300 text-center text-[9px] text-gray-400">
            Exam Report — Generated {new Date().toLocaleDateString()}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamReport;
