import React, { useState } from 'react';
import { FileText, Download, Plus, Calendar, X, Eye, ChevronDown, ChevronUp, Search, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { trainingPrograms, trainingGroups, users } from '@/data/mockData';

interface ReportType {
  key: string;
  title: string;
  description: string;
  filters: FilterField[];
}

interface FilterField {
  key: string;
  label: string;
  type: 'date' | 'select' | 'multiselect';
  options?: { value: string; label: string }[];
}

const programOptions = trainingPrograms.map(p => ({ value: p.id, label: p.name }));
const groupOptions = trainingGroups.map(g => ({ value: g.id, label: g.name }));
const cadetOptions = users.filter(u => u.role === 'cadet').map(u => ({ value: u.id, label: u.fullName }));

const reportTypes: ReportType[] = [
  {
    key: 'program_progress',
    title: 'Прогресс по программе',
    description: 'Отчёт о прохождении программы обучения по каждому пилоту',
    filters: [
      { key: 'dateFrom', label: 'Период с', type: 'date' },
      { key: 'dateTo', label: 'Период по', type: 'date' },
      { key: 'program', label: 'Программа', type: 'select', options: programOptions },
      { key: 'fields', label: 'Поля отчёта', type: 'multiselect', options: [
        { value: 'progress', label: 'Прогресс (%)' },
        { value: 'hours', label: 'Часы' },
        { value: 'tests', label: 'Результаты тестов' },
        { value: 'competencies', label: 'Компетенции' },
        { value: 'attendance', label: 'Посещаемость' },
      ]},
    ],
  },
  {
    key: 'group_progress',
    title: 'Прогресс по группе',
    description: 'Сводный отчёт по учебной группе',
    filters: [
      { key: 'dateFrom', label: 'Период с', type: 'date' },
      { key: 'dateTo', label: 'Период по', type: 'date' },
      { key: 'group', label: 'Группа', type: 'select', options: groupOptions },
      { key: 'fields', label: 'Поля отчёта', type: 'multiselect', options: [
        { value: 'avg_progress', label: 'Средний прогресс' },
        { value: 'completion', label: 'Завершённость' },
        { value: 'overdue', label: 'Просроченные темы' },
        { value: 'tests', label: 'Тесты' },
      ]},
    ],
  },
  {
    key: 'overdue_topics',
    title: 'Просроченные обязательные темы',
    description: 'Список просроченных обязательных тем обучения',
    filters: [
      { key: 'dateFrom', label: 'Период с', type: 'date' },
      { key: 'dateTo', label: 'Период по', type: 'date' },
      { key: 'scope', label: 'Область', type: 'select', options: [
        { value: 'all', label: 'Все курсанты' },
        ...cadetOptions.map(c => ({ value: `cadet_${c.value}`, label: c.label })),
        ...groupOptions.map(g => ({ value: `group_${g.value}`, label: `Группа: ${g.label}` })),
      ]},
    ],
  },
  {
    key: 'sim_completion',
    title: 'Завершение тренажёрных занятий',
    description: 'Статистика тренажёрных сессий по периодам',
    filters: [
      { key: 'dateFrom', label: 'Период с', type: 'date' },
      { key: 'dateTo', label: 'Период по', type: 'date' },
      { key: 'program', label: 'Программа', type: 'select', options: [{ value: 'all', label: 'Все программы' }, ...programOptions] },
    ],
  },
  {
    key: 'test_stats',
    title: 'Статистика тестов',
    description: 'Результаты тестирования по программам и группам',
    filters: [
      { key: 'dateFrom', label: 'Период с', type: 'date' },
      { key: 'dateTo', label: 'Период по', type: 'date' },
      { key: 'test', label: 'Тест', type: 'select', options: [
        { value: 'all', label: 'Все тесты' },
        { value: 'test-1', label: 'Общие знания A320' },
        { value: 'test-2', label: 'Системы B737' },
        { value: 'test-3', label: 'Аварийные процедуры' },
      ]},
      { key: 'group', label: 'Группа', type: 'select', options: [{ value: 'all', label: 'Все группы' }, ...groupOptions] },
    ],
  },
  {
    key: 'expiring_checks',
    title: 'Истекающие допуски',
    description: 'Проверки и допуски, срок которых истекает в ближайшие 30/60/90 дней',
    filters: [
      { key: 'horizon', label: 'Горизонт', type: 'select', options: [
        { value: '30', label: '30 дней' },
        { value: '60', label: '60 дней' },
        { value: '90', label: '90 дней' },
      ]},
    ],
  },
  {
    key: 'unvalidated',
    title: 'Записи без валидации',
    description: 'Список завершённых тем, не прошедших валидацию инструктором',
    filters: [
      { key: 'dateFrom', label: 'Период с', type: 'date' },
      { key: 'dateTo', label: 'Период по', type: 'date' },
    ],
  },
];

interface ArchivedReport {
  id: string;
  reportType: string;
  title: string;
  createdAt: string;
  createdBy: string;
  filters: string;
}

const mockArchive: ArchivedReport[] = [
  { id: 'ar-1', reportType: 'program_progress', title: 'Прогресс A320 Initial — Q1 2025', createdAt: '2025-04-01', createdBy: 'Иванова М.Д.', filters: 'A320 Initial Type Rating, 01.01–31.03.2025' },
  { id: 'ar-2', reportType: 'group_progress', title: 'Группа A320-INIT-G1 — Март', createdAt: '2025-03-31', createdBy: 'Иванова М.Д.', filters: 'A320-INIT-G1, 01.03–31.03.2025' },
  { id: 'ar-3', reportType: 'test_stats', title: 'Статистика тестов — Q1 2025', createdAt: '2025-04-02', createdBy: 'Петров А.С.', filters: 'Все тесты, все группы, 01.01–31.03.2025' },
  { id: 'ar-4', reportType: 'overdue_topics', title: 'Просрочки — Апрель 2025', createdAt: '2025-04-10', createdBy: 'Иванова М.Д.', filters: 'Все курсанты, 01.04–10.04.2025' },
  { id: 'ar-5', reportType: 'expiring_checks', title: 'Истекающие допуски — 90 дней', createdAt: '2025-04-05', createdBy: 'Петров А.С.', filters: 'Горизонт 90 дней' },
];

const Reports: React.FC = () => {
  const [expandedReport, setExpandedReport] = useState<string | null>(null);
  const [filterValues, setFilterValues] = useState<Record<string, Record<string, string>>>({});
  const [multiSelectValues, setMultiSelectValues] = useState<Record<string, Record<string, string[]>>>({});
  const [previewReport, setPreviewReport] = useState<string | null>(null);

  const getFilterValue = (reportKey: string, filterKey: string) =>
    filterValues[reportKey]?.[filterKey] || '';

  const setFilterValue = (reportKey: string, filterKey: string, value: string) => {
    setFilterValues(prev => ({
      ...prev,
      [reportKey]: { ...prev[reportKey], [filterKey]: value },
    }));
  };

  const getMultiSelect = (reportKey: string, filterKey: string) =>
    multiSelectValues[reportKey]?.[filterKey] || [];

  const toggleMultiSelect = (reportKey: string, filterKey: string, value: string) => {
    setMultiSelectValues(prev => {
      const current = prev[reportKey]?.[filterKey] || [];
      const next = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value];
      return { ...prev, [reportKey]: { ...prev[reportKey], [filterKey]: next } };
    });
  };

  const handleGenerate = (report: ReportType, format: 'pdf' | 'excel' | 'preview') => {
    if (format === 'preview') {
      setPreviewReport(report.key);
      toast.success(`Предпросмотр отчёта "${report.title}" формируется...`);
      return;
    }
    toast.success(`Отчёт "${report.title}" (${format.toUpperCase()}) формируется...`);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Отчёты</h1>
          <p className="text-muted-foreground mt-1">Выберите тип отчёта, настройте параметры и сформируйте</p>
        </div>
      </div>

      {/* Report types with inline filters */}
      <div className="grid gap-3 mb-8">
        {reportTypes.map((r) => {
          const isExpanded = expandedReport === r.key;
          return (
            <div key={r.key} className="bg-card rounded-xl card-shadow overflow-hidden">
              {/* Header row */}
              <div
                className={cn("p-4 flex items-center gap-4 cursor-pointer transition-colors hover:bg-muted/30", isExpanded && "border-b border-border")}
                onClick={() => setExpandedReport(isExpanded ? null : r.key)}
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{r.title}</h3>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                </div>
                {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              </div>

              {/* Expanded filters */}
              {isExpanded && (
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {r.filters.map(f => (
                      <div key={f.key}>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">{f.label}</label>
                        {f.type === 'date' && (
                          <Input
                            type="date"
                            value={getFilterValue(r.key, f.key)}
                            onChange={e => setFilterValue(r.key, f.key, e.target.value)}
                            className="h-9 text-sm"
                          />
                        )}
                        {f.type === 'select' && (
                          <select
                            value={getFilterValue(r.key, f.key)}
                            onChange={e => setFilterValue(r.key, f.key, e.target.value)}
                            className="w-full h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground"
                          >
                            <option value="">— Выбрать —</option>
                            {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        )}
                        {f.type === 'multiselect' && (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {f.options?.map(o => {
                              const selected = getMultiSelect(r.key, f.key).includes(o.value);
                              return (
                                <button
                                  key={o.value}
                                  onClick={() => toggleMultiSelect(r.key, f.key, o.value)}
                                  className={cn(
                                    "text-xs px-2.5 py-1 rounded-full border transition-colors",
                                    selected
                                      ? "bg-primary text-primary-foreground border-primary"
                                      : "bg-card text-muted-foreground border-border hover:border-primary/50"
                                  )}
                                >
                                  {o.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 justify-end pt-2 border-t border-border">
                    <Button variant="outline" size="sm" className="rounded-lg text-xs" onClick={() => handleGenerate(r, 'preview')}>
                      <Eye className="w-3.5 h-3.5 mr-1" />Предпросмотр
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-lg text-xs" onClick={() => handleGenerate(r, 'pdf')}>
                      <Download className="w-3.5 h-3.5 mr-1" />PDF
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-lg text-xs" onClick={() => handleGenerate(r, 'excel')}>
                      <Download className="w-3.5 h-3.5 mr-1" />Excel
                    </Button>
                  </div>
                </div>
              )}

              {/* Preview stub */}
              {previewReport === r.key && isExpanded && (
                <div className="border-t border-border p-4 bg-muted/10">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-foreground">Предпросмотр: {r.title}</h4>
                    <Button variant="ghost" size="sm" onClick={() => setPreviewReport(null)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="bg-card rounded-lg border border-border p-6 min-h-[200px]">
                    <div className="text-center text-muted-foreground space-y-2">
                      <FileText className="w-10 h-10 mx-auto opacity-40" />
                      <p className="text-sm">Предпросмотр отчёта «{r.title}»</p>
                      <p className="text-xs">Данные будут отображены согласно выбранным фильтрам</p>
                      {/* Mock table preview */}
                      <div className="mt-4 text-left">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-border">
                              <th className="text-left py-2 px-2 text-muted-foreground">Курсант</th>
                              <th className="text-left py-2 px-2 text-muted-foreground">Программа</th>
                              <th className="text-left py-2 px-2 text-muted-foreground">Прогресс</th>
                              <th className="text-left py-2 px-2 text-muted-foreground">Статус</th>
                            </tr>
                          </thead>
                          <tbody>
                            {users.filter(u => u.role === 'cadet').slice(0, 5).map(u => (
                              <tr key={u.id} className="border-b border-border/50">
                                <td className="py-2 px-2 text-foreground">{u.fullName}</td>
                                <td className="py-2 px-2 text-muted-foreground">{trainingPrograms.find(p => p.id === u.assignedProgramId)?.code || '—'}</td>
                                <td className="py-2 px-2">
                                  <div className="w-16 bg-muted rounded-full h-1.5">
                                    <div className="bg-primary h-1.5 rounded-full" style={{ width: `${Math.floor(Math.random() * 60 + 30)}%` }} />
                                  </div>
                                </td>
                                <td className="py-2 px-2">
                                  <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">В процессе</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Archive section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Archive className="w-4 h-4 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">Архив отчётов</h2>
          <span className="text-xs text-muted-foreground ml-1">({mockArchive.length})</span>
        </div>
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Отчёт</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Параметры</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Создан</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Автор</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Действия</th>
                </tr>
              </thead>
              <tbody>
                {mockArchive.map(a => (
                  <tr key={a.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-foreground font-medium">{a.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px] truncate">{a.filters}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{a.createdAt}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{a.createdBy}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success(`Открываем "${a.title}"...`)}>
                          <Eye className="w-3.5 h-3.5 mr-1" />Просмотр
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success(`Скачиваем "${a.title}" (PDF)...`)}>
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
