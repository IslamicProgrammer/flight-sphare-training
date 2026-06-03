import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Upload, Filter, CalendarIcon, X, Trash2, FileSpreadsheet, FolderOpen, GraduationCap, Plane, History, CalendarDays, AlertTriangle } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type Group = 'airbus' | 'boeing';

interface FfsRecord {
  id: string;
  upload_id: string | null;
  aircraft_group: string;
  full_name: string;
  position: string | null;
  subtype: string;
  valid_from: string | null;
  valid_to: string | null;
  grade: string | null;
  examiner: string | null;
}

interface FfsUpload {
  id: string;
  file_name: string;
  aircraft_group: string;
  records_count: number;
  uploaded_at: string;
}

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

// Detect subtype prefix from header (before "FFS")
const detectSubtype = (header: string): string => {
  const h = norm(header);
  if (h.includes('a320') || h.includes('а320')) return 'A320';
  if (h.includes('a330') || h.includes('а330')) return 'A330-300';
  if (h.includes('b757') || h.includes('в757') || h.includes('757')) return 'B757';
  if (h.includes('b767') || h.includes('в767') || h.includes('767')) return 'B767';
  return 'general';
};

const detectField = (header: string): 'from' | 'to' | 'grade' | 'examiner' | null => {
  const h = norm(header);
  if (!h.includes('ffs')) return null;
  if (h.includes('действ.с') || h.includes('дейст.с') || h.includes('действ с')) {
    if (h.includes('до')) return 'to';
    return 'from';
  }
  if (h.includes('действ.до') || h.includes('дейст.до') || h.includes('действ до')) return 'to';
  if (h.includes('оценка')) return 'grade';
  if (h.includes('проверя')) return 'examiner';
  return null;
};

interface Props {
  group: Group;
}

interface FfsFutureRecord {
  id: string;
  upload_id: string | null;
  aircraft_group: string;
  full_name: string;
  position: string | null;
  qualification: string | null;
  doc_name: string | null;
  vs_type: string | null;
  valid_from: string | null;
  valid_to: string | null;
  organization: string | null;
}

interface FfsFutureUpload {
  id: string;
  file_name: string;
  aircraft_group: string;
  records_count: number;
  uploaded_at: string;
}

