import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { ArrowLeft, X } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

/* ── Section structure ── */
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

const GRADE_MAP: Record<string, number> = { 'EX': 5, 'AS': 4, 'S': 3, 'BS': 2, 'PASS': 4, 'UNS': 1, 'FAIL': 0, 'N/A': 0 };
const gradeOptions = ['EX', 'AS', 'S', 'BS', 'PASS', 'UNS', 'FAIL', 'N/A'];

type ExamData = {
  userId: string;
  userName: string;
  date: string;
  half: 'H1' | 'H2';
  grades: Record<string, string>;
  result: 'PASS' | 'FAIL';
};

/* ── Generate mock data for all cadets ── */
const generateAllExams = (year: number): ExamData[] => {
  const cadets = users.filter(u => u.role === 'cadet');
  const exams: ExamData[] = [];
  cadets.forEach(u => {
    const hash = u.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    [{ half: 'H1' as const, month: '03' }, { half: 'H2' as const, month: '09' }].forEach(({ half, month }) => {
      const grades: Record<string, string> = {};
      SECTIONS.forEach(s => s.items.forEach(item => {
        const seed = (hash + item.charCodeAt(2) + (half === 'H2' ? 7 : 0)) % gradeOptions.length;
        grades[item] = gradeOptions[seed % 6]; // bias toward passing
      }));
      const failCount = Object.values(grades).filter(g => g === 'FAIL' || g === 'UNS').length;
      exams.push({
        userId: u.id,
        userName: u.fullName,
        date: `${year}-${month}-15`,
        half,
        grades,
        result: failCount > 3 ? 'FAIL' : 'PASS',
      });
    });
  });
  return exams;
};

