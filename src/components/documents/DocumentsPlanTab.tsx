import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, ChevronDown, ChevronRight, Copy, Download, Filter, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export type DocCol = { keys: string[]; prefix: string; label: string; hasNumber: boolean };

export interface DocRow {
  id: string;
  tab_number: string | null;
  position: string | null;
  full_name: string;
  [key: string]: any;
}

interface Props {
  visibleCats: string[];
  labels: Record<string, string>;
  docColsFor: Record<string, DocCol[]>;
  data: Record<string, DocRow[]>;
}

const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

function getDurationMonths(label: string): number | null {
  const m = label.match(/\((\d+)\s*(год|года|лет|мес)/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  if (/мес/i.test(m[2])) return n;
  return n * 12;
}

function addMonths(dateStr: string, months: number): string | null {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const mo = d.getMonth();
  const day = d.getDate();
  const targetMonth = mo + months;
  const targetY = y + Math.floor(targetMonth / 12);
  const targetM = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(targetY, targetM + 1, 0).getDate();
  const finalDay = Math.min(day, lastDay);
  const dt = new Date(targetY, targetM, finalDay);
  return dt.toISOString().slice(0, 10);
}

function formatDate(s: string | null | undefined): string {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

interface PlanItem {
  cat: string;
  rowId: string;
  full_name: string;
  position: string;
  tab_number: string;
  docLabel: string;
  currentExpiry: string;
  plannedDate: string;
}

const DocumentsPlanTab: React.FC<Props> = ({ visibleCats, labels, docColsFor, data }) => {
  const nowYear = new Date().getFullYear();
  const nowMonth = new Date().getMonth();
  const [year, setYear] = useState<number>(nowYear);
  const [openMonths, setOpenMonths] = useState<Record<number, boolean>>(() => ({ [nowMonth]: true }));
  const [disciplineFilter, setDisciplineFilter] = useState<Set<string>>(new Set());
  const [showFilter, setShowFilter] = useState(false);

  const isNextYearMode = year > nowYear;

  // All unique discipline labels across visible categories
  const allDisciplines = useMemo(() => {
    const set = new Set<string>();
    for (const cat of visibleCats) {
      for (const dc of (docColsFor[cat] || [])) set.add(dc.label);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'));
  }, [visibleCats, docColsFor]);

  const items = useMemo<PlanItem[]>(() => {
    const out: PlanItem[] = [];
    for (const cat of visibleCats) {
      const cols = docColsFor[cat] || [];
      for (const row of (data[cat] || [])) {
        for (const dc of cols) {
          if (disciplineFilter.size > 0 && !disciplineFilter.has(dc.label)) continue;
          const exp: string | null | undefined = row[`${dc.prefix}_expiry_date`];
          if (!exp) continue;
          let plannedDate: string | null = null;
          if (!isNextYearMode) {
            const d = new Date(exp);
            if (isNaN(d.getTime()) || d.getFullYear() !== year) continue;
            plannedDate = exp;
          } else {
            const months = getDurationMonths(dc.label);
            if (months == null) continue;
            const projected = addMonths(exp, months);
            if (!projected) continue;
            const pd = new Date(projected);
            if (pd.getFullYear() !== year) continue;
            plannedDate = projected;
          }
          if (!plannedDate) continue;
          out.push({
            cat,
            rowId: row.id,
            full_name: row.full_name,
            position: row.position || '',
            tab_number: row.tab_number || '',
            docLabel: dc.label,
            currentExpiry: exp,
            plannedDate,
          });
        }
      }
    }
    return out.sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  }, [visibleCats, docColsFor, data, year, isNextYearMode, disciplineFilter]);

  const byMonth = useMemo(() => {
    const map: Record<number, PlanItem[]> = {};
    for (let i = 0; i < 12; i++) map[i] = [];
    for (const it of items) {
      const d = new Date(it.plannedDate);
      if (isNaN(d.getTime())) continue;
      map[d.getMonth()].push(it);
    }
    return map;
  }, [items]);

  // Months to display: hide past months when viewing the current year
  const visibleMonths = useMemo(() => {
    const all = MONTHS_RU.map((_, i) => i);
    if (year === nowYear) return all.filter(i => i >= nowMonth);
    if (year < nowYear) return [];
    return all;
  }, [year, nowYear, nowMonth]);

  const toggleMonth = (m: number) => setOpenMonths(s => ({ ...s, [m]: !s[m] }));
  const toggleDiscipline = (lbl: string) => setDisciplineFilter(s => {
    const next = new Set(s);
    if (next.has(lbl)) next.delete(lbl); else next.add(lbl);
    return next;
  });

  const years = [nowYear, nowYear + 1, nowYear + 2];

  const exportRows = (): string[][] => {
    const header = ['Месяц', 'Дата', 'ФИО', 'Таб.№', 'Должность', 'Категория', 'Документ'];
    const rows: string[][] = [header];
    for (const mi of visibleMonths) {
      for (const it of byMonth[mi]) {
        rows.push([
          `${MONTHS_RU[mi]} ${year}`,
          formatDate(it.plannedDate),
          it.full_name,
          it.tab_number,
          it.position,
          labels[it.cat] || it.cat,
          it.docLabel,
        ]);
      }
    }
    return rows;
  };

  const handleCopy = async () => {
    const rows = exportRows();
    const tsv = rows.map(r => r.join('\t')).join('\n');
    try {
      await navigator.clipboard.writeText(tsv);
      toast({ title: 'Скопировано', description: `Строк: ${rows.length - 1}. Вставьте в Excel или Google Sheets.` });
    } catch (e: any) {
      toast({ title: 'Ошибка копирования', description: e?.message || 'Clipboard недоступен', variant: 'destructive' });
    }
  };

  const handlePdf = () => {
    const rows = exportRows();
    const body = rows.slice(1);
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const title = `План продлений / переподготовки — ${year}`;
    doc.setFontSize(14);
    doc.text(title, 40, 36);
    doc.setFontSize(9);
    const subtitle = [
      `Категории: ${visibleCats.map(c => labels[c] || c).join(', ')}`,
      disciplineFilter.size > 0 ? `Фильтр: ${Array.from(disciplineFilter).join('; ')}` : 'Фильтр: все дисциплины',
      `Всего позиций: ${body.length}`,
    ].join('   |   ');
    doc.text(subtitle, 40, 52);

    autoTable(doc, {
      startY: 64,
      head: [rows[0]],
      body,
      styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      columnStyles: {
        0: { cellWidth: 80 },
        1: { cellWidth: 60 },
        2: { cellWidth: 160 },
        3: { cellWidth: 50 },
        4: { cellWidth: 110 },
        5: { cellWidth: 90 },
        6: { cellWidth: 'auto' },
      },
      didDrawPage: (data) => {
        const pageCount = (doc as any).internal.getNumberOfPages();
        const pageStr = `Стр. ${data.pageNumber} / ${pageCount}`;
        doc.setFontSize(8);
        doc.text(pageStr, doc.internal.pageSize.getWidth() - 60, doc.internal.pageSize.getHeight() - 16);
      },
    });

    doc.save(`plan_${year}.pdf`);
  };

  return (
    <div className="px-6 py-4 max-w-[1600px] mx-auto space-y-4">
      <Card className="p-4">
        <div className="flex items-center flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="font-semibold">План продлений / переподготовки</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            <Button size="sm" variant="outline" onClick={handleCopy}>
              <Copy className="w-3.5 h-3.5 mr-1.5" /> Копировать
            </Button>
            <Button size="sm" variant="outline" onClick={handlePdf}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Скачать PDF
            </Button>
            <Button
              size="sm"
              variant={showFilter || disciplineFilter.size > 0 ? 'default' : 'outline'}
              onClick={() => setShowFilter(v => !v)}
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Дисциплины {disciplineFilter.size > 0 ? `(${disciplineFilter.size})` : ''}
            </Button>
            <span className="text-sm text-muted-foreground ml-2">Год:</span>
            {years.map(y => (
              <Button
                key={y}
                size="sm"
                variant={year === y ? 'default' : 'outline'}
                onClick={() => setYear(y)}
              >
                {y}
                {y === nowYear ? ' (текущий)' : y === nowYear + 1 ? ' (следующий)' : ''}
              </Button>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-2">
          {isNextYearMode
            ? `Прогноз: дата окончания текущего документа + срок действия из названия колонки (напр., Гос.язык 24.04.2029 + 3 года = 24.04.2032).`
            : `Документы, срок действия которых заканчивается в ${year} году. Прошедшие месяцы скрыты.`}
          {' '}Всего: <b>{items.length}</b>.
        </p>

        {showFilter && (
          <div className="mt-3 border-t pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium">Выберите дисциплины</span>
              {disciplineFilter.size > 0 && (
                <button
                  type="button"
                  onClick={() => setDisciplineFilter(new Set())}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Сбросить
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allDisciplines.map(lbl => {
                const active = disciplineFilter.has(lbl);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => toggleDiscipline(lbl)}
                    className={cn(
                      'text-xs px-2 py-1 rounded-md border transition',
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background hover:bg-muted border-border'
                    )}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {visibleMonths.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Для выбранного года нет будущих месяцев.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleMonths.map((mi) => {
            const list = byMonth[mi];
            const open = !!openMonths[mi];
            const isCurMonth = !isNextYearMode && year === nowYear && mi === nowMonth;
            return (
              <Card key={mi} className={cn('overflow-hidden', isCurMonth && 'ring-2 ring-primary')}>
                <button
                  type="button"
                  onClick={() => toggleMonth(mi)}
                  className="w-full px-4 py-3 flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition"
                >
                  <div className="flex items-center gap-2">
                    {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    <span className="font-medium">{MONTHS_RU[mi]} {year}</span>
                  </div>
                  <Badge variant={list.length > 0 ? 'default' : 'secondary'}>
                    {list.length}
                  </Badge>
                </button>
                {open && (
                  <div className="divide-y">
                    {list.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-muted-foreground">Нет позиций</div>
                    ) : (
                      list.map((it, idx) => (
                        <div key={`${it.rowId}-${it.docLabel}-${idx}`} className="px-4 py-2.5 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-medium truncate">{it.full_name}</div>
                              <div className="text-xs text-muted-foreground truncate">
                                {[it.tab_number, it.position, labels[it.cat]].filter(Boolean).join(' · ')}
                              </div>
                              <div className="text-xs mt-1">
                                <span className="text-muted-foreground">Документ: </span>
                                <span className="font-medium">{it.docLabel}</span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-xs font-semibold">{formatDate(it.plannedDate)}</div>
                              {isNextYearMode && (
                                <div className="text-[10px] text-muted-foreground">
                                  тек.: {formatDate(it.currentExpiry)}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DocumentsPlanTab;
