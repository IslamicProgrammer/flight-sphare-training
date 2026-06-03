import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Upload, Trash2, Search, Plane, Users, FileSpreadsheet, ChevronDown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { useActiveEmployees, nameKeys } from '@/components/kpi/useActiveEmployees';

// Доп. отпуск за один год по налёту (часы) — для обычных пилотов
const accruedRegular = (hours: number): number => {
  if (hours >= 721) return 24;
  if (hours >= 631) return 21;
  if (hours >= 541) return 18;
  if (hours >= 451) return 15;
  if (hours >= 361) return 12;
  if (hours >= 271) return 9;
  if (hours >= 181) return 6;
  if (hours >= 90) return 3;
  return 0;
};

// Доп. отпуск за один год — для руководящих пилотов
const accruedLeader = (hours: number): number => {
  if (hours > 300) return 24;
  if (hours >= 201) return 18;
  if (hours >= 101) return 12;
  if (hours > 0) return 6;
  return 0;
};

// Список руководящих пилотов — для них применяется правило начисления для руководителей
const LEADERS: Array<{ surname: string; initial?: string }> = [
  { surname: 'eremenko' },
  { surname: 'smirnov', initial: 's' },
  { surname: 'smirnov', initial: 'o' },
  { surname: 'tishin', initial: 'v' },
  { surname: 'saitov', initial: 'r' },
  { surname: 'kuchkarov' },
  { surname: 'khamdeev' },
  { surname: 'hamdeev' },
  { surname: 'tarasenko', initial: 'd' },
  { surname: 'kuvshinov', initial: 'a' },
  { surname: 'tonkikh', initial: 'v' },
  { surname: 'tonkih', initial: 'v' },
  { surname: 'kharlamov', initial: 'v' },
  { surname: 'mukhtabarov', initial: 'a' },
  { surname: 'filippov', initial: 'i' },
  { surname: 'filipov', initial: 'i' },
  { surname: 'fillipov', initial: 'i' },
  { surname: 'grigoriev', initial: 'a' },
  { surname: 'grigoryev', initial: 'a' },
  { surname: 'timofeev', initial: 'g' },
  { surname: 'batyrev', initial: 'm' },
  { surname: 'nefedov', initial: 'r' },
];

const isLeaderName = (fullName: string): boolean => {
  const parts = String(fullName || '').toLowerCase().trim().split(/\s+/);
  if (!parts.length) return false;
  const surname = parts[0].replace(/[^a-zа-яё]/gi, '');
  const initial = (parts[1] || '').replace(/[^a-zа-яё]/gi, '').charAt(0);
  return LEADERS.some((l) => l.surname === surname && (!l.initial || l.initial === initial));
};


interface TimeAgg {
  byYear: Map<number, number>; // year -> flight hours
  total: number;
}

type VacCategory = 'airbus' | 'boeing' | 'cabin';
type VacType = 'vacation' | 'unpaid' | 'study';

const CAT_LABEL: Record<VacCategory, string> = {
  airbus: 'Airbus',
  boeing: 'Boeing',
  cabin: 'Бортпроводники',
};

const TYPE_LABEL: Record<VacType, string> = {
  vacation: 'Отпуск',
  unpaid: 'Отпуск без сохранения ЗП',
  study: 'Учебный отпуск',
};

interface VacRecord {
  id: string;
  category: string;
  vacation_type: string;
  year: number;
  full_name: string;
  tab_number: string | null;
  position: string | null;
  start_date: string | null;
  end_date: string | null;
  days: number | null;
  note: string | null;
  upload_id: string | null;
}

interface VacUpload {
  id: string;
  file_name: string;
  category: string;
  vacation_type: string;
  year: number;
  records_count: number;
  uploaded_at: string;
}

const norm = (s: any) => String(s ?? '')
  .toLowerCase()
  .replace(/\u00a0/g, ' ')
  .replace(/[\r\n]+/g, ' ')
  .replace(/\s+/g, ' ')
  .replace(/^\ufeff/, '')
  .trim();

