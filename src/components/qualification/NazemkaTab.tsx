import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { format, parseISO, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Upload, CalendarIcon, Filter, Search, Trash2, FolderOpen, Plane, FileSpreadsheet, BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Group = 'all' | 'airbus' | 'boeing';
type Kind = 'executed' | 'planned';

interface GTRecord {
  id: string;
  upload_id: string | null;
  aircraft_group: string;
  kind: string;
  full_name: string;
  tab_number: string | null;
  position: string | null;
  event_name: string | null;
  event_date: string | null;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  work_time: string | null;
  organization: string | null;
  note: string | null;
}

interface GTUpload {
  id: string;
  file_name: string;
  aircraft_group: string;
  kind: string;
  period_from: string | null;
  period_to: string | null;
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

const parseExcelTime = (v: any): string | null => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') {
    // Excel time as fraction of day
    const totalSec = Math.round(v * 86400);
    const h = Math.floor(totalSec / 3600) % 24;
    const m = Math.floor((totalSec % 3600) / 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const s = String(v).trim();
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  return s || null;
};

const fmtDate = (s: string | null) => {
  if (!s) return '—';
  try { return format(parseISO(s), 'dd.MM.yyyy'); } catch { return s; }
};

const GROUP_LABEL: Record<Group, string> = { all: 'Все', airbus: 'Airbus', boeing: 'Boeing' };
const KIND_LABEL: Record<Kind, string> = { executed: 'Исполнено', planned: 'План' };

interface KindViewProps {
  kind: Kind;
  records: GTRecord[];
  uploads: GTUpload[];
  onDeleteUpload: (id: string) => Promise<void>;
  calendarView: 'month' | 'year';
  setCalendarView: (v: 'month' | 'year') => void;
}

const MONTH_NAMES = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

const KindView: React.FC<KindViewProps> = ({ kind, records, uploads, onDeleteUpload, calendarView, setCalendarView }) => {
  // (top search/event/note filters removed — same filters exist above the table)
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const d = new Date(); d.setDate(1); return d;
  });
  const [openDay, setOpenDay] = useState<string | null>(null);
  // Independent filters for the list below
  const [listSearch, setListSearch] = useState('');
  const [listEventFilter, setListEventFilter] = useState<string>('all');
  const [listNoteFilter, setListNoteFilter] = useState<string>('all');
  const [listDateFrom, setListDateFrom] = useState<Date | undefined>();
  const [listDateTo, setListDateTo] = useState<Date | undefined>();

  const eventNames = useMemo(() => {
    const set = new Set<string>();
    records.forEach(r => { if (r.event_name) set.add(r.event_name); });
    return Array.from(set).sort();
  }, [records]);

  const noteValues = useMemo(() => {
    const set = new Set<string>();
    records.forEach(r => { if (r.note && r.note.trim()) set.add(r.note.trim()); });
    return Array.from(set).sort();
  }, [records]);

  // Calendar source — no top filters anymore
  const baseFiltered = records;

  // Records grouped by day key 'yyyy-MM-dd'
  const recordsByDay = useMemo(() => {
    const map = new Map<string, GTRecord[]>();
    baseFiltered.forEach(r => {
      if (!r.event_date) return;
      if (!map.has(r.event_date)) map.set(r.event_date, []);
      map.get(r.event_date)!.push(r);
    });
    return map;
  }, [baseFiltered]);

  // List-specific filtering (independent of calendar filters)
  const listFiltered = useMemo(() => {
    const q = norm(listSearch);
    const fromKey = listDateFrom ? `${listDateFrom.getFullYear()}-${String(listDateFrom.getMonth()+1).padStart(2,'0')}-${String(listDateFrom.getDate()).padStart(2,'0')}` : null;
    const toKey = listDateTo ? `${listDateTo.getFullYear()}-${String(listDateTo.getMonth()+1).padStart(2,'0')}-${String(listDateTo.getDate()).padStart(2,'0')}` : null;
    return records.filter(r => {
      if (listEventFilter !== 'all' && r.event_name !== listEventFilter) return false;
      if (listNoteFilter !== 'all' && (r.note || '').trim() !== listNoteFilter) return false;
      if (q && !norm(r.full_name).includes(q)) return false;
      if (fromKey && (!r.event_date || r.event_date < fromKey)) return false;
      if (toKey && (!r.event_date || r.event_date > toKey)) return false;
      return true;
    });
  }, [records, listSearch, listEventFilter, listNoteFilter, listDateFrom, listDateTo]);

  // Build month grid — only as many weeks as needed (no trailing empty week)
  const monthGrid = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const weeksNeeded = Math.ceil((offset + daysInMonth) / 7);
    const start = new Date(y, m, 1 - offset);
    const weeks: Date[][] = [];
    const cur = new Date(start);
    for (let w = 0; w < weeksNeeded; w++) {
      const week: Date[] = [];
      for (let d = 0; d < 7; d++) {
        week.push(new Date(cur));
        cur.setDate(cur.getDate() + 1);
      }
      weeks.push(week);
    }
    return weeks;
  }, [viewMonth]);

  const today = new Date();
  const prevMonth = () => setViewMonth(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setViewMonth(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const goToday = () => { const d = new Date(); d.setDate(1); setViewMonth(d); };

  const fmtKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const weekdayLabels = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];

  // People in currently opened day
  const dayRecords = openDay ? (recordsByDay.get(openDay) || []) : [];
  // Monthly total
  const monthTotal = useMemo(() => {
    let n = 0;
    monthGrid.flat().forEach(d => {
      if (d.getMonth() === viewMonth.getMonth()) n += (recordsByDay.get(fmtKey(d))?.length || 0);
    });
    return n;
  }, [monthGrid, recordsByDay, viewMonth]);

  return (
    <div className="space-y-4">


      {/* Calendar — month / year view */}
      {calendarView === 'month' ? (
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={prevMonth} className="h-8 px-2">‹ Пред.</Button>
          <div className="flex items-center gap-3">
            <span className="font-semibold capitalize text-base">
              {format(viewMonth, 'LLLL yyyy', { locale: ru })}
            </span>
            <Badge variant="secondary" className="text-xs">всего {monthTotal} чел.</Badge>
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={goToday}>Сегодня</Button>
          </div>
          <Button variant="ghost" size="sm" onClick={nextMonth} className="h-8 px-2">След. ›</Button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 mb-1.5">
          {weekdayLabels.map((w, i) => (
            <div key={i} className={cn(
              'text-xs text-center text-muted-foreground font-medium py-1',
              i >= 5 && 'text-destructive/70',
            )}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {monthGrid.flat().map((d, i) => {
            const inMonth = d.getMonth() === viewMonth.getMonth();
            const key = fmtKey(d);
            const list = recordsByDay.get(key) || [];
            const count = list.length;
            const isToday = isSameDay(d, today);
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            // Group people by event type within the day
            const byEvent = new Map<string, number>();
            list.forEach(r => {
              const k = r.event_name || 'Без названия';
              byEvent.set(k, (byEvent.get(k) || 0) + 1);
            });
            const eventEntries = Array.from(byEvent.entries()).sort((a, b) => b[1] - a[1]);
            return (
              <button
                key={i}
                type="button"
                onClick={() => count > 0 && setOpenDay(key)}
                style={{ borderRadius: 0 }}
                className={cn(
                  'h-[120px] rounded-none border p-2 text-left flex flex-col transition relative overflow-hidden',
                  !inMonth && 'opacity-40',
                  count > 0 ? 'cursor-pointer hover:border-primary hover:shadow-sm hover:bg-primary/5' : 'cursor-default',
                  isToday && 'border-primary',
                  !isToday && count > 0 && inMonth && 'border-primary/30 bg-primary/5',
                  !isToday && count === 0 && 'border-border',
                  isWeekend && count === 0 && 'bg-muted/30',
                )}
              >
                <div className="flex items-center justify-between shrink-0">
                  <span className={cn(
                    'text-sm',
                    isToday && 'font-bold text-primary',
                    isWeekend && !isToday && 'text-destructive/70',
                  )}>{d.getDate()}</span>
                  {count > 0 && (
                    <Badge variant={isToday ? 'default' : 'secondary'} className="h-5 px-1.5 text-[10px]">
                      {count}
                    </Badge>
                  )}
                </div>
                {count > 0 && inMonth && (
                  <ul className="mt-1 space-y-0.5 text-[10px] leading-tight overflow-hidden">
                    {eventEntries.slice(0, 3).map(([name, n], idx) => (
                      <li key={idx} className="flex items-start gap-1">
                        <span className="truncate flex-1 text-foreground/85" title={name}>{name}</span>
                        <span className="font-semibold text-primary shrink-0">{n}</span>
                      </li>
                    ))}
                    {eventEntries.length > 3 && (
                      <li className="text-primary font-medium">+ ещё {eventEntries.length - 3}</li>
                    )}
                  </ul>
                )}
              </button>

            );
          })}
        </div>
      </Card>
      ) : (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMonth(d => new Date(d.getFullYear() - 1, 0, 1))}
              className="h-8 px-2"
            >‹ {viewMonth.getFullYear() - 1}</Button>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-base">{viewMonth.getFullYear()}</span>
              <Badge variant="secondary" className="text-xs">
                всего {(() => {
                  let n = 0;
                  recordsByDay.forEach((list, key) => {
                    if (key.startsWith(String(viewMonth.getFullYear()))) n += list.length;
                  });
                  return n;
                })()} чел.
              </Badge>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={goToday}>Сегодня</Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMonth(d => new Date(d.getFullYear() + 1, 0, 1))}
              className="h-8 px-2"
            >{viewMonth.getFullYear() + 1} ›</Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {MONTH_NAMES.map((name, mi) => {
              const y = viewMonth.getFullYear();
              const prefix = `${y}-${String(mi + 1).padStart(2, '0')}`;
              let count = 0;
              const byEvent = new Map<string, number>();
              recordsByDay.forEach((list, key) => {
                if (!key.startsWith(prefix)) return;
                count += list.length;
                list.forEach(r => {
                  const k = r.event_name || 'Без названия';
                  byEvent.set(k, (byEvent.get(k) || 0) + 1);
                });
              });
              const entries = Array.from(byEvent.entries()).sort((a, b) => b[1] - a[1]);
              const isCurrent = y === today.getFullYear() && mi === today.getMonth();
              return (
                <button
                  key={mi}
                  type="button"
                  onClick={() => {
                    setViewMonth(new Date(y, mi, 1));
                    setCalendarView('month');
                  }}
                  style={{ borderRadius: 0 }}
                  className={cn(
                    'rounded-none border p-3 min-h-[150px] flex flex-col text-left transition',
                    count > 0 ? 'cursor-pointer hover:shadow-md hover:border-primary' : 'cursor-default',
                    isCurrent && 'border-primary bg-primary/5',
                    !isCurrent && count > 0 && 'border-primary/30 bg-primary/5',
                    count === 0 && 'border-border bg-muted/30',
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm">{name}</span>
                    {count > 0 && (
                      <Badge variant={isCurrent ? 'default' : 'secondary'} className="text-[10px] h-5">
                        {count}
                      </Badge>
                    )}
                  </div>
                  {count === 0 ? (
                    <span className="text-xs text-muted-foreground mt-auto">—</span>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {entries.slice(0, 6).map(([name, n], i) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="truncate flex-1 text-foreground/85" title={name}>{name}</span>
                          <span className="font-semibold text-primary shrink-0">{n}</span>
                        </li>
                      ))}
                      {entries.length > 6 && (
                        <li className="text-primary font-medium">+ ещё {entries.length - 6}</li>
                      )}
                    </ul>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}


      {/* Full list from file */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <h3 className="text-sm font-semibold mr-2">Полный список из файла</h3>
          <div className="relative w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по ФИО"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1.5 font-normal">
                <CalendarIcon className="w-3.5 h-3.5" />
                {listDateFrom ? format(listDateFrom, 'dd.MM.yyyy') : 'Дата с'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={listDateFrom} onSelect={setListDateFrom} initialFocus className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1.5 font-normal">
                <CalendarIcon className="w-3.5 h-3.5" />
                {listDateTo ? format(listDateTo, 'dd.MM.yyyy') : 'Дата по'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={listDateTo} onSelect={setListDateTo} initialFocus className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Select value={listEventFilter} onValueChange={setListEventFilter}>
            <SelectTrigger className="w-[200px] h-9">
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              <SelectValue placeholder="Все мероприятия" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все мероприятия</SelectItem>
              {eventNames.map(e => (
                <SelectItem key={e} value={e}>{e}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={listNoteFilter} onValueChange={setListNoteFilter}>
            <SelectTrigger className="w-[200px] h-9">
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              <SelectValue placeholder="Все примечания" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все примечания</SelectItem>
              {noteValues.map(n => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(listSearch || listDateFrom || listDateTo || listEventFilter !== 'all' || listNoteFilter !== 'all') && (
            <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => {
              setListSearch(''); setListDateFrom(undefined); setListDateTo(undefined);
              setListEventFilter('all'); setListNoteFilter('all');
            }}>Сбросить</Button>
          )}
          <span className="text-xs text-muted-foreground ml-auto">
            {listFiltered.length} из {records.length} зап.
          </span>
        </div>

        <div className="border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ФИО</TableHead>
                <TableHead>Таб.№</TableHead>
                <TableHead>Должность</TableHead>
                <TableHead>Мероприятие</TableHead>
                <TableHead>Начало</TableHead>
                <TableHead>Окончание</TableHead>
                <TableHead>Раб. время</TableHead>
                <TableHead>Примечание</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listFiltered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-sm">
                    Нет записей. Загрузите файл, чтобы заполнить календарь.
                  </TableCell>
                </TableRow>
              ) : listFiltered.slice(0, 500).map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium whitespace-nowrap">{r.full_name}</TableCell>
                  <TableCell>{r.tab_number || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{r.position || '—'}</TableCell>
                  <TableCell>{r.event_name || '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fmtDate(r.event_date)}{r.start_time ? ` ${r.start_time}` : ''}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fmtDate(r.end_date)}{r.end_time ? ` ${r.end_time}` : ''}
                  </TableCell>
                  <TableCell>{r.work_time || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{r.note || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {baseFiltered.length > 500 && (
            <div className="p-2 text-xs text-muted-foreground text-center border-t">
              Показаны первые 500 из {baseFiltered.length}. Уточните фильтр.
            </div>
          )}
        </div>
      </Card>

      {/* Day dialog: list of people */}
      <Dialog open={openDay !== null} onOpenChange={(o) => !o && setOpenDay(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-primary" />
              {openDay ? format(parseISO(openDay), 'dd MMMM yyyy', { locale: ru }) : ''}
              <Badge variant="secondary" className="ml-2">{dayRecords.length} чел.</Badge>
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ФИО</TableHead>
                  <TableHead>Таб.№</TableHead>
                  <TableHead>Должность</TableHead>
                  <TableHead>Мероприятие</TableHead>
                  <TableHead>Начало</TableHead>
                  <TableHead>Окончание</TableHead>
                  <TableHead>Раб. время</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dayRecords.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium whitespace-nowrap">{r.full_name}</TableCell>
                    <TableCell>{r.tab_number || '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{r.position || '—'}</TableCell>
                    <TableCell>{r.event_name || '—'}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {fmtDate(r.event_date)}{r.start_time ? ` ${r.start_time}` : ''}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {fmtDate(r.end_date)}{r.end_time ? ` ${r.end_time}` : ''}
                    </TableCell>
                    <TableCell>{r.work_time || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Files dialog moved to parent NazemkaTab */}
    </div>
  );
};




const NazemkaTab: React.FC = () => {
  const [group, setGroup] = useState<Group>('airbus');
  const [kind, setKind] = useState<Kind>('executed');
  const [records, setRecords] = useState<GTRecord[]>([]);
  const [uploads, setUploads] = useState<GTUpload[]>([]);
  const [importing, setImporting] = useState(false);

  // Lifted UI state
  const [calendarView, setCalendarView] = useState<'month' | 'year'>('month');
  const [filesOpen, setFilesOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsFrom, setAnalyticsFrom] = useState<Date | undefined>();
  const [analyticsTo, setAnalyticsTo] = useState<Date | undefined>();

  // Upload dialog state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dlgGroup, setDlgGroup] = useState<Group>('airbus');
  const [dlgKind, setDlgKind] = useState<Kind>('executed');
  const [periodFrom, setPeriodFrom] = useState<Date | undefined>();
  const [periodTo, setPeriodTo] = useState<Date | undefined>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const [{ data: recs }, { data: ups }] = await Promise.all([
      supabase.from('ground_training_records').select('*').order('event_date', { ascending: false }).limit(20000),
      supabase.from('ground_training_uploads').select('*').order('uploaded_at', { ascending: false }),
    ]);
    setRecords((recs || []) as GTRecord[]);
    setUploads((ups || []) as GTUpload[]);
  };

  useEffect(() => { load(); }, []);

  const filteredRecords = useMemo(
    () => records.filter(r => (group === 'all' || r.aircraft_group === group) && r.kind === kind),
    [records, group, kind]
  );
  const filteredUploads = useMemo(
    () => uploads.filter(u => (group === 'all' || u.aircraft_group === group) && u.kind === kind),
    [uploads, group, kind]
  );
  // Uploads grouped only by aircraft group (both kinds) — for Files dialog
  const groupUploads = useMemo(
    () => uploads.filter(u => group === 'all' || u.aircraft_group === group),
    [uploads, group]
  );
  const execUploads = useMemo(() => groupUploads.filter(u => u.kind === 'executed'), [groupUploads]);
  const planUploads = useMemo(() => groupUploads.filter(u => u.kind === 'planned'), [groupUploads]);

  const openUploadDialog = () => {
    setPendingFile(null);
    setDlgGroup(group === 'all' ? 'airbus' : group);
    setDlgKind(kind);
    setPeriodFrom(undefined);
    setPeriodTo(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setUploadOpen(true);
  };

  const parseAndImport = async () => {
    if (!pendingFile) return;
    setImporting(true);
    try {
      const buf = await pendingFile.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rows.length < 2) { toast.error('Файл пустой'); return; }

      // Find main header row (with ФИО/Сотрудник)
      let mainRow = -1;
      for (let i = 0; i < Math.min(8, rows.length); i++) {
        const j = rows[i].map(c => norm(c)).join('|');
        if (j.includes('фио') || j.includes('ф.и.о') || j.includes('сотрудник')) { mainRow = i; break; }
      }
      if (mainRow < 0) { toast.error('Не найдена строка заголовков (ФИО)'); return; }

      const main = rows[mainRow].map(h => norm(h));
      // Sub-row may contain "дата"/"время" subheaders for Начало/Окончание
      const sub = (rows[mainRow + 1] || []).map(h => norm(h));
      const hasSubHeader = sub.some(h => h === 'дата' || h === 'время');
      const dataStart = mainRow + (hasSubHeader ? 2 : 1);

      // Helper: find index in main
      const findIdx = (...keys: string[]) => main.findIndex(h => keys.some(k => h.includes(k)));

      const nameIdx = findIdx('фио', 'ф.и.о', 'сотрудник');
      const tabIdx = findIdx('таб');
      const posIdx = findIdx('должность', 'посада');
      const eventIdx = findIdx('мероприят', 'наименован');
      const workIdx = findIdx('рабочее', 'раб.');
      const noteIdx = findIdx('примечан', 'коммент');

      // Locate "Начало" / "Окончание" group columns
      const startGroupIdx = main.findIndex(h => h.includes('начало'));
      const endGroupIdx = main.findIndex(h => h.includes('оконч'));

      // For start/end pick sub-row indices Дата/Время nearest right of group column
      const pickFromSub = (anchor: number) => {
        if (anchor < 0) return { date: -1, time: -1 };
        let d = -1, t = -1;
        // search a small window around anchor
        for (let i = anchor; i < Math.min(anchor + 4, sub.length); i++) {
          if (sub[i] === 'дата' && d < 0) d = i;
          else if (sub[i] === 'время' && t < 0) t = i;
        }
        return { date: d, time: t };
      };

      let startDateIdx = -1, startTimeIdx = -1, endDateIdx = -1, endTimeIdx = -1;
      if (hasSubHeader) {
        const s = pickFromSub(startGroupIdx);
        const e = pickFromSub(endGroupIdx);
        startDateIdx = s.date; startTimeIdx = s.time;
        endDateIdx = e.date; endTimeIdx = e.time;
      } else {
        // Flat layout fallback
        startDateIdx = main.findIndex(h => h.includes('начало') || (h.includes('дата') && !h.includes('окон')));
        startTimeIdx = main.findIndex(h => h.includes('время') && !h.includes('окон'));
        endDateIdx = main.findIndex(h => h.includes('оконч') && h.includes('дата'));
        endTimeIdx = main.findIndex(h => h.includes('оконч') && h.includes('время'));
      }

      // Create upload row
      const { data: upload, error: upErr } = await supabase
        .from('ground_training_uploads')
        .insert({
          file_name: pendingFile.name,
          aircraft_group: dlgGroup,
          kind: dlgKind,
          period_from: periodFrom ? format(periodFrom, 'yyyy-MM-dd') : null,
          period_to: periodTo ? format(periodTo, 'yyyy-MM-dd') : null,
          records_count: 0,
        })
        .select().single();
      if (upErr || !upload) { toast.error('Ошибка: ' + (upErr?.message || '')); return; }

      const inserts: any[] = [];
      for (const r of rows.slice(dataStart)) {
        if (!r.some((c: any) => c !== '')) continue;
        const fullName = String(r[nameIdx] || '').trim();
        if (!fullName) continue;
        inserts.push({
          upload_id: upload.id,
          aircraft_group: dlgGroup,
          kind: dlgKind,
          full_name: fullName,
          tab_number: tabIdx >= 0 ? String(r[tabIdx] || '').trim() || null : null,
          position: posIdx >= 0 ? String(r[posIdx] || '').trim() || null : null,
          event_name: eventIdx >= 0 ? String(r[eventIdx] || '').trim() || null : null,
          event_date: startDateIdx >= 0 ? parseExcelDate(r[startDateIdx]) : null,
          start_time: startTimeIdx >= 0 ? parseExcelTime(r[startTimeIdx]) : null,
          end_date: endDateIdx >= 0 ? parseExcelDate(r[endDateIdx]) : null,
          end_time: endTimeIdx >= 0 ? parseExcelTime(r[endTimeIdx]) : null,
          work_time: workIdx >= 0 ? String(r[workIdx] || '').trim() || null : null,
          note: noteIdx >= 0 ? String(r[noteIdx] || '').trim() || null : null,
        });
      }

      let inserted = 0;
      for (let i = 0; i < inserts.length; i += 500) {
        const batch = inserts.slice(i, i + 500);
        const { error } = await supabase.from('ground_training_records').insert(batch);
        if (error) { toast.error('Ошибка импорта: ' + error.message); break; }
        inserted += batch.length;
      }
      await supabase.from('ground_training_uploads').update({ records_count: inserted }).eq('id', upload.id);
      toast.success(`Импортировано ${inserted} записей`);
      // Switch view to match uploaded selection
      setGroup(dlgGroup);
      setKind(dlgKind);
      await load();
      setUploadOpen(false);
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteUpload = async (id: string) => {
    if (!confirm('Удалить файл и все его записи?')) return;
    await supabase.from('ground_training_records').delete().eq('upload_id', id);
    await supabase.from('ground_training_uploads').delete().eq('id', id);
    toast.success('Удалено');
    await load();
  };

  return (
    <div className="px-6 py-4 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Tabs value={group} onValueChange={(v) => setGroup(v as Group)}>
          <TabsList>
            <TabsTrigger value="all">Все</TabsTrigger>
            <TabsTrigger value="airbus" className="gap-1.5"><Plane className="w-4 h-4" /> Airbus</TabsTrigger>
            <TabsTrigger value="boeing" className="gap-1.5"><Plane className="w-4 h-4" /> Boeing</TabsTrigger>
          </TabsList>
        </Tabs>

        <Tabs value={kind} onValueChange={(v) => setKind(v as Kind)}>
          <TabsList>
            <TabsTrigger value="executed">Исполнено</TabsTrigger>
            <TabsTrigger value="planned">План</TabsTrigger>
          </TabsList>
        </Tabs>

        <Button variant="outline" size="sm" onClick={() => setAnalyticsOpen(true)} className="gap-1.5">
          <BarChart3 className="w-4 h-4" /> Аналитика
        </Button>

        <div className="flex items-center gap-1 border border-input rounded-md p-0.5">
          <Button
            size="sm"
            variant={calendarView === 'month' ? 'default' : 'ghost'}
            className="h-7 px-3 text-xs"
            onClick={() => setCalendarView('month')}
          >
            По месяцам
          </Button>
          <Button
            size="sm"
            variant={calendarView === 'year' ? 'default' : 'ghost'}
            className="h-7 px-3 text-xs"
            onClick={() => setCalendarView('year')}
          >
            На год
          </Button>
        </div>

        <Button variant="outline" size="sm" onClick={() => setFilesOpen(true)} className="gap-1.5">
          <FolderOpen className="w-4 h-4" /> Файлы ({groupUploads.length})
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) setPendingFile(f); }}
        />
        <Button onClick={openUploadDialog} className="gap-1.5 ml-auto">
          <Upload className="w-4 h-4" /> Загрузить файл
        </Button>
      </div>

      <div className="mt-4">
        <KindView
          kind={kind}
          records={filteredRecords}
          uploads={filteredUploads}
          onDeleteUpload={handleDeleteUpload}
          calendarView={calendarView}
          setCalendarView={setCalendarView}
        />
      </div>

      {/* Analytics dialog */}
      <Dialog open={analyticsOpen} onOpenChange={setAnalyticsOpen}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" /> Аналитика по мероприятиям
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap items-end gap-2 pt-1">
            <div>
              <div className="text-xs mb-1 text-muted-foreground">Период с</div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    {analyticsFrom ? format(analyticsFrom, 'dd.MM.yyyy') : 'Выбрать'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={analyticsFrom} onSelect={setAnalyticsFrom} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <div className="text-xs mb-1 text-muted-foreground">по</div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    {analyticsTo ? format(analyticsTo, 'dd.MM.yyyy') : 'Выбрать'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={analyticsTo} onSelect={setAnalyticsTo} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                </PopoverContent>
              </Popover>
            </div>
            {(analyticsFrom || analyticsTo) && (
              <Button variant="ghost" size="sm" onClick={() => { setAnalyticsFrom(undefined); setAnalyticsTo(undefined); }}>
                Сбросить
              </Button>
            )}
          </div>
          <div className="overflow-y-auto flex-1 pt-3">
            {(() => {
              const fromS = analyticsFrom ? format(analyticsFrom, 'yyyy-MM-dd') : null;
              const toS = analyticsTo ? format(analyticsTo, 'yyyy-MM-dd') : null;
              const inRange = filteredRecords.filter(r => {
                if (!r.event_date) return !fromS && !toS;
                if (fromS && r.event_date < fromS) return false;
                if (toS && r.event_date > toS) return false;
                return true;
              });
              // group by event_name -> sessions keyed by event_date
              type Agg = { sessions: Map<string, number> };
              const byEvent = new Map<string, Agg>();
              inRange.forEach(r => {
                const name = (r.event_name || 'Без названия').trim();
                const day = r.event_date || '—';
                if (!byEvent.has(name)) byEvent.set(name, { sessions: new Map() });
                const a = byEvent.get(name)!;
                a.sessions.set(day, (a.sessions.get(day) || 0) + 1);
              });
              const rows = Array.from(byEvent.entries()).map(([name, a]) => {
                const counts = Array.from(a.sessions.values());
                const times = counts.length;
                const sum = counts.reduce((s, n) => s + n, 0);
                const avg = times ? sum / times : 0;
                const min = times ? Math.min(...counts) : 0;
                const max = times ? Math.max(...counts) : 0;
                return { name, times, avg, min, max };
              }).sort((a, b) => b.times - a.times);

              return rows.length === 0 ? (
                <div className="text-sm text-muted-foreground py-8 text-center">Нет данных за выбранный период</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Мероприятие</TableHead>
                      <TableHead className="text-center">Проведено раз</TableHead>
                      <TableHead className="text-center">Среднее кол-во участников</TableHead>
                      <TableHead className="text-center">Мин.</TableHead>
                      <TableHead className="text-center">Макс.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(r => (
                      <TableRow key={r.name}>
                        <TableCell className="font-medium">{r.name}</TableCell>
                        <TableCell className="text-center">{r.times}</TableCell>
                        <TableCell className="text-center">{r.avg.toFixed(1)}</TableCell>
                        <TableCell className="text-center">{r.min}</TableCell>
                        <TableCell className="text-center">{r.max}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Files dialog — both kinds in one window (like FFS) */}
      <Dialog open={filesOpen} onOpenChange={setFilesOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-primary" /> Файлы наземной подготовки
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 space-y-5">
            {([
              { title: 'Исполнено', items: execUploads },
              { title: 'План', items: planUploads },
            ] as const).map(section => (
              <div key={section.title}>
                <h4 className="text-sm font-semibold mb-2">{section.title}</h4>
                {section.items.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4 text-sm">Файлов пока нет</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Файл</TableHead>
                        <TableHead>Тип ВС</TableHead>
                        <TableHead className="text-center">Записей</TableHead>
                        <TableHead>Период</TableHead>
                        <TableHead>Загружен</TableHead>
                        <TableHead className="w-12" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {section.items.map(u => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.file_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {u.aircraft_group === 'airbus' ? 'Airbus' : u.aircraft_group === 'boeing' ? 'Boeing' : '—'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">{u.records_count}</TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {u.period_from && u.period_to ? `${fmtDate(u.period_from)}–${fmtDate(u.period_to)}` : '—'}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {format(parseISO(u.uploaded_at), 'dd.MM.yyyy HH:mm')}
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteUpload(u.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>




      {/* Upload dialog */}
      <Dialog open={uploadOpen} onOpenChange={(o) => { if (!o) { setUploadOpen(false); setPendingFile(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Параметры загрузки</DialogTitle>
            <DialogDescription>Заполните параметры, затем прикрепите файл</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label className="text-sm mb-2 block">Тип ВС</Label>
              <RadioGroup value={dlgGroup} onValueChange={(v) => setDlgGroup(v as Group)} className="flex gap-4">
                {(['airbus', 'boeing'] as Group[]).map(g => (
                  <label key={g} className="flex items-center gap-2 cursor-pointer">
                    <RadioGroupItem value={g} /> {GROUP_LABEL[g]}
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div>
              <Label className="text-sm mb-2 block">Раздел</Label>
              <RadioGroup value={dlgKind} onValueChange={(v) => setDlgKind(v as Kind)} className="flex gap-4">
                {(['executed', 'planned'] as Kind[]).map(k => (
                  <label key={k} className="flex items-center gap-2 cursor-pointer">
                    <RadioGroupItem value={k} /> {KIND_LABEL[k]}
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div>
              <Label className="text-sm mb-2 block">Период данных</Label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs mb-1 text-muted-foreground">Дата с</div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        {periodFrom ? format(periodFrom, 'dd.MM.yyyy') : 'Выбрать'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={periodFrom} onSelect={setPeriodFrom} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <div className="text-xs mb-1 text-muted-foreground">Дата по</div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        {periodTo ? format(periodTo, 'dd.MM.yyyy') : 'Выбрать'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={periodTo} onSelect={setPeriodTo} locale={ru} initialFocus className={cn('p-3 pointer-events-auto')} />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
            <div>
              <Label className="text-sm mb-2 block">Файл</Label>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2">
                  <Upload className="w-4 h-4" /> {pendingFile ? 'Сменить файл' : 'Выбрать файл'}
                </Button>
                <span className="text-sm text-muted-foreground truncate">
                  {pendingFile ? pendingFile.name : 'Файл не выбран'}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setUploadOpen(false); setPendingFile(null); }}>Отмена</Button>
            <Button onClick={parseAndImport} disabled={importing || !pendingFile}>
              {importing ? 'Импорт…' : 'Загрузить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NazemkaTab;
