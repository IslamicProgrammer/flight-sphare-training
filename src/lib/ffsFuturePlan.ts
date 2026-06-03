import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';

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

export type FfsGroup = 'airbus' | 'boeing';

export interface ImportResult { inserted: number; uploadId?: string; error?: string }

/** Импорт файла плана будущих сроков FFS → ffs_future_records / ffs_future_uploads */
export const importFFSFuturePlan = async (file: File, group: FfsGroup): Promise<ImportResult> => {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (rows.length < 2) return { inserted: 0, error: 'Файл пустой' };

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
  if (idx.name < 0) return { inserted: 0, error: 'Не найдена колонка «Сотрудник»' };

  const { data: upload, error: upErr } = await supabase
    .from('ffs_future_uploads')
    .insert({ file_name: file.name, aircraft_group: group, records_count: 0 })
    .select().single();
  if (upErr || !upload) return { inserted: 0, error: upErr?.message || 'Ошибка создания загрузки' };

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
    if (error) return { inserted, error: error.message, uploadId: upload.id };
    inserted += batch.length;
  }
  await supabase.from('ffs_future_uploads').update({ records_count: inserted }).eq('id', upload.id);
  return { inserted, uploadId: upload.id };
};

export const deleteFFSFutureUpload = async (uploadId: string) => {
  await supabase.from('ffs_future_records').delete().eq('upload_id', uploadId);
  await supabase.from('ffs_future_uploads').delete().eq('id', uploadId);
};
