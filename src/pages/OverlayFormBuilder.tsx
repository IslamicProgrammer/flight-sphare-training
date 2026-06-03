import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
// @ts-ignore - no types
import mammoth from 'mammoth/mammoth.browser';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem, CommandGroup } from '@/components/ui/command';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft, Save, Upload, User as UserIcon, PenLine, CheckSquare,
  Calendar as CalIcon, Type, Trash2, Copy, FileText, BarChart3, Loader2,
  IdCard, Hash, Briefcase, Award, GraduationCap, Star,
} from 'lucide-react';
import SignaturePad from '@/components/SignaturePad';
import { usePilotsRoster, type RosterPerson } from '@/hooks/usePilotsRoster';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

type FieldType =
  | 'pilot_name' | 'pilot_tab' | 'pilot_rank' | 'pilot_license'
  | 'examiner_name' | 'examiner_tab' | 'examiner_rank' | 'examiner_license'
  | 'grade'
  | 'signature' | 'checkbox' | 'date' | 'text';

interface OverlayField {
  id: string;
  code: string;
  page: number;
  x: number; y: number; w: number; h: number;
  type: FieldType;
  label?: string;
  section?: string;
}

interface PageBg {
  kind: 'image' | 'html';
  image?: string;
  html?: string;
  width: number;
  height: number;
}

const uid = () => Math.random().toString(36).slice(2, 10);

const FIELD_META: Record<FieldType, { label: string; icon: React.ElementType; color: string; defaultW: number; defaultH: number; group?: string }> = {
  pilot_name:       { label: 'Пилот · ФИО',         icon: UserIcon,      color: 'bg-emerald-100 border-emerald-400 text-emerald-800', defaultW: 0.28, defaultH: 0.035, group: 'Пилот' },
  pilot_tab:        { label: 'Пилот · Таб.№',       icon: Hash,          color: 'bg-emerald-100 border-emerald-400 text-emerald-800', defaultW: 0.12, defaultH: 0.035, group: 'Пилот' },
  pilot_rank:       { label: 'Пилот · Должность',   icon: Briefcase,     color: 'bg-emerald-100 border-emerald-400 text-emerald-800', defaultW: 0.18, defaultH: 0.035, group: 'Пилот' },
  pilot_license:    { label: 'Пилот · # лицензии',  icon: IdCard,        color: 'bg-emerald-100 border-emerald-400 text-emerald-800', defaultW: 0.18, defaultH: 0.035, group: 'Пилот' },
  examiner_name:    { label: 'Экзам. · ФИО',        icon: GraduationCap, color: 'bg-indigo-100 border-indigo-400 text-indigo-800',    defaultW: 0.28, defaultH: 0.035, group: 'Экзаменатор' },
  examiner_tab:     { label: 'Экзам. · Таб.№',      icon: Hash,          color: 'bg-indigo-100 border-indigo-400 text-indigo-800',    defaultW: 0.12, defaultH: 0.035, group: 'Экзаменатор' },
  examiner_rank:    { label: 'Экзам. · Должность',  icon: Briefcase,     color: 'bg-indigo-100 border-indigo-400 text-indigo-800',    defaultW: 0.18, defaultH: 0.035, group: 'Экзаменатор' },
  examiner_license: { label: 'Экзам. · # лицензии', icon: Award,         color: 'bg-indigo-100 border-indigo-400 text-indigo-800',    defaultW: 0.18, defaultH: 0.035, group: 'Экзаменатор' },
  grade:            { label: 'Оценка (Pass/Fail/EX…)',  icon: Star,          color: 'bg-rose-100 border-rose-400 text-rose-800',          defaultW: 0.55, defaultH: 0.04 },
  signature:        { label: 'Подпись',             icon: PenLine,       color: 'bg-violet-100 border-violet-400 text-violet-800',    defaultW: 0.22, defaultH: 0.06  },
  checkbox:         { label: 'Галочка',             icon: CheckSquare,   color: 'bg-amber-100 border-amber-400 text-amber-800',       defaultW: 0.025,defaultH: 0.025 },
  date:             { label: 'Дата',                icon: CalIcon,       color: 'bg-sky-100 border-sky-400 text-sky-800',             defaultW: 0.15, defaultH: 0.035 },
  text:             { label: 'Текст',               icon: Type,          color: 'bg-slate-100 border-slate-400 text-slate-800',       defaultW: 0.25, defaultH: 0.035 },
};

