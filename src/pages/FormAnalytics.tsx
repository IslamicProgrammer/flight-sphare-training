import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ArrowLeft, X, BarChart3, Table as TableIcon, Calendar, Award, TrendingUp, AlertTriangle, CheckCircle2, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

/* ── Form configuration ── */
type FormConfig = {
  title: string;
  subtitle: string;
  sections: { id: string; code: string; title: string; items: { code: string; text: string }[] }[];
  gradeOptions: string[];
};

const PILOT_SECTIONS: FormConfig['sections'] = [
  { id: 'com', code: 'COM', title: 'Коммуникация', items: Array.from({ length: 6 }, (_, i) => ({ code: `OB1.${i + 1}`, text: `Индикатор COM ${i + 1}` })) },
  { id: 'ltw', code: 'LTW', title: 'Лидерство и работа в команде', items: Array.from({ length: 9 }, (_, i) => ({ code: `OB2.${i + 1}`, text: `Индикатор LTW ${i + 1}` })) },
  { id: 'sa', code: 'SA', title: 'Ситуационная осведомлённость', items: Array.from({ length: 5 }, (_, i) => ({ code: `OB3.${i + 1}`, text: `Индикатор SA ${i + 1}` })) },
  { id: 'psd', code: 'PSD', title: 'Принятие решений', items: Array.from({ length: 8 }, (_, i) => ({ code: `OB4.${i + 1}`, text: `Индикатор PSD ${i + 1}` })) },
  { id: 'wlm', code: 'WLM', title: 'Управление рабочей нагрузкой', items: Array.from({ length: 6 }, (_, i) => ({ code: `OB5.${i + 1}`, text: `Индикатор WLM ${i + 1}` })) },
  { id: 'aoa', code: 'AOA', title: 'Применение процедур', items: Array.from({ length: 7 }, (_, i) => ({ code: `OB6.${i + 1}`, text: `Индикатор AOA ${i + 1}` })) },
];

const INSTRUCTOR_SECTIONS: FormConfig['sections'] = [
  { id: 'iec1', code: 'IEC1', title: 'Организация учебного процесса', items: Array.from({ length: 13 }, (_, i) => ({ code: `OB1.${i + 1}`, text: `Индикатор IEC1 ${i + 1}` })) },
  { id: 'iec2', code: 'IEC2', title: 'Инструктирование', items: Array.from({ length: 12 }, (_, i) => ({ code: `OB2.${i + 1}`, text: `Индикатор IEC2 ${i + 1}` })) },
  { id: 'iec3', code: 'IEC3', title: 'Взаимодействие с обучаемыми', items: Array.from({ length: 11 }, (_, i) => ({ code: `OB3.${i + 1}`, text: `Индикатор IEC3 ${i + 1}` })) },
  { id: 'iec4', code: 'IEC4', title: 'Оценивание и проверка', items: Array.from({ length: 12 }, (_, i) => ({ code: `OB4.${i + 1}`, text: `Индикатор IEC4 ${i + 1}` })) },
];

