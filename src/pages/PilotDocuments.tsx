import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { Upload, Search, Plane, AlertTriangle, AlertCircle, Users, Pencil, FileText, Calendar, ClipboardCheck, GraduationCap, Download, UserPlus } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import DocumentsPlanTab from '@/components/documents/DocumentsPlanTab';
import { FFSPlanTab } from '@/components/documents/FFSPlanTab';
import NazemkaTab from '@/components/qualification/NazemkaTab';
import Assessment from './Assessment';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';

interface PilotDocumentsProps {
  mode?: 'pilots' | 'cabin';
  showAssessment?: boolean;
}

type Category = 'airbus' | 'boeing' | 'cabin';

const TABLES: Record<Category, string> = {
  airbus: 'pilot_documents_airbus',
  boeing: 'pilot_documents_boeing',
  cabin: 'cabin_documents',
};

const LABELS: Record<Category, string> = {
  airbus: 'Airbus',
  boeing: 'Boeing',
  cabin: 'Бортпроводники',
};

type DocCol = { keys: string[]; prefix: string; label: string; hasNumber: boolean };

// Airbus + Cabin column set (current default)
const DOC_COLS_AIRBUS: DocCol[] = [
  { keys: ['свидетельство', 'id карты'], prefix: 'certificate', label: 'Свидетельство / ID карта', hasNumber: true },
  { keys: ['валидация'], prefix: 'validation', label: 'Валидация', hasNumber: false },
  { keys: ['sim check (6 мес) 320', 'sim check 320'], prefix: 'sim_check_320', label: 'SIM Check 320 (6 мес)', hasNumber: true },
  { keys: ['sim check (6 мес) 330', 'sim check 330'], prefix: 'sim_check_330', label: 'SIM Check 330 (6 мес)', hasNumber: true },
  { keys: ['sim check sfi'], prefix: 'sim_check_sfi', label: 'SIM Check SFI (2 года)', hasNumber: true },
  { keys: ['line check 320'], prefix: 'line_check_320', label: 'Line Check 320 (1 год)', hasNumber: true },
  { keys: ['line check 330'], prefix: 'line_check_330', label: 'Line Check 330 (1 год)', hasNumber: true },
  { keys: ['line check tri 330'], prefix: 'line_check_tri_330', label: 'Line Check TRI 330 (1 год)', hasNumber: true },
  { keys: ['line check tre'], prefix: 'line_check_tre', label: 'Line Check TRE (2 года)', hasNumber: true },
  { keys: ['line check tri 320'], prefix: 'line_check_tri_320', label: 'Line Check TRI 320 (1 год)', hasNumber: true },
  { keys: ['line check spv(rhs) 320', 'spv(rhs)320', 'spv 320'], prefix: 'line_check_spv_320', label: 'Line Check SPV(RHS) 320', hasNumber: true },
  { keys: ['line check spv(rhs) 330', 'spv(rhs)330', 'spv 330'], prefix: 'line_check_spv_330', label: 'Line Check SPV(RHS) 330', hasNumber: true },
  { keys: ['влэк узб'], prefix: 'vlek_uzb', label: 'ВЛЭК узб', hasNumber: true },
  { keys: ['влэк рос'], prefix: 'vlek_ros', label: 'ВЛЭК рос', hasNumber: true },
  { keys: ['асп суша 330', 'асп суша\n330'], prefix: 'asp_land_330', label: 'АСП Суша 330 (1 год)', hasNumber: true },
  { keys: ['асп суша', 'асп суша 320'], prefix: 'asp_land_320', label: 'АСП Суша 320 (1 год)', hasNumber: true },
  { keys: ['асп вода'], prefix: 'asp_water', label: 'АСП Вода (2 года)', hasNumber: true },
  { keys: ['пог'], prefix: 'pog', label: 'ПОГ (2 года)', hasNumber: true },
  { keys: ['аб'], prefix: 'ab', label: 'АБ (2 года)', hasNumber: true },
  { keys: ['кпк инстр'], prefix: 'kpk_instr', label: 'КПК инстр. (5 лет)', hasNumber: true },
  { keys: ['кпк лс (1 год) 330'], prefix: 'kpk_ls_330', label: 'КПК ЛС 330 (1 год)', hasNumber: true },
  { keys: ['кпк лс узб (3 года) 330', 'кпк лс узб 330'], prefix: 'kpk_ls_uzb_330', label: 'КПК ЛС УЗБ 330 (3 года)', hasNumber: true },
  { keys: ['кпк лс (1 год) 320'], prefix: 'kpk_ls_320', label: 'КПК ЛС 320 (1 год)', hasNumber: true },
  { keys: ['кпк лс узб (3 года) 320', 'кпк лс узб 320'], prefix: 'kpk_ls_uzb_320', label: 'КПК ЛС УЗБ 320 (3 года)', hasNumber: true },
  { keys: ['crm'], prefix: 'crm', label: 'CRM (3 года)', hasNumber: true },
  { keys: ['субп'], prefix: 'subp', label: 'СУБП (1 год)', hasNumber: true },
  { keys: ['pre-flight', 'preflight'], prefix: 'preflight', label: 'Pre-flight (1 год)', hasNumber: true },
  { keys: ['виза', 'visa '], prefix: 'visa', label: 'Виза', hasNumber: true },
  { keys: ['к-ета', 'кета'], prefix: 'keta', label: 'к-ета (3 года)', hasNumber: true },
  { keys: ['visa uk'], prefix: 'visa_uk', label: 'Visa UK', hasNumber: true },
];