const ExamAnalytics: React.FC = () => {
  const navigate = useNavigate();
  const [year, setYear] = useState(2025);
  const [mode, setMode] = useState<'sections' | 'overall'>('sections');
  const [selectedSections, setSelectedSections] = useState<number[]>(SECTIONS.map(s => s.id));
  const [expandedSection, setExpandedSection] = useState<number | null>(null);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [showSectionFilter, setShowSectionFilter] = useState(false);

  const allExams = useMemo(() => generateAllExams(year), [year]);
  const h1Exams = useMemo(() => allExams.filter(e => e.half === 'H1'), [allExams]);
  const h2Exams = useMemo(() => allExams.filter(e => e.half === 'H2'), [allExams]);

  // Average score per section for H1 and H2
  const sectionChartData = useMemo(() => {
    return SECTIONS.filter(s => selectedSections.includes(s.id)).map(section => {
      const avgH1 = calcSectionAvg(h1Exams, section.items);
      const avgH2 = calcSectionAvg(h2Exams, section.items);
      return { name: `S${section.id}`, fullName: section.title, h1: avgH1, h2: avgH2, sectionId: section.id };
    });
  }, [h1Exams, h2Exams, selectedSections]);

  // Overall average
  const overallChartData = useMemo(() => {
    const allItems = SECTIONS.flatMap(s => s.items);
    return [{
      name: 'Overall',
      h1: calcSectionAvg(h1Exams, allItems),
      h2: calcSectionAvg(h2Exams, allItems),
    }];
  }, [h1Exams, h2Exams]);

  // Subsection data for expanded section
  const subsectionData = useMemo(() => {
    if (expandedSection === null) return [];
    const section = SECTIONS.find(s => s.id === expandedSection);
    if (!section) return [];
    return section.items.map(item => ({
      name: item.split(' ').slice(0, 2).join(' '),
      fullName: item,
      h1: calcItemAvg(h1Exams, item),
      h2: calcItemAvg(h2Exams, item),
    }));
  }, [expandedSection, h1Exams, h2Exams]);

  // People breakdown for expanded item
  const peopleBreakdown = useMemo(() => {
    if (!expandedItem) return { grades: [] as { grade: string; count: number; people: { name: string; result: string }[] }[], item: '' };
    const gradesMap: Record<string, { name: string; result: string }[]> = {};
    allExams.forEach(e => {
      const g = e.grades[expandedItem] || 'N/A';
      if (!gradesMap[g]) gradesMap[g] = [];
      gradesMap[g].push({ name: e.userName, result: e.result });
    });
    return {
      item: expandedItem,
      grades: Object.entries(gradesMap).map(([grade, people]) => ({ grade, count: people.length, people })).sort((a, b) => (GRADE_MAP[b.grade] || 0) - (GRADE_MAP[a.grade] || 0)),
    };
  }, [expandedItem, allExams]);

  const [expandedGrade, setExpandedGrade] = useState<string | null>(null);

  const toggleSectionFilter = (id: number) => {
    setSelectedSections(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Аналітика екзаменів</h1>
            <p className="text-muted-foreground text-sm">Середні бали по секціях та підсекціях</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-card rounded-xl p-4 mb-5 flex flex-wrap items-center gap-3 card-shadow">
        <span className="text-sm text-muted-foreground">Рік:</span>
        <select value={year} onChange={e => setYear(Number(e.target.value))}
          className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
          {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>

        <div className="flex gap-1 ml-4">
          <Button size="sm" variant={mode === 'sections' ? 'default' : 'outline'} onClick={() => setMode('sections')}>
            По секціях
          </Button>
          <Button size="sm" variant={mode === 'overall' ? 'default' : 'outline'} onClick={() => setMode('overall')}>
            Загальний бал
          </Button>
        </div>

        {mode === 'sections' && (
          <div className="relative ml-4">
            <Button size="sm" variant="outline" onClick={() => setShowSectionFilter(!showSectionFilter)}>
              Фільтр секцій ({selectedSections.length}/{SECTIONS.length})
            </Button>
            {showSectionFilter && (
              <div className="absolute top-10 left-0 z-50 bg-card border border-border rounded-lg shadow-xl p-3 min-w-[280px]">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-foreground">Виберіть секції</span>
                  <button onClick={() => setShowSectionFilter(false)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2 mb-2">
                  <button onClick={() => setSelectedSections(SECTIONS.map(s => s.id))} className="text-xs text-primary hover:underline">Всі</button>
                  <button onClick={() => setSelectedSections([])} className="text-xs text-primary hover:underline">Скасувати</button>
                </div>
                {SECTIONS.map(s => (
                  <label key={s.id} className="flex items-center gap-2 text-xs py-1 cursor-pointer hover:bg-muted/30 px-1 rounded">
                    <input type="checkbox" checked={selectedSections.includes(s.id)}
                      onChange={() => toggleSectionFilter(s.id)}
                      className="rounded" />
                    S{s.id} — {s.title.split('—')[1]?.trim() || s.title}
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="flex gap-4">
        {/* Chart area */}
        <div className={`bg-card rounded-xl p-5 card-shadow ${expandedSection !== null ? 'flex-1' : 'w-full'}`}>
          <h2 className="text-sm font-bold text-foreground mb-3">
            {mode === 'sections' ? 'Середній бал по секціях' : 'Загальний середній бал'}
            <span className="text-muted-foreground font-normal ml-2">({year})</span>
          </h2>

          <div style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mode === 'sections' ? sectionChartData : overallChartData}
                onClick={(data) => {
                  if (mode === 'sections' && data?.activePayload?.[0]?.payload?.sectionId) {
                    const sid = data.activePayload[0].payload.sectionId;
                    setExpandedSection(prev => prev === sid ? null : sid);
                    setExpandedItem(null);
                    setExpandedGrade(null);
                  }
                }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-card border border-border rounded-lg p-3 shadow-xl text-xs">
                        <p className="font-bold mb-1">{d.fullName || d.name}</p>
                        <p className="text-green-600">H1 (Січ-Чер): {d.h1.toFixed(2)}</p>
                        <p className="text-blue-600">H2 (Лип-Гру): {d.h2.toFixed(2)}</p>
                        {mode === 'sections' && <p className="text-muted-foreground mt-1">Натисніть для деталей</p>}
                      </div>
                    );
                  }}
                />
                <Legend formatter={(v) => v === 'h1' ? 'H1 (Січ-Чер)' : 'H2 (Лип-Гру)'} />
                <Bar dataKey="h1" fill="hsl(142 71% 45%)" name="h1" radius={[4, 4, 0, 0]} cursor={mode === 'sections' ? 'pointer' : undefined} />
                <Bar dataKey="h2" fill="hsl(217 91% 60%)" name="h2" radius={[4, 4, 0, 0]} cursor={mode === 'sections' ? 'pointer' : undefined} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {mode === 'sections' && <p className="text-xs text-muted-foreground mt-2 text-center">Натисніть на секцію для перегляду підсекцій →</p>}
        </div>

        {/* Sidebar: subsection drill-down */}
        {expandedSection !== null && (
          <div className="w-[420px] bg-card rounded-xl p-5 card-shadow overflow-y-auto max-h-[600px]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-bold text-foreground">
                {SECTIONS.find(s => s.id === expandedSection)?.title.split('—')[1]?.trim()}
              </h3>
              <button onClick={() => { setExpandedSection(null); setExpandedItem(null); setExpandedGrade(null); }}
                className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subsection bars */}
            <div style={{ height: 200 }} className="mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subsectionData} onClick={(data) => {
                  if (data?.activePayload?.[0]?.payload?.fullName) {
                    setExpandedItem(prev => prev === data.activePayload![0].payload.fullName ? null : data.activePayload![0].payload.fullName);
                    setExpandedGrade(null);
                  }
                }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                  <Tooltip content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-card border border-border rounded-lg p-2 shadow-xl text-xs">
                        <p className="font-bold">{d.fullName}</p>
                        <p className="text-green-600">H1: {d.h1.toFixed(2)}</p>
                        <p className="text-blue-600">H2: {d.h2.toFixed(2)}</p>
                      </div>
                    );
                  }} />
                  <Bar dataKey="h1" fill="hsl(142 71% 45%)" radius={[3, 3, 0, 0]} cursor="pointer" />
                  <Bar dataKey="h2" fill="hsl(217 91% 60%)" radius={[3, 3, 0, 0]} cursor="pointer" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* People breakdown for selected item */}
            {expandedItem && (
              <div className="border-t border-border pt-3">
                <h4 className="text-xs font-bold text-foreground mb-2">📊 {expandedItem}</h4>
                <p className="text-xs text-muted-foreground mb-2">Розподіл оцінок:</p>
                {peopleBreakdown.grades.map(({ grade, count, people }) => (
                  <div key={grade} className="mb-2">
                    <button
                      onClick={() => setExpandedGrade(prev => prev === grade ? null : grade)}
                      className={`w-full flex items-center justify-between px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                        grade === 'FAIL' || grade === 'UNS' ? 'bg-red-50 text-red-700 hover:bg-red-100' :
                        grade === 'EX' || grade === 'AS' || grade === 'PASS' ? 'bg-green-50 text-green-700 hover:bg-green-100' :
                        'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                      }`}
                    >
                      <span>{grade}</span>
                      <span className="font-bold">{count} людей</span>
                    </button>
                    {expandedGrade === grade && (
                      <div className="ml-3 mt-1 space-y-0.5">
                        {people.map((p, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs py-0.5">
                            <span className={`w-2 h-2 rounded-full ${p.result === 'PASS' ? 'bg-green-500' : 'bg-red-500'}`} />
                            <span className="text-foreground">{p.name}</span>
                            <span className={`ml-auto text-[10px] font-bold ${p.result === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>{p.result}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showSectionFilter && <div className="fixed inset-0 z-40" onClick={() => setShowSectionFilter(false)} />}
    </div>
  );
};

/* ── Helpers ── */
function calcSectionAvg(exams: ExamData[], items: string[]): number {
  if (exams.length === 0) return 0;
  let total = 0, count = 0;
  exams.forEach(e => items.forEach(item => {
    const g = e.grades[item];
    if (g && GRADE_MAP[g] !== undefined) { total += GRADE_MAP[g]; count++; }
  }));
  return count > 0 ? total / count : 0;
}

function calcItemAvg(exams: ExamData[], item: string): number {
  if (exams.length === 0) return 0;
  let total = 0, count = 0;
  exams.forEach(e => {
    const g = e.grades[item];
    if (g && GRADE_MAP[g] !== undefined) { total += GRADE_MAP[g]; count++; }
  });
  return count > 0 ? total / count : 0;
}

export default ExamAnalytics;