const OPCLPC_SECTIONS: FormConfig['sections'] = [
  { id: 's1', code: 'S1', title: 'Flight Preparation', items: [
    { code: '1.4', text: 'Use of checklist, starting procedures, radio/nav check' },
    { code: '1.6', text: 'Before take-off checks' },
  ]},
  { id: 's2', code: 'S2', title: 'Take-offs', items: [
    { code: '2.5.2', text: 'Take off with simulated engine failure (V1–V2)' },
    { code: '2.6', text: 'Rejected take off before V1' },
  ]},
  { id: 's3', code: 'S3', title: 'Flight Maneuvers and Procedures', items: [
    { code: '3.4.0', text: 'Engine' },
    { code: '3.4.1', text: 'Pressurization and air conditioning' },
    { code: '3.4.2', text: 'Pitot / static system' },
    { code: '3.4.3', text: 'Fuel system' },
    { code: '3.4.4', text: 'Electrical system' },
    { code: '3.4.5', text: 'Hydraulic system' },
    { code: '3.4.6', text: 'Flight Control and Trim system' },
    { code: '3.4.7', text: 'Anti-/de-icing system' },
    { code: '3.4.8', text: 'Autopilot / Flight Director' },
    { code: '3.4.9', text: 'Stall warning / stability augmentation' },
    { code: '3.4.10', text: 'GPWS, weather radar, radio altimeter, transponder' },
    { code: '3.4.11', text: 'Radios, navigation, FMS' },
    { code: '3.4.12', text: 'Landing gear and brake' },
    { code: '3.4.13', text: 'Slat and flap system' },
    { code: '3.4.14', text: 'Auxiliary power unit' },
    { code: '3.6.1', text: 'Fire drills, including evacuation' },
    { code: '3.6.2', text: 'Smoke control and removal' },
    { code: '3.6.3', text: 'Engine failures, shutdown and restart' },
    { code: '3.6.5', text: 'Wind shear at take-off / landing' },
    { code: '3.6.6', text: 'Cabin pressure failure / Emergency descent' },
    { code: '3.6.7', text: 'Crew member incapacitation' },
    { code: '3.6.8', text: 'Other emergency procedures (AFM)' },
    { code: '3.6.9', text: 'TCAS Event' },
    { code: '3.8.1', text: 'Departure/arrival routes and ATC instructions' },
    { code: '3.8.3', text: '3D operations to DH ≥ 200 ft' },
    { code: '3.8.3.1', text: 'Manually, without flight director' },
    { code: '3.8.3.4', text: 'Manually with one engine simulated' },
    { code: '3.8.4', text: '2D operations down to MDH/A' },
  ]},
  { id: 's4', code: 'S4', title: 'Missed Approach Procedures', items: [
    { code: '4.4', text: 'Manual go-around with critical engine inoperative' },
  ]},
  { id: 's5', code: 'S5', title: 'Landings', items: [
    { code: '5.5', text: 'Landing with critical engine simulated inoperative' },
  ]},
  { id: 's6', code: 'S6', title: 'Low Visibility Operations', items: [
    { code: '6.1', text: 'Rejected take-off at minimum authorized RVR' },
    { code: '6.2', text: 'CAT II/III approaches' },
    { code: '6.3', text: 'Go-around after CAT II/III on reaching DH' },
    { code: '6.4', text: 'Landing(s) with visual reference at DH' },
  ]},
  { id: 's7', code: 'S7', title: 'Right Hand Seat', items: [
    { code: '7.1', text: 'Engine failure after V1' },
    { code: '7.2', text: 'Engine out G/A' },
    { code: '7.3', text: 'Engine out approach and landing' },
  ]},
  { id: 's8', code: 'S8', title: 'Non technical skills', items: [
    { code: '8.1', text: 'Leadership & Teamwork' },
    { code: '8.2', text: 'Communication' },
    { code: '8.3', text: 'Situational Awareness' },
    { code: '8.4', text: 'Workload Management' },
    { code: '8.5', text: 'Decision Making' },
  ]},
];

const FORMS: Record<string, FormConfig> = {
  pilot: { title: 'Pilot Competence', subtitle: 'Базовые компетенции пилота', sections: PILOT_SECTIONS, gradeOptions: ['1', '2', '3', '4', '5'] },
  instructor: { title: 'Instructor Competence', subtitle: 'Компетенции пилота-инструктора', sections: INSTRUCTOR_SECTIONS, gradeOptions: ['1', '2', '3', '4', '5'] },
  opclpc: { title: 'OPC/LPC', subtitle: 'Периодическая проверка на тренажере', sections: OPCLPC_SECTIONS, gradeOptions: ['EX', 'AS', 'S', 'BS', 'UNS', 'FAIL'] },
};

const GRADE_NUM: Record<string, number> = { 'EX': 5, 'AS': 4, 'S': 3, 'BS': 2, 'UNS': 1, 'FAIL': 0, '5': 5, '4': 4, '3': 3, '2': 2, '1': 1, '0': 0 };

type Record_ = {
  userId: string;
  userName: string;
  date: string;
  itemGrades: Record<string, string>; // key = `${sectionId}::${itemCode}`
};

