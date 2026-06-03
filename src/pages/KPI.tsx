import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Upload, RefreshCw, BarChart3, Plane, Users, ChevronRight, Search, Filter, CalendarIcon, X, Trash2, FileSpreadsheet, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TimeTab } from '@/components/kpi/TimeTab';
import { ThreeByThreeTab } from '@/components/kpi/ThreeByThreeTab';
import { FFSTab } from '@/components/kpi/FFSTab';
import { VacationTab } from '@/components/kpi/VacationTab';
import { useActiveEmployees, nameKeys as nameKeysShared } from '@/components/kpi/useActiveEmployees';

type CrewCategory = 'pilot' | 'cabin' | 'all';

interface KpiFlight {
  id: string;
  full_name: string;
  tab_number: string | null;
  position: string | null;
  departure_date: string | null;
  departure_time: string | null;
  arrival_date: string | null;
  arrival_time: string | null;
  flight_number: string | null;
  aircraft_type: string | null;
  port_departure: string | null;
  port_arrival: string | null;
  flight_hours: string | null;
  night_hours: string | null;
  work_hours: string | null;
  role: string | null;
  duty: string | null;
  kvs_sbe: string | null;
  crew_category: string;
  upload_id: string | null;
}

interface KpiUpload {
  id: string;
  file_name: string;
  crew_category: string;
  records_count: number;
  uploaded_at: string;
}

// Маппінг колонок з кириличних заголовків до полів БД
const COLUMN_MAP: Record<string, keyof KpiFlight> = {
  'фио': 'full_name',
  'фіо': 'full_name',
  'таб.№': 'tab_number',
  'таб.номер': 'tab_number',
  'таб№': 'tab_number',
  'должность': 'position',
  'посада': 'position',
  'вылет/дата': 'departure_date',
  'виліт/дата': 'departure_date',
  'вылет/время': 'departure_time',
  'виліт/час': 'departure_time',
  'прилет/дата': 'arrival_date',
  'приліт/дата': 'arrival_date',
  'прилет/время': 'arrival_time',
  'приліт/час': 'arrival_time',
  'номер рейса': 'flight_number',
  'номер рейсу': 'flight_number',
  'тип вс': 'aircraft_type',
  'порт вылета': 'port_departure',
  'порт вильоту': 'port_departure',
  'порт прилета': 'port_arrival',
  'порт прильоту': 'port_arrival',
  'налёт': 'flight_hours',
  'налет': 'flight_hours',
  'наліт': 'flight_hours',
  'налет ночь': 'night_hours',
  'налёт ночь': 'night_hours',
  'наліт ніч': 'night_hours',
  'рабочее время': 'work_hours',
  'робочий час': 'work_hours',
  'роль': 'role',
  'обязанность': 'duty',
  'обовязок': 'duty',
  "обов'язок": 'duty',
  'квс/сбэ': 'kvs_sbe',
  'квс/сбе': 'kvs_sbe',
};

const normKey = (s: string) =>
  String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/^\ufeff/, '').trim();

// Транслитерация ru -> en (упрощённая, для сопоставления имён)
const RU_EN: Record<string, string> = {
  а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ё:'e', ж:'zh', з:'z', и:'i', й:'i',
  к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f',
  х:'kh', ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya',
  і:'i', ї:'i', є:'e', ґ:'g',
};
const translitRuEn = (s: string) =>
  s.toLowerCase().split('').map(c => RU_EN[c] ?? c).join('');

// Возвращает набор ключей для имени: нормализованный оригинал + транслит + отсортированные слова
const nameKeys = (raw: string): string[] => {
  const base = normKey(raw).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!base) return [];
  const tr = translitRuEn(base);
  const variants = new Set<string>([base, tr]);
  // Также добавим версию с отсортированными токенами (чтобы порядок Фамилия/Имя не мешал)
  for (const v of [base, tr]) {
    const sorted = v.split(' ').filter(Boolean).sort().join(' ');
    if (sorted) variants.add(sorted);
  }
  return Array.from(variants);
};

