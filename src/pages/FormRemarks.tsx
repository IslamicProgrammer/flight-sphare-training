import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { users } from '@/data/mockData';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, MessageSquare, Search, Eye, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

const FORM_INFO: Record<string, { title: string; subtitle: string; recordPath: string }> = {
  pilot: { title: 'Pilot Competence', subtitle: 'Замечания инструкторов в формах базовых компетенций', recordPath: '/competencies/pilot-competence/create' },
  instructor: { title: 'Instructor Competence', subtitle: 'Замечания по проверкам пилотов-инструкторов', recordPath: '/competencies/instructor-competence/create' },
  opclpc: { title: 'OPC/LPC', subtitle: 'Замечания по тренажёрным проверкам', recordPath: '/competencies/exam/create' },
};

type Severity = 'info' | 'warn' | 'critical';

type Remark = {
  id: string;
  date: string;
  pilotName: string;
  pilotId: string;
  instructorName: string;
  instructorId: string;
  section: string;
  comment: string;
  severity: Severity;
};

const FORM_NAMES: Record<string, string> = {
  pilot: 'Pilot Competence',
  instructor: 'Instructor Competence',
  opclpc: 'OPC/LPC',
};
const FORM_KEYS = ['pilot', 'instructor', 'opclpc'] as const;

const SAMPLE_COMMENTS = [
  'Требуется улучшение взаимодействия с экипажем при выполнении нестандартных процедур. Рекомендуется проработка CRM на следующем брифинге.',
  'Хорошая ситуационная осведомлённость, чёткая работа с FMS. Замечаний нет.',
  'При выполнении ухода на второй круг наблюдалась задержка в принятии решения. Необходима дополнительная отработка на тренажёре.',
  'Отличная работа по управлению рабочей нагрузкой в условиях высокой интенсивности. Рекомендую продолжать.',
  'Замечание по коммуникации с ATC: использование нестандартной фразеологии. Рекомендую повторить раздел RT.',
  'Уверенное выполнение прецизионного захода. Параметры стабилизации выдержаны полностью.',
  'При имитации отказа двигателя на взлёте — корректные действия согласно QRH, но с задержкой 2-3 сек.',
  'Необходимо обратить внимание на mass & balance расчёты — допущена ошибка в распределении груза.',
  'Хорошее лидерство при разборе нештатной ситуации. Грамотно делегировал задачи второму пилоту.',
  'Проблемы с интерпретацией weather radar в зоне грозовой деятельности. Рекомендую дополнительный брифинг.',
];

function generateRemarks(formKey: string): Remark[] {
  const cadets = users.filter(u => u.role === 'cadet').slice(0, 12);
  const instructors = users.filter(u => u.role === 'instructor').slice(0, 6);
  if (instructors.length === 0 || cadets.length === 0) return [];
  const dates = ['2025-01-15', '2025-03-09', '2025-04-22', '2025-06-21', '2025-09-13', '2025-11-08', '2025-12-02', '2026-01-19', '2026-02-18', '2026-03-25', '2026-04-10'];
  const remarks: Remark[] = [];
  let id = 1;
  cadets.forEach((p, pi) => {
    dates.forEach((d, di) => {
      if ((pi + di) % 2 === 0) return;
      const inst = instructors[(pi + di) % instructors.length];
      const fk = FORM_KEYS[(pi * 3 + di) % FORM_KEYS.length];
      const com = SAMPLE_COMMENTS[(pi * 7 + di * 5) % SAMPLE_COMMENTS.length];
      const sevIdx = (pi + di) % 5;
      const severity: Severity = sevIdx === 0 ? 'critical' : sevIdx <= 2 ? 'warn' : 'info';
      remarks.push({
        id: `R${id++}`,
        date: d,
        pilotName: p.fullName,
        pilotId: p.id,
        instructorName: inst.fullName,
        instructorId: inst.id,
        section: FORM_NAMES[fk],
        comment: com,
        severity,
      });
    });
  });
  const scoped = FORM_NAMES[formKey]
    ? remarks.filter(r => r.section === FORM_NAMES[formKey])
    : remarks;
  return scoped.sort((a, b) => b.date.localeCompare(a.date));
}

const sevDot = (s: Severity) =>
  s === 'critical' ? 'bg-red-500' : s === 'warn' ? 'bg-amber-500' : 'bg-sky-500';

const sevLabel = (s: Severity) =>
  s === 'critical' ? 'Критично' : s === 'warn' ? 'Внимание' : 'Информация';