/* ── Generate mock data ── */
function generateMockRecords(form: FormConfig, formKey: string): Record_[] {
  const cadets = users.filter(u => formKey === 'instructor' ? u.role === 'instructor' : u.role === 'cadet').slice(0, 30);
  const records: Record_[] = [];
  const dates = [
    '2024-02-12', '2024-05-18', '2024-08-04', '2024-11-22',
    '2025-01-15', '2025-03-09', '2025-06-21', '2025-09-13', '2025-12-02',
    '2026-02-18', '2026-04-10',
  ];

  // OPC/LPC: specialized distribution that produces meaningful alerts
  if (formKey === 'opclpc') {
    // Per-section bias (0 = низкие баллы, 1 = высокие). Держим достаточно высокими,
    // чтобы fail-rate был ~20%, но S3/S6 остались проблемными секциями.
    const sectionBias: Record<string, number> = {
      s1: 0.88, // Flight Preparation — стабильно высокие
      s2: 0.78, // Take-offs — высокие
      s3: 0.58, // Flight Maneuvers — заметно ниже (внимание)
      s4: 0.74, // Missed Approach — нормально
      s5: 0.82, // Landings — высокие
      s6: 0.52, // Low Visibility — самая слабая секция
      s7: 0.68, // Right Hand Seat — на грани
      s8: 0.80, // Non technical — нормально
    };

    cadets.forEach((u, ui) => {
      dates.forEach((d, di) => {
        if ((ui + di) % 4 === 0) return;
        const itemGrades: Record<string, string> = {};
        // Большинство пилотов сильные, ~20% — слабые
        const pilotRank = (ui * 13) % 10; // 0..9
        const isWeakPilot = pilotRank < 2; // 20%
        const pilotBoost = isWeakPilot ? -0.25 : 0.05;

        form.sections.forEach((s) => {
          const bias = (sectionBias[s.id] ?? 0.7) + pilotBoost;
          s.items.forEach((it, ii) => {
            const noise = (((ui * 7 + di * 3 + ii * 11 + s.id.charCodeAt(1)) % 100) / 100 - 0.5) * 0.35;
            const score = Math.max(0, Math.min(1, bias + noise));
            // score -> grade index (0=EX..5=FAIL): высокий score => EX/AS
            let idx = Math.round((1 - score) * (form.gradeOptions.length - 1));
            // Редкий явный FAIL только для слабых пилотов в проблемных секциях
            if (isWeakPilot && bias < 0.55 && ((ui + di + ii) % 11 === 0)) idx = 5;
            idx = Math.max(0, Math.min(form.gradeOptions.length - 1, idx));
            itemGrades[`${s.id}::${it.code}`] = form.gradeOptions[idx];
          });
        });
        records.push({ userId: u.id, userName: u.fullName, date: d, itemGrades });
      });
    });
    return records;
  }

  cadets.forEach((u, ui) => {
    dates.forEach((d, di) => {
      if ((ui + di) % 3 === 0) return; // sparse
      const itemGrades: Record<string, string> = {};
      form.sections.forEach((s, si) => {
        s.items.forEach((it, ii) => {
          const seed = (ui * 7 + di * 3 + si * 5 + ii * 11) % form.gradeOptions.length;
          const idx = Math.min(form.gradeOptions.length - 1, Math.max(0, Math.round(seed * 0.65)));
          itemGrades[`${s.id}::${it.code}`] = form.gradeOptions[idx];
        });
      });
      records.push({ userId: u.id, userName: u.fullName, date: d, itemGrades });
    });
  });
  return records;
}