// Boeing column set — order matches the source Excel
const DOC_COLS_BOEING: DocCol[] = [
  { keys: ['свидетельство'], prefix: 'certificate', label: 'Свидетельство', hasNumber: true },
  { keys: ['валидация'], prefix: 'validation', label: 'Валидация', hasNumber: false },
  { keys: ['id №', 'id no', 'id номер', 'id #'], prefix: 'id_card', label: 'ID №', hasNumber: true },
  { keys: ['sim check (6 мес)', 'sim check 6 мес'], prefix: 'sim_check', label: 'SIM Check (6 мес)', hasNumber: true },
  { keys: ['sim check sfi'], prefix: 'sim_check_sfi', label: 'SIM Check SFI (2 года)', hasNumber: true },
  { keys: ['line check (1 год) б-767', 'line check б-767', 'line check 767'], prefix: 'line_check_767', label: 'Line Check Б-767 (1 год)', hasNumber: true },
  { keys: ['line check (1 год) б-757', 'line check б-757', 'line check 757'], prefix: 'line_check_757', label: 'Line Check Б-757 (1 год)', hasNumber: true },
  { keys: ['line check inst б-767', 'line check inst 767'], prefix: 'line_check_inst_767', label: 'Line Check INST Б-767 (1 год)', hasNumber: true },
  { keys: ['line check inst б-757', 'line check inst 757'], prefix: 'line_check_inst_757', label: 'Line Check INST Б-757 (1 год)', hasNumber: true },
  { keys: ['line check tre', 'line check    tre'], prefix: 'line_check_tre', label: 'Line Check TRE (2 года)', hasNumber: true },
  { keys: ['line check spv(rhs)', 'spv(rhs)', 'spv (rhs)'], prefix: 'line_check_spv', label: 'Line Check SPV(RHS) (1 год)', hasNumber: true },
  { keys: ['асп суша'], prefix: 'asp_land', label: 'АСП Суша (1 год)', hasNumber: true },
  { keys: ['асп вода'], prefix: 'asp_water', label: 'АСП Вода (2 года)', hasNumber: true },
  { keys: ['пог'], prefix: 'pog', label: 'ПОГ (2 года)', hasNumber: true },
  { keys: ['аб'], prefix: 'ab', label: 'АБ (2 года)', hasNumber: true },
  { keys: ['влэк рос'], prefix: 'vlek_ros', label: 'ВЛЭК рос', hasNumber: true },
  { keys: ['влэк узб'], prefix: 'vlek_uzb', label: 'ВЛЭК узб', hasNumber: true },
  { keys: ['кпк инстр'], prefix: 'kpk_instr', label: 'КПК инстр. (5 лет)', hasNumber: true },
  { keys: ['кпк лс узб (3 года)', 'кпк лс узб'], prefix: 'kpk_ls_uzb', label: 'КПК ЛС УЗБ (3 года)', hasNumber: true },
  { keys: ['кпк лс (1 год)', 'кпк лс'], prefix: 'kpk_ls', label: 'КПК ЛС (1 год)', hasNumber: true },
  { keys: ['crm'], prefix: 'crm', label: 'CRM (3 года)', hasNumber: true },
  { keys: ['visa китай'], prefix: 'visa_china', label: 'Visa Китай', hasNumber: true },
  { keys: ['visa корея'], prefix: 'visa_korea', label: 'Visa Корея', hasNumber: true },
  { keys: ['visa америка', 'visa usa'], prefix: 'visa_usa', label: 'Visa Америка', hasNumber: true },
  { keys: ['visa индия'], prefix: 'visa_india', label: 'Visa Индия', hasNumber: true },
  { keys: ['visa'], prefix: 'visa', label: 'Visa', hasNumber: true },
];

// Cabin crew column set
const DOC_COLS_CABIN: DocCol[] = [
  { keys: ['свидетельство'], prefix: 'certificate', label: 'Свидетельство', hasNumber: true },
  { keys: ['кпп (кпк) инстр', 'кпк инстр', 'кпп инстр'], prefix: 'kpk_instr', label: 'КПП (КПК) Инструктор (5 лет)', hasNumber: true },
  { keys: ['кпп (кпк) бригадир', 'кпк бригадир', 'бригадир'], prefix: 'kpk_brigadir', label: 'КПП (КПК) бригадир (5 лет)', hasNumber: true },
  { keys: ['гос.язык', 'гос. язык', 'гос язык'], prefix: 'gos_lang', label: 'Гос.язык (3 года)', hasNumber: true },
  { keys: ['англ.язык', 'англ язык', 'англ.', 'англ'], prefix: 'english', label: 'Англ.язык (3 года)', hasNumber: true },
  { keys: ['асп суша'], prefix: 'asp_land_320', label: 'АСП Суша (1 год)', hasNumber: true },
  { keys: ['асп вода'], prefix: 'asp_water', label: 'АСП Вода (1 год)', hasNumber: true },
  { keys: ['пог'], prefix: 'pog', label: 'ПОГ (2 года)', hasNumber: true },
  { keys: ['аб'], prefix: 'ab', label: 'АБ (2 года)', hasNumber: true },
];

const DOC_COLS_FOR: Record<Category, DocCol[]> = {
  airbus: DOC_COLS_AIRBUS,
  boeing: DOC_COLS_BOEING,
  cabin: DOC_COLS_CABIN,
};

interface DocRow {
  id: string;
  tab_number: string | null;
  position: string | null;
  full_name: string;
  english_level: string | null;
  hire_date: string | null;
  [key: string]: any;
}