const FormRemarks: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const formKey = params.get('form') || 'pilot';
  const info = FORM_INFO[formKey] || FORM_INFO.pilot;

  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('2025-01-01');
  const [to, setTo] = useState('2026-12-31');
  const [severity, setSeverity] = useState<'all' | Severity>('all');
  const [opened, setOpened] = useState<Remark | null>(null);

  const initial = useMemo(() => generateRemarks(formKey), [formKey]);
  // Manual severity overrides (set by user via dropdown)
  const [overrides, setOverrides] = useState<Record<string, Severity>>({});

  const allRemarks = useMemo(
    () => initial.map(r => ({ ...r, severity: overrides[r.id] ?? r.severity })),
    [initial, overrides],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRemarks.filter(r => {
      if (r.date < from || r.date > to) return false;
      if (severity !== 'all' && r.severity !== severity) return false;
      if (q && !(
        r.pilotName.toLowerCase().includes(q) ||
        r.instructorName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        r.section.toLowerCase().includes(q)
      )) return false;
      return true;
    });
  }, [allRemarks, search, from, to, severity]);

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-primary" />
            Замечания — {info.title}
          </h1>
          <p className="text-muted-foreground text-sm">{info.subtitle}</p>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <label className="text-xs text-muted-foreground mb-1 block">Поиск (пилот, инструктор, текст)</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск..." className="h-9 pl-8" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-muted-foreground mb-1 block">С</label>
            <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="h-9" />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-muted-foreground mb-1 block">По</label>
            <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="h-9" />
          </div>
          <div className="md:col-span-4">
            <label className="text-xs text-muted-foreground mb-1 block">Уровень важности</label>
            <div className="flex gap-1">
              {(['all', 'critical', 'warn', 'info'] as const).map(s => (
                <Button key={s} size="sm" variant={severity === s ? 'default' : 'outline'} onClick={() => setSeverity(s)}
                  className="h-9 flex-1 text-xs">
                  {s === 'all' ? 'Все' : sevLabel(s)}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
          <span>Найдено: <strong className="text-foreground">{filtered.length}</strong> замечаний</span>
          <div className="flex gap-3">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Критично: {filtered.filter(r => r.severity === 'critical').length}</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Внимание: {filtered.filter(r => r.severity === 'warn').length}</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" /> Инфо: {filtered.filter(r => r.severity === 'info').length}</span>
          </div>
        </div>
      </Card>

      {/* Compact list */}
      <Card className="overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-muted/50 border-b border-border text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          <div className="col-span-3">Пилот / Инструктор</div>
          <div className="col-span-1">Дата</div>
          <div className="col-span-6">Замечание</div>
          <div className="col-span-2 text-right">Уровень / Действия</div>
        </div>

        {filtered.length === 0 && (
          <div className="p-10 text-center">
            <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-muted-foreground text-sm">Замечания не найдены</p>
          </div>
        )}

        <div className="divide-y divide-border">
          {filtered.map(r => (
            <div
              key={r.id}
              className="grid grid-cols-12 gap-2 px-3 py-2 items-center text-sm hover:bg-muted/30 transition-colors"
            >
              {/* Pilot / Instructor */}
              <div className="col-span-3 min-w-0">
                <div className="font-medium text-foreground truncate text-xs">{r.pilotName}</div>
                <div className="text-[11px] text-muted-foreground truncate">↳ {r.instructorName}</div>
              </div>

              {/* Date */}
              <div className="col-span-1 text-xs text-muted-foreground whitespace-nowrap">
                {new Date(r.date).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' })}
              </div>

              {/* Comment text */}
              <div className="col-span-6 text-xs text-foreground/90 truncate" title={r.comment}>
                {r.comment}
              </div>

              {/* Severity dot dropdown + open button */}
              <div className="col-span-2 flex items-center justify-end gap-1.5">
                <Select
                  value={r.severity}
                  onValueChange={(v) => setOverrides(p => ({ ...p, [r.id]: v as Severity }))}
                >
                  <SelectTrigger className="h-7 w-7 p-0 border-0 bg-transparent focus:ring-0 shadow-none [&>svg]:hidden justify-center" aria-label="Уровень важности">
                    <span className={cn('w-3.5 h-3.5 rounded-full border border-border', sevDot(r.severity))} />
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="critical">
                      <span className="inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Критично</span>
                    </SelectItem>
                    <SelectItem value="warn">
                      <span className="inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Внимание</span>
                    </SelectItem>
                    <SelectItem value="info">
                      <span className="inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Информация</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setOpened(r)}
                  aria-label="Открыть полный текст"
                >
                  <Eye className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Full text dialog */}
      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpened(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              Замечание {opened?.id}
            </DialogTitle>
          </DialogHeader>
          {opened && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Пилот</p>
                  <p className="font-medium">{opened.pilotName}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Инструктор</p>
                  <p className="font-medium">{opened.instructorName}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Дата</p>
                  <p className="font-medium">{new Date(opened.date).toLocaleDateString('ru-RU')}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Раздел</p>
                  <p className="font-medium">{opened.section}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10px] text-muted-foreground uppercase mb-1">Уровень важности</p>
                  <span className="inline-flex items-center gap-2 text-sm">
                    <span className={cn('w-3 h-3 rounded-full', sevDot(opened.severity))} />
                    {sevLabel(opened.severity)}
                  </span>
                </div>
              </div>
              <div className="bg-muted/40 rounded-lg p-4 border border-border">
                <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                  {opened.comment}
                </p>
              </div>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`${info.recordPath}?pilotId=${opened.pilotId}&date=${opened.date}`)}
                >
                  <ExternalLink className="w-4 h-4 mr-1.5" />
                  Просмотреть оригинальную запись
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FormRemarks;