const FFSGroupView: React.FC<Props> = ({ group }) => {
  const [records, setRecords] = useState<FfsRecord[]>([]);
  const [uploads, setUploads] = useState<FfsUpload[]>([]);
  const [futureRecords, setFutureRecords] = useState<FfsFutureRecord[]>([]);
  const [futureUploads, setFutureUploads] = useState<FfsFutureUpload[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [periodMode, setPeriodMode] = useState<'all' | 'year' | 'custom'>('all');
  const [periodYear, setPeriodYear] = useState<string>('');
  const [periodFrom, setPeriodFrom] = useState<Date | undefined>();
  const [periodTo, setPeriodTo] = useState<Date | undefined>();
  const [filesDialogOpen, setFilesDialogOpen] = useState(false);
  const [selectedExaminer, setSelectedExaminer] = useState<string | null>(null);
  const [calendarYear, setCalendarYear] = useState<number>(new Date().getFullYear());
  const [openMonth, setOpenMonth] = useState<number | null>(null);
  const [planUploadOpen, setPlanUploadOpen] = useState(false);
  const [planKind, setPlanKind] = useState<'historical' | 'future'>('future');
  const [pendingPlanFile, setPendingPlanFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const planFileInputRef = useRef<HTMLInputElement>(null);


  const load = async () => {
    setLoading(true);
    try {
      const [{ data: ups }, { data: recs }, { data: fUps }, { data: fRecs }] = await Promise.all([
        supabase.from('ffs_uploads').select('*').eq('aircraft_group', group).order('uploaded_at', { ascending: false }),
        supabase.from('ffs_records').select('*').eq('aircraft_group', group).order('valid_from', { ascending: false }).limit(10000),
        supabase.from('ffs_future_uploads').select('*').eq('aircraft_group', group).order('uploaded_at', { ascending: false }),
        supabase.from('ffs_future_records').select('*').eq('aircraft_group', group).order('valid_to', { ascending: true }).limit(10000),
      ]);
      setUploads((ups || []) as FfsUpload[]);
      setRecords((recs || []) as FfsRecord[]);
      setFutureUploads((fUps || []) as FfsFutureUpload[]);
      setFutureRecords((fRecs || []) as FfsFutureRecord[]);
    } catch (e: any) {
      toast.error('Ошибка загрузки: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [group]);

  const handleFile = async (file: File) => {
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rows.length < 2) { toast.error('Файл пустой'); return; }

      const headers = rows[0].map((h: any) => String(h || ''));
      // Find name and position columns
      let nameIdx = -1;
      let posIdx = -1;
      headers.forEach((h, i) => {
        const n = norm(h);
        if (nameIdx < 0 && (n === 'фио' || n === 'фіо' || n.includes('ф.и.о'))) nameIdx = i;
        if (posIdx < 0 && (n.includes('должность') || n.includes('посада'))) posIdx = i;
      });

      if (nameIdx < 0) { toast.error('Не найдена колонка ФИО'); return; }

      // Group FFS columns by subtype
      type Col = { idx: number; subtype: string; field: 'from' | 'to' | 'grade' | 'examiner' };
      const ffsCols: Col[] = [];
      headers.forEach((h, i) => {
        const f = detectField(h);
        if (!f) return;
        ffsCols.push({ idx: i, subtype: detectSubtype(h), field: f });
      });

      if (ffsCols.length === 0) { toast.error('Не найдены колонки FFS'); return; }

      const { data: upload, error: upErr } = await supabase
        .from('ffs_uploads')
        .insert({ file_name: file.name, aircraft_group: group, records_count: 0 })
        .select()
        .single();
      if (upErr || !upload) { toast.error('Ошибка: ' + (upErr?.message || '')); return; }

      const inserts: any[] = [];
      for (const r of rows.slice(1)) {
        if (!r.some((c: any) => c !== '')) continue;
        const fullName = String(r[nameIdx] || '').trim();
        if (!fullName) continue;
        const position = posIdx >= 0 ? String(r[posIdx] || '').trim() || null : null;

        // Group by subtype
        const bySubtype = new Map<string, { from?: string | null; to?: string | null; grade?: string | null; examiner?: string | null }>();
        for (const c of ffsCols) {
          const v = r[c.idx];
          if (v == null || v === '') continue;
          if (!bySubtype.has(c.subtype)) bySubtype.set(c.subtype, {});
          const e = bySubtype.get(c.subtype)!;
          if (c.field === 'from') e.from = parseExcelDate(v);
          else if (c.field === 'to') e.to = parseExcelDate(v);
          else if (c.field === 'grade') e.grade = String(v).trim();
          else if (c.field === 'examiner') e.examiner = String(v).trim();
        }

        for (const [subtype, e] of bySubtype.entries()) {
          if (!e.from && !e.to && !e.grade && !e.examiner) continue;
          inserts.push({
            upload_id: upload.id,
            aircraft_group: group,
            full_name: fullName,
            position,
            subtype,
            valid_from: e.from || null,
            valid_to: e.to || null,
            grade: e.grade || null,
            examiner: e.examiner || null,
          });
        }
      }

      const batchSize = 500;
      let inserted = 0;
      for (let i = 0; i < inserts.length; i += batchSize) {
        const batch = inserts.slice(i, i + batchSize);
        const { error } = await supabase.from('ffs_records').insert(batch);
        if (error) { toast.error('Ошибка импорта: ' + error.message); break; }
        inserted += batch.length;
      }

      await supabase.from('ffs_uploads').update({ records_count: inserted }).eq('id', upload.id);
      toast.success(`Импортировано ${inserted} записей`);
      await load();
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteUpload = async (id: string) => {
    if (!confirm('Удалить файл и все его записи?')) return;
    await supabase.from('ffs_records').delete().eq('upload_id', id);
    await supabase.from('ffs_uploads').delete().eq('id', id);
    toast.success('Удалено');
    await load();
  };

  const deleteFutureUpload = async (id: string) => {
    if (!confirm('Удалить файл и все его записи?')) return;
    await supabase.from('ffs_future_records').delete().eq('upload_id', id);
    await supabase.from('ffs_future_uploads').delete().eq('id', id);
    toast.success('Удалено');
    await load();
  };

  // Парсер файла плана/истории (формат с колонками: ЛО, АЭ, Сотрудник, ..., Дейст.с, Дейст.по, ...)
  const handlePlanFile = async (file: File, kind: 'historical' | 'future') => {
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rows.length < 2) { toast.error('Файл пустой'); return; }

      // Найти строку с заголовками (первые 5 строк)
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
        tab: findIdx('таб'),
        qual: findIdx('квалификац'),
        klass: findIdx('класс'),
        type: findIdx('тип') >= 0 && !headers[findIdx('тип')].includes('вс') ? findIdx('тип') : -1,
        name_doc: findIdx('наименован'),
        vs: headers.findIndex(h => h.includes('тип') && h.includes('вс')),
        par: findIdx('пар'),
        p: headers.findIndex(h => h.trim() === 'п'),
        from: headers.findIndex(h => (h.includes('действ.с') || h.includes('дейст.с') || h.includes('действ с')) && !h.includes('до') && !h.includes('по')),
        to: headers.findIndex(h => h.includes('действ.по') || h.includes('дейст.по') || h.includes('действ.до') || h.includes('дейст.до') || h.includes('действ по')),
        series: findIdx('серия', 'номер'),
        note: findIdx('примечан'),
        org: findIdx('организац'),
        pass: headers.findIndex(h => h.includes('дата') && h.includes('прохожд')),
      };

      if (idx.name < 0) { toast.error('Не найдена колонка «Сотрудник»'); return; }

      if (kind === 'future') {
        const { data: upload, error: upErr } = await supabase
          .from('ffs_future_uploads')
          .insert({ file_name: file.name, aircraft_group: group, records_count: 0 })
          .select().single();
        if (upErr || !upload) { toast.error('Ошибка: ' + (upErr?.message || '')); return; }

        const inserts: any[] = [];
        for (const r of rows.slice(headerRowIdx + 1)) {
          if (!r.some((c: any) => c !== '')) continue;
          const fullName = String(r[idx.name] || '').trim();
          if (!fullName) continue;
          inserts.push({
            upload_id: upload.id,
            aircraft_group: group,
            full_name: fullName,
            tab_number: idx.tab >= 0 ? String(r[idx.tab] || '').trim() || null : null,
            position: idx.qual >= 0 ? String(r[idx.qual] || '').trim() || null : null,
            qualification: idx.qual >= 0 ? String(r[idx.qual] || '').trim() || null : null,
            klass: idx.klass >= 0 ? String(r[idx.klass] || '').trim() || null : null,
            doc_type: idx.type >= 0 ? String(r[idx.type] || '').trim() || null : null,
            doc_name: idx.name_doc >= 0 ? String(r[idx.name_doc] || '').trim() || null : null,
            vs_type: idx.vs >= 0 ? String(r[idx.vs] || '').trim() || null : null,
            par: idx.par >= 0 ? String(r[idx.par] || '').trim() || null : null,
            p: idx.p >= 0 ? String(r[idx.p] || '').trim() || null : null,
            valid_from: idx.from >= 0 ? parseExcelDate(r[idx.from]) : null,
            valid_to: idx.to >= 0 ? parseExcelDate(r[idx.to]) : null,
            series_number: idx.series >= 0 ? String(r[idx.series] || '').trim() || null : null,
            note: idx.note >= 0 ? String(r[idx.note] || '').trim() || null : null,
            organization: idx.org >= 0 ? String(r[idx.org] || '').trim() || null : null,
            pass_date: idx.pass >= 0 ? parseExcelDate(r[idx.pass]) : null,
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
        toast.success(`Импортировано ${inserted} записей в календарь`);
      } else {
        // Историческая загрузка → ffs_records (для графика и карточек)
        const { data: upload, error: upErr } = await supabase
          .from('ffs_uploads')
          .insert({ file_name: file.name, aircraft_group: group, records_count: 0 })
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
            aircraft_group: group,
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
        toast.success(`Импортировано ${inserted} исторических записей`);
      }
      await load();
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message);
    } finally {
      setImporting(false);
      setPendingPlanFile(null);
      setPlanUploadOpen(false);
      if (planFileInputRef.current) planFileInputRef.current.value = '';
    }
  };

  // Календарные данные: группировка будущих записей по месяцам выбранного года
  const calendarMonths = useMemo(() => {
    const months: { full_name: string; valid_to: string; doc: string | null }[][] = Array.from({ length: 12 }, () => []);
    futureRecords.forEach(r => {
      if (!r.valid_to) return;
      const d = new Date(r.valid_to);
      if (d.getFullYear() !== calendarYear) return;
      months[d.getMonth()].push({ full_name: r.full_name, valid_to: r.valid_to, doc: r.doc_name || r.qualification });
    });
    months.forEach(m => m.sort((a, b) => a.valid_to.localeCompare(b.valid_to)));
    return months;
  }, [futureRecords, calendarYear]);

  const calendarYears = useMemo(() => {
    const set = new Set<number>();
    futureRecords.forEach(r => { if (r.valid_to) set.add(new Date(r.valid_to).getFullYear()); });
    set.add(new Date().getFullYear());
    return Array.from(set).sort((a, b) => a - b);
  }, [futureRecords]);


  const availableYears = useMemo(() => {
    const set = new Set<string>();
    records.forEach(r => { if (r.valid_from) set.add(r.valid_from.slice(0, 4)); });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [records]);

  const filtered = useMemo(() => {
    const fromStr = periodFrom ? periodFrom.toISOString().slice(0, 10) : null;
    const toStr = periodTo ? periodTo.toISOString().slice(0, 10) : null;
    return records.filter(r => {
      if (!r.valid_from) return periodMode === 'all';
      if (periodMode === 'year' && periodYear) {
        if (!r.valid_from.startsWith(periodYear)) return false;
      }
      if (periodMode === 'custom') {
        if (fromStr && r.valid_from < fromStr) return false;
        if (toStr && r.valid_from > toStr) return false;
      }
      return true;
    });
  }, [records, periodMode, periodYear, periodFrom, periodTo]);

  const examinerStats = useMemo(() => {
    const map = new Map<string, FfsRecord[]>();
    filtered.forEach(r => {
      const ex = (r.examiner || '').trim();
      if (!ex) return;
      if (!map.has(ex)) map.set(ex, []);
      map.get(ex)!.push(r);
    });
    return Array.from(map.entries())
      .map(([examiner, recs]) => ({ examiner, count: recs.length, records: recs }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  const selectedExaminerData = useMemo(
    () => examinerStats.find(e => e.examiner === selectedExaminer) || null,
    [examinerStats, selectedExaminer]
  );

  // Группы проверяющих, которые отображаются на одной карточке
  const EXAMINER_GROUPS: Record<Group, { title: string; members: string[] }[]> = {
    airbus: [
      { title: 'VALTER / WALTER / SERRES', members: ['VALTER A.', 'WALTER CURD MICHAEL', 'SERRES Jean-Clande'] },
    ],
    boeing: [],
  };

  const groupedView = useMemo(() => {
    const statMap = new Map(examinerStats.map(e => [e.examiner, e]));
    const groups = EXAMINER_GROUPS[group] || [];
    const usedNames = new Set<string>();
    const groupCards = groups
      .map(g => {
        const items = g.members
          .map(m => statMap.get(m))
          .filter(Boolean) as typeof examinerStats;
        items.forEach(i => usedNames.add(i.examiner));
        const total = items.reduce((s, i) => s + i.count, 0);
        return { title: g.title, items, total };
      })
      .filter(g => g.items.length > 0);
    const soloCards = examinerStats.filter(e => !usedNames.has(e.examiner));
    return { groupCards, soloCards };
  }, [examinerStats, group]);

  // Данные для линейного графика: экзамены по месяцам по каждому проверяющему
  const chartData = useMemo(() => {
    const months = new Set<string>();
    const byExaminer = new Map<string, Map<string, number>>();
    filtered.forEach(r => {
      if (!r.valid_from || !r.examiner) return;
      const m = r.valid_from.slice(0, 7); // YYYY-MM
      months.add(m);
      const ex = r.examiner.trim();
      if (!byExaminer.has(ex)) byExaminer.set(ex, new Map());
      const em = byExaminer.get(ex)!;
      em.set(m, (em.get(m) || 0) + 1);
    });
    const sortedMonths = Array.from(months).sort();
    const examiners = Array.from(byExaminer.keys()).sort();
    const data = sortedMonths.map(m => {
      const row: any = { month: m.slice(2).replace('-', '/') }; // YY/MM
      examiners.forEach(ex => { row[ex] = byExaminer.get(ex)!.get(m) || 0; });
      return row;
    });
    return { data, examiners };
  }, [filtered]);

  // Палитра цветов для линий
  const lineColors = [
    'hsl(var(--primary))', 'hsl(220 70% 50%)', 'hsl(160 60% 45%)', 'hsl(30 80% 55%)',
    'hsl(280 65% 60%)', 'hsl(340 75% 55%)', 'hsl(190 70% 45%)', 'hsl(50 85% 50%)',
    'hsl(120 50% 45%)', 'hsl(15 80% 55%)', 'hsl(250 60% 60%)', 'hsl(180 65% 40%)',
    'hsl(300 55% 50%)', 'hsl(90 55% 45%)', 'hsl(200 80% 55%)', 'hsl(20 70% 50%)',
  ];

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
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
          <PopoverContent className="w-80 p-4 space-y-3" align="start">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Фильтр по периоду</Label>
              {periodMode !== 'all' && (
                <Button variant="ghost" size="sm" onClick={() => { setPeriodMode('all'); setPeriodYear(''); setPeriodFrom(undefined); setPeriodTo(undefined); }}>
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
                  {availableYears.length === 0 && <SelectItem value="__none" disabled>Нет данных</SelectItem>}
                  {availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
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
                      <Calendar mode="single" selected={periodFrom} onSelect={setPeriodFrom} initialFocus className="p-3 pointer-events-auto" />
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
                      <Calendar mode="single" selected={periodTo} onSelect={setPeriodTo} initialFocus className="p-3 pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={() => setFilesDialogOpen(true)}>
            <FolderOpen className="w-4 h-4 mr-2" /> Файлы ({uploads.length + futureUploads.length})
          </Button>
          <Button onClick={() => { setPendingPlanFile(null); setPlanUploadOpen(true); }} disabled={importing}>
            <Upload className="w-4 h-4 mr-2" /> {importing ? 'Загрузка…' : 'Загрузить данные'}
          </Button>
        </div>
      </div>

      <input
        ref={planFileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) { setPendingPlanFile(f); setPlanUploadOpen(true); }
        }}
      />

      {/* Календарь будущих сроков */}
      {futureRecords.length > 0 && (
        <Card className="p-4 border-border">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              <div>
                <h3 className="font-semibold">Календарь сроков на год</h3>
                <p className="text-xs text-muted-foreground">Кого обязательно отправить на тренажёр в этом месяце (документ заканчивается)</p>
              </div>
            </div>
            <Select value={String(calendarYear)} onValueChange={(v) => setCalendarYear(Number(v))}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {calendarYears.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'].map((monthName, mi) => {
              const items = calendarMonths[mi];
              const today = new Date();
              const isPast = calendarYear < today.getFullYear() || (calendarYear === today.getFullYear() && mi < today.getMonth());
              const isCurrent = calendarYear === today.getFullYear() && mi === today.getMonth();
              return (
                <button
                  key={mi}
                  type="button"
                  onClick={() => items.length > 0 && setOpenMonth(mi)}
                  disabled={items.length === 0}
                  style={{ borderRadius: 0 }}
                  className={cn(
                    'border rounded-none p-3 min-h-[140px] flex flex-col text-left transition',
                    isCurrent && 'border-primary bg-primary/5',
                    !isCurrent && items.length > 0 && 'border-destructive/40 bg-destructive/5',
                    items.length === 0 && 'border-border bg-muted/30 cursor-default',
                    items.length > 0 && 'hover:shadow-md cursor-pointer',
                    isPast && 'opacity-60'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm">{monthName}</span>
                    {items.length > 0 && (
                      <Badge variant={isCurrent ? 'default' : 'destructive'} className="text-[10px] h-5">
                        {items.length}
                      </Badge>
                    )}
                  </div>
                  {items.length === 0 ? (
                    <span className="text-xs text-muted-foreground mt-auto">—</span>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {items.slice(0, 6).map((it, i) => (
                        <li key={i} className="flex items-start gap-1">
                          <AlertTriangle className="w-3 h-3 mt-0.5 text-destructive shrink-0" />
                          <span className="truncate">
                            <span className="font-medium">{it.full_name}</span>
                            <span className="text-muted-foreground"> ({new Date(it.valid_to).toLocaleDateString('ru-RU')})</span>
                          </span>
                        </li>
                      ))}
                      {items.length > 6 && (
                        <li className="text-muted-foreground">+ ещё {items.length - 6}</li>
                      )}
                    </ul>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Dialog open={openMonth !== null} onOpenChange={(o) => !o && setOpenMonth(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              {openMonth !== null && `${['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'][openMonth]} ${calendarYear}`}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ФИО</TableHead>
                  <TableHead>Тип ВС</TableHead>
                  <TableHead>Документ</TableHead>
                  <TableHead>Действует до</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {openMonth !== null && [...calendarMonths[openMonth]]
                  .sort((a, b) => new Date(b.valid_to).getTime() - new Date(a.valid_to).getTime())
                  .map((it, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{it.full_name}</TableCell>
                      <TableCell>{(it as any).aircraft_type ?? '—'}</TableCell>
                      <TableCell>{(it as any).document_type ?? (it as any).doc_type ?? '—'}</TableCell>
                      <TableCell>{new Date(it.valid_to).toLocaleDateString('ru-RU')}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>


      {loading ? (
        <Card className="p-12 text-center text-muted-foreground">Загрузка…</Card>
      ) : examinerStats.length === 0 ? (
        <Card className="p-12 text-center">
          <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Нет данных</h3>
          <p className="text-sm text-muted-foreground">Загрузите файл с FFS-экзаменами для отображения статистики</p>
        </Card>
      ) : (
        <>
          {chartData.data.length > 0 && (
            <Card className="p-4 border-border">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold">Тренажёрные проверки по месяцам</h3>
                  <p className="text-xs text-muted-foreground">Количество принятых экзаменов на тренажёре по каждому проверяющему</p>
                </div>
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
                      <Line
                        key={ex}
                        type="monotone"
                        dataKey={ex}
                        stroke={lineColors[i % lineColors.length]}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {groupedView.groupCards.map(g => (
            <Card key={g.title} className="p-4 border-border">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">Группа проверяющих</div>
                  <div className="font-semibold truncate">{g.title}</div>
                </div>
                <Badge variant="secondary" className="shrink-0">{g.total}</Badge>
              </div>
              <div className="mt-3 space-y-1">
                {g.items.map(it => (
                  <button
                    key={it.examiner}
                    onClick={() => setSelectedExaminer(it.examiner)}
                    className="w-full flex items-center justify-between gap-2 text-sm px-2 py-1.5 rounded-md hover:bg-muted transition-colors text-left"
                  >
                    <span className="truncate">{it.examiner}</span>
                    <Badge variant="outline" className="shrink-0">{it.count}</Badge>
                  </button>
                ))}
              </div>
            </Card>
          ))}
          {groupedView.soloCards.map(e => (
            <Card
              key={e.examiner}
              className="p-4 cursor-pointer hover:shadow-md transition-shadow border-border"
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
        </>
      )}

      {/* Examiner details */}
      <Dialog open={!!selectedExaminer} onOpenChange={(o) => !o && setSelectedExaminer(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-primary" />
              {selectedExaminer}
            </DialogTitle>
          </DialogHeader>
          <div className="text-sm text-muted-foreground pb-2">
            Всего экзаменов: <span className="font-semibold text-foreground">{selectedExaminerData?.count || 0}</span>
          </div>
          <div className="overflow-y-auto flex-1">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Дата экзамена</TableHead>
                  <TableHead>Проверяемый</TableHead>
                  <TableHead>Должность</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Оценка</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedExaminerData?.records
                  .slice()
                  .sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''))
                  .map(r => (
                    <TableRow key={r.id}>
                      <TableCell>{r.valid_from ? new Date(r.valid_from).toLocaleDateString('ru-RU') : '—'}</TableCell>
                      <TableCell className="font-medium">{r.full_name}</TableCell>
                      <TableCell className="text-muted-foreground">{r.position || '—'}</TableCell>
                      <TableCell><Badge variant="outline">{r.subtype}</Badge></TableCell>
                      <TableCell>{r.grade || '—'}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Files dialog */}
      <Dialog open={filesDialogOpen} onOpenChange={setFilesDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-primary" />
              Загруженные файлы FFS — {group === 'airbus' ? 'Airbus' : 'Boeing'}
            </DialogTitle>
          </DialogHeader>
          <div className="flex justify-end pb-2">
            <Button onClick={() => { setFilesDialogOpen(false); setPendingPlanFile(null); setPlanUploadOpen(true); }} disabled={importing} size="sm">
              <Upload className="w-4 h-4 mr-2" /> Загрузить новый
            </Button>
          </div>
          <div className="overflow-y-auto flex-1 space-y-6">
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <History className="w-4 h-4" /> Файлы FFS-экзаменов (история)
              </h4>
              {uploads.length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">Файлов пока нет</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Файл</TableHead>
                      <TableHead className="text-center">Записей</TableHead>
                      <TableHead>Загружен</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {uploads.map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.file_name}</TableCell>
                        <TableCell className="text-center">{u.records_count}</TableCell>
                        <TableCell className="text-muted-foreground">{new Date(u.uploaded_at).toLocaleString('ru-RU')}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => deleteUpload(u.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <CalendarDays className="w-4 h-4" /> Файлы плана (будущие сроки)
              </h4>
              {futureUploads.length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">Файлов пока нет</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Файл</TableHead>
                      <TableHead className="text-center">Записей</TableHead>
                      <TableHead>Загружен</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {futureUploads.map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.file_name}</TableCell>
                        <TableCell className="text-center">{u.records_count}</TableCell>
                        <TableCell className="text-muted-foreground">{new Date(u.uploaded_at).toLocaleString('ru-RU')}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => deleteFutureUpload(u.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Plan upload kind dialog */}
      <Dialog open={planUploadOpen} onOpenChange={(o) => { if (!o) { setPlanUploadOpen(false); setPendingPlanFile(null); if (planFileInputRef.current) planFileInputRef.current.value = ''; } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Загрузка данных</DialogTitle>
            <DialogDescription>Выберите тип данных и файл для загрузки.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="text-sm font-medium">Тип данных</Label>
            <RadioGroup value={planKind} onValueChange={(v: any) => setPlanKind(v)} className="space-y-2">
              <label className={cn('flex items-start gap-3 p-3 rounded-xl border cursor-pointer', planKind === 'historical' && 'border-primary bg-primary/5')}>
                <RadioGroupItem value="historical" id="kind-history" className="mt-1" />
                <div>
                  <div className="font-medium flex items-center gap-2"><History className="w-4 h-4" /> Исторические данные</div>
                  <p className="text-xs text-muted-foreground">Уже пройденные проверки — попадут в график и карточки проверяющих.</p>
                </div>
              </label>
              <label className={cn('flex items-start gap-3 p-3 rounded-xl border cursor-pointer', planKind === 'future' && 'border-primary bg-primary/5')}>
                <RadioGroupItem value="future" id="kind-future" className="mt-1" />
                <div>
                  <div className="font-medium flex items-center gap-2"><CalendarDays className="w-4 h-4" /> Будущие сроки</div>
                  <p className="text-xs text-muted-foreground">Документы с датами окончания в будущем — попадут в календарь «когда отправлять на тренажёр».</p>
                </div>
              </label>
            </RadioGroup>

            <div className="pt-2">
              <Label className="text-sm font-medium">Файл (.xlsx, .xls, .csv)</Label>
              <input
                ref={planFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="mt-2 block w-full text-sm file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) setPendingPlanFile(f); }}
              />
              {pendingPlanFile && (
                <p className="text-xs text-muted-foreground mt-2 truncate">Выбран: {pendingPlanFile.name}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setPlanUploadOpen(false); setPendingPlanFile(null); if (planFileInputRef.current) planFileInputRef.current.value = ''; }}>
              Отмена
            </Button>
            <Button onClick={() => { if (pendingPlanFile) handlePlanFile(pendingPlanFile, planKind); }} disabled={importing || !pendingPlanFile}>
              {importing ? 'Загрузка…' : 'Загрузить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export const FFSTab: React.FC = () => {
  return (
    <Tabs defaultValue="airbus" className="w-full">
      <TabsList>
        <TabsTrigger value="airbus"><Plane className="w-4 h-4 mr-2" />Airbus</TabsTrigger>
        <TabsTrigger value="boeing"><Plane className="w-4 h-4 mr-2" />Boeing</TabsTrigger>
      </TabsList>
      <TabsContent value="airbus" className="mt-4">
        <FFSGroupView group="airbus" />
      </TabsContent>
      <TabsContent value="boeing" className="mt-4">
        <FFSGroupView group="boeing" />
      </TabsContent>
    </Tabs>
  );
};
