import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  ArrowLeft, Save, Plus, Trash2, Heading1, Heading2, Type, ListChecks,
  Table as TableIcon, PenLine, Star, X, ChevronUp, ChevronDown, FileText, Image as ImageIcon, Download,
} from 'lucide-react';
import { toast } from 'sonner';
import CompanyHeader from '@/components/CompanyHeader';
import { cn } from '@/lib/utils';

/* ───────── Types ───────── */
type Metric = { id: string; label: string; rule: string; weight?: number };

type BlockBase = { id: string; metrics: Metric[] };

type HeadingBlock = BlockBase & { kind: 'h1' | 'h2'; text: string };
type ParagraphBlock = BlockBase & { kind: 'paragraph'; text: string };
type TextFieldBlock = BlockBase & { kind: 'textfield'; label: string; placeholder?: string };
type ChecklistBlock = BlockBase & { kind: 'checklist'; title: string; items: string[] };
type TableBlock = BlockBase & { kind: 'table'; title: string; columns: string[]; rows: string[][] };
type SignatureBlock = BlockBase & { kind: 'signature'; label: string };
type DividerBlock = BlockBase & { kind: 'divider' };

type Block =
  | HeadingBlock | ParagraphBlock | TextFieldBlock
  | ChecklistBlock | TableBlock | SignatureBlock | DividerBlock;

type FreeForm = {
  id: string;
  name: string;
  documentNumber: string;
  headerTitle: string;
  blocks: Block[];
  createdAt: string;
};

const STORAGE_KEY = 'centrum:free-forms';

/* ───────── Helpers ───────── */
const uid = () => Math.random().toString(36).slice(2, 10);

const newBlock = (kind: Block['kind']): Block => {
  const base = { id: uid(), metrics: [] as Metric[] };
  switch (kind) {
    case 'h1': return { ...base, kind, text: 'Заголовок раздела' };
    case 'h2': return { ...base, kind, text: 'Подзаголовок' };
    case 'paragraph': return { ...base, kind, text: 'Введите текст параграфа…' };
    case 'textfield': return { ...base, kind, label: 'Поле ввода', placeholder: '' };
    case 'checklist': return { ...base, kind, title: 'Контрольный список', items: ['Пункт 1', 'Пункт 2', 'Пункт 3'] };
    case 'table': return { ...base, kind, title: 'Таблица', columns: ['Параметр', 'Значение'], rows: [['', ''], ['', '']] };
    case 'signature': return { ...base, kind, label: 'Подпись' };
    case 'divider': return { ...base, kind };
  }
};

/* ───────── Toolbar items ───────── */
const TOOLBAR: { kind: Block['kind']; icon: React.ElementType; label: string }[] = [
  { kind: 'h1', icon: Heading1, label: 'Заголовок H1' },
  { kind: 'h2', icon: Heading2, label: 'Заголовок H2' },
  { kind: 'paragraph', icon: Type, label: 'Параграф' },
  { kind: 'textfield', icon: PenLine, label: 'Поле ввода' },
  { kind: 'checklist', icon: ListChecks, label: 'Чек-лист' },
  { kind: 'table', icon: TableIcon, label: 'Таблица' },
  { kind: 'signature', icon: ImageIcon, label: 'Подпись' },
  { kind: 'divider', icon: FileText, label: 'Разделитель' },
];