const isValidYMD = (y: number, m: number, d: number): boolean => {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

const normalizeYMD = (y: number, m: number, d: number): string | null => {
  // If invalid (e.g. 29.02 in non-leap year), snap to last valid day of that month
  if (m < 1 || m > 12 || d < 1) return null;
  if (isValidYMD(y, m, d)) {
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  // Snap day down to last day of month
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d > lastDay && isValidYMD(y, m, lastDay)) {
    return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  }
  return null;
};

const parseExcelDate = (v: any): string | null => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v);
    if (!d) return null;
    return normalizeYMD(d.y, d.m, d.d);
  }
  const s = String(v).trim();
  if (!s) return null;
  const m1 = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (m1) {
    let [, d, mo, y] = m1;
    if (y.length === 2) y = '20' + y;
    return normalizeYMD(parseInt(y), parseInt(mo), parseInt(d));
  }
  const m2 = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m2) return normalizeYMD(parseInt(m2[1]), parseInt(m2[2]), parseInt(m2[3]));
  return null;
};

type DocStatus = 'red' | 'yellow' | 'green' | 'none';
const getDocStatus = (expiry: string | null | undefined): DocStatus => {
  if (!expiry) return 'none';
  const exp = new Date(expiry);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstOfExpMonth = new Date(exp.getFullYear(), exp.getMonth(), 1);
  if (today >= firstOfExpMonth) return 'red';
  const expDay = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate());
  const daysLeft = Math.floor((expDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 30) return 'yellow';
  return 'green';
};

const formatDate = (s: string | null | undefined): string => {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
};