const parseExcelDate = (v: any): string | null => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') {
    // Excel serial date
    const d = XLSX.SSF.parse_date_code(v);
    if (d) {
      const mm = String(d.m).padStart(2, '0');
      const dd = String(d.d).padStart(2, '0');
      return `${d.y}-${mm}-${dd}`;
    }
  }
  const s = String(v).trim();
  // dd.mm.yyyy or dd/mm/yyyy
  const m = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);
  if (m) {
    let [, dd, mm, yy] = m;
    if (yy.length === 2) yy = '20' + yy;
    return `${yy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  // already iso
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return null;
};

const parseTime = (v: any): string | null => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') {
    // fraction of day
    const totalMin = Math.round(v * 24 * 60);
    const h = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  return String(v).trim();
};

const detectCategory = (position: string | null): CrewCategory => {
  if (!position) return 'pilot';
  const p = position.toLowerCase();
  if (/(борт|стюард|каб|cabin|пров)/.test(p)) return 'cabin';
  return 'pilot';
};

interface DrillFilterProps {
  mode: 'all' | 'year' | 'custom';
  setMode: (m: 'all' | 'year' | 'custom') => void;
  year: string;
  setYear: (y: string) => void;
  from: Date | undefined;
  setFrom: (d: Date | undefined) => void;
  to: Date | undefined;
  setTo: (d: Date | undefined) => void;
  years: string[];
  onReset: () => void;
}

const DrillFilter: React.FC<DrillFilterProps> = ({ mode, setMode, year, setYear, from, setFrom, to, setTo, years, onReset }) => (
  <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-border">
    <Filter className="w-4 h-4 text-muted-foreground" />
    <Select value={mode} onValueChange={(v: any) => setMode(v)}>
      <SelectTrigger className="w-[180px] h-9"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Весь период</SelectItem>
        <SelectItem value="year">По году</SelectItem>
        <SelectItem value="custom">Произвольный</SelectItem>
      </SelectContent>
    </Select>
    {mode === 'year' && (
      <Select value={year} onValueChange={setYear}>
        <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="Год" /></SelectTrigger>
        <SelectContent>
          {years.length === 0 && <SelectItem value="__none" disabled>Нет данных</SelectItem>}
          {years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
        </SelectContent>
      </Select>
    )}
    {mode === 'custom' && (
      <>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(!from && 'text-muted-foreground')}>
              <CalendarIcon className="w-3 h-3 mr-2" />
              {from ? from.toLocaleDateString('ru-RU') : 'С'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={from} onSelect={setFrom} initialFocus className={cn('p-3 pointer-events-auto')} />
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(!to && 'text-muted-foreground')}>
              <CalendarIcon className="w-3 h-3 mr-2" />
              {to ? to.toLocaleDateString('ru-RU') : 'По'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={to} onSelect={setTo} initialFocus className={cn('p-3 pointer-events-auto')} />
          </PopoverContent>
        </Popover>
      </>
    )}
    {mode !== 'all' && (
      <Button variant="ghost" size="sm" onClick={onReset}>
        <X className="w-3 h-3 mr-1" /> Сброс
      </Button>
    )}
  </div>
);

const KPI: React.FC = () => {
  const [flights, setFlights] = useState<KpiFlight[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [crewFilter, setCrewFilter] = useState<CrewCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [periodMode, setPeriodMode] = useState<'all' | 'year' | 'custom'>('all');
  const [periodYear, setPeriodYear] = useState<string>('');
  const [periodFrom, setPeriodFrom] = useState<Date | undefined>();
  const [periodTo, setPeriodTo] = useState<Date | undefined>();
  const [sortMode, setSortMode] = useState<'flights' | 'top_route'>('flights');
  const [concentrationOpen, setConcentrationOpen] = useState<null | 'one' | 'three'>(null);
  const [employeesOpen, setEmployeesOpen] = useState(false);
  const [routesOpen, setRoutesOpen] = useState(false);
  // Локальные фильтры периода для drill-down диалогов
  const [drillMode, setDrillMode] = useState<'all' | 'year' | 'custom'>('all');
  const [drillYear, setDrillYear] = useState<string>('');
  const [drillFrom, setDrillFrom] = useState<Date | undefined>();
  const [drillTo, setDrillTo] = useState<Date | undefined>();
  const [uploads, setUploads] = useState<KpiUpload[]>([]);
  const [filesDialogOpen, setFilesDialogOpen] = useState(false);
  const [filesDialogCategory, setFilesDialogCategory] = useState<'pilot' | 'cabin'>('pilot');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [aircraftFilter, setAircraftFilter] = useState<'all' | 'airbus' | 'boeing'>('all');
  const [onlyRegistered, setOnlyRegistered] = useState(false);
  const activeEmployees = useActiveEmployees();
  const airbusNames = activeEmployees.airbus;
  const boeingNames = activeEmployees.boeing;
  const cabinNames = activeEmployees.cabin;

  const load = async () => {
    setLoading(true);
    try {
      const { data: ups, error: uploadsError } = await supabase
        .from('kpi_uploads')
        .select('*')
        .order('uploaded_at', { ascending: false });
      if (uploadsError) throw uploadsError;
      const savedUploads = (ups || []) as KpiUpload[];
      setUploads(savedUploads);

      // Keyset-пагинация по id — без тяжёлого ORDER BY и глубоких OFFSET,
      // чтобы не упираться в statement timeout на больших объёмах данных.
      const pageSize = 1000;
      const all: KpiFlight[] = [];
      let lastId: string | null = null;

      while (true) {
        let q = supabase
          .from('kpi_flights')
          .select('*')
          .order('id', { ascending: true })
          .limit(pageSize);
        if (lastId) q = q.gt('id', lastId);
        const { data, error } = await q;
        if (error) throw error;
        const batch = (data || []) as KpiFlight[];
        if (batch.length === 0) break;
        all.push(...batch);
        setFlights([...all]); // прогрессивное обновление UI
        if (batch.length < pageSize) break;
        lastId = batch[batch.length - 1].id;
      }

      setFlights(all);

      const countsByUpload = all.reduce((acc, flight) => {
        if (!flight.upload_id) return acc;
        acc.set(flight.upload_id, (acc.get(flight.upload_id) || 0) + 1);
        return acc;
      }, new Map<string, number>());
      setUploads(savedUploads.map((u) => ({
        ...u,
        records_count: countsByUpload.get(u.id) ?? u.records_count,
      })));
    } catch (e: any) {
      toast.error('Ошибка загрузки: ' + (e?.message || 'неизвестная ошибка'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFile = async (file: File, category: 'pilot' | 'cabin') => {
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rows.length < 2) {
        toast.error('Файл пустой или без данных');
        return;
      }
      const headers = rows[0].map((h) => normKey(h));
      const indices: Record<string, number> = {};
      headers.forEach((h, i) => {
        const key = COLUMN_MAP[h];
        if (key) indices[key] = i;
      });

      if (indices.full_name == null) {
        toast.error('Не найдена колонка ФИО');
        return;
      }

      const { data: upload, error: upErr } = await supabase
        .from('kpi_uploads')
        .insert({ file_name: file.name, crew_category: category, records_count: 0 })
        .select()
        .single();
      if (upErr || !upload) {
        toast.error('Ошибка создания записи файла: ' + (upErr?.message || ''));
        return;
      }

      const records = rows
        .slice(1)
        .filter((r) => r.some((c) => c !== ''))
        .map((r) => {
          const get = (k: keyof KpiFlight) => (indices[k] != null ? r[indices[k]] : null);
          const position = get('position') ? String(get('position')).trim() : null;
          return {
            full_name: String(get('full_name') || '').trim(),
            tab_number: get('tab_number') ? String(get('tab_number')).trim() : null,
            position,
            departure_date: parseExcelDate(get('departure_date')),
            departure_time: parseTime(get('departure_time')),
            arrival_date: parseExcelDate(get('arrival_date')),
            arrival_time: parseTime(get('arrival_time')),
            flight_number: get('flight_number') ? String(get('flight_number')).trim() : null,
            aircraft_type: get('aircraft_type') ? String(get('aircraft_type')).trim() : null,
            port_departure: get('port_departure') ? String(get('port_departure')).trim() : null,
            port_arrival: get('port_arrival') ? String(get('port_arrival')).trim() : null,
            flight_hours: get('flight_hours') ? String(get('flight_hours')).trim() : null,
            night_hours: get('night_hours') ? String(get('night_hours')).trim() : null,
            work_hours: get('work_hours') ? String(get('work_hours')).trim() : null,
            role: get('role') ? String(get('role')).trim() : null,
            duty: get('duty') ? String(get('duty')).trim() : null,
            kvs_sbe: get('kvs_sbe') ? String(get('kvs_sbe')).trim() : null,
            crew_category: category,
            upload_id: upload.id,
          };
        })
        .filter((r) => r.full_name);

      const batchSize = 500;
      let inserted = 0;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        const { error } = await supabase.from('kpi_flights').insert(batch);
        if (error) {
          toast.error('Ошибка импорта: ' + error.message);
          break;
        }
        inserted += batch.length;
      }

      await supabase.from('kpi_uploads').update({ records_count: inserted }).eq('id', upload.id);

      toast.success(`Импортировано ${inserted} записей из «${file.name}»`);
      await load();
    } catch (e: any) {
      toast.error('Ошибка обработки файла: ' + e.message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openFilesDialog = (category: 'pilot' | 'cabin') => {
    setFilesDialogCategory(category);
    setFilesDialogOpen(true);
  };

  const triggerFilePicker = (category: 'pilot' | 'cabin') => {
    if (fileInputRef.current) {
      fileInputRef.current.dataset.category = category;
      fileInputRef.current.click();
    }
  };

  const deleteUpload = async (uploadId: string) => {
    if (!confirm('Удалить файл и все его записи о рейсах? Действие необратимо.')) return;
    const { error: e1 } = await supabase.from('kpi_flights').delete().eq('upload_id', uploadId);
    if (e1) { toast.error('Ошибка удаления рейсов: ' + e1.message); return; }
    const { error: e2 } = await supabase.from('kpi_uploads').delete().eq('id', uploadId);
    if (e2) { toast.error('Ошибка удаления файла: ' + e2.message); return; }
    toast.success('Файл удалён');
    await load();
  };

  // Доступні роки для фільтра
  const availableYears = useMemo(() => {
    const set = new Set<string>();
    flights.forEach((f) => {
      if (f.departure_date) set.add(f.departure_date.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [flights]);

  // Фільтр за категорією + періодом
  const filteredFlights = useMemo(() => {
    const fromStr = periodFrom ? periodFrom.toISOString().slice(0, 10) : null;
    const toStr = periodTo ? periodTo.toISOString().slice(0, 10) : null;
    const norm = (s: string) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
    return flights.filter((f) => {
      if (crewFilter !== 'all' && f.crew_category !== crewFilter) return false;
      if (search && !f.full_name.toLowerCase().includes(search.toLowerCase())) return false;
      if (periodMode === 'year' && periodYear) {
        if (!f.departure_date || !f.departure_date.startsWith(periodYear)) return false;
      }
      if (periodMode === 'custom' && (fromStr || toStr)) {
        if (!f.departure_date) return false;
        if (fromStr && f.departure_date < fromStr) return false;
        if (toStr && f.departure_date > toStr) return false;
      }
      // Pilot-specific aircraft & registration filters
      if (f.crew_category === 'pilot' && (aircraftFilter !== 'all' || onlyRegistered)) {
        const keys = nameKeysShared(f.full_name);
        const inAirbus = keys.some(k => airbusNames.has(k));
        const inBoeing = keys.some(k => boeingNames.has(k));
        if (aircraftFilter === 'airbus' && !inAirbus) return false;
        if (aircraftFilter === 'boeing' && !inBoeing) return false;
        if (onlyRegistered && !inAirbus && !inBoeing) return false;
      }
      // Cabin: only-active filter
      if (f.crew_category === 'cabin' && onlyRegistered) {
        const keys = nameKeysShared(f.full_name);
        if (!keys.some(k => cabinNames.has(k))) return false;
      }
      return true;
    });
  }, [flights, crewFilter, search, periodMode, periodYear, periodFrom, periodTo, aircraftFilter, onlyRegistered, airbusNames, boeingNames, cabinNames]);

  // Групування по людині (для Routes)
  const personStats = useMemo(() => {
    const map = new Map<
      string,
      {
        full_name: string;
        position: string | null;
        tab_number: string | null;
        category: string;
        flights: KpiFlight[];
        routeCount: Map<string, number>;
      }
    >();

    filteredFlights.forEach((f) => {
      if (!map.has(f.full_name)) {
        map.set(f.full_name, {
          full_name: f.full_name,
          position: f.position,
          tab_number: f.tab_number,
          category: f.crew_category,
          flights: [],
          routeCount: new Map(),
        });
      }
      const entry = map.get(f.full_name)!;
      entry.flights.push(f);
      // нормалізуємо маршрут: A↔B рахуємо як один напрямок
      if (f.port_departure && f.port_arrival) {
        const a = f.port_departure.toUpperCase();
        const b = f.port_arrival.toUpperCase();
        const key = [a, b].sort().join(' ↔ ');
        entry.routeCount.set(key, (entry.routeCount.get(key) || 0) + 1);
      }
    });

    return Array.from(map.values())
      .map((p) => {
        const sortedRoutes = Array.from(p.routeCount.entries()).sort((a, b) => b[1] - a[1]);
        const top = sortedRoutes.slice(0, 3);
        const total = p.flights.length;
        const topRouteShare = total > 0 && sortedRoutes[0] ? sortedRoutes[0][1] / total : 0;
        const top3Sum = top.reduce((s, [, c]) => s + c, 0);
        const top3Share = total > 0 ? top3Sum / total : 0;
        const maxRouteCount = sortedRoutes[0] ? sortedRoutes[0][1] : 0;
        return {
          ...p,
          totalFlights: total,
          uniqueRoutes: p.routeCount.size,
          topRoutes: top,
          topRouteShare,
          top3Share,
          maxRouteCount,
        };
      });
  }, [filteredFlights]);

  const sortedPersonStats = useMemo(() => {
    const arr = [...personStats];
    if (sortMode === 'top_route') {
      arr.sort((a, b) => b.maxRouteCount - a.maxRouteCount || b.totalFlights - a.totalFlights);
    } else {
      arr.sort((a, b) => b.totalFlights - a.totalFlights);
    }
    return arr;
  }, [personStats, sortMode]);

  const concentrationOne = useMemo(
    () => personStats.filter((p) => p.totalFlights >= 5 && p.topRouteShare > 0.3),
    [personStats]
  );
  const concentrationThree = useMemo(
    () => personStats.filter((p) => p.totalFlights >= 5 && p.top3Share > 0.3),
    [personStats]
  );

  const chartData = useMemo(
    () =>
      sortedPersonStats.slice(0, 15).map((p) => ({
        name: p.full_name.split(' ').slice(0, 2).join(' '),
        flights: p.totalFlights,
        routes: p.uniqueRoutes,
      })),
    [sortedPersonStats]
  );

  const selectedPersonData = useMemo(
    () => (selectedPerson ? personStats.find((p) => p.full_name === selectedPerson) : null),
    [selectedPerson, personStats]
  );

  // Сотрудники / маршруты с дополнительным локальным фильтром периода (для drill-down)
  const drillFilteredFlights = useMemo(() => {
    const fromStr = drillFrom ? drillFrom.toISOString().slice(0, 10) : null;
    const toStr = drillTo ? drillTo.toISOString().slice(0, 10) : null;
    return filteredFlights.filter((f) => {
      if (drillMode === 'year' && drillYear) {
        if (!f.departure_date || !f.departure_date.startsWith(drillYear)) return false;
      }
      if (drillMode === 'custom' && (fromStr || toStr)) {
        if (!f.departure_date) return false;
        if (fromStr && f.departure_date < fromStr) return false;
        if (toStr && f.departure_date > toStr) return false;
      }
      return true;
    });
  }, [filteredFlights, drillMode, drillYear, drillFrom, drillTo]);

  const drillEmployees = useMemo(() => {
    const map = new Map<string, { full_name: string; position: string | null; tab_number: string | null; category: string; flights: number; routes: Set<string>; }>();
    drillFilteredFlights.forEach((f) => {
      if (!map.has(f.full_name)) {
        map.set(f.full_name, { full_name: f.full_name, position: f.position, tab_number: f.tab_number, category: f.crew_category, flights: 0, routes: new Set() });
      }
      const e = map.get(f.full_name)!;
      e.flights += 1;
      if (f.port_departure && f.port_arrival) {
        e.routes.add([f.port_departure.toUpperCase(), f.port_arrival.toUpperCase()].sort().join(' ↔ '));
      }
    });
    return Array.from(map.values())
      .map((e) => ({ ...e, uniqueRoutes: e.routes.size }))
      .sort((a, b) => b.flights - a.flights);
  }, [drillFilteredFlights]);

  const drillRoutes = useMemo(() => {
    const map = new Map<string, { route: string; flights: number; people: Set<string>; }>();
    drillFilteredFlights.forEach((f) => {
      if (!f.port_departure || !f.port_arrival) return;
      const key = [f.port_departure.toUpperCase(), f.port_arrival.toUpperCase()].sort().join(' ↔ ');
      if (!map.has(key)) map.set(key, { route: key, flights: 0, people: new Set() });
      const r = map.get(key)!;
      r.flights += 1;
      r.people.add(f.full_name);
    });
    return Array.from(map.values())
      .map((r) => ({ route: r.route, flights: r.flights, peopleCount: r.people.size }))
      .sort((a, b) => b.flights - a.flights);
  }, [drillFilteredFlights]);

  const drillYearsAvailable = useMemo(() => {
    const set = new Set<string>();
    filteredFlights.forEach((f) => { if (f.departure_date) set.add(f.departure_date.slice(0, 4)); });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [filteredFlights]);

  const resetDrillFilter = () => { setDrillMode('all'); setDrillYear(''); setDrillFrom(undefined); setDrillTo(undefined); };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary" />
            VI. Модуль KPI
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Аналитика рабочего времени и маршрутов экипажа
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            const cat = (fileInputRef.current?.dataset.category as 'pilot' | 'cabin' | '' | undefined) || 'pilot';
            handleFile(f, cat as 'pilot' | 'cabin');
          }
        }}
      />

      <Tabs defaultValue="routes" className="w-full">
       
        <TabsList>
          <TabsTrigger value="time">Time</TabsTrigger>
          <TabsTrigger value="routes">Routes</TabsTrigger>
          <TabsTrigger value="three">3х3</TabsTrigger>
          <TabsTrigger value="ffs">FFS</TabsTrigger>
          <TabsTrigger value="vacation">Отпуск</TabsTrigger>
        </TabsList>

        <TabsContent value="ffs" className="mt-4">
          <FFSTab />
        </TabsContent>

        <TabsContent value="vacation" className="mt-4">
          <VacationTab visible={true} />
        </TabsContent>

        {/* === ROUTES === */}
        <TabsContent value="routes" className="space-y-4 mt-4">
          {/* Переключатель категории и действия */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-border p-1 bg-muted/30">
              {(['all', 'pilot', 'cabin'] as CrewCategory[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCrewFilter(c)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${
                    crewFilter === c
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {c === 'all' && <Users className="w-4 h-4" />}
                  {c === 'pilot' && <Plane className="w-4 h-4" />}
                  {c === 'cabin' && <Users className="w-4 h-4" />}
                  {c === 'all' ? 'Вместе' : c === 'pilot' ? 'Пилоты' : 'Бортпроводники'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {crewFilter !== 'cabin' && (
                <div className="inline-flex rounded-lg border border-border p-1 bg-muted/30">
                  {(['all', 'airbus', 'boeing'] as const).map((a) => (
                    <button
                      key={a}
                      onClick={() => setAircraftFilter(a)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        aircraftFilter === a
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {a === 'all' ? 'Все ВС' : a === 'airbus' ? 'Airbus' : 'Boeing'}
                    </button>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none px-2 py-1.5 rounded-md border border-border bg-muted/30">
                <input
                  type="checkbox"
                  checked={onlyRegistered}
                  onChange={(e) => setOnlyRegistered(e.target.checked)}
                  className="accent-primary"
                />
                Только действующие сотрудники
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Фільтр за періодом */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Filter className="w-4 h-4 mr-2" />
                    {periodMode === 'all' && 'Весь период'}
                    {periodMode === 'year' && (periodYear ? `Год: ${periodYear}` : 'Год')}
                    {periodMode === 'custom' && (
                      periodFrom || periodTo
                        ? `${periodFrom ? periodFrom.toLocaleDateString('ru-RU') : '…'} — ${periodTo ? periodTo.toLocaleDateString('ru-RU') : '…'}`
                        : 'Период'
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-4 space-y-3" align="end">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Фильтр по периоду</Label>
                    {periodMode !== 'all' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setPeriodMode('all');
                          setPeriodYear('');
                          setPeriodFrom(undefined);
                          setPeriodTo(undefined);
                        }}
                      >
                        <X className="w-3 h-3 mr-1" /> Сброс
                      </Button>
                    )}
                  </div>
                  <Select value={periodMode} onValueChange={(v: any) => setPeriodMode(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Весь период</SelectItem>
                      <SelectItem value="year">По году</SelectItem>
                      <SelectItem value="custom">Произвольный период</SelectItem>
                    </SelectContent>
                  </Select>

                  {periodMode === 'year' && (
                    <Select value={periodYear} onValueChange={setPeriodYear}>
                      <SelectTrigger><SelectValue placeholder="Выберите год" /></SelectTrigger>
                      <SelectContent>
                        {availableYears.length === 0 && (
                          <SelectItem value="__none" disabled>Нет данных</SelectItem>
                        )}
                        {availableYears.map((y) => (
                          <SelectItem key={y} value={y}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {periodMode === 'custom' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">С</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className={cn('w-full justify-start font-normal', !periodFrom && 'text-muted-foreground')}>
                              <CalendarIcon className="w-3 h-3 mr-2" />
                              {periodFrom ? periodFrom.toLocaleDateString('ru-RU') : '—'}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={periodFrom} onSelect={setPeriodFrom} initialFocus className={cn('p-3 pointer-events-auto')} />
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">По</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className={cn('w-full justify-start font-normal', !periodTo && 'text-muted-foreground')}>
                              <CalendarIcon className="w-3 h-3 mr-2" />
                              {periodTo ? periodTo.toLocaleDateString('ru-RU') : '—'}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={periodTo} onSelect={setPeriodTo} initialFocus className={cn('p-3 pointer-events-auto')} />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  )}
                </PopoverContent>
              </Popover>

              {/* Единая кнопка управления файлами */}
              <Button
                onClick={() => openFilesDialog(crewFilter === 'cabin' ? 'cabin' : 'pilot')}
                disabled={importing}
              >
                <FolderOpen className="w-4 h-4 mr-2" />
                Управление файлами
              </Button>
            </div>
          </div>

          {loading ? (
            <Card className="p-12 text-center">
              <RefreshCw className="w-12 h-12 mx-auto text-muted-foreground mb-4 animate-spin" />
              <h3 className="text-lg font-semibold mb-2">Загружаю сохранённые данные</h3>
              <p className="text-sm text-muted-foreground">
                Информация из ранее загруженных файлов подтягивается из базы.
              </p>
            </Card>
          ) : flights.length === 0 ? (
            <Card className="p-12 text-center">
              <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Данные ещё не загружены</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Загрузите Excel-таблицу с рейсами экипажа отдельно для пилотов и бортпроводников. Поддерживаются .xlsx, .xls и .csv
              </p>
              <p className="text-xs text-muted-foreground">
                Ожидаемые колонки: ФИО, Таб.№, Должность, Вылет/дата, Вылет/Время, Прилет/дата,
                Прилет/Время, Номер рейса, Тип ВС, Порт вылета, Порт прилета, Налёт, Налёт ночь,
                Рабочее время, Роль, Обязанность, КВС/СБЭ
              </p>
            </Card>
          ) : (
            <>
              {/* Сводка */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    Всего рейсов
                  </p>
                  <p className="text-2xl font-bold mt-1">{filteredFlights.length}</p>
                </Card>
                <Card
                  className="p-4 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => { resetDrillFilter(); setEmployeesOpen(true); }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">
                        Сотрудников
                      </p>
                      <p className="text-2xl font-bold mt-1">{personStats.length}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </Card>
                <Card
                  className="p-4 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => { resetDrillFilter(); setRoutesOpen(true); }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">
                        Уникальных маршрутов
                      </p>
                      <p className="text-2xl font-bold mt-1">
                        {new Set(
                          filteredFlights
                            .filter((f) => f.port_departure && f.port_arrival)
                            .map((f) =>
                              [f.port_departure!.toUpperCase(), f.port_arrival!.toUpperCase()]
                                .sort()
                                .join('-')
                            )
                        ).size}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    Среднее рейсов/чел.
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    {personStats.length
                      ? Math.round(filteredFlights.length / personStats.length)
                      : 0}
                  </p>
                </Card>
              </div>

              {/* Концентрация по маршрутам */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card
                  className="p-4 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => concentrationOne.length && setConcentrationOpen('one')}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">
                        &gt;30% рейсов на одном маршруте
                      </p>
                      <p className="text-2xl font-bold mt-1">{concentrationOne.length}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        чел. с возможной фиксацией на одном маршруте
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </Card>
                <Card
                  className="p-4 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => concentrationThree.length && setConcentrationOpen('three')}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">
                        &gt;30% рейсов на трёх маршрутах
                      </p>
                      <p className="text-2xl font-bold mt-1">{concentrationThree.length}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        чел. летают преимущественно на 3 маршрутах
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </Card>
              </div>
              <Card className="p-6">
                <h3 className="text-base font-semibold mb-4">
                  Топ-15 сотрудников по количеству рейсов
                </h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 60, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="name"
                        angle={-35}
                        textAnchor="end"
                        height={70}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 8,
                        }}
                      />
                      <Bar dataKey="flights" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="Рейсов" />
                      <Bar dataKey="routes" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} name="Маршрутов" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Поиск + сортировка */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative max-w-md flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Поиск по фамилии..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={sortMode} onValueChange={(v: any) => setSortMode(v)}>
                  <SelectTrigger className="w-[280px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="flights">Больше всего рейсов за период</SelectItem>
                    <SelectItem value="top_route">Больше всего повторов одного маршрута</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Список людей */}
              <Card className="overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ФИО</TableHead>
                      <TableHead>Таб.№</TableHead>
                      <TableHead>Должность</TableHead>
                      <TableHead className="text-center">Всего рейсов</TableHead>
                      <TableHead className="text-center">Маршрутов</TableHead>
                      <TableHead className="text-center">Макс. на 1 маршруте</TableHead>
                      <TableHead>Топ-3 маршрута</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedPersonStats.map((p) => (
                      <TableRow
                        key={p.full_name}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedPerson(p.full_name);
                          setDetailOpen(true);
                        }}
                      >
                        <TableCell className="font-medium">{p.full_name}</TableCell>
                        <TableCell className="text-muted-foreground">{p.tab_number || '—'}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{p.position || '—'}</Badge>
                        </TableCell>
                        <TableCell className="text-center font-semibold">{p.totalFlights}</TableCell>
                        <TableCell className="text-center">{p.uniqueRoutes}</TableCell>
                        <TableCell className="text-center">
                          {p.maxRouteCount > 0 ? (
                            <span className={cn(
                              'font-semibold',
                              p.topRouteShare > 0.3 && 'text-destructive'
                            )}>
                              {p.maxRouteCount}
                              <span className="text-xs text-muted-foreground ml-1">
                                ({Math.round(p.topRouteShare * 100)}%)
                              </span>
                            </span>
                          ) : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {p.topRoutes.map(([route, cnt]) => (
                              <Badge key={route} variant="secondary" className="text-xs">
                                {route} · {cnt}
                              </Badge>
                            ))}
                            {p.topRoutes.length === 0 && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ))}
                    {sortedPersonStats.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                          Нет данных по выбранному фильтру
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            </>
          )}
        </TabsContent>

        {/* === TIME === */}
        <TabsContent value="time" className="mt-4">
          <TimeTab visible={true} />
        </TabsContent>

        {/* === 3x3 === */}
        <TabsContent value="three" className="mt-4">
          <ThreeByThreeTab visible={true} />
        </TabsContent>
      </Tabs>

      {/* Детали по человеку */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-5xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{selectedPersonData?.full_name}</DialogTitle>
          </DialogHeader>
          {selectedPersonData && (
            <div className="space-y-4 overflow-y-auto">
              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Таб.№: </span>
                  <span className="font-medium">{selectedPersonData.tab_number || '—'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Должность: </span>
                  <span className="font-medium">{selectedPersonData.position || '—'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Всего рейсов: </span>
                  <span className="font-medium">{selectedPersonData.totalFlights}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Уникальных маршрутов: </span>
                  <span className="font-medium">{selectedPersonData.uniqueRoutes}</span>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">Топ-3 маршрута</h4>
                <div className="flex gap-2">
                  {selectedPersonData.topRoutes.map(([route, cnt]) => (
                    <Badge key={route} className="text-sm">
                      {route} — {cnt} рейсов
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">Все рейсы</h4>
                <div className="border border-border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Дата</TableHead>
                        <TableHead>Рейс</TableHead>
                        <TableHead>Маршрут</TableHead>
                        <TableHead>Тип ВС</TableHead>
                        <TableHead>Налёт</TableHead>
                        <TableHead>Роль</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedPersonData.flights
                        .sort((a, b) =>
                          (b.departure_date || '').localeCompare(a.departure_date || '')
                        )
                        .map((f) => (
                          <TableRow key={f.id}>
                            <TableCell className="text-xs">
                              {f.departure_date}
                              {f.departure_time && ` ${f.departure_time}`}
                            </TableCell>
                            <TableCell className="font-medium">{f.flight_number || '—'}</TableCell>
                            <TableCell>
                              {f.port_departure} → {f.port_arrival}
                            </TableCell>
                            <TableCell>{f.aircraft_type || '—'}</TableCell>
                            <TableCell>{f.flight_hours || '—'}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">
                                {f.role || f.duty || '—'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Концентрация по маршрутам — список */}
      <Dialog open={concentrationOpen !== null} onOpenChange={(o) => !o && setConcentrationOpen(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {concentrationOpen === 'one'
                ? 'Сотрудники с >30% рейсов на одном маршруте'
                : 'Сотрудники с >30% рейсов на трёх маршрутах'}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ФИО</TableHead>
                  <TableHead>Должность</TableHead>
                  <TableHead className="text-center">Всего</TableHead>
                  <TableHead className="text-center">Доля</TableHead>
                  <TableHead>Маршрут(ы)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(concentrationOpen === 'one'
                  ? [...concentrationOne].sort((a, b) => b.topRouteShare - a.topRouteShare)
                  : concentrationOpen === 'three'
                    ? [...concentrationThree].sort((a, b) => b.top3Share - a.top3Share)
                    : []
                ).map((p) => {
                  const share = concentrationOpen === 'one' ? p.topRouteShare : p.top3Share;
                  const routes = concentrationOpen === 'one' ? p.topRoutes.slice(0, 1) : p.topRoutes;
                  return (
                    <TableRow
                      key={p.full_name}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelectedPerson(p.full_name);
                        setConcentrationOpen(null);
                        setDetailOpen(true);
                      }}
                    >
                      <TableCell className="font-medium">{p.full_name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.position || '—'}</TableCell>
                      <TableCell className="text-center">{p.totalFlights}</TableCell>
                      <TableCell className="text-center font-semibold text-destructive">
                        {Math.round(share * 100)}%
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {routes.map(([r, c]) => (
                            <Badge key={r} variant="secondary" className="text-xs">{r} · {c}</Badge>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Менеджер файлов с подвкладками */}
      <Dialog open={filesDialogOpen} onOpenChange={setFilesDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-primary" />
              Управление файлами KPI
            </DialogTitle>
          </DialogHeader>

          <Tabs
            value={filesDialogCategory}
            onValueChange={(v) => setFilesDialogCategory(v as 'pilot' | 'cabin')}
            className="flex-1 overflow-hidden flex flex-col"
          >
            <TabsList className="grid grid-cols-2 w-full max-w-md">
              <TabsTrigger value="pilot" className="gap-2">
                <Plane className="w-4 h-4" />
                Пилоты
                <Badge variant="secondary" className="ml-1">
                  {uploads.filter((u) => u.crew_category === 'pilot').length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="cabin" className="gap-2">
                <Users className="w-4 h-4" />
                Бортпроводники
                <Badge variant="secondary" className="ml-1">
                  {uploads.filter((u) => u.crew_category === 'cabin').length}
                </Badge>
              </TabsTrigger>
            </TabsList>

            {(['pilot', 'cabin'] as const).map((cat) => (
              <TabsContent key={cat} value={cat} className="flex-1 overflow-hidden flex flex-col mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
                  <p className="text-sm text-muted-foreground">
                    Каждый файл хранится отдельно — можно удалить любой и загрузить новый.
                  </p>
                  <Button onClick={() => triggerFilePicker(cat)} disabled={importing} size="sm">
                    <Upload className="w-4 h-4 mr-2" />
                    {importing ? 'Загрузка...' : 'Загрузить файл'}
                  </Button>
                </div>

                <div className="overflow-y-auto flex-1">
                  {uploads.filter((u) => u.crew_category === cat).length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 opacity-40" />
                      <p className="text-sm">Файлы ещё не загружены</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Название файла</TableHead>
                          <TableHead className="text-center">Записей</TableHead>
                          <TableHead>Дата загрузки</TableHead>
                          <TableHead className="w-12" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {uploads
                          .filter((u) => u.crew_category === cat)
                          .map((u) => (
                            <TableRow key={u.id}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  <FileSpreadsheet className="w-4 h-4 text-muted-foreground shrink-0" />
                                  <span className="truncate max-w-[280px]">{u.file_name}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="secondary">{u.records_count.toLocaleString('ru-RU')}</Badge>
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">
                                {new Date(u.uploaded_at).toLocaleString('ru-RU')}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => deleteUpload(u.id)}
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Drill-down: Сотрудники */}
      <Dialog open={employeesOpen} onOpenChange={setEmployeesOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Сотрудники — детально
            </DialogTitle>
          </DialogHeader>
          <DrillFilter
            mode={drillMode} setMode={setDrillMode}
            year={drillYear} setYear={setDrillYear}
            from={drillFrom} setFrom={setDrillFrom}
            to={drillTo} setTo={setDrillTo}
            years={drillYearsAvailable}
            onReset={resetDrillFilter}
          />
          <div className="overflow-y-auto flex-1">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ФИО</TableHead>
                  <TableHead>Таб.№</TableHead>
                  <TableHead>Должность</TableHead>
                  <TableHead className="text-center">Рейсов</TableHead>
                  <TableHead className="text-center">Маршрутов</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {drillEmployees.map((e) => (
                  <TableRow
                    key={e.full_name}
                    className="cursor-pointer"
                    onClick={() => { setSelectedPerson(e.full_name); setEmployeesOpen(false); setDetailOpen(true); }}
                  >
                    <TableCell className="font-medium">{e.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">{e.tab_number || '—'}</TableCell>
                    <TableCell><Badge variant="outline">{e.position || '—'}</Badge></TableCell>
                    <TableCell className="text-center font-semibold">{e.flights}</TableCell>
                    <TableCell className="text-center">{e.uniqueRoutes}</TableCell>
                    <TableCell><ChevronRight className="w-4 h-4 text-muted-foreground" /></TableCell>
                  </TableRow>
                ))}
                {drillEmployees.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Нет данных</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Drill-down: Уникальные маршруты */}
      <Dialog open={routesOpen} onOpenChange={setRoutesOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plane className="w-5 h-5 text-primary" />
              Уникальные маршруты — детально
            </DialogTitle>
          </DialogHeader>
          <DrillFilter
            mode={drillMode} setMode={setDrillMode}
            year={drillYear} setYear={setDrillYear}
            from={drillFrom} setFrom={setDrillFrom}
            to={drillTo} setTo={setDrillTo}
            years={drillYearsAvailable}
            onReset={resetDrillFilter}
          />
          <div className="overflow-y-auto flex-1">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Маршрут</TableHead>
                  <TableHead className="text-center">Всего рейсов</TableHead>
                  <TableHead className="text-center">Сотрудников</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drillRoutes.map((r) => (
                  <TableRow key={r.route}>
                    <TableCell className="font-medium">{r.route}</TableCell>
                    <TableCell className="text-center font-semibold">{r.flights}</TableCell>
                    <TableCell className="text-center">{r.peopleCount}</TableCell>
                  </TableRow>
                ))}
                {drillRoutes.length === 0 && (
                  <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Нет данных</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default KPI;