const PILOT_FIELDS: FieldType[] = ['pilot_name', 'pilot_tab', 'pilot_rank', 'pilot_license'];
const EXAMINER_FIELDS: FieldType[] = ['examiner_name', 'examiner_tab', 'examiner_rank', 'examiner_license'];
const GRADE_OPTIONS: string[] = ['Pass', 'Fail', 'EX', 'AS', 'S', 'BS', 'UNS', 'N/A'];


const renderPdf = async (file: File): Promise<PageBg[]> => {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const pages: PageBg[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvas, canvasContext: ctx, viewport } as any).promise;
    pages.push({ kind: 'image', image: canvas.toDataURL('image/jpeg', 0.8), width: viewport.width, height: viewport.height });
  }
  return pages;
};

const renderDocx = async (file: File): Promise<PageBg[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  return [{ kind: 'html', html: result.value, width: 794, height: 1123 }];
};

const nextCode = (type: FieldType, fields: OverlayField[]) => {
  let n = 1;
  while (fields.some(f => f.code === `${type}_${n}`)) n++;
  return `${type}_${n}`;
};

const OverlayFormBuilder: React.FC = () => {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const mode: 'build' | 'fill' = typeof window !== 'undefined' && window.location.pathname.endsWith('/fill') ? 'fill' : 'build';

  const [name, setName] = useState('Новый бланк на основе файла');
  const [pages, setPages] = useState<PageBg[]>([]);
  const [fields, setFields] = useState<OverlayField[]>([]);
  const [values, setValues] = useState<Record<string, any>>({});
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [loadingForm, setLoadingForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [pilotName, setPilotName] = useState('');
  const [pilotTab, setPilotTab] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const { trainees, examiners } = usePilotsRoster();

  // Auto-link logic in fill mode: when ANY pilot/examiner sub-field gets a fullName,
  // the others (tab / rank / license) auto-fill from roster.
  const applyRosterAutofill = useCallback((kind: 'pilot' | 'examiner', person: RosterPerson | null) => {
    if (!person) return;
    setValues(prev => {
      const next = { ...prev };
      const map: Record<string, string> = {
        [`${kind}_name`]: person.fullName,
        [`${kind}_tab`]: person.employeeNumber || '',
        [`${kind}_rank`]: person.position || '',
        [`${kind}_license`]: person.licenseNumber || '',
      };
      fields.forEach(f => {
        if (map[f.type] !== undefined) next[f.id] = map[f.type];
      });
      return next;
    });
  }, [fields]);

  // Load existing from DB
  useEffect(() => {
    if (!editId || editId === 'new') return;
    (async () => {
      setLoadingForm(true);
      const { data, error } = await (supabase as any)
        .from('overlay_forms').select('*').eq('id', editId).maybeSingle();
      if (error || !data) {
        toast.error('Бланк не найден');
        navigate('/competencies');
        return;
      }
      setName(data.name);
      setPages((data.pages as any) || []);
      // backfill code if missing
      const loaded: OverlayField[] = ((data.fields as any) || []).map((f: any, i: number) => ({
        ...f, code: f.code || `${f.type}_${i + 1}`,
      }));
      setFields(loaded);
      setLoadingForm(false);
    })();
  }, [editId, navigate]);

  const handleFile = useCallback(async (file: File) => {
    setLoadingFile(true);
    try {
      const lower = file.name.toLowerCase();
      const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
      const isDoc = lower.endsWith('.doc') && !lower.endsWith('.docx');
      const isDocx = lower.endsWith('.docx');
      if (isDoc) {
        toast.error('Старый формат .doc не поддерживается. Сохраните файл как .docx или .pdf и загрузите снова.');
        return;
      }
      if (isPdf) setPages(await renderPdf(file));
      else if (isDocx) {
        // Verify it's a real zip (.docx). Old .doc renamed to .docx will fail here.
        const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        const isZip = head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
        if (!isZip) {
          toast.error('Файл повреждён или это не настоящий .docx (возможно, .doc переименован в .docx). Пересохраните как .docx или .pdf.');
          return;
        }
        setPages(await renderDocx(file));
      }
      else { toast.error('Поддерживаются PDF или Word (.docx) файлы'); return; }
      setName(file.name.replace(/\.[^.]+$/, ''));
      setFields([]);
      toast.success('Файл загружен');
    } catch (e: any) {
      console.error(e);
      const msg = String(e?.message || '');
      if (msg.includes('Corrupted zip') || msg.includes('signature')) {
        toast.error('Не удалось прочитать .docx — файл повреждён или сохранён в старом формате .doc. Откройте его в Word и сохраните как .docx или .pdf.');
      } else {
        toast.error('Не удалось загрузить файл: ' + msg);
      }
    } finally {
      setLoadingFile(false);
    }
  }, []);


  const addField = (type: FieldType) => {
    if (pages.length === 0) { toast.error('Сначала загрузите файл'); return; }
    const meta = FIELD_META[type];
    const newField: OverlayField = {
      id: uid(),
      code: nextCode(type, fields),
      page: 0,
      x: 0.1, y: 0.1,
      w: meta.defaultW, h: meta.defaultH,
      type,
      label: meta.label,
    };
    setFields(prev => [...prev, newField]);
    setSelectedField(newField.id);
  };

  const updateField = (id: string, patch: Partial<OverlayField>) =>
    setFields(prev => prev.map(f => f.id === id ? { ...f, ...patch } : f));

  const removeField = (id: string) => {
    setFields(prev => prev.filter(f => f.id !== id));
    if (selectedField === id) setSelectedField(null);
  };

  const duplicateField = (id: string) => {
    setFields(prev => {
      const f = prev.find(x => x.id === id);
      if (!f) return prev;
      const copy: OverlayField = {
        ...f,
        id: uid(),
        code: nextCode(f.type, prev),
        x: Math.min(0.95 - f.w, f.x + 0.02),
        y: Math.min(0.95 - f.h, f.y + 0.02),
      };
      setTimeout(() => setSelectedField(copy.id), 0);
      return [...prev, copy];
    });
  };


  const handleSave = async () => {
    if (pages.length === 0) { toast.error('Загрузите файл'); return; }
    const codes = fields.map(f => f.code);
    if (new Set(codes).size !== codes.length) {
      toast.error('Коды полей должны быть уникальными');
      return;
    }
    setSaving(true);
    const payload = { name, pages, fields };
    const client: any = supabase;
    const res = editId && editId !== 'new'
      ? await client.from('overlay_forms').update(payload).eq('id', editId)
      : await client.from('overlay_forms').insert(payload);
    setSaving(false);
    if (res.error) { toast.error('Ошибка сохранения: ' + res.error.message); return; }
    toast.success('Бланк сохранён');
    navigate('/competencies');
  };

  const handleSubmit = async () => {
    if (!editId || editId === 'new') return;
    // collect pilot name from pilot-type field if present
    let pName = pilotName;
    if (!pName) {
      const pf = fields.find(f => f.type === 'pilot_name');
      if (pf) pName = values[pf.id] || '';
    }
    const valByCode: Record<string, any> = {};
    const sigByCode: Record<string, any> = {};
    fields.forEach(f => {
      if (f.type === 'signature') sigByCode[f.code] = values[f.id] ?? null;
      else valByCode[f.code] = values[f.id] ?? null;
    });
    setSaving(true);
    const { error } = await (supabase as any).from('overlay_submissions').insert({
      form_id: editId,
      pilot_name: pName || null,
      pilot_tab_number: pilotTab || null,
      session_date: sessionDate,
      values: valByCode,
      signatures: sigByCode,
    });
    setSaving(false);
    if (error) { toast.error('Не удалось отправить: ' + error.message); return; }
    toast.success('Бланк отправлен');
    navigate('/competencies');
  };

  const handleDownloadPdf = async () => {
    if (pages.length === 0) { toast.error('Нет страниц для экспорта'); return; }
    setSaving(true);
    const styleEl = document.createElement('style');
    styleEl.id = 'ov-pdf-export-style';
    styleEl.innerHTML = `
      .ov-pdf-export .ov-field { background: transparent !important; border-color: transparent !important; box-shadow: none !important; }
      .ov-pdf-export .ov-field input, .ov-pdf-export .ov-field textarea { background: transparent !important; border: 0 !important; box-shadow: none !important; }
      .ov-pdf-export .ov-field button { background: transparent !important; }
      .ov-pdf-export .ov-field .ov-grade-active { background: #00205B !important; color: #fff !important; border-radius: 4px; }
    `;
    document.head.appendChild(styleEl);
    document.body.classList.add('ov-pdf-export');
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { default: jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      for (let i = 0; i < pages.length; i++) {
        const el = pageRefs.current[i];
        if (!el) continue;
        const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
        const img = canvas.toDataURL('image/jpeg', 0.92);
        const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
        const w = canvas.width * ratio;
        const h = canvas.height * ratio;
        if (i > 0) pdf.addPage();
        pdf.addImage(img, 'JPEG', (pageW - w) / 2, (pageH - h) / 2, w, h);
      }
      pdf.save(`${name || 'Бланк'}.pdf`);
      toast.success('PDF сохранён');
    } catch (e: any) {
      toast.error('Ошибка экспорта PDF: ' + (e?.message || ''));
    } finally {
      document.body.classList.remove('ov-pdf-export');
      styleEl.remove();
      setSaving(false);
    }
  };


  // Drag logic
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number; pageEl: HTMLDivElement } | null>(null);

  const onFieldMouseDown = (e: React.MouseEvent, field: OverlayField) => {
    if (mode === 'fill') return;
    e.stopPropagation();
    setSelectedField(field.id);
    const pageEl = pageRefs.current[field.page];
    if (!pageEl) return;
    dragRef.current = {
      id: field.id, startX: e.clientX, startY: e.clientY,
      origX: field.x, origY: field.y, pageEl,
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      // Detect which page is under the cursor — allows moving fields between pages
      let targetPage = dragRef.current.id ? fields.find(f => f.id === dragRef.current!.id)?.page ?? 0 : 0;
      let targetEl: HTMLDivElement | null = null;
      for (const [idxStr, el] of Object.entries(pageRefs.current)) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
          targetPage = Number(idxStr);
          targetEl = el;
          break;
        }
      }
      const useEl = targetEl || dragRef.current.pageEl;
      const rect = useEl.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / rect.width;
      const ny = (ev.clientY - rect.top) / rect.height;
      updateField(dragRef.current.id, {
        page: targetPage,
        x: Math.max(0, Math.min(1, nx - field.w / 2)),
        y: Math.max(0, Math.min(1, ny - field.h / 2)),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const selected = useMemo(() => fields.find(f => f.id === selectedField) || null, [fields, selectedField]);

  if (loadingForm) {
    return <div className="p-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>;
  }

  return (
    <div className="p-6 max-w-[1700px] mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        <h1 className="text-2xl font-bold text-foreground">
          {mode === 'fill' ? `Заполнение: ${name}` : 'Конструктор бланка из файла'}
        </h1>
        <div className="flex gap-2">
          {mode === 'build' && (
            <Button onClick={handleSave} disabled={saving} className="gap-1.5">
              <Save className="w-4 h-4" /> {saving ? 'Сохранение…' : 'Сохранить'}
            </Button>
          )}
          {mode === 'fill' && (
            <Button variant="outline" onClick={handleDownloadPdf} disabled={saving} className="gap-1.5">
              <FileText className="w-4 h-4" /> Скачать PDF
            </Button>
          )}
          {mode === 'fill' && editId && (
            <Button variant="outline" onClick={() => navigate(`/analytics-module/form-analytics?form=overlay:${editId}`)} className="gap-1.5">
              <BarChart3 className="w-4 h-4" /> Аналитика
            </Button>
          )}

        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 items-start lg:h-[calc(100vh-9rem)]">
        {/* Sidebar */}
        <div className="space-y-4 lg:h-full lg:overflow-y-auto lg:pr-2">


          {mode === 'build' && (
            <>
              <Card className="p-4 space-y-3">
                <Label className="text-xs">Название бланка</Label>
                <Input value={name} onChange={e => setName(e.target.value)} />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = '';
                  }}
                />
                <Button variant="outline" className="w-full gap-2" disabled={loadingFile}
                  onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-4 h-4" />
                  {loadingFile ? 'Загрузка…' : pages.length > 0 ? 'Заменить файл' : 'Загрузить PDF / Word'}
                </Button>
                {pages.length > 0 && (
                  <p className="text-[11px] text-muted-foreground">Страниц: {pages.length}</p>
                )}
              </Card>

              <Card className="p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Добавить поле
                </div>

                {/* Pilot block */}
                <div className="border border-emerald-200 rounded-md p-2 bg-emerald-50/40">
                  <div className="text-[11px] font-bold text-emerald-800 mb-1.5 flex items-center gap-1">
                    <UserIcon className="w-3 h-3" /> Пилот
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PILOT_FIELDS.map(t => {
                      const M = FIELD_META[t]; const I = M.icon;
                      return (
                        <Button key={t} size="sm" variant="outline" onClick={() => addField(t)}
                          className="h-auto py-1.5 px-2 text-[10px] gap-1 justify-start">
                          <I className="w-3 h-3 shrink-0" /> {M.label.replace('Пилот · ', '')}
                        </Button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-emerald-700/70 mt-1.5">При заполнении одного — остальные подтянутся автоматически.</p>
                </div>

                {/* Examiner block */}
                <div className="border border-indigo-200 rounded-md p-2 bg-indigo-50/40">
                  <div className="text-[11px] font-bold text-indigo-800 mb-1.5 flex items-center gap-1">
                    <GraduationCap className="w-3 h-3" /> Экзаменатор
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {EXAMINER_FIELDS.map(t => {
                      const M = FIELD_META[t]; const I = M.icon;
                      return (
                        <Button key={t} size="sm" variant="outline" onClick={() => addField(t)}
                          className="h-auto py-1.5 px-2 text-[10px] gap-1 justify-start">
                          <I className="w-3 h-3 shrink-0" /> {M.label.replace('Экзам. · ', '')}
                        </Button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-indigo-700/70 mt-1.5">Список из роли ПИЭ (как в OPC/LPC).</p>
                </div>

                {/* Other */}
                <div className="grid grid-cols-2 gap-1.5">
                  {(['grade','signature','checkbox','date','text'] as FieldType[]).map(t => {
                    const M = FIELD_META[t]; const I = M.icon;
                    return (
                      <Button key={t} size="sm" variant="outline" onClick={() => addField(t)}
                        className="h-auto py-2 flex flex-col gap-1 text-[11px]">
                        <I className="w-4 h-4" /> {M.label}
                      </Button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-muted-foreground">
                  Клик — добавить, потянуть — переместить
                </p>
              </Card>

              {selected && (
                <Card className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Свойства поля
                    </div>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => removeField(selected.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-red-600" />
                    </Button>
                  </div>
                  <div>
                    <Label className="text-xs">Код (для аналитики)</Label>
                    <Input value={selected.code}
                      onChange={e => updateField(selected.id, { code: e.target.value.replace(/\s+/g, '_') })}
                      className="h-8 mt-1 font-mono" />
                    <p className="text-[10px] text-muted-foreground mt-1">Уникальный код поля. По нему строится аналитика.</p>
                  </div>
                  <div>
                    <Label className="text-xs">Подпись поля</Label>
                    <Input value={selected.label || ''} onChange={e => updateField(selected.id, { label: e.target.value })} className="h-8 mt-1" />
                  </div>
                  {selected.type === 'checkbox' && (
                    <div>
                      <Label className="text-xs">Раздел (для группировки)</Label>
                      <Input value={selected.section || ''}
                        placeholder="напр. S2 — Take-offs"
                        onChange={e => updateField(selected.id, { section: e.target.value })}
                        className="h-8 mt-1" />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Ширина (%)</Label>
                      <Input type="number" min={1} max={100} value={Math.round(selected.w * 100)}
                        onChange={e => updateField(selected.id, { w: Math.max(0.01, +e.target.value / 100) })} className="h-8 mt-1" />
                    </div>
                    <div>
                      <Label className="text-xs">Высота (%)</Label>
                      <Input type="number" min={1} max={100} value={Math.round(selected.h * 100 * 10) / 10}
                        onChange={e => updateField(selected.id, { h: Math.max(0.01, +e.target.value / 100) })} className="h-8 mt-1" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Страница</Label>
                    <Select value={String(selected.page)} onValueChange={v => updateField(selected.id, { page: +v })}>
                      <SelectTrigger className="h-8 mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {pages.map((_, i) => <SelectItem key={i} value={String(i)}>Страница {i + 1}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </Card>
              )}
            </>
          )}

          {mode === 'fill' && (
            <Card className="p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Данные сессии
              </div>
              <div>
                <Label className="text-xs">Пилот (ФИО)</Label>
                <Select value={pilotName} onValueChange={(v) => {
                  setPilotName(v);
                  const t = trainees.find(t => t.fullName === v);
                  if (t && (t as any).employeeNumber) setPilotTab((t as any).employeeNumber);
                }}>
                  <SelectTrigger className="h-8 mt-1"><SelectValue placeholder="Выберите…" /></SelectTrigger>
                  <SelectContent>
                    {trainees.map(p => <SelectItem key={p.id} value={p.fullName}>{p.fullName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Табельный №</Label>
                <Input value={pilotTab} onChange={e => setPilotTab(e.target.value)} className="h-8 mt-1" />
              </div>
              <div>
                <Label className="text-xs">Дата сессии</Label>
                <Input type="date" value={sessionDate} onChange={e => setSessionDate(e.target.value)} className="h-8 mt-1" />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Все поля сохраняются по коду — их можно будет вывести в аналитику.
              </p>
            </Card>
          )}
        </div>

        {/* Pages */}
        <div className="flex flex-col items-center gap-6 lg:h-full lg:overflow-y-auto lg:pr-2 lg:pb-6">
          {pages.length === 0 && (
            <Card className="p-12 w-full max-w-2xl text-center">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-muted-foreground">Загрузите PDF или Word файл — он станет основой бланка, поверх которого можно разместить поля.</p>
            </Card>
          )}
          {pages.map((page, pIdx) => {
            const displayW = Math.min(850, page.width);
            const displayH = (page.height / page.width) * displayW;
            return (
              <div key={pIdx} className="relative">
                <div className="text-[11px] font-mono text-muted-foreground mb-1">Страница {pIdx + 1}</div>
                <div
                  ref={el => (pageRefs.current[pIdx] = el)}
                  className="relative bg-white shadow-xl border border-border overflow-hidden"
                  style={{ width: displayW, height: displayH }}
                  onClick={() => setSelectedField(null)}
                >
                  {page.kind === 'image' && page.image && (
                    <img src={page.image} alt={`p${pIdx}`} className="absolute inset-0 w-full h-full pointer-events-none select-none" />
                  )}
                  {page.kind === 'html' && (
                    <div
                      className="absolute inset-0 p-10 overflow-hidden text-sm prose prose-sm max-w-none pointer-events-none"
                      dangerouslySetInnerHTML={{ __html: page.html || '' }}
                    />
                  )}

                  {fields.filter(f => f.page === pIdx).map(f => {
                    const M = FIELD_META[f.type];
                    const isSel = selectedField === f.id;
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => onFieldMouseDown(e, f)}
                        onClick={(e) => { e.stopPropagation(); setSelectedField(f.id); }}
                        className={cn(
                          'ov-field absolute border-2 rounded text-[11px] flex items-center',
                          mode === 'build' ? 'cursor-move' : 'cursor-default',
                          M.color,
                          isSel && mode === 'build' && 'ring-2 ring-primary ring-offset-1',
                        )}

                        style={{
                          left: `${f.x * 100}%`,
                          top: `${f.y * 100}%`,
                          width: `${f.w * 100}%`,
                          height: `${f.h * 100}%`,
                          minHeight: 20,
                        }}
                      >
                        {mode === 'build' ? (
                          <>
                            <BuildPreview field={f} />
                            {isSel && (
                              <div
                                className="absolute -top-7 right-0 flex items-center gap-0.5 bg-white border border-border rounded shadow-sm px-0.5 py-0.5 z-10"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  title="Дублировать"
                                  className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-muted"
                                  onClick={() => duplicateField(f.id)}
                                >
                                  <Copy className="w-3.5 h-3.5 text-foreground" />
                                </button>
                                <button
                                  type="button"
                                  title="Удалить"
                                  className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-muted"
                                  onClick={() => removeField(f.id)}
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                </button>
                              </div>
                            )}
                          </>
                        ) : (
                          <FillField
                            field={f}
                            value={values[f.id]}
                            onChange={v => setValues(s => ({ ...s, [f.id]: v }))}
                            pilots={trainees}
                            examiners={examiners}
                            onAutofill={applyRosterAutofill}
                          />

                        )}

                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {mode === 'fill' && pages.length > 0 && (
            <Button onClick={handleSubmit} disabled={saving} className="mb-10">
              {saving ? 'Отправка…' : 'Отправить заполненный бланк'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

const BuildPreview: React.FC<{ field: OverlayField }> = ({ field }) => {
  const M = FIELD_META[field.type];
  const I = M.icon;
  return (
    <div className="flex items-center gap-1 px-1.5 w-full overflow-hidden">
      <I className="w-3 h-3 shrink-0" />
      <span className="truncate font-medium">{field.code}</span>
    </div>
  );
};

const FillField: React.FC<{
  field: OverlayField;
  value: any;
  onChange: (v: any) => void;
  pilots: RosterPerson[];
  examiners: RosterPerson[];
  onAutofill: (kind: 'pilot' | 'examiner', person: RosterPerson | null) => void;
}> = ({ field, value, onChange, pilots, examiners, onAutofill }) => {
  // Pilot/Examiner ФИО dropdowns trigger autofill of the other sub-fields
  if (field.type === 'pilot_name' || field.type === 'examiner_name') {
    const kind: 'pilot' | 'examiner' = field.type === 'pilot_name' ? 'pilot' : 'examiner';
    const list = kind === 'pilot' ? pilots : examiners;
    return (
      <PersonCombobox
        value={value || ''}
        placeholder={kind === 'pilot' ? 'Пилот…' : 'Экзаменатор…'}
        list={list}
        onPick={(person) => {
          onChange(person?.fullName || '');
          onAutofill(kind, person);
        }}
      />
    );
  }

  // Read-only-ish auto-filled text fields (still editable)
  if (
    field.type === 'pilot_tab' || field.type === 'pilot_rank' || field.type === 'pilot_license' ||
    field.type === 'examiner_tab' || field.type === 'examiner_rank' || field.type === 'examiner_license'
  ) {
    return (
      <input
        type="text"
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={field.label}
        className="w-full h-full bg-white/80 border-0 px-1.5 text-[11px] outline-none"
      />
    );
  }

  if (field.type === 'grade') {
    return (
      <div className="w-full h-full bg-white/80 flex items-stretch divide-x divide-rose-300">
        {GRADE_OPTIONS.map(g => {
          const active = value === g;
          return (
            <button
              key={g}
              type="button"
              onClick={() => onChange(active ? null : g)}
              className={cn(
                'flex-1 text-[11px] font-bold transition-colors',
                active ? 'ov-grade-active bg-[#00205B] text-white' : 'hover:bg-rose-50 text-rose-900',
              )}

            >
              {g}
            </button>
          );
        })}
      </div>
    );
  }

  switch (field.type) {
    case 'signature':
      return (
        <div className="w-full h-full bg-white/80 p-0.5">
          <SignaturePad label="" value={value} onChange={onChange} width={400} height={120} />
        </div>
      );
    case 'checkbox':
      return (
        <input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)}
          className="w-full h-full cursor-pointer accent-primary" />
      );
    case 'date':
      return (
        <input type="date" value={value || new Date().toISOString().slice(0, 10)}
          onChange={e => onChange(e.target.value)}
          className="w-full h-full bg-white/80 border-0 px-1.5 text-[11px] outline-none" />
      );
    case 'text':
      return (
        <Textarea
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          placeholder={field.label}
          className="w-full h-full bg-white/80 border-0 px-1.5 py-1 text-[11px] outline-none resize-none min-h-0 leading-snug whitespace-pre-wrap break-words"
        />
      );
    default:
      return null;
  }
};

const PersonCombobox: React.FC<{
  value: string;
  placeholder: string;
  list: RosterPerson[];
  onPick: (person: RosterPerson | null) => void;
}> = ({ value, placeholder, list, onPick }) => {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-full h-full bg-white/80 border-0 px-1.5 text-[11px] text-left truncate outline-none hover:bg-white"
          onClick={(e) => e.stopPropagation()}
        >
          {value || <span className="text-muted-foreground">{placeholder}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[320px] z-50" align="start" onClick={(e) => e.stopPropagation()}>
        <Command
          filter={(itemValue, search) => {
            const s = search.toLowerCase().trim();
            if (!s) return 1;
            return itemValue.toLowerCase().includes(s) ? 1 : 0;
          }}
        >
          <CommandInput placeholder="Поиск по ФИО / таб.№ / должности…" className="h-9" />
          <CommandList className="max-h-72">
            <CommandEmpty>Ничего не найдено</CommandEmpty>
            <CommandGroup>
              {list.map(p => (
                <CommandItem
                  key={p.id}
                  value={`${p.fullName} ${p.employeeNumber} ${p.position} ${p.aircraftType}`}
                  onSelect={() => { onPick(p); setOpen(false); }}
                  className="text-xs"
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{p.fullName}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {[p.employeeNumber, p.position, p.aircraftType].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default OverlayFormBuilder;
