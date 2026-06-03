import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarUI } from '@/components/ui/calendar';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import {
  CalendarDays, AlertTriangle, Upload, FolderOpen, Trash2, FileSpreadsheet, Plane,
  BarChart3, GraduationCap, CalendarIcon, Search, Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type Group = 'all' | 'airbus' | 'boeing';
type Kind = 'executed' | 'planned';

const GROUP_LABEL: Record<Exclude<Group, 'all'>, string> = { airbus: 'Airbus', boeing: 'Boeing' };
const KIND_LABEL: Record<Kind, string> = { executed: 'Исполнено', planned: 'План' };
const MONTH_NAMES = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

const norm = (s: any) => String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/^\ufeff/, '').trim();

const parseExcelDate = (v: any): string | null => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
  }
  const s = String(v).trim();
  const m = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);
  if (m) {
    let [, dd, mm, yy] = m;
    if (yy.length === 2) yy = '20' + yy;
    return `${yy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return null;
};

// ===== Types =====
interface FutureRecord {
  id: string; upload_id: string | null; aircraft_group: string;
  full_name: string; valid_to: string | null; doc_name: string | null; vs_type: string | null;
}
interface FutureUpload {
  id: string; file_name: string; aircraft_group: string; records_count: number; uploaded_at: string;
}
interface ExecRecord {
  id: string; upload_id: string | null; aircraft_group: string;
  full_name: string; position: string | null; subtype: string;
  valid_from: string | null; valid_to: string | null; grade: string | null; examiner: string | null;
}
interface ExecUpload {
  id: string; file_name: string; aircraft_group: string; records_count: number; uploaded_at: string;
}

export const FFSPlanTab: React.FC = () => {
  const [futureRecords, setFutureRecords] = useState<FutureRecord[]>([]);
  const [futureUploads, setFutureUploads] = useState<FutureUpload[]>([]);
  const [execRecords, setExecRecords] = useState<ExecRecord[]>([]);
  const [execUploads, setExecUploads] = useState<ExecUpload[]>([]);

  const [group, setGroup] = useState<Group>('all');
  const [kind, setKind] = useState<Kind>('planned');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [calendarView, setCalendarView] = useState<'month' | 'year'>('month');
  const [monthIdx, setMonthIdx] = useState<number>(new Date().getMonth());
  const [openDay, setOpenDay] = useState<string | null>(null);

  const [filesOpen, setFilesOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsFrom, setAnalyticsFrom] = useState<Date | undefined>();
  const [analyticsTo, setAnalyticsTo] = useState<Date | undefined>();
  const [openMonth, setOpenMonth] = useState<number | null>(null);
  const [selectedExaminer, setSelectedExaminer] = useState<string | null>(null);

  // Calendar filters (above calendar)
  const [calSearch, setCalSearch] = useState('');
  const [calVsFilter, setCalVsFilter] = useState<string>('all');

  // List filters (below calendar)
  const [listSearch, setListSearch] = useState('');
  const [listDateFrom, setListDateFrom] = useState<Date | undefined>();
  const [listDateTo, setListDateTo] = useState<Date | undefined>();
  const [listVsFilter, setListVsFilter] = useState<string>('all');
  const [listDocFilter, setListDocFilter] = useState<string>('all');

  // Upload dialog
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dlgGroup, setDlgGroup] = useState<Exclude<Group, 'all'>>('airbus');
  const [dlgKind, setDlgKind] = useState<Kind>('planned');
  const [periodFrom, setPeriodFrom] = useState<Date | undefined>();
  const [periodTo, setPeriodTo] = useState<Date | undefined>();
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const [fr, fu, er, eu] = await Promise.all([
      supabase.from('ffs_future_records')
        .select('id,upload_id,aircraft_group,full_name,valid_to,doc_name,vs_type')
        .order('valid_to', { ascending: true }).limit(20000),
      supabase.from('ffs_future_uploads').select('*').order('uploaded_at', { ascending: false }),
      supabase.from('ffs_records')
        .select('id,upload_id,aircraft_group,full_name,position,subtype,valid_from,valid_to,grade,examiner')
        .order('valid_from', { ascending: false }).limit(20000),
      supabase.from('ffs_uploads').select('*').order('uploaded_at', { ascending: false }),
    ]);
    setFutureRecords((fr.data || []) as FutureRecord[]);
    setFutureUploads((fu.data || []) as FutureUpload[]);
    setExecRecords((er.data || []) as ExecRecord[]);
    setExecUploads((eu.data || []) as ExecUpload[]);
  };
  useEffect(() => { load(); }, []);

  // === Календарь ===
  const filteredFuture = useMemo(
    () => futureRecords.filter(r => group === 'all' || r.aircraft_group === group),
    [futureRecords, group]
  );
  const filteredExec = useMemo(
    () => execRecords.filter(r => group === 'all' || r.aircraft_group === group),
    [execRecords, group]
  );

  const years = useMemo(() => {
    const set = new Set<number>();
    const src = kind === 'planned' ? filteredFuture.map(r => r.valid_to) : filteredExec.map(r => r.valid_from);
    src.forEach(d => { if (d) set.add(new Date(d).getFullYear()); });
    set.add(new Date().getFullYear());
    return Array.from(set).sort();
  }, [filteredFuture, filteredExec, kind]);

  // Source for calendar (group + search + VS type)
  const calSource = useMemo(() => {
    const isPlanned = kind === 'planned';
    const src: any[] = isPlanned ? filteredFuture : filteredExec;
    const q = norm(calSearch);
    return src.filter(r => {
      const vs = ((isPlanned ? r.vs_type : r.subtype) || '').trim();
      if (calVsFilter !== 'all' && vs !== calVsFilter) return false;
      if (q && !norm(r.full_name).includes(q)) return false;
      return true;
    });
  }, [filteredFuture, filteredExec, kind, calSearch, calVsFilter]);

  const calVsValues = useMemo(() => {
    const isPlanned = kind === 'planned';
    const src: any[] = isPlanned ? filteredFuture : filteredExec;
    const set = new Set<string>();
    src.forEach(r => {
      const vs = ((isPlanned ? r.vs_type : r.subtype) || '').trim();
      if (vs) set.add(vs);
    });
    return Array.from(set).sort();
  }, [filteredFuture, filteredExec, kind]);

  const months = useMemo(() => {
    const isPlanned = kind === 'planned';
    const dateField = isPlanned ? 'valid_to' : 'valid_from';
    const arr: { key: string; name: string; date: string }[][] = Array.from({ length: 12 }, () => []);
    calSource.forEach(r => {
      const v = r[dateField];
      if (!v) return;
      const d = new Date(v);
      if (d.getFullYear() !== year) return;
      arr[d.getMonth()].push({ key: r.id, name: r.full_name, date: v });
    });
    arr.forEach(m => m.sort((a, b) => a.date.localeCompare(b.date)));
    return arr;
  }, [calSource, kind, year]);

  // === Аналитика (копия KPI FFS) ===
  const analyticsExec = useMemo(() => {
    const fromS = analyticsFrom ? format(analyticsFrom, 'yyyy-MM-dd') : null;
    const toS = analyticsTo ? format(analyticsTo, 'yyyy-MM-dd') : null;
    if (!fromS && !toS) return filteredExec;
    return filteredExec.filter(r => {
      if (!r.valid_from) return false;
      if (fromS && r.valid_from < fromS) return false;
      if (toS && r.valid_from > toS) return false;
      return true;
    });
  }, [filteredExec, analyticsFrom, analyticsTo]);

  const examinerStats = useMemo(() => {
    const map = new Map<string, ExecRecord[]>();
    analyticsExec.forEach(r => {
      const ex = (r.examiner || '').trim();
      if (!ex) return;
      if (!map.has(ex)) map.set(ex, []);
      map.get(ex)!.push(r);
    });
    return Array.from(map.entries())
      .map(([examiner, recs]) => ({ examiner, count: recs.length, records: recs }))
      .sort((a, b) => b.count - a.count);
  }, [analyticsExec]);

  const chartData = useMemo(() => {
    const monthsSet = new Set<string>();
    const byExaminer = new Map<string, Map<string, number>>();
    analyticsExec.forEach(r => {
      if (!r.valid_from || !r.examiner) return;
      const m = r.valid_from.slice(0, 7);
      monthsSet.add(m);
      const ex = r.examiner.trim();
      if (!byExaminer.has(ex)) byExaminer.set(ex, new Map());
      const em = byExaminer.get(ex)!;
      em.set(m, (em.get(m) || 0) + 1);
    });
    const sortedMonths = Array.from(monthsSet).sort();
    const examiners = Array.from(byExaminer.keys()).sort();
    const data = sortedMonths.map(m => {
      const row: any = { month: m.slice(2).replace('-', '/') };
      examiners.forEach(ex => { row[ex] = byExaminer.get(ex)!.get(m) || 0; });
      return row;
    });
    return { data, examiners };
  }, [analyticsExec]);

  const lineColors = [
    'hsl(var(--primary))', 'hsl(220 70% 50%)', 'hsl(160 60% 45%)', 'hsl(30 80% 55%)',
    'hsl(280 65% 60%)', 'hsl(340 75% 55%)', 'hsl(190 70% 45%)', 'hsl(50 85% 50%)',
    'hsl(120 50% 45%)', 'hsl(15 80% 55%)', 'hsl(250 60% 60%)', 'hsl(180 65% 40%)',
  ];

  // === Загрузка файла ===
  const openUploadDialog = () => {
    setPendingFile(null);
    setDlgGroup(group === 'all' ? 'airbus' : group);
    setDlgKind(kind);
    setPeriodFrom(undefined); setPeriodTo(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setUploadOpen(true);
  };

  const parseAndImport = async () => {
    if (!pendingFile) return;
    setImporting(true);
    try {
      const buf = await pendingFile.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rows.length < 2) { toast.error('Файл пустой'); return; }

      let headerRowIdx = 0;
      for (let i = 0; i < Math.min(5, rows.length); i++) {
        const joined = rows[i].map(c => norm(c)).join('|');
        if (joined.includes('сотрудник') || joined.includes('фио') || joined.includes('действ')) {
          headerRowIdx = i; break;
        }
      }
      const headers = rows[headerRowIdx].map((h: any) => norm(h));
      const findIdx = (...keys: string[]) => headers.findIndex(h => keys.some(k => h.includes(k)));
      const idx = {
        name: findIdx('сотрудник', 'фио', 'ф.и.о'),
        qual: findIdx('квалификац'),
        name_doc: findIdx('наименован'),
        vs: headers.findIndex(h => h.includes('тип') && h.includes('вс')),
        from: headers.findIndex(h => (h.includes('действ.с') || h.includes('дейст.с') || h.includes('действ с')) && !h.includes('до') && !h.includes('по')),
        to: headers.findIndex(h => h.includes('действ.по') || h.includes('дейст.по') || h.includes('действ.до') || h.includes('дейст.до') || h.includes('действ по')),
        note: findIdx('примечан'),
        org: findIdx('организац'),
      };
      if (idx.name < 0) { toast.error('Не найдена колонка «Сотрудник/ФИО»'); return; }

      if (dlgKind === 'planned') {
        const { data: upload, error: upErr } = await supabase
          .from('ffs_future_uploads')
          .insert({ file_name: pendingFile.name, aircraft_group: dlgGroup, records_count: 0 })
          .select().single();
        if (upErr || !upload) { toast.error('Ошибка: ' + (upErr?.message || '')); return; }

        const inserts: any[] = [];
        for (const r of rows.slice(headerRowIdx + 1)) {
          if (!r.some((c: any) => c !== '')) continue;
          const fullName = String(r[idx.name] || '').trim();
          if (!fullName) continue;
          inserts.push({
            upload_id: upload.id,
            aircraft_group: dlgGroup,
            full_name: fullName,
            position: idx.qual >= 0 ? String(r[idx.qual] || '').trim() || null : null,
            qualification: idx.qual >= 0 ? String(r[idx.qual] || '').trim() || null : null,
            doc_name: idx.name_doc >= 0 ? String(r[idx.name_doc] || '').trim() || null : null,
            vs_type: idx.vs >= 0 ? String(r[idx.vs] || '').trim() || null : null,
            valid_from: idx.from >= 0 ? parseExcelDate(r[idx.from]) : null,
            valid_to: idx.to >= 0 ? parseExcelDate(r[idx.to]) : null,
            note: idx.note >= 0 ? String(r[idx.note] || '').trim() || null : null,
            organization: idx.org >= 0 ? String(r[idx.org] || '').trim() || null : null,
          });
        }
        let inserted = 0;
        for (let i = 0; i < inserts.length; i += 500) {
          const batch = inserts.slice(i, i + 500);
          const { error } = await supabase.from('ffs_future_records').insert(batch);
          if (error) { toast.error('Ошибка импорта: ' + error.message); break; }
          inserted += batch.length;
        }
        await supabase.from('ffs_future_uploads').update({ records_count: inserted }).eq('id', upload.id);
        toast.success(`Импортировано ${inserted} записей (План)`);
      } else {
        const { data: upload, error: upErr } = await supabase
          .from('ffs_uploads')
          .insert({ file_name: pendingFile.name, aircraft_group: dlgGroup, records_count: 0 })
          .select().single();
        if (upErr || !upload) { toast.error('Ошибка: ' + (upErr?.message || '')); return; }

        const inserts: any[] = [];
        for (const r of rows.slice(headerRowIdx + 1)) {
          if (!r.some((c: any) => c !== '')) continue;
          const fullName = String(r[idx.name] || '').trim();
          if (!fullName) continue;
          const subtype = (idx.vs >= 0 ? String(r[idx.vs] || '').trim() : '') || 'general';
          inserts.push({
            upload_id: upload.id,
            aircraft_group: dlgGroup,
            full_name: fullName,
            position: idx.qual >= 0 ? String(r[idx.qual] || '').trim() || null : null,
            subtype,
            valid_from: idx.from >= 0 ? parseExcelDate(r[idx.from]) : null,
            valid_to: idx.to >= 0 ? parseExcelDate(r[idx.to]) : null,
            grade: idx.note >= 0 ? String(r[idx.note] || '').trim() || null : null,
            examiner: idx.org >= 0 ? String(r[idx.org] || '').trim() || null : null,
          });
        }
        let inserted = 0;
        for (let i = 0; i < inserts.length; i += 500) {
          const batch = inserts.slice(i, i + 500);
          const { error } = await supabase.from('ffs_records').insert(batch);
          if (error) { toast.error('Ошибка импорта: ' + error.message); break; }
          inserted += batch.length;
        }
        await supabase.from('ffs_uploads').update({ records_count: inserted }).eq('id', upload.id);
        toast.success(`Импортировано ${inserted} записей (Исполнено)`);
      }

      setGroup(dlgGroup);
      setKind(dlgKind);
      await load();
      setUploadOpen(false);
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: string, isFuture: boolean) => {
    if (!confirm('Удалить загрузку и все её записи?')) return;
    if (isFuture) {
      await supabase.from('ffs_future_records').delete().eq('upload_id', id);
      await supabase.from('ffs_future_uploads').delete().eq('id', id);
    } else {
      await supabase.from('ffs_records').delete().eq('upload_id', id);
      await supabase.from('ffs_uploads').delete().eq('id', id);
    }
    await load();
  };

  const today = new Date();

  return (
    <div className="px-6 py-4 max-w-[1600px] mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Tabs value={group} onValueChange={(v) => setGroup(v as Group)}>
            <TabsList>
              <TabsTrigger value="all">Все</TabsTrigger>
              <TabsTrigger value="airbus" className="gap-1.5"><Plane className="w-4 h-4" /> Airbus</TabsTrigger>
              <TabsTrigger value="boeing" className="gap-1.5"><Plane className="w-4 h-4" /> Boeing</TabsTrigger>
            </TabsList>
          </Tabs>
          <Tabs value={kind} onValueChange={(v) => setKind(v as Kind)}>
            <TabsList>
              <TabsTrigger value="executed">Исполнено</TabsTrigger>
              <TabsTrigger value="planned">План</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" size="sm" onClick={() => setAnalyticsOpen(true)} className="gap-1.5">
            <BarChart3 className="w-4 h-4" /> Аналитика
          </Button>
          <div className="flex items-center gap-1 border border-input rounded-md p-0.5">
            <Button
              size="sm"
              variant={calendarView === 'month' ? 'default' : 'ghost'}
              className="h-7 px-3 text-xs"
              onClick={() => setCalendarView('month')}
            >
              По месяцам
            </Button>
            <Button
              size="sm"
              variant={calendarView === 'year' ? 'default' : 'ghost'}
              className="h-7 px-3 text-xs"
              onClick={() => setCalendarView('year')}
            >
              На год
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setFilesOpen(true)} className="gap-1.5">
            <FolderOpen className="w-4 h-4" /> Файлы ({futureUploads.length + execUploads.length})
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) setPendingFile(f); }}
          />
          <Button onClick={openUploadDialog} className="gap-1.5">
            <Upload className="w-4 h-4" /> Загрузить файл
          </Button>
        </div>
      </div>



      {calendarView === 'year' ? (
      <Card className="p-4 border-border">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {MONTH_NAMES.map((name, mi) => {
            const items = months[mi];
            const isPast = year < today.getFullYear() || (year === today.getFullYear() && mi < today.getMonth());
            const isCurrent = year === today.getFullYear() && mi === today.getMonth();
            const danger = kind === 'planned' && !isCurrent && items.length > 0;
            return (
              <button
                key={mi}
                type="button"
                onClick={() => items.length > 0 && setOpenMonth(mi)}
                style={{ borderRadius: 0 }}
                className={cn(
                  'border rounded-none p-3 min-h-[150px] flex flex-col text-left transition',
                  items.length > 0 && 'hover:shadow-md cursor-pointer',
                  items.length === 0 && 'cursor-default',
                  isCurrent && 'border-primary bg-primary/5',
                  danger && 'border-destructive/40 bg-destructive/5',
                  !isCurrent && !danger && items.length > 0 && 'border-primary/30 bg-primary/5',
                  items.length === 0 && 'border-border bg-muted/30',
                  isPast && 'opacity-60'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm">{name}</span>
                  {items.length > 0 && (
                    <Badge variant={isCurrent ? 'default' : (danger ? 'destructive' : 'secondary')} className="text-[10px] h-5">
                      {items.length}
                    </Badge>
                  )}
                </div>
                {items.length === 0 ? (
                  <span className="text-xs text-muted-foreground mt-auto">—</span>
                ) : (
                  <ul className="space-y-1 text-xs">
                    {items.slice(0, 7).map((it, i) => (
                      <li key={i} className="flex items-start gap-1">
                        {kind === 'planned' && <AlertTriangle className="w-3 h-3 mt-0.5 text-destructive shrink-0" />}
                        <span className="truncate">
                          <span className="font-medium">{it.name}</span>
                          <span className="text-muted-foreground"> ({new Date(it.date).toLocaleDateString('ru-RU')})</span>
                        </span>
                      </li>
                    ))}
                    {items.length > 7 && (
                      <li className="text-primary font-medium">+ ещё {items.length - 7}</li>
                    )}
                  </ul>
                )}
              </button>
            );
          })}
        </div>
        {((kind === 'planned' && filteredFuture.length === 0) || (kind === 'executed' && filteredExec.length === 0)) && (
          <p className="text-center text-sm text-muted-foreground py-6">
            Записей пока нет — загрузите Excel.
          </p>
        )}
      </Card>
      ) : (() => {
        // ===== Month day-grid view =====
        const isPlanned = kind === 'planned';
        const dateField = isPlanned ? 'valid_to' : 'valid_from';
        const source: any[] = calSource;
        const byDay = new Map<string, any[]>();
        source.forEach(r => {
          const d = r[dateField];
          if (!d) return;
          const dt = new Date(d);
          if (dt.getFullYear() !== year || dt.getMonth() !== monthIdx) return;
          const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
          if (!byDay.has(key)) byDay.set(key, []);
          byDay.get(key)!.push(r);
        });

        const first = new Date(year, monthIdx, 1);
        const offset = (first.getDay() + 6) % 7;
        const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
        const weeksNeeded = Math.ceil((offset + daysInMonth) / 7);
        const start = new Date(year, monthIdx, 1 - offset);
        const grid: Date[] = [];
        const cur = new Date(start);
        for (let i = 0; i < weeksNeeded * 7; i++) {
          grid.push(new Date(cur));
          cur.setDate(cur.getDate() + 1);
        }

        const weekdayLabels = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
        const fmtKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const isSameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
        const monthTotal = Array.from(byDay.values()).reduce((s, arr) => s + arr.length, 0);

        const prev = () => {
          if (monthIdx === 0) { setYear(year - 1); setMonthIdx(11); } else setMonthIdx(monthIdx - 1);
        };
        const next = () => {
          if (monthIdx === 11) { setYear(year + 1); setMonthIdx(0); } else setMonthIdx(monthIdx + 1);
        };
        const goCurrent = () => {
          const n = new Date();
          setYear(n.getFullYear()); setMonthIdx(n.getMonth());
        };

        return (
          <Card className="p-4 border-border">
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" size="sm" onClick={prev} className="h-8 px-2">‹ Пред.</Button>
              <div className="flex items-center gap-3">
                <span className="font-semibold capitalize text-base">
                  {MONTH_NAMES[monthIdx]} {year}
                </span>
                <Badge variant="secondary" className="text-xs">всего {monthTotal} чел.</Badge>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={goCurrent}>Сегодня</Button>
              </div>
              <Button variant="ghost" size="sm" onClick={next} className="h-8 px-2">След. ›</Button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 mb-1.5">
              {weekdayLabels.map((w, i) => (
                <div key={i} className={cn(
                  'text-xs text-center text-muted-foreground font-medium py-1',
                  i >= 5 && 'text-destructive/70',
                )}>{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {grid.map((d, i) => {
                const inMonth = d.getMonth() === monthIdx;
                const key = fmtKey(d);
                const list = byDay.get(key) || [];
                const count = list.length;
                const isToday = isSameDay(d, today);
                const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                const byVs = new Map<string, number>();
                list.forEach(r => {
                  const k = (isPlanned ? r.vs_type : r.subtype) || 'Без типа';
                  byVs.set(k, (byVs.get(k) || 0) + 1);
                });
                const entries = Array.from(byVs.entries()).sort((a, b) => b[1] - a[1]);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => count > 0 && setOpenDay(key)}
                    style={{ borderRadius: 0 }}
                    className={cn(
                      'h-[120px] rounded-none border p-2 text-left flex flex-col transition relative overflow-hidden',
                      !inMonth && 'opacity-40',
                      count > 0 ? 'cursor-pointer hover:border-primary hover:shadow-sm hover:bg-primary/5' : 'cursor-default',
                      isToday && 'border-primary',
                      !isToday && count > 0 && inMonth && 'border-primary/30 bg-primary/5',
                      !isToday && count === 0 && 'border-border',
                      isWeekend && count === 0 && 'bg-muted/30',
                    )}
                  >
                    <div className="flex items-center justify-between shrink-0">
                      <span className={cn(
                        'text-sm',
                        isToday && 'font-bold text-primary',
                        isWeekend && !isToday && 'text-destructive/70',
                      )}>{d.getDate()}</span>
                      {count > 0 && (
                        <Badge variant={isToday ? 'default' : 'secondary'} className="h-5 px-1.5 text-[10px]">
                          {count}
                        </Badge>
                      )}
                    </div>
                    {count > 0 && inMonth && (
                      <ul className="mt-1 space-y-0.5 text-[10px] leading-tight overflow-hidden">
                        {entries.slice(0, 3).map(([n, c], idx) => (
                          <li key={idx} className="flex items-start gap-1">
                            <span className="truncate flex-1 text-foreground/85" title={n}>{n}</span>
                            <span className="font-semibold text-primary shrink-0">{c}</span>
                          </li>
                        ))}
                        {entries.length > 3 && (
                          <li className="text-primary font-medium">+ ещё {entries.length - 3}</li>
                        )}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>

            {monthTotal === 0 && (
              <p className="text-center text-sm text-muted-foreground py-6">
                В этом месяце записей нет.
              </p>
            )}
          </Card>
        );
      })()}

      <Dialog open={!!openDay} onOpenChange={(o) => { if (!o) setOpenDay(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {openDay ? new Date(openDay).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
            </DialogTitle>
          </DialogHeader>
          {openDay && (() => {
            const isPlanned = kind === 'planned';
            const dateField = isPlanned ? 'valid_to' : 'valid_from';
            const source: any[] = calSource;
            const list = source.filter(r => r[dateField] === openDay);
            return (
              <div className="max-h-[60vh] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ФИО</TableHead>
                      <TableHead>Тип ВС</TableHead>
                      <TableHead>{isPlanned ? 'Документ' : 'Проверяющий'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell>{r.full_name}</TableCell>
                        <TableCell>{(isPlanned ? r.vs_type : r.subtype) || '—'}</TableCell>
                        <TableCell>{(isPlanned ? r.doc_name : r.examiner) || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>


      {/* Full list from file */}
      {(() => {
        const isPlanned = kind === 'planned';
        const source: any[] = isPlanned ? filteredFuture : filteredExec;
        const dateField = isPlanned ? 'valid_to' : 'valid_from';
        const docField = isPlanned ? 'doc_name' : 'examiner';
        const vsField = isPlanned ? 'vs_type' : 'subtype';
        const docLabel = isPlanned ? 'Все документы' : 'Все проверяющие';

        const vsValues = Array.from(new Set(source.map(r => (r[vsField] || '').trim()).filter(Boolean))).sort();
        const docValues = Array.from(new Set(source.map(r => (r[docField] || '').trim()).filter(Boolean))).sort();

        const q = norm(listSearch);
        const fromKey = listDateFrom ? `${listDateFrom.getFullYear()}-${String(listDateFrom.getMonth()+1).padStart(2,'0')}-${String(listDateFrom.getDate()).padStart(2,'0')}` : null;
        const toKey = listDateTo ? `${listDateTo.getFullYear()}-${String(listDateTo.getMonth()+1).padStart(2,'0')}-${String(listDateTo.getDate()).padStart(2,'0')}` : null;
        const listFiltered = source.filter(r => {
          if (listVsFilter !== 'all' && (r[vsField] || '').trim() !== listVsFilter) return false;
          if (listDocFilter !== 'all' && (r[docField] || '').trim() !== listDocFilter) return false;
          if (q && !norm(r.full_name).includes(q)) return false;
          if (fromKey && (!r[dateField] || r[dateField] < fromKey)) return false;
          if (toKey && (!r[dateField] || r[dateField] > toKey)) return false;
          return true;
        });

        const hasActive = listSearch || listDateFrom || listDateTo || listVsFilter !== 'all' || listDocFilter !== 'all';

        return (
          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <h3 className="text-sm font-semibold mr-2">Полный список из файла</h3>
              <div className="relative w-[220px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Поиск по ФИО"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 gap-1.5 font-normal">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {listDateFrom ? format(listDateFrom, 'dd.MM.yyyy') : 'Дата с'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarUI mode="single" selected={listDateFrom} onSelect={setListDateFrom} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 gap-1.5 font-normal">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {listDateTo ? format(listDateTo, 'dd.MM.yyyy') : 'Дата по'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarUI mode="single" selected={listDateTo} onSelect={setListDateTo} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
              <Select value={listVsFilter} onValueChange={setListVsFilter}>
                <SelectTrigger className="w-[180px] h-9">
                  <Filter className="w-3.5 h-3.5 mr-1.5" />
                  <SelectValue placeholder="Все типы ВС" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все типы ВС</SelectItem>
                  {vsValues.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={listDocFilter} onValueChange={setListDocFilter}>
                <SelectTrigger className="w-[220px] h-9">
                  <Filter className="w-3.5 h-3.5 mr-1.5" />
                  <SelectValue placeholder={docLabel} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{docLabel}</SelectItem>
                  {docValues.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
              {hasActive && (
                <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => {
                  setListSearch(''); setListDateFrom(undefined); setListDateTo(undefined);
                  setListVsFilter('all'); setListDocFilter('all');
                }}>Сбросить</Button>
              )}
              <span className="text-xs text-muted-foreground ml-auto">
                {listFiltered.length} из {source.length} зап.
              </span>
            </div>

            <div className="border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ФИО</TableHead>
                    <TableHead>Тип ВС</TableHead>
                    {isPlanned
                      ? <TableHead>Документ</TableHead>
                      : <TableHead>Проверяющий</TableHead>}
                    {!isPlanned && <TableHead>Оценка</TableHead>}
                    <TableHead className="text-right">
                      {isPlanned ? 'Действует до' : 'Дата экзамена'}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {listFiltered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={isPlanned ? 4 : 5} className="text-center py-8 text-muted-foreground text-sm">
                        Нет записей. Загрузите файл, чтобы заполнить список.
                      </TableCell>
                    </TableRow>
                  ) : listFiltered.slice(0, 500).map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium whitespace-nowrap">{r.full_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {r.aircraft_group === 'airbus' ? 'Airbus' : 'Boeing'}
                        </Badge>
                        {r[vsField] && <span className="ml-2 text-xs text-muted-foreground">{r[vsField]}</span>}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r[docField] || '—'}</TableCell>
                      {!isPlanned && <TableCell>{r.grade || '—'}</TableCell>}
                      <TableCell className="text-right whitespace-nowrap">
                        {r[dateField] ? new Date(r[dateField]).toLocaleDateString('ru-RU') : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {listFiltered.length > 500 && (
                <div className="p-2 text-xs text-muted-foreground text-center border-t">
                  Показаны первые 500 из {listFiltered.length}. Уточните фильтр.
                </div>
              )}
            </div>
          </Card>
        );
      })()}



      {/* Month dialog */}
      <Dialog open={openMonth !== null} onOpenChange={(o) => !o && setOpenMonth(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              {openMonth !== null ? `${MONTH_NAMES[openMonth]} ${year}` : ''}
              {openMonth !== null && (
                <Badge variant="secondary" className="ml-2">{months[openMonth].length}</Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1">
            {openMonth !== null && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ФИО</TableHead>
                    <TableHead>Дата</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {months[openMonth].map(it => (
                    <TableRow key={it.key}>
                      <TableCell className="font-medium">{it.name}</TableCell>
                      <TableCell>{new Date(it.date).toLocaleDateString('ru-RU')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Files dialog */}
      <Dialog open={filesOpen} onOpenChange={setFilesOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-primary" /> Файлы FFS
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 space-y-5">
            <div>
              <h4 className="text-sm font-semibold mb-2">Исполнено</h4>
              {execUploads.length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">Файлов пока нет</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Файл</TableHead>
                      <TableHead>Тип ВС</TableHead>
                      <TableHead className="text-center">Записей</TableHead>
                      <TableHead>Период</TableHead>
                      <TableHead>Загружен</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {execUploads.map(u => {
                      const dates = execRecords.filter(r => r.upload_id === u.id).map(r => r.valid_from).filter(Boolean) as string[];
                      const min = dates.length ? dates.reduce((a, b) => a < b ? a : b) : null;
                      const max = dates.length ? dates.reduce((a, b) => a > b ? a : b) : null;
                      const period = min && max ? `${new Date(min).toLocaleDateString('ru-RU')} — ${new Date(max).toLocaleDateString('ru-RU')}` : '—';
                      return (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.file_name}</TableCell>
                          <TableCell><Badge variant="outline">{u.aircraft_group === 'airbus' ? 'Airbus' : 'Boeing'}</Badge></TableCell>
                          <TableCell className="text-center">{u.records_count}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{period}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{new Date(u.uploaded_at).toLocaleString('ru-RU')}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(u.id, false)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}

            </div>
            <div>
              <h4 className="text-sm font-semibold mb-2">План</h4>
              {futureUploads.length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">Файлов пока нет</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Файл</TableHead>
                      <TableHead>Тип ВС</TableHead>
                      <TableHead className="text-center">Записей</TableHead>
                      <TableHead>Период</TableHead>
                      <TableHead>Загружен</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {futureUploads.map(u => {
                      const dates = futureRecords.filter(r => r.upload_id === u.id).map(r => r.valid_to).filter(Boolean) as string[];
                      const min = dates.length ? dates.reduce((a, b) => a < b ? a : b) : null;
                      const max = dates.length ? dates.reduce((a, b) => a > b ? a : b) : null;
                      const period = min && max ? `${new Date(min).toLocaleDateString('ru-RU')} — ${new Date(max).toLocaleDateString('ru-RU')}` : '—';
                      return (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.file_name}</TableCell>
                          <TableCell><Badge variant="outline">{u.aircraft_group === 'airbus' ? 'Airbus' : 'Boeing'}</Badge></TableCell>
                          <TableCell className="text-center">{u.records_count}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{period}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{new Date(u.uploaded_at).toLocaleString('ru-RU')}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(u.id, true)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}

            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Analytics dialog */}
      <Dialog open={analyticsOpen} onOpenChange={setAnalyticsOpen}>
        <DialogContent className="max-w-[95vw] max-h-[92vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" /> Аналитика FFS
              {group !== 'all' && <Badge variant="outline" className="ml-2">{GROUP_LABEL[group]}</Badge>}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap items-end gap-2 pt-1">
            <div>
              <div className="text-xs mb-1 text-muted-foreground">Период с</div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    {analyticsFrom ? format(analyticsFrom, 'dd.MM.yyyy') : 'Выбрать'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarUI mode="single" selected={analyticsFrom} onSelect={setAnalyticsFrom} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <div className="text-xs mb-1 text-muted-foreground">по</div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    {analyticsTo ? format(analyticsTo, 'dd.MM.yyyy') : 'Выбрать'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarUI mode="single" selected={analyticsTo} onSelect={setAnalyticsTo} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                </PopoverContent>
              </Popover>
            </div>
            {(analyticsFrom || analyticsTo) && (
              <Button variant="ghost" size="sm" onClick={() => { setAnalyticsFrom(undefined); setAnalyticsTo(undefined); }}>
                Сбросить
              </Button>
            )}
          </div>
          <div className="overflow-y-auto flex-1 space-y-4 pt-2">
            {chartData.data.length === 0 ? (
              <Card className="p-12 text-center">
                <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Нет данных</h3>
                <p className="text-sm text-muted-foreground">Загрузите файл с FFS-экзаменами (Исполнено) для отображения статистики</p>
              </Card>
            ) : (
              <>
                <Card className="p-4 border-border">
                  <div className="mb-3">
                    <h3 className="font-semibold">Тренажёрные проверки по месяцам</h3>
                    <p className="text-xs text-muted-foreground">Количество принятых экзаменов на тренажёре по каждому проверяющему</p>
                  </div>
                  <div className="w-full" style={{ height: 340 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData.data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        {chartData.examiners.map((ex, i) => (
                          <Line key={ex} type="monotone" dataKey={ex} stroke={lineColors[i % lineColors.length]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {examinerStats.map(e => (
                    <Card
                      key={e.examiner}
                      className="p-4 border-border cursor-pointer hover:border-primary/60 hover:shadow-md transition"
                      onClick={() => setSelectedExaminer(e.examiner)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs text-muted-foreground">Проверяющий</div>
                          <div className="font-semibold truncate">{e.examiner}</div>
                        </div>
                        <Badge variant="secondary" className="shrink-0">{e.count}</Badge>
                      </div>
                      <div className="mt-3 text-xs text-muted-foreground">
                        Принято экзаменов: <span className="font-semibold text-foreground">{e.count}</span>
                      </div>
                    </Card>
                  ))}
                </div>

                {/* Examiner details dialog */}
                <Dialog open={!!selectedExaminer} onOpenChange={(o) => !o && setSelectedExaminer(null)}>
                  <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-primary" />
                        Проверяющий: {selectedExaminer}
                      </DialogTitle>
                      <DialogDescription>
                        Список принятых экзаменов
                      </DialogDescription>
                    </DialogHeader>
                    <div className="overflow-y-auto flex-1">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>ФИО</TableHead>
                            <TableHead>Тип ВС</TableHead>
                            <TableHead>Дата экзамена</TableHead>
                            <TableHead>Действует до</TableHead>
                            <TableHead>Оценка</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {analyticsExec
                            .filter(r => (r.examiner || '').trim() === selectedExaminer)
                            .sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''))
                            .map(r => (
                              <TableRow key={r.id}>
                                <TableCell className="font-medium">{r.full_name}</TableCell>
                                <TableCell>{r.subtype || '—'}</TableCell>
                                <TableCell>{r.valid_from ? new Date(r.valid_from).toLocaleDateString('ru-RU') : '—'}</TableCell>
                                <TableCell>{r.valid_to ? new Date(r.valid_to).toLocaleDateString('ru-RU') : '—'}</TableCell>
                                <TableCell>{r.grade || '—'}</TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload dialog */}
      <Dialog open={uploadOpen} onOpenChange={(o) => { if (!o) { setUploadOpen(false); setPendingFile(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Параметры загрузки</DialogTitle>
            <DialogDescription>Заполните параметры, затем прикрепите файл</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm mb-2 block">Тип ВС</Label>
              <RadioGroup value={dlgGroup} onValueChange={(v) => setDlgGroup(v as Exclude<Group, 'all'>)} className="flex gap-4">
                {(['airbus', 'boeing'] as const).map(g => (
                  <label key={g} className="flex items-center gap-2 cursor-pointer">
                    <RadioGroupItem value={g} /> {GROUP_LABEL[g]}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div>
              <Label className="text-sm mb-2 block">Раздел</Label>
              <RadioGroup value={dlgKind} onValueChange={(v) => setDlgKind(v as Kind)} className="flex gap-4">
                {(['executed', 'planned'] as Kind[]).map(k => (
                  <label key={k} className="flex items-center gap-2 cursor-pointer">
                    <RadioGroupItem value={k} /> {KIND_LABEL[k]}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div>
              <Label className="text-sm mb-2 block">Период данных</Label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs mb-1 text-muted-foreground">Дата с</div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        {periodFrom ? format(periodFrom, 'dd.MM.yyyy') : 'Выбрать'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarUI mode="single" selected={periodFrom} onSelect={setPeriodFrom} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <div className="text-xs mb-1 text-muted-foreground">Дата по</div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        {periodTo ? format(periodTo, 'dd.MM.yyyy') : 'Выбрать'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarUI mode="single" selected={periodTo} onSelect={setPeriodTo} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
            <div>
              <Label className="text-sm mb-2 block">Файл</Label>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2">
                  <Upload className="w-4 h-4" /> {pendingFile ? 'Сменить файл' : 'Выбрать файл'}
                </Button>
                <span className="text-sm text-muted-foreground truncate">
                  {pendingFile ? pendingFile.name : 'Файл не выбран'}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setUploadOpen(false); setPendingFile(null); }}>Отмена</Button>
            <Button onClick={parseAndImport} disabled={importing || !pendingFile}>
              {importing ? 'Импорт…' : 'Загрузить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
