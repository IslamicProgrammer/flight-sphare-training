import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Upload, Search, Plane, Users, Trash2, RefreshCw, FileSpreadsheet, History } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { cn } from '@/lib/utils';
import { useActiveEmployees, nameKeys } from '@/components/kpi/useActiveEmployees';

type TimeCategory = 'airbus' | 'boeing' | 'cabin';

const CAT_LABEL: Record<TimeCategory, string> = {
  airbus: 'Airbus',
  boeing: 'Boeing',
  cabin: 'Бортпроводники',
};

interface TimeRecord {
  id: string;
  category: string;
  year: number;
  full_name: string;
  tab_number: string | null;
  position: string | null;
  monthly: Record<string, { flight?: number; night?: number; work?: number }>;
  total_flight: number | null;
  total_night: number | null;
  total_work: number | null;
}

const MONTH_NAMES = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];

// Convert "HH:MM" (including >24h like "77:00"), excel time fraction, or number to decimal hours
const toHours = (v: any): number | null => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') {
    // Excel stores durations as fraction of a day (e.g. 77:00 -> 77/24 = 3.208)
    // Treat any number as day-fraction -> hours
    return Math.round(v * 24 * 100) / 100;
  }
  const s = String(v).trim();
  if (!s) return null;
  // HH:MM (allow >24h)
  const m = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (m) {
    const h = +m[1], mi = +m[2], se = m[3] ? +m[3] : 0;
    return Math.round((h + mi / 60 + se / 3600) * 100) / 100;
  }
  const num = parseFloat(s.replace(',', '.'));
  return isFinite(num) ? num : null;
};

const norm = (s: any) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').replace(/^\ufeff/, '').trim();

interface TimeTabProps {
  visible: boolean;
}