const FormAnalytics: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const formParam = params.get('form') || 'pilot';
  const isOverlay = formParam.startsWith('overlay:');
  const overlayId = isOverlay ? formParam.slice('overlay:'.length) : null;

  const [overlayForm, setOverlayForm] = useState<FormConfig | null>(null);
  const [overlayRecords, setOverlayRecords] = useState<Record_[]>([]);
  const [overlayLoading, setOverlayLoading] = useState(false);

  useEffect(() => {
    if (!overlayId) return;
    (async () => {
      setOverlayLoading(true);
      const [{ data: f }, { data: subs }] = await Promise.all([
        (supabase as any).from('overlay_forms').select('*').eq('id', overlayId).maybeSingle(),
        (supabase as any).from('overlay_submissions').select('*').eq('form_id', overlayId).order('session_date', { ascending: false }),
      ]);
      if (!f) { setOverlayLoading(false); return; }

      // Build sections from checkbox fields grouped by `section`
      const checkboxFields: any[] = (f.fields || []).filter((x: any) => x.type === 'checkbox');
      const grouped: Record<string, any[]> = {};
      checkboxFields.forEach((cf: any) => {
        const key = (cf.section || 'Без раздела').trim();
        (grouped[key] ||= []).push(cf);
      });
      const sections = Object.entries(grouped).map(([title, items], i) => ({
        id: `sec_${i}`,
        code: title.split(/\s|—|-/)[0].slice(0, 8) || `S${i + 1}`,
        title,
        items: items.map(it => ({ code: it.code, text: it.label || it.code })),
      }));

      // No checkboxes → fall back to one section listing all fields
      if (sections.length === 0) {
        sections.push({
          id: 'sec_all', code: 'ALL', title: 'Все поля',
          items: (f.fields || []).map((it: any) => ({ code: it.code, text: it.label || it.code })),
        });
      }

      const conf: FormConfig = {
        title: f.name,
        subtitle: 'Аналитика по бланку из конструктора',
        sections,
        gradeOptions: ['1', '0'], // 1 = checked, 0 = unchecked
      };

      // Build records from submissions: checked checkbox -> "1", else "0"
      const recs: Record_[] = (subs || []).map((s: any) => {
        const itemGrades: Record<string, string> = {};
        sections.forEach(sec => sec.items.forEach(it => {
          const v = (s.values || {})[it.code];
          itemGrades[`${sec.id}::${it.code}`] = v ? '1' : '0';
        }));
        return {
          userId: s.id,
          userName: s.pilot_name || '—',
          date: s.session_date || (s.created_at || '').slice(0, 10),
          itemGrades,
        };
      });

      setOverlayForm(conf);
      setOverlayRecords(recs);
      setOverlayLoading(false);
    })();
  }, [overlayId]);

  const formKey = (isOverlay ? 'pilot' : formParam) as keyof typeof FORMS;
  const form: FormConfig = isOverlay
    ? (overlayForm || { title: 'Загрузка…', subtitle: '', sections: [], gradeOptions: ['1', '0'] })
    : (FORMS[formKey] || FORMS.pilot);

  const [from, setFrom] = useState('2024-01-01');
  const [to, setTo] = useState('2026-12-31');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  const allRecords = useMemo(
    () => isOverlay ? overlayRecords : generateMockRecords(form, formParam),
    [isOverlay, overlayRecords, form, formParam],
  );

  const records = useMemo(() => {
    return allRecords.filter(r => r.date >= from && r.date <= to);
  }, [allRecords, from, to]);

  const sectionStats = useMemo(() => {
    return form.sections.map(s => {
      let total = 0, count = 0;
      records.forEach(r => s.items.forEach(it => {
        const g = r.itemGrades[`${s.id}::${it.code}`];
        if (g != null && GRADE_NUM[g] !== undefined) { total += GRADE_NUM[g]; count++; }
      }));
      const avg = count > 0 ? total / count : 0;
      return { id: s.id, code: s.code, title: s.title, avg, count };
    });
  }, [form, records]);

  const overallAvg = useMemo(() => {
    const filled = sectionStats.filter(s => s.count > 0);
    if (!filled.length) return 0;
    return filled.reduce((a, s) => a + s.avg, 0) / filled.length;
  }, [sectionStats]);

  // Pass / Fail per record: fails if any item grade is FAIL/UNS/0/1, or avg < 3
  const passFail = useMemo(() => {
    let pass = 0, fail = 0;
    records.forEach(r => {
      const grades = Object.values(r.itemGrades);
      if (!grades.length) return;
      const failCount = grades.filter(g => g === 'FAIL' || g === '0').length;
      const unsCount = grades.filter(g => g === 'UNS' || g === '1').length;
      const avg = grades.reduce((a, g) => a + (GRADE_NUM[g] ?? 0), 0) / grades.length;
      // Не сдал: ≥1 FAIL, либо ≥3 UNS, либо средний балл < 2.8
      if (failCount >= 1 || unsCount >= 3 || avg < 2.8) fail++; else pass++;
    });
    return { pass, fail, total: pass + fail };
  }, [records]);

  const alerts = useMemo(() => {
    const list: { type: 'danger' | 'warn' | 'info'; title: string; desc: string }[] = [];
    const weak = sectionStats.filter(s => s.count > 0 && s.avg < 3).sort((a, b) => a.avg - b.avg);
    weak.forEach(s => list.push({
      type: s.avg < 2 ? 'danger' : 'warn',
      title: `${s.code} — ${s.title}`,
      desc: `Низкий средний балл: ${s.avg.toFixed(2)}`,
    }));
    if (passFail.fail > 0) {
      list.push({
        type: passFail.fail / Math.max(1, passFail.total) > 0.3 ? 'danger' : 'warn',
        title: 'Несданные проверки',
        desc: `${passFail.fail} из ${passFail.total} записей не сдали`,
      });
    }
    const mid = sectionStats.filter(s => s.count > 0 && s.avg >= 3 && s.avg < 3.5);
    mid.forEach(s => list.push({
      type: 'info',
      title: `${s.code} — на грани`,
      desc: `Средний балл: ${s.avg.toFixed(2)} — стоит наблюдать`,
    }));
    return list;
  }, [sectionStats, passFail]);

  // All items across all sections with grade distribution
  const allItemsStats = useMemo(() => {
    const rows: { sectionId: string; sectionCode: string; code: string; text: string; avg: number; count: number; dist: { grade: string; count: number }[] }[] = [];
    form.sections.forEach(sec => {
      sec.items.forEach(it => {
        const dist: Record<string, number> = {};
        let total = 0, count = 0;
        records.forEach(r => {
          const g = r.itemGrades[`${sec.id}::${it.code}`];
          if (g == null) return;
          dist[g] = (dist[g] || 0) + 1;
          if (GRADE_NUM[g] !== undefined) { total += GRADE_NUM[g]; count++; }
        });
        rows.push({
          sectionId: sec.id,
          sectionCode: sec.code,
          code: it.code,
          text: it.text,
          avg: count > 0 ? total / count : 0,
          count,
          dist: form.gradeOptions.filter(g => dist[g]).map(g => ({ grade: g, count: dist[g] })),
        });
      });
    });
    return rows;
  }, [form, records]);

  const itemStats = useMemo(() => {
    if (!expandedSection) return [];
    const sec = form.sections.find(s => s.id === expandedSection);
    if (!sec) return [];
    return sec.items.map(it => {
      let total = 0, count = 0;
      records.forEach(r => {
        const g = r.itemGrades[`${sec.id}::${it.code}`];
        if (g != null && GRADE_NUM[g] !== undefined) { total += GRADE_NUM[g]; count++; }
      });
      return { code: it.code, text: it.text, avg: count > 0 ? total / count : 0, count };
    });
  }, [expandedSection, form, records]);

  const peopleByGrade = useMemo(() => {
    if (!expandedItem || !expandedSection) return [];
    const buckets: Record<string, { name: string; date: string }[]> = {};
    records.forEach(r => {
      const g = r.itemGrades[`${expandedSection}::${expandedItem}`];
      if (!g) return;
      if (!buckets[g]) buckets[g] = [];
      buckets[g].push({ name: r.userName, date: r.date });
    });
    return form.gradeOptions
      .filter(g => buckets[g])
      .map(g => ({ grade: g, people: buckets[g], count: buckets[g].length }))
      .sort((a, b) => (GRADE_NUM[b.grade] || 0) - (GRADE_NUM[a.grade] || 0));
  }, [expandedItem, expandedSection, records, form]);

  const gradeColor = (g: string) => {
    const n = GRADE_NUM[g] ?? 0;
    if (n >= 4) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (n === 3) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-red-50 text-red-700 border-red-200';
  };

  const barColor = (avg: number) => avg >= 4 ? 'hsl(142 71% 45%)' : avg >= 3 ? 'hsl(43 96% 56%)' : 'hsl(0 84% 60%)';

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Аналитика — {form.title}</h1>
          <p className="text-muted-foreground text-sm">{form.subtitle}</p>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 mb-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Период с
            </label>
            <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="h-9 w-44" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block flex items-center gap-1">
              <Calendar className="w-3 h-3" /> по
            </label>
            <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="h-9 w-44" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">Записей в периоде</p>
              <p className="text-lg font-bold text-foreground">{records.length}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">Средний балл</p>
              <p className="text-lg font-bold text-primary">{overallAvg.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* View toggle */}
      <Tabs value={view} onValueChange={v => setView(v as 'chart' | 'table')}>
        <TabsList className="mb-4">
          <TabsTrigger value="chart"><BarChart3 className="w-4 h-4 mr-1" /> График</TabsTrigger>
          <TabsTrigger value="table"><TableIcon className="w-4 h-4 mr-1" /> Таблица</TabsTrigger>
        </TabsList>

        {/* Chart view */}
        <TabsContent value="chart">
          {/* Top row: Pie | Sections table | Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
            {/* Pie: pass/fail */}
            <Card className="p-5 lg:col-span-3">
              <h2 className="text-sm font-bold mb-2">Сдали / Не сдали</h2>
              <p className="text-[11px] text-muted-foreground mb-3">Всего записей: {passFail.total}</p>
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Сдали', value: passFail.pass, color: 'hsl(142 71% 45%)' },
                        { name: 'Не сдали', value: passFail.fail, color: 'hsl(0 84% 60%)' },
                      ]}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                      label={({ value }) => value > 0 ? value : ''}
                    >
                      <Cell fill="hsl(142 71% 45%)" />
                      <Cell fill="hsl(0 84% 60%)" />
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Сдали</span>
                  <span className="font-bold text-emerald-600">{passFail.pass}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Не сдали</span>
                  <span className="font-bold text-red-600">{passFail.fail}</span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border">
                  <span className="text-muted-foreground">% успеха</span>
                  <span className="font-bold text-primary">
                    {passFail.total > 0 ? Math.round((passFail.pass / passFail.total) * 100) : 0}%
                  </span>
                </div>
              </div>
            </Card>

            {/* Middle: section averages table */}
            <Card className="p-5 lg:col-span-6">
              <h2 className="text-sm font-bold mb-3">Средний балл по секциям</h2>
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40">
                    <tr className="text-[11px] text-muted-foreground uppercase">
                      <th className="text-left px-3 py-2 font-semibold">Код</th>
                      <th className="text-left px-3 py-2 font-semibold">Секция</th>
                      <th className="text-center px-3 py-2 font-semibold">Оценок</th>
                      <th className="text-center px-3 py-2 font-semibold">Балл</th>
                      <th className="text-left px-3 py-2 font-semibold w-[120px]">Уровень</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sectionStats.map((s, i) => (
                      <tr
                        key={s.id}
                        onClick={() => { setExpandedSection(prev => prev === s.id ? null : s.id); setExpandedItem(null); }}
                        className={cn(
                          'border-t border-border cursor-pointer transition-colors',
                          expandedSection === s.id ? 'bg-primary/10' : i % 2 === 0 ? 'bg-card hover:bg-muted/40' : 'hover:bg-muted/40'
                        )}
                      >
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center justify-center min-w-[36px] h-6 px-1.5 rounded bg-primary/10 text-primary text-[11px] font-bold">{s.code}</span>
                        </td>
                        <td className="px-3 py-2 text-foreground">{s.title}</td>
                        <td className="px-3 py-2 text-center text-muted-foreground">{s.count}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={cn('font-bold', s.avg >= 4 ? 'text-emerald-600' : s.avg >= 3 ? 'text-amber-600' : 'text-red-600')}>
                            {s.avg.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${(s.avg / 5) * 100}%`, backgroundColor: barColor(s.avg) }} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-border bg-muted/40 text-xs">
                      <td colSpan={3} className="px-3 py-2 font-bold">Итого</td>
                      <td className="px-3 py-2 text-center font-bold text-primary">{overallAvg.toFixed(2)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="text-[11px] text-muted-foreground mt-2 text-center">Нажмите на строку для подсекций ↓</p>
            </Card>

            {/* Right: alerts */}
            <Card className="p-5 lg:col-span-3">
              <h2 className="text-sm font-bold mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Обратить внимание
              </h2>
              {alerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-2" />
                  <p className="text-xs">Всё в норме — критичных отклонений не обнаружено.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 -mr-1">
                  {alerts.map((a, i) => {
                    const styles = a.type === 'danger'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : a.type === 'warn'
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-sky-50 border-sky-200 text-sky-700';
                    const Icon = a.type === 'danger' ? AlertTriangle : a.type === 'warn' ? TrendingDown : TrendingUp;
                    return (
                      <div key={i} className={cn('rounded-lg border p-2.5', styles)}>
                        <div className="flex items-start gap-2">
                          <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold leading-snug break-words">{a.title}</p>
                            <p className="text-[11px] opacity-80 mt-0.5 leading-snug break-words">{a.desc}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Drill-down: subsection grades + people */}
          {expandedSection && (
            <Card className="p-5">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-sm font-bold">
                  Подсекции: {form.sections.find(s => s.id === expandedSection)?.code} — {form.sections.find(s => s.id === expandedSection)?.title}
                </h3>
                <button onClick={() => { setExpandedSection(null); setExpandedItem(null); }}
                  className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
              </div>

              <div style={{ height: 240 }} className="mb-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={itemStats} onClick={(d) => {
                    const code = d?.activePayload?.[0]?.payload?.code;
                    if (code) setExpandedItem(prev => prev === code ? null : code);
                  }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="code" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                    <Tooltip content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-card border border-border rounded-lg p-2 shadow-xl text-xs max-w-[260px]">
                          <p className="font-bold">{d.code}</p>
                          <p className="text-muted-foreground text-[11px]">{d.text}</p>
                          <p className="text-primary mt-1">Средний: {d.avg.toFixed(2)}</p>
                        </div>
                      );
                    }} />
                    <Bar dataKey="avg" radius={[3, 3, 0, 0]} cursor="pointer">
                      {itemStats.map((s, i) => <Cell key={i} fill={barColor(s.avg)} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {expandedItem && (
                <div className="border-t border-border pt-3">
                  <h4 className="text-xs font-bold mb-2">📊 {expandedItem}</h4>
                  <p className="text-xs text-muted-foreground mb-2">Распределение оценок (нажмите для списка):</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {peopleByGrade.map(({ grade, count, people }) => (
                      <details key={grade} className={cn('rounded-lg border', gradeColor(grade))}>
                        <summary className="px-3 py-2 cursor-pointer flex items-center justify-between text-xs font-medium">
                          <span>Оценка: {grade}</span>
                          <span className="font-bold">{count} чел.</span>
                        </summary>
                        <div className="px-3 pb-2 space-y-1 bg-background/40">
                          {people.map((p, i) => (
                            <div key={i} className="flex justify-between text-[11px] py-0.5 border-t border-border/40">
                              <span className="text-foreground">{p.name}</span>
                              <span className="text-muted-foreground">{p.date}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* All items as cards: grade distribution + counts */}
          <Card className="p-5 mt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold">Карточки по пунктам</h2>
              <p className="text-[11px] text-muted-foreground">Распределение оценок по каждому индикатору</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {allItemsStats.map(it => (
                <div
                  key={`${it.sectionId}::${it.code}`}
                  onClick={() => { setExpandedSection(it.sectionId); setExpandedItem(it.code); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="rounded-xl border border-border bg-card p-3 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="inline-flex items-center justify-center min-w-[32px] h-5 px-1.5 rounded bg-primary/10 text-primary text-[10px] font-bold">{it.sectionCode}</span>
                        <span className="text-[11px] font-bold text-foreground">{it.code}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-tight line-clamp-2">{it.text}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={cn('text-base font-bold leading-none', it.avg >= 4 ? 'text-emerald-600' : it.avg >= 3 ? 'text-amber-600' : it.count === 0 ? 'text-muted-foreground' : 'text-red-600')}>
                        {it.count > 0 ? it.avg.toFixed(2) : '—'}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{it.count} оц.</p>
                    </div>
                  </div>
                  {it.dist.length > 0 ? (
                    <div className="flex flex-wrap gap-1 pt-2 border-t border-border/60">
                      {it.dist.map(d => (
                        <span
                          key={d.grade}
                          className={cn('inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium', gradeColor(d.grade))}
                        >
                          <span className="font-bold">{d.grade}</span>
                          <span className="opacity-70">·</span>
                          <span>{d.count}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-muted-foreground pt-2 border-t border-border/60">Нет оценок</p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* Table view */}
        <TabsContent value="table">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-bold">Сводка по секциям</h2>
              </div>
            </div>
            <table className="w-full">
              <thead className="bg-muted/40">
                <tr className="text-xs text-muted-foreground uppercase tracking-wider">
                  <th className="text-left px-4 py-3 font-semibold">Код</th>
                  <th className="text-left px-4 py-3 font-semibold">Секция</th>
                  <th className="text-center px-4 py-3 font-semibold">Оценок</th>
                  <th className="text-center px-4 py-3 font-semibold">Средний балл</th>
                  <th className="text-left px-4 py-3 font-semibold">Уровень</th>
                  <th className="text-right px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {sectionStats.map((s, i) => (
                  <React.Fragment key={s.id}>
                    <tr className={cn('border-t border-border hover:bg-muted/30 transition-colors', i % 2 === 0 && 'bg-card')}>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center justify-center w-10 h-7 rounded-md bg-primary/10 text-primary text-xs font-bold">{s.code}</span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-foreground">{s.title}</td>
                      <td className="px-4 py-3 text-center text-sm text-muted-foreground">{s.count}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn('font-bold text-base', s.avg >= 4 ? 'text-emerald-600' : s.avg >= 3 ? 'text-amber-600' : 'text-red-600')}>
                          {s.avg.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-32 bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${(s.avg / 5) * 100}%`, backgroundColor: barColor(s.avg) }} />
                          </div>
                          <span className="text-[11px] text-muted-foreground">{Math.round((s.avg / 5) * 100)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="ghost" onClick={() => { setExpandedSection(prev => prev === s.id ? null : s.id); setExpandedItem(null); }}>
                          {expandedSection === s.id ? 'Скрыть' : 'Подробнее'}
                        </Button>
                      </td>
                    </tr>
                    {expandedSection === s.id && (
                      <tr>
                        <td colSpan={6} className="bg-muted/20 p-4">
                          <div className="rounded-lg overflow-hidden border border-border bg-card">
                            <div className="px-4 py-2 bg-muted/50 text-xs font-semibold text-muted-foreground uppercase">Подсекции</div>
                            <table className="w-full">
                              <thead>
                                <tr className="text-[11px] text-muted-foreground uppercase">
                                  <th className="text-left px-4 py-2">Код</th>
                                  <th className="text-left px-4 py-2">Индикатор</th>
                                  <th className="text-center px-4 py-2">Оценок</th>
                                  <th className="text-center px-4 py-2">Средний балл</th>
                                  <th className="text-right px-4 py-2"></th>
                                </tr>
                              </thead>
                              <tbody>
                                {itemStats.map((it, idx) => (
                                  <React.Fragment key={it.code}>
                                    <tr className={cn('border-t border-border', idx % 2 === 0 && 'bg-muted/10')}>
                                      <td className="px-4 py-2 text-xs font-semibold text-primary">{it.code}</td>
                                      <td className="px-4 py-2 text-xs text-foreground">{it.text}</td>
                                      <td className="px-4 py-2 text-center text-xs text-muted-foreground">{it.count}</td>
                                      <td className="px-4 py-2 text-center">
                                        <span className={cn('font-bold text-sm', it.avg >= 4 ? 'text-emerald-600' : it.avg >= 3 ? 'text-amber-600' : 'text-red-600')}>
                                          {it.avg.toFixed(2)}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2 text-right">
                                        <Button size="sm" variant="ghost" className="h-7 text-xs"
                                          onClick={() => setExpandedItem(prev => prev === it.code ? null : it.code)}>
                                          {expandedItem === it.code ? 'Скрыть людей' : 'Кто как сдал'}
                                        </Button>
                                      </td>
                                    </tr>
                                    {expandedItem === it.code && (
                                      <tr>
                                        <td colSpan={5} className="px-4 py-3 bg-background">
                                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                                            {peopleByGrade.map(({ grade, count, people }) => (
                                              <div key={grade} className={cn('rounded-lg border p-3', gradeColor(grade))}>
                                                <div className="flex items-center justify-between mb-2">
                                                  <span className="text-xs font-bold">Оценка {grade}</span>
                                                  <span className="text-xs font-bold">{count}</span>
                                                </div>
                                                <div className="space-y-0.5 max-h-32 overflow-y-auto">
                                                  {people.map((p, i) => (
                                                    <div key={i} className="text-[11px] flex justify-between">
                                                      <span className="truncate">{p.name}</span>
                                                      <span className="opacity-60 ml-2 shrink-0">{p.date.slice(5)}</span>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/40">
                  <td colSpan={3} className="px-4 py-3 text-sm font-bold">Итого</td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-bold text-base text-primary flex items-center justify-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      {overallAvg.toFixed(2)}
                    </span>
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FormAnalytics;