const PilotDocuments: React.FC<PilotDocumentsProps> = ({ mode = 'pilots', showAssessment = false }) => {
  const isCabinMode = mode === 'cabin';
  const [filter, setFilter] = useState<'all' | Category>(isCabinMode ? 'cabin' : 'all');
  const [search, setSearch] = useState('');
  const [positionFilter, setPositionFilter] = useState<string>('all');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadType, setUploadType] = useState<'airbus' | 'boeing'>('airbus');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addCat, setAddCat] = useState<Category>(isCabinMode ? 'cabin' : 'airbus');
  const [addValues, setAddValues] = useState({ full_name: '', tab_number: '', position: '' });
  const [adding, setAdding] = useState(false);
  const [data, setData] = useState<Record<Category, DocRow[]>>({ airbus: [], boeing: [], cabin: [] });
  const [loading, setLoading] = useState(true);
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [uploading, setUploading] = useState<Category | null>(null);
  const [editRow, setEditRow] = useState<{ cat: Category; row: DocRow } | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [statusModal, setStatusModal] = useState<'yellow' | 'red' | null>(null);
  const fileInputs = {
    airbus: useRef<HTMLInputElement>(null),
    boeing: useRef<HTMLInputElement>(null),
    cabin: useRef<HTMLInputElement>(null),
  };

  const openEdit = (cat: Category, row: DocRow) => {
    setEditRow({ cat, row });
    const v: Record<string, any> = {
      tab_number: row.tab_number || '',
      position: row.position || '',
      full_name: row.full_name || '',
      english_level: row.english_level || '',
      hire_date: row.hire_date || '',
    };
    for (const dc of DOC_COLS_FOR[cat]) {
      if (dc.prefix === 'certificate') {
        v.certificate_id = row.certificate_id || '';
        v.certificate_expiry_date = row.certificate_expiry_date || '';
      } else {
        v[`${dc.prefix}_issue_date`] = row[`${dc.prefix}_issue_date`] || '';
        v[`${dc.prefix}_expiry_date`] = row[`${dc.prefix}_expiry_date`] || '';
        if (dc.hasNumber) v[`${dc.prefix}_number`] = row[`${dc.prefix}_number`] || '';
      }
    }
    setEditValues(v);
  };

  const saveEdit = async () => {
    if (!editRow) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      for (const [k, val] of Object.entries(editValues)) {
        payload[k] = val === '' ? null : val;
      }
      const { error } = await supabase
        .from(TABLES[editRow.cat] as any)
        .update(payload)
        .eq('id', editRow.row.id);
      if (error) throw error;
      toast({ title: 'Сохранено' });
      setEditRow(null);
      await loadAll();
    } catch (e: any) {
      toast({ title: 'Ошибка сохранения', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddPerson = async () => {
    const fn = addValues.full_name.trim();
    if (!fn) {
      toast({ title: 'Укажите ФИО', variant: 'destructive' });
      return;
    }
    setAdding(true);
    try {
      const payload: Record<string, any> = {
        full_name: fn,
        tab_number: addValues.tab_number.trim() || null,
        position: addValues.position.trim() || null,
      };
      const { error } = await supabase.from(TABLES[addCat] as any).insert(payload);
      if (error) throw error;
      toast({ title: 'Сотрудник добавлен' });
      setAddDialogOpen(false);
      setAddValues({ full_name: '', tab_number: '', position: '' });
      await loadAll();
    } catch (e: any) {
      toast({ title: 'Ошибка добавления', description: e.message, variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  };

  const exportExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      for (const cat of visibleCats) {
        const DOC_COLS = DOC_COLS_FOR[cat];
        const rows = data[cat].filter(r => {
          if (search) {
            const s = search.toLowerCase();
            if (!(r.full_name.toLowerCase().includes(s) || (r.tab_number || '').toLowerCase().includes(s))) return false;
          }
          if (positionFilter !== 'all') {
            const p = (r.position || '').toString().replace(/\s+/g, ' ').trim();
            if (p !== positionFilter) return false;
          }
          return true;
        });
        const header: string[] = ['Таб.№', 'Должность', 'ФИО', 'Англ.яз.'];
        for (const dc of DOC_COLS) {
          if (dc.hasNumber) header.push(`${dc.label} №`);
          header.push(`${dc.label} выдан`);
          header.push(`${dc.label} действ. до`);
        }
        const body = rows.map(r => {
          const row: any[] = [r.tab_number || '', r.position || '', r.full_name || '', r.english_level || ''];
          for (const dc of DOC_COLS) {
            if (dc.prefix === 'certificate') {
              if (dc.hasNumber) row.push(r.certificate_id || '');
              row.push('');
              row.push(formatDate(r.certificate_expiry_date));
            } else {
              if (dc.hasNumber) row.push(r[`${dc.prefix}_number`] || '');
              row.push(formatDate(r[`${dc.prefix}_issue_date`]));
              row.push(formatDate(r[`${dc.prefix}_expiry_date`]));
            }
          }
          return row;
        });
        const ws = XLSX.utils.aoa_to_sheet([header, ...body]);
        XLSX.utils.book_append_sheet(wb, ws, LABELS[cat].slice(0, 31));
      }
      const fname = `documents_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, fname);
    } catch (e: any) {
      toast({ title: 'Ошибка экспорта', description: e.message, variant: 'destructive' });
    }
  };




  const loadAll = async () => {
    setLoading(true);
    try {
      const [a, b, c] = await Promise.all([
        supabase.from('pilot_documents_airbus' as any).select('*').order('sort_order'),
        supabase.from('pilot_documents_boeing' as any).select('*').order('sort_order'),
        supabase.from('cabin_documents' as any).select('*').order('sort_order'),
      ]);
      setData({
        airbus: (a.data as any) || [],
        boeing: (b.data as any) || [],
        cabin: (c.data as any) || [],
      });
    } catch (e: any) {
      toast({ title: 'Ошибка загрузки', description: e.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const findColIdx = (headers: string[], keys: string[]): number => {
    const norm = headers.map(h => (h || '').toLowerCase().replace(/\s+/g, ' ').trim());
    for (const k of keys) {
      const kl = k.toLowerCase().replace(/\s+/g, ' ').trim();
      const idx = norm.findIndex(h => h.includes(kl));
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const handleFile = async (category: Category, file: File) => {
    setUploading(category);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });

      const headerHints = [/ф\s*[.\s]*\s*и\s*[.\s]*\s*о/i, /фамилия/i, /должность/i, /таб[\.\s№n]/i];
      let rows: any[][] = [];
      let headerIdx = -1;
      let usedSheet = '';
      const previews: string[] = [];

      for (const sheetName of wb.SheetNames) {
        const ws = wb.Sheets[sheetName];
        const sheetRows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const scanLimit = Math.min(40, sheetRows.length);
        let foundIdx = -1;
        for (let i = 0; i < scanLimit; i++) {
          const cells = (sheetRows[i] || []).map(c => String(c ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
          if (cells.length < 3) continue;
          const matches = headerHints.filter(re => cells.some(c => re.test(c))).length;
          if (matches >= 2) { foundIdx = i; break; }
        }
        if (foundIdx < 0) {
          for (let i = 0; i < scanLimit; i++) {
            const cells = (sheetRows[i] || []).map(c => String(c ?? ''));
            if (cells.some(c => /ф\s*[.\s]*\s*и\s*[.\s]*\s*о/i.test(c) || /фамилия/i.test(c))) {
              foundIdx = i; break;
            }
          }
        }
        if (foundIdx >= 0) {
          rows = sheetRows;
          headerIdx = foundIdx;
          usedSheet = sheetName;
          break;
        }
        const p = (sheetRows[0] || []).slice(0, 4).map(c => String(c ?? '').slice(0, 16)).join(' | ');
        previews.push(`«${sheetName}»: ${p}`);
      }

      if (headerIdx < 0) {
        toast({ title: 'Ошибка', description: `Не найден заголовок с ФИО/Должность. Проверены листы: ${previews.join(' ; ')}`, variant: 'destructive' });
        return;
      }
      console.log('[PilotDocuments] header found on sheet:', usedSheet, 'row:', headerIdx);
      const h1 = rows[headerIdx] || [];
      const h2 = rows[headerIdx + 1] || [];
      const headers: string[] = [];
      const maxLen = Math.max(h1.length, h2.length);
      for (let i = 0; i < maxLen; i++) {
        const a = String(h1[i] || '').replace(/\s+/g, ' ').trim();
        const b = String(h2[i] || '').replace(/\s+/g, ' ').trim();
        headers.push(a || b);
      }

      const tabIdx = findColIdx(headers, ['таб.', 'таб №', 'таб№']);
      const posIdx = findColIdx(headers, ['должность']);
      const fioIdx = findColIdx(headers, ['фио', 'ф.и.о', 'ф. и. о', 'фамилия']);
      const engIdx = findColIdx(headers, ['англ']);
      const hireIdx = findColIdx(headers, ['дата устройства', 'дата приема']);
      const phoneIdx = findColIdx(headers, ['телефон', 'phone']);

      if (fioIdx < 0) {
        toast({ title: 'Ошибка', description: 'Не найдена колонка ФИО', variant: 'destructive' });
        return;
      }

      const DOC_COLS = DOC_COLS_FOR[category];
      const docColMap = DOC_COLS.map(dc => ({ ...dc, idx: findColIdx(headers, dc.keys) }));

      // Detect data start: if h2 row already contains a person name in fioIdx, it's data, not sub-header
      const looksLikeName = (v: any) => {
        const s = String(v || '').trim();
        return s.length > 2 && /[а-яa-z]/i.test(s) && !/^(фио|фамилия|имя)$/i.test(s);
      };
      const dataStart = looksLikeName(h2[fioIdx]) ? headerIdx + 1 : headerIdx + 2;

      const records: any[] = [];
      let i = dataStart;
      let order = 0;
      while (i < rows.length) {
        const r1 = rows[i] || [];
        const r2 = rows[i + 1] || [];
        const fio = String(r1[fioIdx] || '').trim();
        if (!fio) { i++; continue; }
        const rec: any = {
          sort_order: order++,
          full_name: fio,
          tab_number: tabIdx >= 0 ? String(r1[tabIdx] || '').trim() || null : null,
          position: posIdx >= 0 ? String(r1[posIdx] || '').trim() || null : null,
          english_level: engIdx >= 0 ? String(r1[engIdx] || '').trim() || null : null,
          hire_date: hireIdx >= 0 ? parseExcelDate(r1[hireIdx]) : null,
        };
        if (category === 'cabin' && phoneIdx >= 0) {
          rec.phone = String(r1[phoneIdx] || '').trim() || null;
        }
        for (const dc of docColMap) {
          if (dc.idx < 0) continue;
          const v1 = r1[dc.idx];
          const v2 = r2[dc.idx];
          if (dc.prefix === 'certificate') {
            // r1 = certificate ID (text), r2 = expiry date
            const id = String(v1 ?? '').trim();
            if (id) rec.certificate_id = id;
            rec.certificate_expiry_date = parseExcelDate(v2);
          } else {
            // r1 = issue date, r2 = expiry date
            rec[`${dc.prefix}_issue_date`] = parseExcelDate(v1);
            rec[`${dc.prefix}_expiry_date`] = parseExcelDate(v2);
          }
        }
        records.push(rec);
        i += 2;
      }

      if (records.length === 0) {
        toast({ title: 'Внимание', description: 'Не найдено ни одной записи', variant: 'destructive' });
        return;
      }

      const tableName = TABLES[category];
      await supabase.from(tableName as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
      const BATCH = 50;
      for (let b = 0; b < records.length; b += BATCH) {
        const chunk = records.slice(b, b + BATCH);
        const { error } = await supabase.from(tableName as any).insert(chunk);
        if (error) throw error;
      }

      await supabase.from('documents_uploads' as any).insert({
        category,
        file_name: file.name,
        records_count: records.length,
      });

      toast({ title: 'Загружено', description: `Добавлено записей: ${records.length}` });
      await loadAll();
    } catch (e: any) {
      toast({ title: 'Ошибка импорта', description: e.message, variant: 'destructive' });
    } finally {
      setUploading(null);
    }
  };

  const allowedCats: Category[] = isCabinMode ? ['cabin'] : ['airbus', 'boeing'];
  const filterOptions: Array<'all' | Category> = isCabinMode
    ? ['cabin']
    : ['all', 'airbus', 'boeing'];

  const visibleCats: Category[] = filter === 'all' ? allowedCats : [filter];

  const availablePositions = useMemo(() => {
    const set = new Set<string>();
    for (const cat of visibleCats) {
      for (const r of data[cat]) {
        const p = (r.position || '').toString().replace(/\s+/g, ' ').trim();
        if (p) set.add(p);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'));
  }, [data, visibleCats]);

  const personnelStats = useMemo(() => {
    const stats: { cat: Category; total: number; byPosition: Array<[string, number]> }[] = [];
    for (const cat of visibleCats) {
      const rows = data[cat];
      const byPosition: Record<string, number> = {};
      rows.forEach(r => {
        const raw = (r.position || '').toString().replace(/\s+/g, ' ').trim();
        const p = raw || 'Не указано';
        byPosition[p] = (byPosition[p] || 0) + 1;
      });
      const sorted = Object.entries(byPosition).sort((a, b) => b[1] - a[1]);
      stats.push({ cat, total: rows.length, byPosition: sorted });
    }
    return stats;
  }, [data, filter, isCabinMode]);

  const statusItems = useMemo(() => {
    const yellow: Array<{ cat: Category; row: DocRow; label: string; expiry: string }> = [];
    const red: Array<{ cat: Category; row: DocRow; label: string; expiry: string }> = [];
    for (const cat of visibleCats) {
      for (const row of data[cat]) {
        for (const dc of DOC_COLS_FOR[cat]) {
          const exp = row[`${dc.prefix}_expiry_date`];
          const st = getDocStatus(exp);
          if (st === 'yellow') yellow.push({ cat, row, label: dc.label, expiry: exp });
          if (st === 'red') red.push({ cat, row, label: dc.label, expiry: exp });
        }
      }
    }
    const sortFn = (a: any, b: any) => new Date(a.expiry).getTime() - new Date(b.expiry).getTime();
    yellow.sort(sortFn);
    red.sort(sortFn);
    return { yellow, red };
  }, [data, filter, isCabinMode]);

  const statusStats = { yellow: statusItems.yellow.length, red: statusItems.red.length };

  // Upload buttons: only the one matching active filter (airbus/boeing) in pilots mode; cabin in cabin mode
  const uploadCats: Category[] = isCabinMode
    ? ['cabin']
    : (filter === 'airbus' || filter === 'boeing' ? [filter] : []);

  return (
    <div className="px-6 py-4 max-w-[1600px] mx-auto">
      <Tabs defaultValue="docs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="docs" className="gap-1.5">
            <FileText className="w-4 h-4" /> Документы
          </TabsTrigger>
          {!isCabinMode && (
            <TabsTrigger value="ffs-plan" className="gap-1.5">
              <Calendar className="w-4 h-4" /> FFS
            </TabsTrigger>
          )}
          {!isCabinMode && (
            <TabsTrigger value="nazemka" className="gap-1.5">
              <GraduationCap className="w-4 h-4" /> Наземка
            </TabsTrigger>
          )}
          {isCabinMode && showAssessment && (
            <TabsTrigger value="assessment" className="gap-1.5">
              <ClipboardCheck className="w-4 h-4" /> Оценивание
            </TabsTrigger>
          )}
        </TabsList>


        {!isCabinMode && (
          <TabsContent value="ffs-plan" className="mt-0">
            <div className="-mx-6">
              <FFSPlanTab />
            </div>
          </TabsContent>
        )}

        {!isCabinMode && (
          <TabsContent value="nazemka" className="mt-0">
            <div className="-mx-6">
              <NazemkaTab />
            </div>
          </TabsContent>
        )}

        {isCabinMode && showAssessment && (
          <TabsContent value="assessment" className="mt-0">
            <div className="-mx-6">
              <Assessment />
            </div>
          </TabsContent>
        )}



        <TabsContent value="docs" className="mt-0 space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          {!isCabinMode && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Тип ВС:</span>
              {filterOptions.map(f => (
                <Button
                  key={f}
                  size="sm"
                  variant={filter === f ? 'default' : 'outline'}
                  onClick={() => setFilter(f)}
                >
                  {f === 'all' ? 'Все' : LABELS[f as Category]}
                </Button>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPlanDialogOpen(true)}
                className="gap-1.5"
              >
                <Calendar className="w-4 h-4" /> Планы
              </Button>
            </div>
          )}
          {isCabinMode && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPlanDialogOpen(true)}
              className="gap-1.5"
            >
              <Calendar className="w-4 h-4" /> Планы
            </Button>
          )}
          <div className="flex-1 min-w-[200px] max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по имени, фамилии или таб.№"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={positionFilter}
              onChange={e => setPositionFilter(e.target.value)}
              className="h-9 text-sm rounded-full border border-input bg-background px-3"
            >
              <option value="all">Должность: все</option>
              {availablePositions.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            {positionFilter !== 'all' && (
              <Button size="sm" variant="ghost" onClick={() => setPositionFilter('all')}>
                Сбросить
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Button size="sm" variant="outline" onClick={exportExcel}>
              <Download className="w-4 h-4 mr-1.5" /> Скачать Excel
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAddCat(isCabinMode ? 'cabin' : 'airbus');
                setAddValues({ full_name: '', tab_number: '', position: '' });
                setAddDialogOpen(true);
              }}
            >
              <UserPlus className="w-4 h-4 mr-1.5" /> Добавить человека
            </Button>
            {isCabinMode ? (
              <>
                <input
                  ref={fileInputs.cabin}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) handleFile('cabin', f);
                    e.target.value = '';
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={uploading === 'cabin'}
                  onClick={() => fileInputs.cabin.current?.click()}
                >
                  <Upload className="w-4 h-4 mr-1.5" />
                  {uploading === 'cabin' ? 'Загрузка...' : 'Загрузить'}
                </Button>
              </>
            ) : (
              <>
                <input
                  ref={fileInputs.airbus}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) { setUploadDialogOpen(false); handleFile('airbus', f); }
                    e.target.value = '';
                  }}
                />
                <input
                  ref={fileInputs.boeing}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) { setUploadDialogOpen(false); handleFile('boeing', f); }
                    e.target.value = '';
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={uploading !== null}
                  onClick={() => setUploadDialogOpen(true)}
                >
                  <Upload className="w-4 h-4 mr-1.5" />
                  {uploading ? 'Загрузка...' : 'Загрузить'}
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Состав персонала</h3>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {personnelStats.map(s => (
              <div key={s.cat} className="rounded-lg border p-3 bg-muted/30">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <Plane className="w-3.5 h-3.5" />
                  {LABELS[s.cat]}
                </div>
                <div className="text-2xl font-bold mb-2">{s.total}</div>
                <div className="space-y-0.5">
                  {s.byPosition.slice(0, 6).map(([p, n]) => (
                    <div key={p} className="flex justify-between text-xs">
                      <span className="text-muted-foreground truncate mr-1">{p}</span>
                      <span className="font-medium">{n}</span>
                    </div>
                  ))}
                  {s.byPosition.length > 6 && (
                    <div className="flex justify-between text-xs pt-1 border-t mt-1">
                      <span className="text-muted-foreground">Прочие ({s.byPosition.length - 6})</span>
                      <span className="font-medium">
                        {s.byPosition.slice(6).reduce((a, [, n]) => a + n, 0)}
                      </span>
                    </div>
                  )}
                  {s.byPosition.length === 0 && (
                    <div className="text-xs text-muted-foreground italic">нет данных</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-warning" />
            <h3 className="font-semibold">Статусы документов</h3>
            <span className="text-xs text-muted-foreground ml-auto">
              {filter === 'all' ? 'все типы ВС' : LABELS[filter as Category]}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => statusStats.yellow > 0 && setStatusModal('yellow')}
              style={{ borderRadius: '0.75rem' }}
              className="text-left border-2 border-yellow-400 bg-yellow-50 dark:bg-yellow-100 p-4 hover:bg-yellow-100 dark:hover:bg-yellow-200 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={statusStats.yellow === 0}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <span className="text-sm font-medium text-yellow-900 dark:text-yellow-900">Истекают (≤ 1 мес.)</span>
              </div>
              <div className="text-3xl font-bold text-yellow-700 dark:text-yellow-800">
                {statusStats.yellow}
              </div>
              <div className="text-xs text-yellow-800/70 dark:text-yellow-900/70 mt-1">нажмите, чтобы увидеть список</div>
            </button>
            <button
              type="button"
              onClick={() => statusStats.red > 0 && setStatusModal('red')}
              style={{ borderRadius: '0.75rem' }}
              className="text-left border-2 border-red-500 bg-red-50 dark:bg-red-100 p-4 hover:bg-red-100 dark:hover:bg-red-200 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={statusStats.red === 0}
            >
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="w-4 h-4 text-red-500" />
                <span className="text-sm font-medium text-red-900 dark:text-red-900">Критичные</span>
              </div>
              <div className="text-3xl font-bold text-red-700 dark:text-red-800">
                {statusStats.red}
              </div>
              <div className="text-xs text-red-800/70 dark:text-red-900/70 mt-1">с 1-го числа месяца окончания · нажмите для списка</div>
            </button>
          </div>
        </Card>
      </div>

      {loading && <Card className="p-8 text-center text-muted-foreground">Загрузка...</Card>}

      {!loading && visibleCats.map(cat => {
        const rows = data[cat].filter(r => {
          if (search) {
            const s = search.toLowerCase();
            if (!(r.full_name.toLowerCase().includes(s) || (r.tab_number || '').toLowerCase().includes(s))) return false;
          }
          if (positionFilter !== 'all') {
            const p = (r.position || '').toString().replace(/\s+/g, ' ').trim();
            if (p !== positionFilter) return false;
          }
          return true;
        });
        const DOC_COLS = DOC_COLS_FOR[cat];
        return (
          <Card key={cat} className="overflow-hidden">
            <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plane className="w-4 h-4" />
                <h3 className="font-semibold">{LABELS[cat]}</h3>
                <Badge variant="secondary">{rows.length} чел.</Badge>
              </div>
            </div>
            {rows.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                Данных нет. Загрузите Excel-файл кнопкой выше.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[600px]">
                <Table>
                  <TableHeader className="sticky top-0 bg-background z-10">
                    <TableRow>
                      <TableHead className="sticky left-0 bg-background z-20 w-[52px]"></TableHead>
                      <TableHead className="sticky left-[52px] bg-background z-20 min-w-[60px]">Таб.№</TableHead>
                      <TableHead className="sticky left-[112px] bg-background z-20 min-w-[100px]">Должность</TableHead>
                      <TableHead className="sticky left-[212px] bg-background z-20 min-w-[200px]">ФИО</TableHead>
                      {DOC_COLS.map(dc => (
                        <TableHead key={dc.prefix} className="min-w-[110px] text-xs whitespace-normal">
                          {dc.label}
                        </TableHead>
                      ))}
                      <TableHead className="min-w-[80px]">Англ.яз.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(row => (
                      <React.Fragment key={row.id}>
                        <TableRow className="border-t-2">
                          <TableCell rowSpan={2} className="sticky left-0 bg-background align-top p-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              title="Внести изменения"
                              onClick={() => openEdit(cat, row)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </TableCell>
                          <TableCell rowSpan={2} className="sticky left-[52px] bg-background font-medium align-top">
                            {row.tab_number || '—'}
                          </TableCell>
                          <TableCell rowSpan={2} className="sticky left-[112px] bg-background text-xs align-top">
                            {row.position || '—'}
                          </TableCell>
                          <TableCell rowSpan={2} className="sticky left-[212px] bg-background font-medium align-top">
                            {row.full_name}
                          </TableCell>
                          {DOC_COLS.map(dc => {
                            const exp = row[`${dc.prefix}_expiry_date`];
                            const st = getDocStatus(exp);
                            return (
                              <TableCell
                                key={dc.prefix}
                                className={cn(
                                  'text-xs',
                                  st === 'red' && 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-semibold',
                                  st === 'yellow' && 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-200',
                                )}
                              >
                                {formatDate(exp)}
                              </TableCell>
                            );
                          })}
                          <TableCell rowSpan={2} className="text-xs align-top">{row.english_level || '—'}</TableCell>
                        </TableRow>
                        <TableRow>
                          {DOC_COLS.map(dc => {
                            const val = dc.prefix === 'certificate'
                              ? (row.certificate_id || '')
                              : formatDate(row[`${dc.prefix}_issue_date`]);
                            return (
                              <TableCell key={dc.prefix} className="text-xs text-muted-foreground">
                                {val}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      </React.Fragment>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        );
      })}

      <Dialog open={!!editRow} onOpenChange={(o) => { if (!o) setEditRow(null); }}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Внести изменения{editRow ? ` — ${editRow.row.full_name}` : ''}</DialogTitle>
          </DialogHeader>
          {editRow && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">Таб.№</label>
                  <Input value={editValues.tab_number || ''} onChange={e => setEditValues(v => ({ ...v, tab_number: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Должность</label>
                  <Input value={editValues.position || ''} onChange={e => setEditValues(v => ({ ...v, position: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-muted-foreground">ФИО</label>
                  <Input value={editValues.full_name || ''} onChange={e => setEditValues(v => ({ ...v, full_name: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Англ.яз.</label>
                  <Input value={editValues.english_level || ''} onChange={e => setEditValues(v => ({ ...v, english_level: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Дата устройства</label>
                  <Input type="date" value={editValues.hire_date || ''} onChange={e => setEditValues(v => ({ ...v, hire_date: e.target.value }))} />
                </div>
              </div>

              <div className="border-t pt-3">
                <h4 className="text-sm font-semibold mb-2">Документы</h4>
                <div className="space-y-2">
                  {DOC_COLS_FOR[editRow.cat].map(dc => (
                    <div key={dc.prefix} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-4 text-xs">{dc.label}</div>
                      {dc.prefix === 'certificate' ? (
                        <>
                          <div className="col-span-4">
                            <label className="text-[10px] text-muted-foreground">№</label>
                            <Input value={editValues.certificate_id || ''} onChange={e => setEditValues(v => ({ ...v, certificate_id: e.target.value }))} />
                          </div>
                          <div className="col-span-4">
                            <label className="text-[10px] text-muted-foreground">Действ. до</label>
                            <Input type="date" value={editValues.certificate_expiry_date || ''} onChange={e => setEditValues(v => ({ ...v, certificate_expiry_date: e.target.value }))} />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className={dc.hasNumber ? 'col-span-3' : 'col-span-4'}>
                            <label className="text-[10px] text-muted-foreground">Действ. с</label>
                            <Input type="date" value={editValues[`${dc.prefix}_issue_date`] || ''} onChange={e => setEditValues(v => ({ ...v, [`${dc.prefix}_issue_date`]: e.target.value }))} />
                          </div>
                          <div className={dc.hasNumber ? 'col-span-3' : 'col-span-4'}>
                            <label className="text-[10px] text-muted-foreground">Действ. по</label>
                            <Input type="date" value={editValues[`${dc.prefix}_expiry_date`] || ''} onChange={e => setEditValues(v => ({ ...v, [`${dc.prefix}_expiry_date`]: e.target.value }))} />
                          </div>
                          {dc.hasNumber && (
                            <div className="col-span-2">
                              <label className="text-[10px] text-muted-foreground">№</label>
                              <Input value={editValues[`${dc.prefix}_number`] || ''} onChange={e => setEditValues(v => ({ ...v, [`${dc.prefix}_number`]: e.target.value }))} />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRow(null)} disabled={saving}>Отмена</Button>
            <Button onClick={saveEdit} disabled={saving}>{saving ? 'Сохранение...' : 'Сохранить'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!statusModal} onOpenChange={(o) => { if (!o) setStatusModal(null); }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {statusModal === 'yellow'
                ? `Истекают в течение месяца (${statusItems.yellow.length})`
                : `Критичные документы (${statusItems.red.length})`}
            </DialogTitle>
          </DialogHeader>
          {statusModal && (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Сотрудник</TableHead>
                    <TableHead>Тип ВС</TableHead>
                    <TableHead>Документ</TableHead>
                    <TableHead className="text-right">Действ. до</TableHead>
                    <TableHead className="w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(statusModal === 'yellow' ? statusItems.yellow : statusItems.red).map((it, i) => (
                    <TableRow key={`${it.row.id}_${it.label}_${i}`}>
                      <TableCell className="font-medium">{it.row.full_name}</TableCell>
                      <TableCell className="text-xs">{LABELS[it.cat]}</TableCell>
                      <TableCell className="text-xs">{it.label}</TableCell>
                      <TableCell className="text-right text-xs">{formatDate(it.expiry)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          title="Внести изменения"
                          onClick={() => { setStatusModal(null); openEdit(it.cat, it.row); }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>

        </TabsContent>
      </Tabs>

      <Dialog open={planDialogOpen} onOpenChange={setPlanDialogOpen}>
        <DialogContent className="max-w-[95vw] w-[95vw] max-h-[92vh] overflow-hidden flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-3 border-b">
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" /> Планы по документам
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-auto flex-1 p-4">
            <DocumentsPlanTab
              visibleCats={visibleCats}
              labels={LABELS}
              docColsFor={DOC_COLS_FOR}
              data={data}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload type dialog (Airbus / Boeing) */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Загрузить файл</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <div className="text-sm font-medium mb-2">Тип ВС</div>
              <div className="flex gap-2">
                {(['airbus', 'boeing'] as const).map(t => (
                  <Button
                    key={t}
                    type="button"
                    variant={uploadType === t ? 'default' : 'outline'}
                    onClick={() => setUploadType(t)}
                    className="flex-1"
                  >
                    <Plane className="w-4 h-4 mr-1.5" />
                    {LABELS[t]}
                  </Button>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Дата загрузки фиксируется автоматически.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>Отмена</Button>
            <Button onClick={() => fileInputs[uploadType].current?.click()}>
              <Upload className="w-4 h-4 mr-1.5" /> Выбрать файл
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add person dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить сотрудника</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {!isCabinMode && (
              <div>
                <div className="text-sm font-medium mb-2">Категория</div>
                <div className="flex gap-2">
                  {(['airbus', 'boeing'] as const).map(t => (
                    <Button
                      key={t}
                      type="button"
                      variant={addCat === t ? 'default' : 'outline'}
                      onClick={() => setAddCat(t)}
                      className="flex-1"
                    >
                      <Plane className="w-4 h-4 mr-1.5" />
                      {LABELS[t]}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="text-sm font-medium mb-1 block">ФИО *</label>
              <Input
                value={addValues.full_name}
                onChange={e => setAddValues(v => ({ ...v, full_name: e.target.value }))}
                placeholder="Иванов Иван Иванович"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Таб.№</label>
              <Input
                value={addValues.tab_number}
                onChange={e => setAddValues(v => ({ ...v, tab_number: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Должность</label>
              <Input
                value={addValues.position}
                onChange={e => setAddValues(v => ({ ...v, position: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleAddPerson} disabled={adding}>
              {adding ? 'Добавление...' : 'Добавить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PilotDocuments;