export const TimeTab: React.FC<TimeTabProps> = ({ visible }) => {
  const [category, setCategory] = useState<TimeCategory>('airbus');
  const [records, setRecords] = useState<TimeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState<string>('all');
  const [monthFrom, setMonthFrom] = useState<string>('1');
  const [monthTo, setMonthTo] = useState<string>('12');
  const [metric, setMetric] = useState<'work' | 'flight' | 'night'>('work');
  const [search, setSearch] = useState('');
  const [importing, setImporting] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingYear, setPendingYear] = useState<string>(String(new Date().getFullYear()));
  const [pendingCategory, setPendingCategory] = useState<TimeCategory>('airbus');
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadsOpen, setUploadsOpen] = useState(false);
  const [uploads, setUploads] = useState<any[]>([]);
  const [uploadsLoading, setUploadsLoading] = useState(false);
  const [onlyActive, setOnlyActive] = useState(false);
  const activeEmployees = useActiveEmployees();

  const loadUploads = async () => {
    setUploadsLoading(true);
    const { data, error } = await (supabase as any)
      .from('kpi_time_uploads')
      .select('*')
      .order('uploaded_at', { ascending: false });
    if (error) toast.error(error.message);
    else setUploads(data || []);
    setUploadsLoading(false);
  };

  const openUploads = async () => {
    setUploadsOpen(true);
    await loadUploads();
  };

  const deleteUpload = async (u: any) => {
    if (!confirm(`Удалить загрузку «${u.file_name}» и все её записи?`)) return;
    const { error: e1 } = await (supabase as any)
      .from('kpi_time_records')
      .delete()
      .eq('upload_id', u.id);
    if (e1) { toast.error(e1.message); return; }
    const { error: e2 } = await (supabase as any)
      .from('kpi_time_uploads')
      .delete()
      .eq('id', u.id);
    if (e2) { toast.error(e2.message); return; }
    toast.success('Загрузка удалена');
    await Promise.all([loadUploads(), load()]);
  };

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('kpi_time_records')
      .select('*')
      .order('full_name');
    if (error) {
      toast.error('Ошибка загрузки: ' + error.message);
    } else {
      setRecords((data || []) as TimeRecord[]);
    }
    setLoading(false);
  };

  useEffect(() => { if (visible) load(); }, [visible]);

  const onFilePick = (f: File) => {
    setPendingFile(f);
    setPendingCategory(category);
    setPendingYear(String(new Date().getFullYear()));
  };

  const parseAndUpload = async () => {
    if (!pendingFile) return;
    const yr = parseInt(pendingYear, 10);
    if (!yr || yr < 2000 || yr > 2100) {
      toast.error('Введите корректный год');
      return;
    }
    setImporting(true);
    try {
      const buf = await pendingFile.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      if (!rows.length) throw new Error('Пустой файл');

      // Find header row containing ФИО / Должность
      let headerIdx = -1;
      for (let i = 0; i < Math.min(rows.length, 15); i++) {
        const joined = rows[i].map(norm).join('|');
        if (/фио|ф\.и\.о|фіо/.test(joined) && /должн|посада/.test(joined)) {
          headerIdx = i; break;
        }
      }
      if (headerIdx < 0) throw new Error('Не найден заголовок с ФИО / Должность');

      const headerRow = rows[headerIdx].map(norm);
      const subRow = (rows[headerIdx + 1] || []).map(norm);

      // Locate key columns
      const findIdx = (variants: string[]) =>
        headerRow.findIndex((h) => variants.some((v) => h.includes(v)));
      const fioIdx = findIdx(['фио','ф.и.о','фіо']);
      const posIdx = findIdx(['должн','посада']);
      const tabIdx = findIdx(['таб']);

      if (fioIdx < 0 || posIdx < 0) throw new Error('Не найдены колонки ФИО / Должность');

      // Build month column groups: scan headerRow for "январь .." etc + 3 cols
      const monthMap: Record<string, number> = {
        'январ':1,'январь':1,'январ ':1,
        'феврал':2,'март':3,'апрел':4,'май':5,'июн':6,'июл':7,
        'август':8,'сентябр':9,'октябр':10,'нояб':11,'декабр':12,
      };
      // Detect month start columns
      const monthStarts: { month: number; col: number }[] = [];
      for (let c = 0; c < headerRow.length; c++) {
        const h = headerRow[c];
        if (!h) continue;
        for (const key of Object.keys(monthMap)) {
          if (h.startsWith(key)) {
            monthStarts.push({ month: monthMap[key], col: c });
            break;
          }
        }
      }
      // Within each month block, identify which 3 cols correspond to flight/night/work via subRow
      const findSub = (start: number, len: number, variants: string[]) => {
        for (let c = start; c < start + len && c < subRow.length; c++) {
          if (variants.some((v) => subRow[c].includes(v))) return c;
        }
        return -1;
      };

      const monthCols: Record<number, { flight: number; night: number; work: number }> = {};
      for (let i = 0; i < monthStarts.length; i++) {
        const { month, col } = monthStarts[i];
        const nextCol = monthStarts[i + 1]?.col ?? headerRow.length;
        const len = Math.max(3, nextCol - col);
        let flight = findSub(col, len, ['налет всего','наліт всього','налёт всего']);
        let night = findSub(col, len, ['ноч']);
        let work = findSub(col, len, ['рабоч','робоч']);
        // fallback to fixed offsets 0/1/2
        if (flight < 0) flight = col;
        if (night < 0) night = col + 1;
        if (work < 0) work = col + 2;
        monthCols[month] = { flight, night, work };
      }

      const dataStart = headerIdx + 2;
      const recs: any[] = [];
      for (let r = dataStart; r < rows.length; r++) {
        const row = rows[r];
        const fio = String(row[fioIdx] ?? '').trim();
        if (!fio || /итого|всего|total/i.test(fio)) continue;
        const pos = String(row[posIdx] ?? '').trim() || null;
        const tab = tabIdx >= 0 ? (String(row[tabIdx] ?? '').trim() || null) : null;

        const monthly: Record<string, any> = {};
        let totF = 0, totN = 0, totW = 0;
        let any = false;
        for (let m = 1; m <= 12; m++) {
          const cols = monthCols[m];
          if (!cols) continue;
          const f = toHours(row[cols.flight]);
          const n = toHours(row[cols.night]);
          const w = toHours(row[cols.work]);
          if (f != null || n != null || w != null) any = true;
          monthly[String(m)] = { flight: f ?? 0, night: n ?? 0, work: w ?? 0 };
          totF += f ?? 0; totN += n ?? 0; totW += w ?? 0;
        }
        if (!any) continue;
        recs.push({
          category: pendingCategory,
          year: yr,
          full_name: fio,
          tab_number: tab,
          position: pos,
          monthly,
          total_flight: Math.round(totF * 100) / 100,
          total_night: Math.round(totN * 100) / 100,
          total_work: Math.round(totW * 100) / 100,
        });
      }
      if (!recs.length) throw new Error('Не найдено ни одной строки данных');

      // Insert upload
      const { data: up, error: upErr } = await (supabase as any)
        .from('kpi_time_uploads')
        .insert({ file_name: pendingFile.name, category: pendingCategory, year: yr, records_count: recs.length })
        .select()
        .single();
      if (upErr) throw upErr;

      // Remove existing records for same category+year (replace)
      await (supabase as any)
        .from('kpi_time_records')
        .delete()
        .eq('category', pendingCategory)
        .eq('year', yr);

      // Insert in chunks
      const withUpload = recs.map((r) => ({ ...r, upload_id: up.id }));
      const chunkSize = 200;
      for (let i = 0; i < withUpload.length; i += chunkSize) {
        const { error } = await (supabase as any)
          .from('kpi_time_records')
          .insert(withUpload.slice(i, i + chunkSize));
        if (error) throw error;
      }

      toast.success(`Загружено ${recs.length} записей за ${yr} (${CAT_LABEL[pendingCategory]})`);
      setPendingFile(null);
      setCategory(pendingCategory);
      setYear(String(yr));
      await load();
    } catch (e: any) {
      toast.error('Ошибка импорта: ' + (e?.message || e));
    } finally {
      setImporting(false);
    }
  };

  const periodActive = year !== 'all';
  const mFrom = Math.max(1, Math.min(12, parseInt(monthFrom, 10) || 1));
  const mTo = Math.max(mFrom, Math.min(12, parseInt(monthTo, 10) || 12));

  const filtered = useMemo(() => {
    const activeSet =
      category === 'airbus' ? activeEmployees.airbus :
      category === 'boeing' ? activeEmployees.boeing :
      activeEmployees.cabin;
    return records
      .filter((r) => {
        if (r.category !== category) return false;
        if (year !== 'all' && String(r.year) !== year) return false;
        if (search.trim()) {
          const s = search.toLowerCase();
          if (!r.full_name.toLowerCase().includes(s)) return false;
        }
        if (onlyActive) {
          const keys = nameKeys(r.full_name);
          if (!keys.some((k) => activeSet.has(k))) return false;
        }
        return true;
      })
      .map((r) => {
        // recompute totals for selected period (only when year is fixed)
        let f = 0, n = 0, w = 0;
        const from = periodActive ? mFrom : 1;
        const to = periodActive ? mTo : 12;
        for (let m = from; m <= to; m++) {
          const cell = r.monthly?.[String(m)];
          f += cell?.flight ?? 0;
          n += cell?.night ?? 0;
          w += cell?.work ?? 0;
        }
        return {
          ...r,
          period_flight: Math.round(f * 100) / 100,
          period_night: Math.round(n * 100) / 100,
          period_work: Math.round(w * 100) / 100,
        };
      });
  }, [records, category, year, search, periodActive, mFrom, mTo, onlyActive, activeEmployees]);

  const availableYears = useMemo(() => {
    const ys = new Set<string>();
    records.filter((r) => r.category === category).forEach((r) => ys.add(String(r.year)));
    return Array.from(ys).sort();
  }, [records, category]);

  // Stats: avg/min/max per month for the selected period, by metric
  const stats = useMemo(() => {
    const calc = (key: 'work' | 'flight' | 'night') => {
      const vals: number[] = [];
      const from = periodActive ? mFrom : 1;
      const to = periodActive ? mTo : 12;
      filtered.forEach((r) => {
        for (let m = from; m <= to; m++) {
          const v = r.monthly?.[String(m)]?.[key];
          if (typeof v === 'number' && v > 0) vals.push(v);
        }
      });
      if (!vals.length) return { avg: 0, min: 0, max: 0, count: 0 };
      const sum = vals.reduce((a, b) => a + b, 0);
      return {
        avg: Math.round((sum / vals.length) * 10) / 10,
        min: Math.round(Math.min(...vals) * 10) / 10,
        max: Math.round(Math.max(...vals) * 10) / 10,
        count: vals.length,
      };
    };
    return { work: calc('work'), flight: calc('flight'), night: calc('night') };
  }, [filtered, periodActive, mFrom, mTo]);

  // Yearly chart: average monthly work hours per year for current category
  const yearChart = useMemo(() => {
    const byYear = new Map<number, number[]>();
    records.filter((r) => r.category === category).forEach((r) => {
      const arr = byYear.get(r.year) || [];
      for (let m = 1; m <= 12; m++) {
        const w = r.monthly?.[String(m)]?.work;
        if (typeof w === 'number' && w > 0) arr.push(w);
      }
      byYear.set(r.year, arr);
    });
    return Array.from(byYear.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([y, arr]) => {
        const sum = arr.reduce((a, b) => a + b, 0);
        return {
          year: String(y),
          avg: arr.length ? Math.round((sum / arr.length) * 10) / 10 : 0,
          min: arr.length ? Math.round(Math.min(...arr) * 10) / 10 : 0,
          max: arr.length ? Math.round(Math.max(...arr) * 10) / 10 : 0,
        };
      });
  }, [records, category]);

  // Monthly breakdown for selected year — avg per month
  const monthChart = useMemo(() => {
    return MONTH_NAMES.map((label, i) => {
      const m = i + 1;
      const vals: number[] = [];
      filtered.forEach((r) => {
        const w = r.monthly?.[String(m)]?.work;
        if (typeof w === 'number' && w > 0) vals.push(w);
      });
      const sum = vals.reduce((a, b) => a + b, 0);
      return {
        month: label,
        avg: vals.length ? Math.round((sum / vals.length) * 10) / 10 : 0,
      };
    });
  }, [filtered]);

  const deleteYear = async () => {
    if (year === 'all') {
      toast.error('Выберите год для удаления');
      return;
    }
    if (!confirm(`Удалить все данные за ${year} (${CAT_LABEL[category]})?`)) return;
    const { error } = await (supabase as any)
      .from('kpi_time_records')
      .delete()
      .eq('category', category)
      .eq('year', parseInt(year, 10));
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Удалено');
      await load();
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.currentTarget.value = '';
          if (f) onFilePick(f);
        }}
      />

      <Tabs value={category} onValueChange={(v) => { setCategory(v as TimeCategory); setYear('all'); }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="airbus"><Plane className="w-4 h-4 mr-1.5" />Airbus</TabsTrigger>
            <TabsTrigger value="boeing"><Plane className="w-4 h-4 mr-1.5" />Boeing</TabsTrigger>
            <TabsTrigger value="cabin"><Users className="w-4 h-4 mr-1.5" />Бортпроводники</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={metric} onValueChange={(v) => setMetric(v as any)}>
              <SelectTrigger className="w-[170px] h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="work">Рабочее время</SelectItem>
                <SelectItem value="flight">Налёт всего</SelectItem>
                <SelectItem value="night">В т.ч. ночью</SelectItem>
              </SelectContent>
            </Select>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Год" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все годы</SelectItem>
                {availableYears.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
            {periodActive && (
              <>
                <Select value={monthFrom} onValueChange={setMonthFrom}>
                  <SelectTrigger className="w-[110px] h-9"><SelectValue placeholder="С" /></SelectTrigger>
                  <SelectContent>
                    {MONTH_NAMES.map((m, i) => <SelectItem key={i} value={String(i + 1)}>с {m}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={monthTo} onValueChange={setMonthTo}>
                  <SelectTrigger className="w-[110px] h-9"><SelectValue placeholder="По" /></SelectTrigger>
                  <SelectContent>
                    {MONTH_NAMES.map((m, i) => (
                      <SelectItem key={i} value={String(i + 1)} disabled={i + 1 < mFrom}>по {m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по фамилии..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 w-[220px]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none px-2 py-1.5 rounded-md border border-border bg-muted/30 h-9">
              <input
                type="checkbox"
                checked={onlyActive}
                onChange={(e) => setOnlyActive(e.target.checked)}
                className="accent-primary"
              />
              Только действующие сотрудники
            </label>
            {year !== 'all' && (
              <Button variant="outline" size="sm" onClick={deleteYear}>
                <Trash2 className="w-4 h-4 mr-1" /> Удалить год
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={openUploads}>
              <History className="w-4 h-4 mr-1" /> Загрузки
            </Button>
            <Button onClick={() => fileRef.current?.click()} disabled={importing}>
              <Upload className="w-4 h-4 mr-2" /> Загрузить файл
            </Button>
          </div>
        </div>

        {(['airbus','boeing','cabin'] as TimeCategory[]).map((c) => (
          <TabsContent key={c} value={c} className="space-y-4 mt-4">
            {loading ? (
              <Card className="p-12 text-center">
                <RefreshCw className="w-10 h-10 mx-auto text-muted-foreground mb-3 animate-spin" />
                <p className="text-sm text-muted-foreground">Загрузка...</p>
              </Card>
            ) : filtered.length === 0 ? (
              <Card className="p-12 text-center">
                <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                <h3 className="text-lg font-semibold mb-2">Нет данных</h3>
                <p className="text-sm text-muted-foreground">
                  Загрузите Excel-файл с месячным учётом времени для {CAT_LABEL[c]}.
                </p>
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {([
                    { key: 'work', title: 'Рабочее время' },
                    { key: 'flight', title: 'Налёт' },
                    { key: 'night', title: 'В т.ч. ночью' },
                  ] as const).map(({ key, title }) => {
                    const s = stats[key];
                    return (
                      <Card key={key} className="p-5">
                        <p className="text-sm font-semibold text-foreground">{title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">по {s.count} мес.</p>
                        <div className="grid grid-cols-3 gap-3 mt-4">
                          <div>
                            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Среднее</p>
                            <p className="text-xl font-bold mt-0.5">{s.avg} ч</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Минимум</p>
                            <p className="text-xl font-bold mt-0.5 text-success">{s.min} ч</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Максимум</p>
                            <p className="text-xl font-bold mt-0.5 text-destructive">{s.max} ч</p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>

                {year !== 'all' && (
                  <Card className="p-6">
                    <h3 className="text-base font-semibold mb-4">Среднее рабочее время по месяцам — {year}</h3>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthChart} margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                          <Bar dataKey="avg" name="Среднее, ч" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                )}

                {yearChart.length > 1 && (
                  <Card className="p-6">
                    <h3 className="text-base font-semibold mb-4">Динамика рабочего времени по годам ({CAT_LABEL[c]})</h3>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={yearChart} margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="year" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                          <Legend />
                          <Line type="monotone" dataKey="avg" name="Среднее" stroke="hsl(var(--primary))" strokeWidth={2} />
                          <Line type="monotone" dataKey="min" name="Минимум" stroke="hsl(var(--success))" strokeWidth={2} />
                          <Line type="monotone" dataKey="max" name="Максимум" stroke="hsl(var(--destructive))" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                )}

                <Card className="overflow-hidden">
                  <div className="px-4 py-2 border-b text-xs text-muted-foreground flex items-center justify-between">
                    <span>
                      Показатель в ячейках: <span className="font-medium text-foreground">
                        {metric === 'work' ? 'Рабочее время' : metric === 'flight' ? 'Налёт всего' : 'В т.ч. ночью'}
                      </span>
                      {periodActive && <> · период: <span className="font-medium text-foreground">{MONTH_NAMES[mFrom-1]}–{MONTH_NAMES[mTo-1]} {year}</span></>}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="sticky left-0 bg-card">ФИО</TableHead>
                          <TableHead>Таб.№</TableHead>
                          <TableHead>Должность</TableHead>
                          <TableHead className="text-center">Год</TableHead>
                          {MONTH_NAMES.map((m, i) => {
                            const inPeriod = !periodActive || (i + 1 >= mFrom && i + 1 <= mTo);
                            return (
                              <TableHead key={m} className={cn("text-center", !inPeriod && "opacity-40")}>{m}</TableHead>
                            );
                          })}
                          <TableHead className="text-center font-semibold whitespace-nowrap">Налёт всего</TableHead>
                          <TableHead className="text-center font-semibold whitespace-nowrap">В т.ч. ночью</TableHead>
                          <TableHead className="text-center font-semibold whitespace-nowrap">Раб. время</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell className="sticky left-0 bg-card font-medium">{r.full_name}</TableCell>
                            <TableCell className="text-muted-foreground">{r.tab_number || '—'}</TableCell>
                            <TableCell className="text-muted-foreground text-xs">{r.position || '—'}</TableCell>
                            <TableCell className="text-center">{r.year}</TableCell>
                            {MONTH_NAMES.map((_, i) => {
                              const cell = r.monthly?.[String(i + 1)];
                              const v = cell?.[metric];
                              const inPeriod = !periodActive || (i + 1 >= mFrom && i + 1 <= mTo);
                              return (
                                <TableCell key={i} className={cn("text-center text-xs", !inPeriod && "opacity-40")}>
                                  {typeof v === 'number' && v > 0 ? v.toFixed(1) : '—'}
                                </TableCell>
                              );
                            })}
                            <TableCell className="text-center font-semibold">{r.period_flight > 0 ? r.period_flight.toFixed(1) : '—'}</TableCell>
                            <TableCell className="text-center font-semibold">{r.period_night > 0 ? r.period_night.toFixed(1) : '—'}</TableCell>
                            <TableCell className="text-center font-semibold">{r.period_work > 0 ? r.period_work.toFixed(1) : '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </Card>
              </>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Year/category prompt dialog */}
      <Dialog open={!!pendingFile} onOpenChange={(o) => !o && setPendingFile(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Параметры загрузки</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Файл: <span className="font-medium text-foreground">{pendingFile?.name}</span>
            </p>
            <div>
              <Label className="text-sm">Категория</Label>
              <Select value={pendingCategory} onValueChange={(v) => setPendingCategory(v as TimeCategory)}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="airbus">Airbus</SelectItem>
                  <SelectItem value="boeing">Boeing</SelectItem>
                  <SelectItem value="cabin">Бортпроводники</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Год данных</Label>
              <Input
                type="number"
                min="2000"
                max="2100"
                value={pendingYear}
                onChange={(e) => setPendingYear(e.target.value)}
                className="mt-1.5"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Существующие данные за этот год и категорию будут заменены.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingFile(null)} disabled={importing}>
              Отмена
            </Button>
            <Button onClick={parseAndUpload} disabled={importing}>
              {importing ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Загрузить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Uploads list dialog */}
      <Dialog open={uploadsOpen} onOpenChange={setUploadsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Загруженные файлы</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            {uploadsLoading ? (
              <div className="py-12 text-center">
                <RefreshCw className="w-6 h-6 mx-auto animate-spin text-muted-foreground" />
              </div>
            ) : uploads.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 opacity-50" />
                Нет загруженных файлов
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Файл</TableHead>
                    <TableHead>Категория</TableHead>
                    <TableHead className="text-center">Год</TableHead>
                    <TableHead className="text-center">Записей</TableHead>
                    <TableHead>Дата</TableHead>
                    <TableHead className="text-right">Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uploads.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <FileSpreadsheet className="w-4 h-4 text-muted-foreground" />
                        {u.file_name}
                      </TableCell>
                      <TableCell>{CAT_LABEL[u.category as TimeCategory] || u.category}</TableCell>
                      <TableCell className="text-center">{u.year}</TableCell>
                      <TableCell className="text-center">{u.records_count}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {u.uploaded_at ? new Date(u.uploaded_at).toLocaleString('ru-RU') : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => deleteUpload(u)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
