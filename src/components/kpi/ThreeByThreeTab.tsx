import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Upload, Search, Trash2, RefreshCw, FileSpreadsheet, History, CheckCircle2, AlertTriangle, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';

interface Record3x3 {
  id: string;
  year: number;
  full_name: string;
  position: string | null;
  monthly: Record<string, { takeoffs?: number; landings?: number }>;
  total_takeoffs: number | null;
  total_landings: number | null;
}

const MONTH_NAMES = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
const MONTH_KEYS = ['январ','феврал','март','апрел','май','июн','июл','август','сентябр','октябр','нояб','декабр'];

const norm = (v: any) => String(v ?? '').toLowerCase().replace(/\s+/g, ' ').replace(/^\ufeff/, '').trim();
const toNum = (v: any): number => {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
  return isFinite(n) ? n : 0;
};

interface Props { visible: boolean }

export const ThreeByThreeTab: React.FC<Props> = ({ visible }) => {
  const [records, setRecords] = useState<Record3x3[]>([]);
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<string>('all');
  const [periodFrom, setPeriodFrom] = useState<string>('1');
  const [periodTo, setPeriodTo] = useState<string>('12');
  const [importing, setImporting] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingYear, setPendingYear] = useState<string>(String(new Date().getFullYear()));
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadsOpen, setUploadsOpen] = useState(false);
  const [uploads, setUploads] = useState<any[]>([]);
  const [fail60Open, setFail60Open] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('kpi_three_by_three_records')
      .select('*')
      .order('full_name');
    if (error) toast.error('Ошибка загрузки: ' + error.message);
    else setRecords((data || []) as Record3x3[]);
    setLoading(false);
  };

  const loadUploads = async () => {
    const { data } = await (supabase as any)
      .from('kpi_three_by_three_uploads')
      .select('*')
      .order('uploaded_at', { ascending: false });
    setUploads(data || []);
  };

  useEffect(() => { if (visible) load(); }, [visible]);

  const onFilePick = (f: File) => {
    setPendingFile(f);
    setPendingYear(String(new Date().getFullYear()));
  };

  const parseAndUpload = async () => {
    if (!pendingFile) return;
    const yr = parseInt(pendingYear, 10);
    if (!yr || yr < 2000 || yr > 2100) { toast.error('Введите корректный год'); return; }
    setImporting(true);
    try {
      const buf = await pendingFile.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      if (!rows.length) throw new Error('Пустой файл');

      // Find the row containing month names
      let monthRowIdx = -1;
      for (let i = 0; i < Math.min(rows.length, 10); i++) {
        const joined = rows[i].map(norm).join('|');
        if (MONTH_KEYS.filter(k => joined.includes(k)).length >= 6) { monthRowIdx = i; break; }
      }
      if (monthRowIdx < 0) throw new Error('Не найдена строка с названиями месяцев');

      const monthRow = rows[monthRowIdx].map(norm);
      // Find subheader row with Взл/Пос
      const subRow = (rows[monthRowIdx + 1] || []).map(norm);
      const hasSub = subRow.some((c) => /взл|пос/.test(c));

      // Find FIO/position columns — search above or in monthRow
      let headerScan = rows.slice(0, monthRowIdx + 1);
      let fioCol = -1, posCol = -1;
      for (let r = 0; r < headerScan.length; r++) {
        for (let c = 0; c < headerScan[r].length; c++) {
          const v = norm(headerScan[r][c]);
          if (fioCol < 0 && /(фамил|фио|ф\.и\.о|фіо)/.test(v)) fioCol = c;
          if (posCol < 0 && /(должн|посада)/.test(v)) posCol = c;
        }
      }
      if (fioCol < 0) throw new Error('Не найдена колонка с ФИО / Фамилия');
      if (posCol < 0) posCol = fioCol + 1;

      // Locate month columns
      const monthCols: Record<number, { takeoff: number; landing: number }> = {};
      for (let c = 0; c < monthRow.length; c++) {
        const v = monthRow[c];
        if (!v) continue;
        const idx = MONTH_KEYS.findIndex((k) => v.startsWith(k));
        if (idx >= 0) {
          // determine takeoff/landing columns
          let tCol = c, lCol = c + 1;
          if (hasSub) {
            // Look for "взл" then "пос" in subRow within this month block (next 2-3 cells)
            const candidates = [c, c + 1, c + 2];
            const tIdx = candidates.find((cc) => subRow[cc]?.includes('взл'));
            const lIdx = candidates.find((cc) => subRow[cc]?.includes('пос'));
            if (tIdx != null) tCol = tIdx;
            if (lIdx != null) lCol = lIdx;
          }
          monthCols[idx + 1] = { takeoff: tCol, landing: lCol };
        }
      }
      if (Object.keys(monthCols).length < 1) throw new Error('Не найдены колонки месяцев Взл/Пос');

      const dataStart = monthRowIdx + (hasSub ? 2 : 1);
      const recs: any[] = [];
      for (let r = dataStart; r < rows.length; r++) {
        const row = rows[r];
        const fio = String(row[fioCol] ?? '').trim();
        if (!fio || /итого|всего|total/i.test(fio)) continue;
        const pos = String(row[posCol] ?? '').trim() || null;
        const monthly: Record<string, any> = {};
        let totT = 0, totL = 0, any = false;
        for (let m = 1; m <= 12; m++) {
          const mc = monthCols[m];
          if (!mc) continue;
          const t = toNum(row[mc.takeoff]);
          const l = toNum(row[mc.landing]);
          if (t || l) any = true;
          monthly[String(m)] = { takeoffs: t, landings: l };
          totT += t; totL += l;
        }
        if (!any) continue;
        recs.push({
          year: yr, full_name: fio, position: pos, monthly,
          total_takeoffs: totT, total_landings: totL,
        });
      }
      if (!recs.length) throw new Error('Не найдено ни одной строки данных');

      const { data: up, error: upErr } = await (supabase as any)
        .from('kpi_three_by_three_uploads')
        .insert({ file_name: pendingFile.name, year: yr, records_count: recs.length })
        .select().single();
      if (upErr) throw upErr;

      // Replace existing for same year
      await (supabase as any).from('kpi_three_by_three_records').delete().eq('year', yr);

      const withUpload = recs.map((r) => ({ ...r, upload_id: up.id }));
      const chunkSize = 200;
      for (let i = 0; i < withUpload.length; i += chunkSize) {
        const { error } = await (supabase as any)
          .from('kpi_three_by_three_records')
          .insert(withUpload.slice(i, i + chunkSize));
        if (error) throw error;
      }
      toast.success(`Загружено ${recs.length} записей за ${yr}`);
      setPendingFile(null);
      setYear(String(yr));
      await load();
    } catch (e: any) {
      toast.error('Ошибка импорта: ' + (e?.message || e));
    } finally {
      setImporting(false);
    }
  };

  const availableYears = useMemo(
    () => Array.from(new Set(records.map(r => String(r.year)))).sort(),
    [records]
  );
  const positions = useMemo(
    () => Array.from(new Set(records.map(r => r.position).filter(Boolean) as string[])).sort(),
    [records]
  );

  const periodActive = year !== 'all';
  const mFrom = Math.max(1, Math.min(12, parseInt(periodFrom, 10) || 1));
  const mTo = Math.max(mFrom, Math.min(12, parseInt(periodTo, 10) || 12));

  // Filtered records with period totals
  const filtered = useMemo(() => {
    return records
      .filter((r) => {
        if (year !== 'all' && String(r.year) !== year) return false;
        if (posFilter !== 'all' && r.position !== posFilter) return false;
        if (search.trim() && !r.full_name.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .map((r) => {
        const from = periodActive ? mFrom : 1;
        const to = periodActive ? mTo : 12;
        let t = 0, l = 0;
        for (let m = from; m <= to; m++) {
          const c = r.monthly?.[String(m)];
          t += c?.takeoffs ?? 0;
          l += c?.landings ?? 0;
        }
        return { ...r, period_takeoffs: t, period_landings: l };
      });
  }, [records, year, posFilter, search, periodActive, mFrom, mTo]);

  // Recency check for current year — used for "last 90 days" / "last 60 days" cards.
  // Strategy: take the most recent year in DB, sum the last N months (3 months ≈ 90 days, 2 months ≈ 60 days).
  const recencyData = useMemo(() => {
    const yrSet = new Set(records.map(r => r.year));
    if (!yrSet.size) return null;
    const latestYear = Math.max(...Array.from(yrSet));
    const today = new Date();
    const currentMonth = today.getFullYear() === latestYear ? today.getMonth() + 1 : 12;
    const last3 = [currentMonth - 2, currentMonth - 1, currentMonth].filter(m => m >= 1);
    const last2 = [currentMonth - 1, currentMonth].filter(m => m >= 1);
    const inYear = records.filter(r => r.year === latestYear);
    let pass90 = 0, fail60 = 0;
    const fail60List: { full_name: string; position: string | null; t2: number; l2: number; t3: number; l3: number }[] = [];
    inYear.forEach((r) => {
      const sum = (months: number[]) => {
        let t = 0, l = 0;
        months.forEach((m) => {
          const c = r.monthly?.[String(m)];
          t += c?.takeoffs ?? 0;
          l += c?.landings ?? 0;
        });
        return { t, l };
      };
      const a = sum(last3);
      const b = sum(last2);
      const pass = a.t >= 3 && a.l >= 3;
      if (pass) pass90++;
      // mutually exclusive: only count as "fail 60" if pilot is not already in "pass 90" group
      else if (!(b.t >= 3 && b.l >= 3)) {
        fail60++;
        fail60List.push({ full_name: r.full_name, position: r.position, t2: b.t, l2: b.l, t3: a.t, l3: a.l });
      }
    });
    fail60List.sort((x, y) => x.full_name.localeCompare(y.full_name, 'ru'));
    return { latestYear, pass90, fail60, total: inYear.length, last3, last2, fail60List };
  }, [records]);

  // Overall analytics across filtered
  const overall = useMemo(() => {
    if (!filtered.length) return { avgT: 0, avgL: 0, minT: 0, minL: 0, maxT: 0, maxL: 0 };
    const ts = filtered.map(r => r.period_takeoffs);
    const ls = filtered.map(r => r.period_landings);
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    return {
      avgT: Math.round((sum(ts) / ts.length) * 10) / 10,
      avgL: Math.round((sum(ls) / ls.length) * 10) / 10,
      minT: Math.min(...ts),
      minL: Math.min(...ls),
      maxT: Math.max(...ts),
      maxL: Math.max(...ls),
    };
  }, [filtered]);

  const deleteUpload = async (u: any) => {
    if (!confirm(`Удалить загрузку «${u.file_name}» и все её записи?`)) return;
    await (supabase as any).from('kpi_three_by_three_records').delete().eq('upload_id', u.id);
    await (supabase as any).from('kpi_three_by_three_uploads').delete().eq('id', u.id);
    toast.success('Удалено');
    await Promise.all([loadUploads(), load()]);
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-2"><BarChart3 className="w-4 h-4" /> 3х3 — взлёты и посадки</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Контроль текущести: минимум 3 взлёта и 3 посадки за последние 90 дней</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Год" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все годы</SelectItem>
              {availableYears.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          {periodActive && (
            <>
              <Select value={periodFrom} onValueChange={setPeriodFrom}>
                <SelectTrigger className="w-[110px] h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((m, i) => <SelectItem key={i} value={String(i + 1)}>с {m}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={periodTo} onValueChange={setPeriodTo}>
                <SelectTrigger className="w-[110px] h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((m, i) => (
                    <SelectItem key={i} value={String(i + 1)} disabled={i + 1 < mFrom}>по {m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <Select value={posFilter} onValueChange={setPosFilter}>
            <SelectTrigger className="w-[160px] h-9"><SelectValue placeholder="Должность" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все должности</SelectItem>
              {positions.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по фамилии..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 w-[220px]"
            />
          </div>
          <Button variant="outline" size="sm" onClick={async () => { setUploadsOpen(true); await loadUploads(); }}>
            <History className="w-4 h-4 mr-1" /> Загрузки
          </Button>
          <Button onClick={() => fileRef.current?.click()} disabled={importing}>
            <Upload className="w-4 h-4 mr-2" /> Загрузить файл
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="p-12 text-center">
          <RefreshCw className="w-10 h-10 mx-auto text-muted-foreground mb-3 animate-spin" />
          <p className="text-sm text-muted-foreground">Загрузка...</p>
        </Card>
      ) : records.length === 0 ? (
        <Card className="p-12 text-center">
          <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold mb-2">Нет данных</h3>
          <p className="text-sm text-muted-foreground">Загрузите Excel-файл с помесячным учётом взлётов и посадок.</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 90 days pass */}
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                <p className="text-sm font-semibold">≥ 3 взлёта и 3 посадки за 90 дней</p>
              </div>
              {recencyData ? (
                <>
                  <p className="text-3xl font-bold mt-3 text-success">{recencyData.pass90}</p>
                  <p className="text-xs text-muted-foreground mt-1">из {recencyData.total} ({Math.round((recencyData.pass90 / Math.max(1, recencyData.total)) * 100)}%)</p>
                  <p className="text-[11px] text-muted-foreground mt-2">Год: {recencyData.latestYear} · Месяцы: {recencyData.last3.map(m => MONTH_NAMES[m-1]).join(', ')}</p>
                </>
              ) : <p className="text-sm text-muted-foreground mt-3">Нет данных</p>}
            </Card>

            {/* 60 days fail */}
            <Card
              className={cn("p-5", recencyData && recencyData.fail60 > 0 && "cursor-pointer hover:bg-muted/40 transition-colors")}
              onClick={() => { if (recencyData && recencyData.fail60 > 0) setFail60Open(true); }}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                <p className="text-sm font-semibold">Не имеют 3х3 за 60 дней</p>
              </div>
              {recencyData ? (
                <>
                  <p className="text-3xl font-bold mt-3 text-destructive">{recencyData.fail60}</p>
                  <p className="text-xs text-muted-foreground mt-1">из {recencyData.total} ({Math.round((recencyData.fail60 / Math.max(1, recencyData.total)) * 100)}%)</p>
                  <p className="text-[11px] text-muted-foreground mt-2">Год: {recencyData.latestYear} · Месяцы: {recencyData.last2.map(m => MONTH_NAMES[m-1]).join(', ')}</p>
                  {recencyData.fail60 > 0 && <p className="text-[11px] text-primary mt-1.5 font-medium">Нажмите, чтобы посмотреть список →</p>}
                </>
              ) : <p className="text-sm text-muted-foreground mt-3">Нет данных</p>}
            </Card>

            {/* General analytics */}
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                <p className="text-sm font-semibold">Общая аналитика {periodActive ? `(${MONTH_NAMES[mFrom-1]}–${MONTH_NAMES[mTo-1]} ${year})` : ''}</p>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3">
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Среднее взл.</p>
                  <p className="text-lg font-bold">{overall.avgT}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Среднее пос.</p>
                  <p className="text-lg font-bold">{overall.avgL}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Мин взл/пос</p>
                  <p className="text-sm font-semibold text-success">{overall.minT} / {overall.minL}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Макс взл/пос</p>
                  <p className="text-sm font-semibold text-destructive">{overall.maxT} / {overall.maxL}</p>
                </div>
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-card">ФИО</TableHead>
                    <TableHead>Должность</TableHead>
                    <TableHead className="text-center">Год</TableHead>
                    {MONTH_NAMES.map((m, i) => {
                      const inPeriod = !periodActive || (i + 1 >= mFrom && i + 1 <= mTo);
                      return (
                        <TableHead key={m} className={cn("text-center text-[11px]", !inPeriod && "opacity-40")}>
                          {m}<br /><span className="text-muted-foreground font-normal">взл/пос</span>
                        </TableHead>
                      );
                    })}
                    <TableHead className="text-center font-semibold whitespace-nowrap">Σ Взл</TableHead>
                    <TableHead className="text-center font-semibold whitespace-nowrap">Σ Пос</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="sticky left-0 bg-card font-medium">{r.full_name}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{r.position || '—'}</TableCell>
                      <TableCell className="text-center">{r.year}</TableCell>
                      {MONTH_NAMES.map((_, i) => {
                        const c = r.monthly?.[String(i + 1)];
                        const t = c?.takeoffs ?? 0, l = c?.landings ?? 0;
                        const inPeriod = !periodActive || (i + 1 >= mFrom && i + 1 <= mTo);
                        return (
                          <TableCell key={i} className={cn("text-center text-xs", !inPeriod && "opacity-40")}>
                            {t || l ? `${t}/${l}` : '—'}
                          </TableCell>
                        );
                      })}
                      <TableCell className="text-center font-semibold">{r.period_takeoffs || '—'}</TableCell>
                      <TableCell className="text-center font-semibold">{r.period_landings || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </>
      )}

      {/* Upload params dialog */}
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
              <Label className="text-sm">Год данных</Label>
              <Input type="number" min="2000" max="2100" value={pendingYear}
                onChange={(e) => setPendingYear(e.target.value)} className="mt-1.5" />
              <p className="text-xs text-muted-foreground mt-1">Существующие данные за этот год будут заменены.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingFile(null)} disabled={importing}>Отмена</Button>
            <Button onClick={parseAndUpload} disabled={importing}>
              {importing ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Загрузить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Uploads dialog */}
      <Dialog open={uploadsOpen} onOpenChange={setUploadsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Загруженные файлы</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            {uploads.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 opacity-50" />
                Нет загруженных файлов
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Файл</TableHead>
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
                        <FileSpreadsheet className="w-4 h-4 text-muted-foreground" />{u.file_name}
                      </TableCell>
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

      {/* Fail 60 list dialog */}
      <Dialog open={fail60Open} onOpenChange={setFail60Open}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Не имеют 3х3 за 60 дней
            </DialogTitle>
          </DialogHeader>
          {recencyData && (
            <p className="text-xs text-muted-foreground -mt-2">
              Год: {recencyData.latestYear} · Месяцы: {recencyData.last2.map(m => MONTH_NAMES[m-1]).join(', ')} · Всего: {recencyData.fail60List?.length ?? 0}
            </p>
          )}
          <div className="max-h-[60vh] overflow-y-auto">
            {!recencyData?.fail60List?.length ? (
              <div className="py-12 text-center text-sm text-muted-foreground">Нет данных</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ФИО</TableHead>
                    <TableHead>Должность</TableHead>
                    <TableHead className="text-center whitespace-nowrap">За 60 дней (взл/пос)</TableHead>
                    <TableHead className="text-center whitespace-nowrap">За 90 дней (взл/пос)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recencyData.fail60List.map((p, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{p.full_name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.position || '—'}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="destructive">{p.t2}/{p.l2}</Badge>
                      </TableCell>
                      <TableCell className="text-center text-sm">{p.t3}/{p.l3}</TableCell>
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