const parseExcelDate = (v: any): string | null => {
  if (v == null || v === '') return null;
  if (v instanceof Date) {
    const y = v.getFullYear(), m = v.getMonth() + 1, d = v.getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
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
  const months: Record<string, string> = {
    'январ': '01', 'феврал': '02', 'март': '03', 'апрел': '04', 'мая': '05', 'май': '05',
    'июн': '06', 'июл': '07', 'август': '08', 'сентябр': '09', 'октябр': '10', 'ноябр': '11', 'декабр': '12',
  };
  const m2 = s.toLowerCase().match(/^(\d{1,2})\s+([а-яё]+)\.?\s+(\d{4})$/);
  if (m2) {
    const mk = Object.keys(months).find((k) => m2[2].startsWith(k));
    if (mk) return `${m2[3]}-${months[mk]}-${m2[1].padStart(2, '0')}`;
  }
  return null;
};

const COLUMN_MAP: Record<string, keyof VacRecord> = {
  'фио': 'full_name', 'фіо': 'full_name', 'ф.и.о.': 'full_name', 'ф.и.о': 'full_name', 'фамилия имя отчество': 'full_name', 'сотрудник': 'full_name', 'работник': 'full_name',
  'таб.№': 'tab_number', 'таб№': 'tab_number', 'таб.номер': 'tab_number', 'табельный номер': 'tab_number', 'табельный': 'tab_number', 'таб. номер': 'tab_number', 'таб №': 'tab_number',
  'должность': 'position', 'посада': 'position',
  'дата начала': 'start_date', 'начало': 'start_date', 'с': 'start_date', 'начало отпуска': 'start_date', 'дата с': 'start_date', 'период с': 'start_date', 'начало периода': 'start_date', 'дата начала отпуска': 'start_date', 'from': 'start_date', 'дата ухода': 'start_date', 'уход в отпуск': 'start_date', 'дата ухода в отпуск': 'start_date', 'начало отсутствия': 'start_date', 'дата от': 'start_date', 'от': 'start_date',
  'дата окончания': 'end_date', 'окончание': 'end_date', 'по': 'end_date', 'конец отпуска': 'end_date', 'дата по': 'end_date', 'период по': 'end_date', 'окончание периода': 'end_date', 'дата окончания отпуска': 'end_date', 'to': 'end_date', 'дата выхода': 'end_date', 'выход из отпуска': 'end_date', 'дата выхода из отпуска': 'end_date', 'окончание отсутствия': 'end_date', 'до': 'end_date',
  'количество дней': 'days', 'дней': 'days', 'кол-во дней': 'days', 'дни': 'days', 'кол.дней': 'days', 'продолжительность': 'days', 'продолжительность, дн.': 'days', 'продолжительность дн': 'days', 'продолжительность дн.': 'days',
  'примечание': 'note', 'комментарий': 'note',
};


const daysBetween = (a: string, b: string) => {
  const d1 = new Date(a).getTime();
  const d2 = new Date(b).getTime();
  return Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
};

const fmtDate = (iso: string | null): string => {
  if (!iso) return '—';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${m[3]}.${m[2]}.${m[1]}`;
};

interface Props { visible: boolean }

export const VacationTab: React.FC<Props> = ({ visible }) => {
  const [category, setCategory] = useState<VacCategory>('airbus');
  const [records, setRecords] = useState<VacRecord[]>([]);
  const [uploads, setUploads] = useState<VacUpload[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);
  const hrFileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingType, setPendingType] = useState<VacType>('vacation');
  const [pendingYear, setPendingYear] = useState<string>(String(new Date().getFullYear()));
  const [pendingCategory, setPendingCategory] = useState<VacCategory>('airbus');
  const [filesOpen, setFilesOpen] = useState(false);
  const [hrFilesOpen, setHrFilesOpen] = useState(false);
  const [importingHr, setImportingHr] = useState(false);
  const [hrRemains, setHrRemains] = useState<Array<{ full_name: string; tab_number: string | null; remain: number | null; upload_id: string | null }>>([]);
  const [hrUploads, setHrUploads] = useState<Array<{ id: string; file_name: string; records_count: number; uploaded_at: string }>>([]);
  const employees = useActiveEmployees();

  const [timeRecs, setTimeRecs] = useState<Array<{ full_name: string; year: number; total_flight: number | null; category: string; position?: string | null }>>([]);

  const load = async () => {
    setLoading(true);
    try {
      const { data: ups } = await supabase.from('vacation_uploads').select('*').order('uploaded_at', { ascending: false });
      setUploads((ups || []) as VacUpload[]);
      const { data: hrUps } = await (supabase as any).from('hr_vacation_uploads').select('*').order('uploaded_at', { ascending: false });
      setHrUploads((hrUps || []) as any);
      const { data: hrRem } = await (supabase as any).from('hr_vacation_remains').select('full_name, tab_number, remain, upload_id');
      setHrRemains((hrRem || []) as any);
      const { data: trs } = await (supabase as any)
        .from('kpi_time_records')
        .select('full_name, year, total_flight, category, position');
      setTimeRecs((trs || []) as any);
      const pageSize = 1000;
      const all: VacRecord[] = [];
      let lastId: string | null = null;
      while (true) {
        let q = supabase.from('vacation_records').select('*').order('id', { ascending: true }).limit(pageSize);
        if (lastId) q = q.gt('id', lastId);
        const { data, error } = await q;
        if (error) throw error;
        const batch = (data || []) as VacRecord[];
        if (!batch.length) break;
        all.push(...batch);
        if (batch.length < pageSize) break;
        lastId = batch[batch.length - 1].id;
      }
      setRecords(all);
    } catch (e: any) {
      toast.error('Ошибка загрузки: ' + (e?.message || ''));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (visible) load(); }, [visible]);

  const onFilePicked = (file: File) => {
    setPendingFile(file);
    setPendingCategory(category);
    setPendingType('vacation');
    setPendingYear(year || String(new Date().getFullYear()));
  };

  const importFile = async () => {
    if (!pendingFile) return;
    setImporting(true);
    try {
      const buf = await pendingFile.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      if (rows.length < 2) { toast.error('Файл пустой'); return; }

      // find header row (first row that has full_name column)
      let headerIdx = 0;
      for (let i = 0; i < Math.min(rows.length, 15); i++) {
        const hs = rows[i].map(norm);
        if (hs.some((h) => COLUMN_MAP[h] === 'full_name')) { headerIdx = i; break; }
      }
      // merge with next row to support two-row headers (e.g. "Период отпуска" + "с/по")
      const headerRow = rows[headerIdx].map(norm);
      const nextRow = (rows[headerIdx + 1] || []).map(norm);
      const headers = headerRow.map((h, i) => {
        const direct = COLUMN_MAP[h];
        if (direct) return h;
        const sub = nextRow[i];
        if (sub && COLUMN_MAP[sub]) return sub;
        const combo = (h + ' ' + (sub || '')).trim();
        if (COLUMN_MAP[combo]) return combo;
        return h;
      });
      const usingSecondRow = headers.some((h, i) => h !== headerRow[i]);
      const dataStartIdx = headerIdx + (usingSecondRow ? 2 : 1);
      const indices: Partial<Record<keyof VacRecord, number>> = {};
      headers.forEach((h, i) => {
        const k = COLUMN_MAP[h];
        if (k && indices[k] == null) indices[k] = i;
      });
      if (indices.full_name == null) { toast.error('Не найдена колонка ФИО'); return; }


      const { data: upload, error: upErr } = await supabase.from('vacation_uploads').insert({
        file_name: pendingFile.name,
        category: pendingCategory,
        vacation_type: pendingType,
        year: Number(pendingYear),
        records_count: 0,
      }).select().single();
      if (upErr || !upload) { toast.error('Ошибка: ' + (upErr?.message || '')); return; }

      const recs = rows.slice(dataStartIdx)
        .filter((r) => r.some((c) => c !== ''))
        .map((r) => {
          const get = (k: keyof VacRecord) => (indices[k] != null ? r[indices[k]!] : null);
          const start = parseExcelDate(get('start_date'));
          const end = parseExcelDate(get('end_date'));
          const rawDays = get('days');
          let days: number | null = null;
          if (rawDays != null && rawDays !== '') {
            const n = parseInt(String(rawDays).replace(/[^\d]/g, ''), 10);
            if (isFinite(n)) days = n;
          }
          if (days == null && start && end) days = daysBetween(start, end);
          return {
            upload_id: upload.id,
            category: pendingCategory,
            vacation_type: pendingType,
            year: Number(pendingYear),
            full_name: String(get('full_name') || '').trim(),
            tab_number: get('tab_number') ? String(get('tab_number')).trim() : null,
            position: get('position') ? String(get('position')).trim() : null,
            start_date: start,
            end_date: end,
            days,
            note: get('note') ? String(get('note')).trim() : null,
          };
        })
        .filter((r) => r.full_name);

      const batchSize = 500;
      let inserted = 0;
      for (let i = 0; i < recs.length; i += batchSize) {
        const batch = recs.slice(i, i + batchSize);
        const { error } = await supabase.from('vacation_records').insert(batch);
        if (error) { toast.error('Ошибка импорта: ' + error.message); break; }
        inserted += batch.length;
      }
      await supabase.from('vacation_uploads').update({ records_count: inserted }).eq('id', upload.id);
      toast.success(`Импортировано ${inserted} записей`);
      setPendingFile(null);
      await load();
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message);
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const deleteUpload = async (id: string) => {
    if (!confirm('Удалить файл и все его записи?')) return;
    await supabase.from('vacation_records').delete().eq('upload_id', id);
    await supabase.from('vacation_uploads').delete().eq('id', id);
    toast.success('Удалено');
    await load();
  };

  const deleteHrUpload = async (id: string) => {
    if (!confirm('Удалить HR-файл и все его остатки?')) return;
    await (supabase as any).from('hr_vacation_remains').delete().eq('upload_id', id);
    await (supabase as any).from('hr_vacation_uploads').delete().eq('id', id);
    toast.success('Удалено');
    await load();
  };

  const importHrFile = async (file: File) => {
    setImportingHr(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      if (rows.length < 2) { toast.error('Файл пустой'); return; }

      // Strategy: scan first 120 rows for the "Всего остаток" header to find header row,
      // then auto-detect FIO column by data content (column with most Cyrillic name-like values).
      const scanRows = Math.min(rows.length, 120);
      const remainHeaderRe = /всего\s*остаток|остаток\s*на\s*\d|итого?\s*остаток/;
      const fioHeaderRe = /^\s*ф\.?\s*и\.?\s*о\.?\s*$|фамил/;

      let headerIdx = -1;
      let remainCol = -1;
      let nameCol = -1;

      // Find remain column: check merged headers across up to 4 rows
      for (let i = 0; i < scanRows && remainCol < 0; i++) {
        const row = rows[i] || [];
        for (let j = 0; j < row.length; j++) {
          const merged = [0, 1, 2, 3].map((d) => norm((rows[i + d] || [])[j])).filter(Boolean).join(' ');
          if (remainHeaderRe.test(merged)) {
            remainCol = j;
            headerIdx = i;
            break;
          }
        }
      }

      // Find FIO column by header
      if (headerIdx >= 0) {
        for (let d = 0; d < 6 && nameCol < 0; d++) {
          const row = rows[headerIdx + d] || rows[Math.max(0, headerIdx - d)] || [];
          for (let j = 0; j < row.length; j++) {
            if (fioHeaderRe.test(norm(row[j]))) { nameCol = j; break; }
          }
        }
      }

      // Fallback: auto-detect FIO column from data — column with most Cyrillic "Last First [Mid]" values
      const dataProbeStart = (headerIdx >= 0 ? headerIdx : 0) + 1;
      const dataProbeEnd = Math.min(rows.length, dataProbeStart + 200);
      const nameLike = /^[А-ЯЁA-Z][А-Яа-яЁёA-Za-z'`\-]+\s+[А-ЯЁA-Z]/;
      if (nameCol < 0) {
        const cyrCounts = new Map<number, number>();
        for (let i = dataProbeStart; i < dataProbeEnd; i++) {
          const r = rows[i] || [];
          for (let j = 0; j < r.length; j++) {
            const v = String(r[j] ?? '').trim();
            if (nameLike.test(v)) cyrCounts.set(j, (cyrCounts.get(j) || 0) + 1);
          }
        }
        let best = -1, bestN = 0;
        cyrCounts.forEach((n, j) => { if (n > bestN) { bestN = n; best = j; } });
        if (best >= 0 && bestN >= 3) nameCol = best;
      }

      if (nameCol < 0 || remainCol < 0 || headerIdx < 0) {
        const preview = rows.slice(0, scanRows)
          .map((r) => (r || []).map((c: any) => String(c ?? '').trim()).filter(Boolean).slice(0, 8).join(' | '))
          .filter(Boolean).slice(0, 4).join(' / ');
        toast.error(`Не найдены колонки (ФИО=${nameCol}, остаток=${remainCol}). ${preview}`);
        return;
      }

      console.log('[HR import] headerIdx=', headerIdx, 'nameCol=', nameCol, 'remainCol=', remainCol);

      const items: Array<{ full_name: string; tab_number: string | null; remain: number | null }> = [];
      for (let i = headerIdx + 1; i < rows.length; i++) {
        const r = rows[i] || [];
        const fn = String(r[nameCol] ?? '').trim();
        if (!fn || /^итог|^всего|фио|фамил/i.test(fn) || !/[А-Яа-яЁёA-Za-z]/.test(fn)) continue;
        const raw = r[remainCol];
        let remain: number | null = null;
        if (raw != null && raw !== '') {
          const n = parseFloat(String(raw).replace(',', '.').replace(/[^\d.\-]/g, ''));
          if (isFinite(n)) remain = n;
        }
        items.push({ full_name: fn, tab_number: null, remain });
      }
      if (!items.length) { toast.error('Не найдено ни одной строки'); return; }

      // Сохраняем историю загрузок — старые файлы не удаляем (для лукапа используется самый свежий)
      const { data: up } = await (supabase as any).from('hr_vacation_uploads').insert({
        file_name: file.name, records_count: items.length,
      }).select().single();
      const payload = items.map((it) => ({ ...it, upload_id: up?.id || null }));
      const batchSize = 500;
      for (let i = 0; i < payload.length; i += batchSize) {
        await (supabase as any).from('hr_vacation_remains').insert(payload.slice(i, i + batchSize));
      }
      toast.success(`Загружено ${items.length} HR-остатков`);
      await load();
    } catch (e: any) {
      toast.error('Ошибка HR-импорта: ' + e.message);
    } finally {
      setImportingHr(false);
      if (hrFileRef.current) hrFileRef.current.value = '';
    }
  };

  // HR remain lookup by name-key
  const hrByKey = useMemo(() => {
    const m = new Map<string, number>();
    // используем только самую свежую загрузку
    const latestId = hrUploads[0]?.id || null;
    const source = latestId ? hrRemains.filter((r) => r.upload_id === latestId) : hrRemains;
    source.forEach((r) => {
      if (r.remain == null) return;
      nameKeys(r.full_name).forEach((k) => m.set(k, r.remain as number));
    });
    return m;
  }, [hrRemains, hrUploads]);

  const years = useMemo(() => {
    const s = new Set<number>();
    records.forEach((r) => s.add(r.year));
    return Array.from(s).sort((a, b) => b - a).map(String);
  }, [records]);

  const filtered = useMemo(() => {
    return records.filter((r) => r.category === category && (year === 'all' || r.year === Number(year)));
  }, [records, category, year]);

  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return filtered;
    return filtered.filter((r) => r.full_name.toLowerCase().includes(q) || (r.tab_number || '').toLowerCase().includes(q));
  }, [filtered, search]);

  // Time records grouped by name keys: name-key -> Map<year, flight_hours>
  const timeByPerson = useMemo(() => {
    const m = new Map<string, Map<number, number>>();
    timeRecs.filter((t) => t.category === category).forEach((t) => {
      const keys = nameKeys(t.full_name);
      const hrs = t.total_flight || 0;
      keys.forEach((k) => {
        const cur = m.get(k) || new Map<number, number>();
        cur.set(t.year, (cur.get(t.year) || 0) + hrs);
        m.set(k, cur);
      });
    });
    return m;
  }, [timeRecs, category]);

  const currentYear = new Date().getFullYear();

  // Aggregate by person for table — merges vacation records + time records by name keys
  const aggregated = useMemo(() => {
    type Row = {
      key: string;
      full_name: string;
      tab_number: string | null;
      position: string | null;
      totals: Record<VacType, number>;
      totalAll: number;
      entries: VacRecord[];
      flightByYear: Map<number, number>;
      flightTotal: number;
      isLeader: boolean;
      accrued: number;
      takenThisYear: number;
      yearsFlown: number;
      mandatoryTotal: number;
      usedVacationAll: number;
      usedBasic: number;
      usedExtra: number;
      remainBasic: number;
      remain: number;
      _years: Set<number>;
      _keys: Set<string>;
    };

    const map = new Map<string, Row>();
    // Index name-key -> row key for matching
    const keyIndex = new Map<string, string>();

    const personKey = (full_name: string, tab: string | null): string => {
      const ks = nameKeys(full_name);
      // try existing match
      for (const k of ks) {
        const ex = keyIndex.get(k);
        if (ex) return ex;
      }
      // create new
      const newKey = tab ? `tab:${tab.toLowerCase().trim()}` : (ks[0] || full_name.toLowerCase().trim());
      ks.forEach((k) => keyIndex.set(k, newKey));
      return newKey;
    };

    const ensure = (full_name: string, tab: string | null, position: string | null): Row => {
      const k = personKey(full_name, tab);
      let cur = map.get(k);
      if (!cur) {
        cur = {
          key: k,
          full_name,
          tab_number: tab,
          position,
          totals: { vacation: 0, unpaid: 0, study: 0 },
          totalAll: 0,
          entries: [],
          flightByYear: new Map<number, number>(),
          flightTotal: 0,
          isLeader: isLeaderName(full_name),
          accrued: 0,
          takenThisYear: 0,
          yearsFlown: 0,
          mandatoryTotal: 0,
          usedVacationAll: 0,
          usedBasic: 0,
          usedExtra: 0,
          remainBasic: 0,
          remain: 0,

          _years: new Set<number>(),
          _keys: new Set(nameKeys(full_name)),
        };
        map.set(k, cur);
      } else {
        if (!cur.tab_number && tab) cur.tab_number = tab;
        if (!cur.position && position) cur.position = position;
        nameKeys(full_name).forEach((kk) => cur!._keys.add(kk));
      }
      return cur;
    };

    // Seed from time records (all years) — every person from Time tab appears
    timeRecs.filter((t) => t.category === category).forEach((t) => {
      const row = ensure(t.full_name, null, t.position || null);
      const hrs = t.total_flight || 0;
      row.flightByYear.set(t.year, (row.flightByYear.get(t.year) || 0) + hrs);
      row._years.add(t.year);
    });

    // Seed from ALL vacation records in category (any year/type) — person shows even if year filter hides entries
    records.filter((r) => r.category === category).forEach((r) => {
      const row = ensure(r.full_name, r.tab_number, r.position);
      row._years.add(r.year);
    });

    // Add filtered vacation entries for totals/details
    searched.forEach((r) => {
      const row = ensure(r.full_name, r.tab_number, r.position);
      const t = r.vacation_type as VacType;
      if (row.totals[t] != null) row.totals[t] += r.days || 0;
      row.totalAll += r.days || 0;
      row.entries.push(r);
    });

    // Apply search filter (since some rows may come only from time records)
    const q = search.trim().toLowerCase();

    // All vacation-type records for "used basic vacation" (all years)
    const allBasicVacRecs = records.filter((r) => r.category === category && r.vacation_type === 'vacation');

    // Attribute each vacation record to exactly one row (avoid name-key collisions)
    const usedAllByKey = new Map<string, number>();
    const usedYearByKey = new Map<string, number>();
    allBasicVacRecs.forEach((r) => {
      const row = ensure(r.full_name, r.tab_number, r.position);
      const d = r.days || 0;
      usedAllByKey.set(row.key, (usedAllByKey.get(row.key) || 0) + d);
      if (r.year === currentYear) {
        usedYearByKey.set(row.key, (usedYearByKey.get(row.key) || 0) + d);
      }
    });

    map.forEach((p) => {
      let total = 0, acc = 0, yearsFlown = 0;
      const accFn = p.isLeader ? accruedLeader : accruedRegular;
      p.flightByYear.forEach((hrs) => {
        total += hrs;
        acc += accFn(hrs);
        if (hrs > 0) yearsFlown += 1;
      });
      p.flightTotal = Math.round(total * 10) / 10;
      p.accrued = acc;
      p.yearsFlown = yearsFlown;
      p.mandatoryTotal = 21 * yearsFlown;

      p.takenThisYear = usedYearByKey.get(p.key) || 0;
      p.usedVacationAll = usedAllByKey.get(p.key) || 0;

      // Остаток = начислено − использованный отпуск (из отображаемой колонки «Отпуск, дн.»)
      p.usedBasic = Math.min(p.totals.vacation || 0, p.mandatoryTotal);
      p.usedExtra = Math.max(0, (p.totals.vacation || 0) - p.mandatoryTotal);
      p.remainBasic = Math.max(0, p.mandatoryTotal - p.usedBasic);
      p.remain = (p.mandatoryTotal + acc) - (p.totals.vacation || 0);
    });


    let rows = Array.from(map.values());
    if (q) {
      rows = rows.filter((p) => p.full_name.toLowerCase().includes(q) || (p.tab_number || '').toLowerCase().includes(q));
    }
    return rows.sort((a, b) => (b.flightTotal - a.flightTotal) || (b.totalAll - a.totalAll));
  }, [searched, timeRecs, records, category, currentYear, search]);


  // Stats
  const stats = useMemo(() => {
    // total = pilots/crew who made at least one flight in the selected year (from Time tab)
    const empKeys = new Set<string>();
    timeRecs
      .filter((t) => t.category === category && (t.total_flight || 0) > 0 && (year === 'all' || t.year === Number(year)))
      .forEach((t) => {
        nameKeys(t.full_name).forEach((k) => empKeys.add(k));
      });
    const totalEmployees = new Set(
      timeRecs
        .filter((t) => t.category === category && (t.total_flight || 0) > 0 && (year === 'all' || t.year === Number(year)))
        .map((t) => (nameKeys(t.full_name)[0] || t.full_name.toLowerCase()))
    ).size;

    // group vacation (type=vacation) records by person
    const vacRecs = filtered.filter((r) => r.vacation_type === 'vacation');
    const byPerson = new Map<string, { name: string; totalDays: number; matched: boolean }>();
    vacRecs.forEach((r) => {
      const keys = nameKeys(r.full_name);
      const matched = keys.some((k) => empKeys.has(k));
      const k = keys[0] || r.full_name.toLowerCase();
      const cur = byPerson.get(k) || { name: r.full_name, totalDays: 0, matched };
      cur.totalDays += r.days || 0;
      byPerson.set(k, cur);
    });

    const peopleWithVacation = byPerson.size;
    const peopleWithVacationFromRoster = Array.from(byPerson.values()).filter((p) => p.matched).length;
    const peopleWith21Plus = Array.from(byPerson.values()).filter((p) => p.totalDays >= 21).length;

    // avg days by type
    const avgByType: Record<VacType, { sum: number; n: number }> = {
      vacation: { sum: 0, n: 0 },
      unpaid: { sum: 0, n: 0 },
      study: { sum: 0, n: 0 },
    };
    filtered.forEach((r) => {
      const t = r.vacation_type as VacType;
      if (!avgByType[t]) return;
      if (r.days != null) {
        avgByType[t].sum += r.days;
        avgByType[t].n += 1;
      }
    });

    return {
      totalEmployees,
      peopleWithVacation,
      peopleWithVacationFromRoster,
      peopleWith21Plus,
      avgByType,
    };
  }, [filtered, category, timeRecs, year]);

  if (!visible) return null;

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFilePicked(f);
        }}
      />
      <input
        ref={hrFileRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importHrFile(f);
        }}
      />


      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border p-1 bg-muted/30">
          {(['airbus', 'boeing', 'cabin'] as VacCategory[]).map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${
                category === c ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {c === 'cabin' ? <Users className="w-4 h-4" /> : <Plane className="w-4 h-4" />}
              {CAT_LABEL[c]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[160px] h-9"><SelectValue placeholder="Год" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все годы</SelectItem>
              {years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => setFilesOpen(true)}>
            <FileSpreadsheet className="w-4 h-4 mr-2" /> Файлы ({uploads.filter((u) => u.category === category).length})
          </Button>
          <Button size="sm" onClick={() => fileRef.current?.click()} disabled={importing}>
            <Upload className="w-4 h-4 mr-2" /> Загрузить
          </Button>
          <Button size="sm" variant="secondary" onClick={() => hrFileRef.current?.click()} disabled={importingHr}>
            <Upload className="w-4 h-4 mr-2" /> {importingHr ? 'Импорт HR...' : `Загрузить HR${hrRemains.length ? ` (${hrRemains.length})` : ''}`}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setHrFilesOpen(true)}>
            <FileSpreadsheet className="w-4 h-4 mr-2" /> Файлы HR ({hrUploads.length})
          </Button>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="text-sm text-muted-foreground mb-2">Были в отпуске за {year === 'all' ? 'весь период' : year}</div>
          <div className="text-3xl font-semibold">{stats.peopleWithVacation}</div>
        </Card>


        <Card className="p-5">
          <div className="text-sm text-muted-foreground mb-2">Отгуляли 21+ день (основной отпуск)</div>
          <div className="text-3xl font-semibold">{stats.peopleWith21Plus}</div>
        </Card>


        <Card className="p-5">
          <div className="text-sm text-muted-foreground mb-2">Средняя длительность, дней</div>
          <div className="space-y-1.5 mt-2">
            {(['vacation', 'unpaid', 'study'] as VacType[]).map((t) => {
              const a = stats.avgByType[t];
              const avg = a.n ? Math.round((a.sum / a.n) * 10) / 10 : 0;
              return (
                <div key={t} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{TYPE_LABEL[t]}</span>
                  <span className="font-medium">{avg} <span className="text-xs text-muted-foreground">({a.n})</span></span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Table */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-base font-medium">Список записей — {CAT_LABEL[category]}</div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Поиск по ФИО или табельному"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 w-[280px]"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>ФИО</TableHead>
                <TableHead>Таб.№</TableHead>
                <TableHead>Должность</TableHead>
                <TableHead className="text-right">Отпуск, дн.</TableHead>
                <TableHead className="text-right">Без сохр., дн.</TableHead>
                <TableHead className="text-right">Учебный, дн.</TableHead>
                <TableHead className="text-right">Всего, дн.</TableHead>
                <TableHead className="text-right">Налёт всего, ч</TableHead>
                <TableHead className="text-right" title="21 дн. за каждый год с налётом + доп. дни по шкале налёта">Начислено всего, дн.</TableHead>
                <TableHead className="text-right" title="Остаток = начислено − использовано">Остаток</TableHead>
                <TableHead className="text-right" title="Всего остаток по данным HR">Остаток HR</TableHead>


              </TableRow>


            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow><TableCell colSpan={13} className="text-center text-muted-foreground">Загрузка...</TableCell></TableRow>
              )}
              {!loading && aggregated.length === 0 && (
                <TableRow><TableCell colSpan={13} className="text-center text-muted-foreground">Нет записей</TableCell></TableRow>
              )}


              {aggregated.map((p) => {
                const isOpen = expanded.has(p.key);
                const years = Array.from(p.flightByYear.entries()).sort((a, b) => a[0] - b[0]);
                return (
                  <React.Fragment key={p.key}>
                    <TableRow className="cursor-pointer" onClick={() => {
                      const next = new Set(expanded);
                      if (isOpen) next.delete(p.key); else next.add(p.key);
                      setExpanded(next);
                    }}>
                      <TableCell>
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </TableCell>
                      <TableCell className="font-medium">
                        {p.full_name}
                        {p.isLeader && (
                          <span className="ml-2 inline-block px-1.5 py-0.5 rounded text-[10px] bg-primary/10 text-primary border border-primary/20 align-middle">рук.</span>
                        )}
                      </TableCell>
                      <TableCell>{p.tab_number || '—'}</TableCell>
                      <TableCell>{p.position || '—'}</TableCell>
                      <TableCell className="text-right">{p.totals.vacation || '—'}</TableCell>
                      <TableCell className="text-right">{p.totals.unpaid || '—'}</TableCell>
                      <TableCell className="text-right">{p.totals.study || '—'}</TableCell>
                      <TableCell className="text-right font-semibold">{p.totalAll}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.flightTotal ? p.flightTotal : '—'}</TableCell>

                      <TableCell className="text-right tabular-nums">
                        {(p.mandatoryTotal + p.accrued) > 0
                          ? <span className="font-medium">{p.mandatoryTotal + p.accrued}</span>
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {p.mandatoryTotal > 0 || p.accrued
                          ? <span className="font-medium">{p.remain}</span>
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {(() => {
                          let v: number | undefined;
                          for (const k of Array.from(p._keys)) {
                            const x = hrByKey.get(k);
                            if (x != null) { v = x; break; }
                          }
                          return v != null ? <span className="font-medium text-primary">{v}</span> : '—';
                        })()}
                      </TableCell>


                    </TableRow>

                    {isOpen && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell></TableCell>
                        <TableCell colSpan={13} className="py-3">
                          {years.length > 0 && (
                            <div className="mb-3">
                              <div className="text-xs text-muted-foreground mb-1.5">Налёт по годам · отгулял в {currentYear}: <span className="font-medium text-foreground">{p.takenThisYear} дн.</span></div>
                              <div className="flex flex-wrap gap-2">
                                {years.map(([yr, hrs]) => {
                                  const extra = (p.isLeader ? accruedLeader : accruedRegular)(hrs);
                                  const base = hrs > 0 ? 21 : 0;
                                  return (
                                    <div key={yr} className="px-2.5 py-1 rounded border border-border bg-background text-xs">
                                      <span className="text-muted-foreground">{yr}:</span>{' '}
                                      <span className="font-medium tabular-nums">{Math.round(hrs * 10) / 10} ч</span>{' '}
                                      <span className="text-muted-foreground">→ {base} + {extra} = {base + extra} дн.</span>
                                    </div>
                                  );
                                })}
                                <div className="px-2.5 py-1 rounded bg-primary/10 border border-primary/20 text-xs">
                                  <span className="text-muted-foreground">Итого:</span>{' '}
                                  <span className="font-semibold tabular-nums">{p.flightTotal} ч</span>{' '}
                                  <span className="text-muted-foreground">→ {p.mandatoryTotal} + {p.accrued} = {p.mandatoryTotal + p.accrued} дн. ({p.isLeader ? 'руководящий' : 'обычный'}), использовано {p.totals.vacation || 0}, остаток {p.remain}</span>

                                </div>
                              </div>
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground mb-2">Период отсутствия ({p.entries.length})</div>
                          <div className="space-y-1">
                            {p.entries
                              .slice()
                              .sort((a, b) => (a.start_date || '').localeCompare(b.start_date || ''))
                              .map((e) => (
                                <div key={e.id} className="flex items-center gap-3 text-sm">
                                  <span className="inline-block w-44 text-xs px-2 py-0.5 rounded bg-background border border-border">
                                    {TYPE_LABEL[e.vacation_type as VacType] || e.vacation_type}
                                  </span>
                                  <span className="tabular-nums font-medium">{fmtDate(e.start_date)} — {fmtDate(e.end_date)}</span>
                                  <span className="text-muted-foreground">{e.days ?? '—'} дн.</span>
                                  <span className="ml-auto text-xs text-muted-foreground">{e.year}</span>
                                </div>
                              ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Import dialog */}
      <Dialog open={!!pendingFile} onOpenChange={(o) => !o && setPendingFile(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Параметры импорта</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Файл</Label>
              <div className="text-sm text-muted-foreground mt-1">{pendingFile?.name}</div>
            </div>
            <div>
              <Label>Категория персонала</Label>
              <Select value={pendingCategory} onValueChange={(v: any) => setPendingCategory(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="airbus">Airbus</SelectItem>
                  <SelectItem value="boeing">Boeing</SelectItem>
                  <SelectItem value="cabin">Бортпроводники</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Тип отпуска</Label>
              <Select value={pendingType} onValueChange={(v: any) => setPendingType(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vacation">Отпуск</SelectItem>
                  <SelectItem value="unpaid">Отпуск без сохранения ЗП</SelectItem>
                  <SelectItem value="study">Учебный отпуск</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Год</Label>
              <Input type="number" value={pendingYear} onChange={(e) => setPendingYear(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingFile(null)}>Отмена</Button>
            <Button onClick={importFile} disabled={importing}>{importing ? 'Импорт...' : 'Импортировать'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Files dialog */}
      <Dialog open={filesOpen} onOpenChange={setFilesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Загруженные файлы — {CAT_LABEL[category]}</DialogTitle></DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Файл</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Год</TableHead>
                  <TableHead>Записей</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {uploads.filter((u) => u.category === category).map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="text-sm">{u.file_name}</TableCell>
                    <TableCell>{TYPE_LABEL[u.vacation_type as VacType] || u.vacation_type}</TableCell>
                    <TableCell>{u.year}</TableCell>
                    <TableCell>{u.records_count}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => deleteUpload(u.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {uploads.filter((u) => u.category === category).length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Нет файлов</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* HR files dialog */}
      <Dialog open={hrFilesOpen} onOpenChange={setHrFilesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Загруженные HR-файлы</DialogTitle></DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Файл</TableHead>
                  <TableHead>Дата загрузки</TableHead>
                  <TableHead>Записей</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hrUploads.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="text-sm">{u.file_name}</TableCell>
                    <TableCell className="text-sm">{new Date(u.uploaded_at).toLocaleString('ru-RU')}</TableCell>
                    <TableCell>{u.records_count}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => deleteHrUpload(u.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {hrUploads.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Нет файлов</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