/* ───────── Main ───────── */
const CustomFormFreeBuilder: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('Новый кастомный бланк');
  const [headerTitle, setHeaderTitle] = useState('КАСТОМНЫЙ БЛАНК ОЦЕНИВАНИЯ');
  const [documentNumber, setDocumentNumber] = useState('MF.FLT3-CUSTOM-01');
  const [blocks, setBlocks] = useState<Block[]>([
    newBlock('h1'),
    newBlock('paragraph'),
    newBlock('checklist'),
  ]);
  const [savedForms, setSavedForms] = useState<FreeForm[]>([]);

  // Metrics dialog
  const [metricsFor, setMetricsFor] = useState<string | null>(null);
  const a4Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSavedForms(JSON.parse(raw));
    } catch {/* noop */}
  }, []);

  const persist = (next: FreeForm[]) => {
    setSavedForms(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const addBlock = (kind: Block['kind']) =>
    setBlocks(prev => [...prev, newBlock(kind)]);

  const updateBlock = (id: string, patch: Partial<Block>) =>
    setBlocks(prev => prev.map(b => b.id === id ? ({ ...b, ...patch } as Block) : b));

  const removeBlock = (id: string) =>
    setBlocks(prev => prev.filter(b => b.id !== id));

  const moveBlock = (id: string, dir: -1 | 1) =>
    setBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      if (idx < 0) return prev;
      const ni = idx + dir;
      if (ni < 0 || ni >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[ni]] = [copy[ni], copy[idx]];
      return copy;
    });

  const setMetrics = (id: string, metrics: Metric[]) =>
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, metrics } : b));

  const handleSave = () => {
    if (!name.trim()) { toast.error('Укажите название бланка'); return; }
    if (blocks.length === 0) { toast.error('Добавьте хотя бы один блок'); return; }
    const form: FreeForm = {
      id: uid(),
      name: name.trim(),
      documentNumber,
      headerTitle,
      blocks,
      createdAt: new Date().toISOString(),
    };
    persist([form, ...savedForms]);
    toast.success('Бланк сохранён локально');
  };

  const handleDelete = (id: string) => {
    persist(savedForms.filter(f => f.id !== id));
    toast.success('Бланк удалён');
  };

  const handlePrint = () => window.print();

  const activeBlock = useMemo(
    () => blocks.find(b => b.id === metricsFor) || null,
    [blocks, metricsFor],
  );

  return (
    <div className="p-6 max-w-[1500px] mx-auto animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-5 print:hidden">
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        <h1 className="text-2xl font-bold text-foreground">Свободный конструктор бланка (A4)</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint} className="gap-1.5">
            <Download className="w-4 h-4" /> Печать / PDF
          </Button>
          <Button onClick={handleSave} className="gap-1.5">
            <Save className="w-4 h-4" /> Сохранить
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
        {/* Left: settings + toolbox */}
        <div className="space-y-4 print:hidden">
          <Card className="p-4 space-y-3">
            <div>
              <Label className="text-xs">Название бланка</Label>
              <Input value={name} onChange={e => setName(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label className="text-xs">Заголовок шапки</Label>
              <Input value={headerTitle} onChange={e => setHeaderTitle(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label className="text-xs">Номер документа</Label>
              <Input value={documentNumber} onChange={e => setDocumentNumber(e.target.value)} className="mt-1.5" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Инструменты
            </div>
            <div className="grid grid-cols-2 gap-2">
              {TOOLBAR.map(t => {
                const Icon = t.icon;
                return (
                  <Button key={t.kind} size="sm" variant="outline"
                    onClick={() => addBlock(t.kind)}
                    className="h-auto py-2 flex flex-col gap-1 text-[11px]">
                    <Icon className="w-4 h-4" />
                    {t.label}
                  </Button>
                );
              })}
            </div>
          </Card>

          {/* Saved list */}
          <Card className="p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Сохранённые бланки
            </div>
            {savedForms.length === 0 ? (
              <p className="text-xs text-muted-foreground">Пусто</p>
            ) : (
              <div className="space-y-2">
                {savedForms.map(f => (
                  <div key={f.id} className="flex items-center justify-between gap-2 p-2 rounded-md border border-border">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{f.name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        Блоков: {f.blocks.length}
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" className="h-7 w-7"
                      onClick={() => handleDelete(f.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: A4 sheet */}
        <div className="flex justify-center">
          <div
            ref={a4Ref}
            className="bg-white shadow-xl border border-border print:shadow-none print:border-0"
            style={{ width: '794px', minHeight: '1123px', padding: '0' }}
          >
            <CompanyHeader
              title={headerTitle}
              documentNumber={documentNumber}
              onNumberChange={setDocumentNumber}
            />

            <div className="px-10 py-8 space-y-5">
              {blocks.map((b, idx) => (
                <BlockEditor
                  key={b.id}
                  block={b}
                  isFirst={idx === 0}
                  isLast={idx === blocks.length - 1}
                  onUpdate={(patch) => updateBlock(b.id, patch)}
                  onRemove={() => removeBlock(b.id)}
                  onMove={(dir) => moveBlock(b.id, dir)}
                  onOpenMetrics={() => setMetricsFor(b.id)}
                />
              ))}

              {blocks.length === 0 && (
                <div className="text-center text-muted-foreground py-20 border-2 border-dashed border-border rounded-lg">
                  Добавьте блоки из панели слева
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics dialog */}
      <Dialog open={!!metricsFor} onOpenChange={(o) => !o && setMetricsFor(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
              Метрики оценивания блока
            </DialogTitle>
          </DialogHeader>
          {activeBlock && (
            <MetricsEditor
              metrics={activeBlock.metrics}
              onChange={(m) => setMetrics(activeBlock.id, m)}
            />
          )}
          <DialogFooter>
            <Button onClick={() => setMetricsFor(null)}>Готово</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <style>{`
        @media print {
          body { background: white !important; }
        }
      `}</style>
    </div>
  );
};

/* ───────── Block editor ───────── */
const BlockEditor: React.FC<{
  block: Block;
  isFirst: boolean;
  isLast: boolean;
  onUpdate: (patch: Partial<Block>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onOpenMetrics: () => void;
}> = ({ block, isFirst, isLast, onUpdate, onRemove, onMove, onOpenMetrics }) => {
  return (
    <div className="group relative">
      {/* hover toolbar */}
      <div className="absolute -left-9 top-0 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity print:hidden">
        <button onClick={() => onMove(-1)} disabled={isFirst}
          className="w-7 h-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-30 flex items-center justify-center">
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button onClick={() => onMove(1)} disabled={isLast}
          className="w-7 h-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-30 flex items-center justify-center">
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="absolute -right-9 top-0 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity print:hidden">
        <button onClick={onOpenMetrics} title="Метрики оценивания"
          className={cn(
            "w-7 h-7 rounded-md border flex items-center justify-center",
            block.metrics.length > 0
              ? "bg-amber-100 border-amber-300 text-amber-700"
              : "bg-background border-border hover:bg-muted",
          )}>
          <Star className={cn("w-3.5 h-3.5", block.metrics.length > 0 && "fill-amber-400")} />
        </button>
        <button onClick={onRemove}
          className="w-7 h-7 rounded-md border border-border bg-background hover:bg-red-50 hover:border-red-300 hover:text-red-600 flex items-center justify-center">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {block.metrics.length > 0 && (
        <div className="mb-1 print:hidden">
          <Badge variant="outline" className="text-[10px] bg-amber-50 border-amber-200 text-amber-800">
            <Star className="w-2.5 h-2.5 mr-1 fill-amber-400" />
            Метрик: {block.metrics.length}
          </Badge>
        </div>
      )}

      {renderBlock(block, onUpdate)}
    </div>
  );
};

const renderBlock = (block: Block, onUpdate: (p: Partial<Block>) => void) => {
  switch (block.kind) {
    case 'h1':
      return (
        <input
          value={block.text}
          onChange={e => onUpdate({ text: e.target.value } as any)}
          className="w-full text-2xl font-bold text-foreground bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1"
        />
      );
    case 'h2':
      return (
        <input
          value={block.text}
          onChange={e => onUpdate({ text: e.target.value } as any)}
          className="w-full text-lg font-semibold text-foreground bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1"
        />
      );
    case 'paragraph':
      return (
        <textarea
          value={block.text}
          onChange={e => onUpdate({ text: e.target.value } as any)}
          rows={3}
          className="w-full text-sm text-foreground bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1 resize-none"
        />
      );
    case 'textfield':
      return (
        <div className="space-y-1">
          <input
            value={block.label}
            onChange={e => onUpdate({ label: e.target.value } as any)}
            className="w-full text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1"
          />
          <div className="border-b-2 border-dashed border-border h-8" />
        </div>
      );
    case 'checklist':
      return (
        <div className="space-y-2">
          <input
            value={block.title}
            onChange={e => onUpdate({ title: e.target.value } as any)}
            className="w-full text-sm font-bold text-foreground bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1"
          />
          <div className="space-y-1.5">
            {block.items.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-foreground rounded-sm shrink-0" />
                <input
                  value={item}
                  onChange={e => {
                    const items = [...block.items];
                    items[i] = e.target.value;
                    onUpdate({ items } as any);
                  }}
                  className="flex-1 text-sm bg-transparent border-none outline-none focus:bg-muted/30 rounded px-1 py-0.5"
                />
                <button
                  onClick={() => onUpdate({ items: block.items.filter((_, j) => j !== i) } as any)}
                  className="opacity-0 group-hover:opacity-100 print:hidden text-muted-foreground hover:text-red-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => onUpdate({ items: [...block.items, 'Новый пункт'] } as any)}
            className="text-xs text-primary hover:underline print:hidden flex items-center gap-1">
            <Plus className="w-3 h-3" /> Добавить пункт
          </button>
        </div>
      );
    case 'table':
      return (
        <div className="space-y-2">
          <input
            value={block.title}
            onChange={e => onUpdate({ title: e.target.value } as any)}
            className="w-full text-sm font-bold text-foreground bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1"
          />
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {block.columns.map((c, i) => (
                  <th key={i} className="border border-foreground/40 bg-muted/40 px-2 py-1 text-left">
                    <input
                      value={c}
                      onChange={e => {
                        const columns = [...block.columns];
                        columns[i] = e.target.value;
                        onUpdate({ columns } as any);
                      }}
                      className="w-full bg-transparent border-none outline-none font-semibold text-xs"
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="border border-foreground/40 px-2 py-1">
                      <input
                        value={cell}
                        onChange={e => {
                          const rows = block.rows.map(r => [...r]);
                          rows[ri][ci] = e.target.value;
                          onUpdate({ rows } as any);
                        }}
                        className="w-full bg-transparent border-none outline-none text-xs"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-2 print:hidden">
            <button
              onClick={() => onUpdate({
                columns: [...block.columns, 'Колонка'],
                rows: block.rows.map(r => [...r, '']),
              } as any)}
              className="text-xs text-primary hover:underline flex items-center gap-1">
              <Plus className="w-3 h-3" /> Колонка
            </button>
            <button
              onClick={() => onUpdate({
                rows: [...block.rows, block.columns.map(() => '')],
              } as any)}
              className="text-xs text-primary hover:underline flex items-center gap-1">
              <Plus className="w-3 h-3" /> Строка
            </button>
          </div>
        </div>
      );
    case 'signature':
      return (
        <div className="space-y-1 max-w-sm">
          <input
            value={block.label}
            onChange={e => onUpdate({ label: e.target.value } as any)}
            className="w-full text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-transparent border-none outline-none focus:bg-muted/30 rounded px-2 py-1"
          />
          <div className="border-b-2 border-foreground h-12" />
          <div className="text-[10px] text-muted-foreground px-2">подпись / дата</div>
        </div>
      );
    case 'divider':
      return <div className="h-px bg-foreground/40 my-2" />;
  }
};

/* ───────── Metrics editor ───────── */
const MetricsEditor: React.FC<{
  metrics: Metric[];
  onChange: (m: Metric[]) => void;
}> = ({ metrics, onChange }) => {
  const add = () => onChange([...metrics, { id: uid(), label: '', rule: '', weight: 1 }]);
  const update = (id: string, patch: Partial<Metric>) =>
    onChange(metrics.map(m => m.id === id ? { ...m, ...patch } : m));
  const remove = (id: string) => onChange(metrics.filter(m => m.id !== id));

  return (
    <div className="space-y-3 pt-2">
      <p className="text-xs text-muted-foreground">
        Задайте критерии оценивания (метрики) для этого блока. Например: «Точность ≥ 90% — Pass», «Время &lt; 5 мин — Pass».
      </p>
      {metrics.length === 0 && (
        <div className="text-center text-xs text-muted-foreground py-6 border-2 border-dashed border-border rounded-lg">
          Метрики не заданы
        </div>
      )}
      <div className="space-y-2">
        {metrics.map((m, i) => (
          <div key={m.id} className="rounded-lg border border-border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px]">Метрика #{i + 1}</Badge>
              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => remove(m.id)}>
                <X className="w-3.5 h-3.5 text-red-600" />
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_80px] gap-2">
              <Input
                value={m.label}
                onChange={e => update(m.id, { label: e.target.value })}
                placeholder="Название (напр. «Точность выполнения»)"
                className="h-8 text-xs"
              />
              <Input
                type="number"
                value={m.weight ?? 1}
                onChange={e => update(m.id, { weight: Number(e.target.value) || 0 })}
                placeholder="Вес"
                className="h-8 text-xs"
              />
            </div>
            <Textarea
              value={m.rule}
              onChange={e => update(m.id, { rule: e.target.value })}
              placeholder="Правило оценки (напр. «1–2 — Fail; 3 — Pass с замечанием; 4–5 — Pass»)"
              rows={2}
              className="text-xs"
            />
          </div>
        ))}
      </div>
      <Button size="sm" variant="outline" className="w-full gap-1.5" onClick={add}>
        <Plus className="w-3.5 h-3.5" /> Добавить метрику
      </Button>
    </div>
  );
};

export default CustomFormFreeBuilder;
