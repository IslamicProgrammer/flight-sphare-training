import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronLeft, ChevronRight, Plus, Edit, Calendar as CalendarIcon, List, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

// Mock instructors (20)
const INSTRUCTORS = [
  { id: 'ins-1', name: 'Козлова И.А.', position: 'Старший инструктор', aircraft: 'A320' },
  { id: 'ins-2', name: 'Федорова Е.В.', position: 'Инструктор', aircraft: 'B737' },
  { id: 'ins-3', name: 'Сидоров М.К.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-4', name: 'Петров А.С.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-5', name: 'Белова Н.П.', position: 'Инструктор', aircraft: 'B737' },
  { id: 'ins-6', name: 'Громов В.И.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-7', name: 'Орлова С.А.', position: 'Старший инструктор', aircraft: 'B737' },
  { id: 'ins-8', name: 'Жуков Д.Е.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-9', name: 'Власов К.Н.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-10', name: 'Маркова Л.В.', position: 'Инструктор', aircraft: 'B737' },
  { id: 'ins-11', name: 'Степанов А.П.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-12', name: 'Кириллов О.С.', position: 'Инструктор', aircraft: 'B737' },
  { id: 'ins-13', name: 'Тарасова М.Г.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-14', name: 'Фомин Р.Д.', position: 'Старший инструктор', aircraft: 'A320' },
  { id: 'ins-15', name: 'Ершов Г.В.', position: 'Инструктор', aircraft: 'B737' },
  { id: 'ins-16', name: 'Никитин С.Л.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-17', name: 'Данилова А.Р.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-18', name: 'Борисов П.Н.', position: 'Инструктор', aircraft: 'B737' },
  { id: 'ins-19', name: 'Лазарев И.Ю.', position: 'Инструктор', aircraft: 'A320' },
  { id: 'ins-20', name: 'Панова Т.С.', position: 'Инструктор', aircraft: 'B737' },
];

type SessionType = 'theory' | 'simulator' | 'practice' | 'check' | 'briefing';
const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  theory: 'Теория', simulator: 'Тренажер', practice: 'Практика', check: 'Проверка', briefing: 'Брифинг',
};
const SESSION_TYPE_COLORS: Record<SessionType, string> = {
  theory: 'bg-blue-100 text-blue-800 border-blue-200',
  simulator: 'bg-purple-100 text-purple-800 border-purple-200',
  practice: 'bg-green-100 text-green-800 border-green-200',
  check: 'bg-orange-100 text-orange-800 border-orange-200',
  briefing: 'bg-yellow-100 text-yellow-800 border-yellow-200',
};

interface PlannedSession {
  id: string;
  instructorId: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: SessionType;
  group: string;
  program: string;
  topic: string;
}

const GROUPS = ['A320-INIT-G1', 'B737-INIT-G1', 'A320-REC-G1', 'CRM-REC-G1', 'B737-REC-G1'];
const PROGRAMS = ['A320 Initial Type Rating', 'B737 Initial Type Rating', 'A320 Recurrent Training', 'CRM Recurrent Program', 'B737 Recurrent Training'];

// Generate mock sessions for April 2026
function generateMockSessions(): PlannedSession[] {
  const sessions: PlannedSession[] = [];
  const types: SessionType[] = ['theory', 'simulator', 'practice', 'check', 'briefing'];
  const topics = ['Авиационное законодательство', 'Системы A320', 'Нормальные процедуры', 'Тренажер: взлёт', 'CRM', 'Аварийные процедуры', 'Метеорология', 'Навигация FMS', 'LOFT сценарий', 'Line Check'];
  let id = 1;
  INSTRUCTORS.forEach((ins, idx) => {
    const sessCount = 4 + Math.floor(Math.random() * 6);
    const usedDays = new Set<number>();
    for (let s = 0; s < sessCount; s++) {
      let day: number;
      do { day = 1 + Math.floor(Math.random() * 30); } while (usedDays.has(day));
      usedDays.add(day);
      const dow = new Date(2026, 3, day).getDay();
      if (dow === 0 || dow === 6) continue;
      sessions.push({
        id: `ses-${id++}`,
        instructorId: ins.id,
        date: `2026-04-${String(day).padStart(2, '0')}`,
        time: `${8 + Math.floor(Math.random() * 8)}:00`,
        type: types[Math.floor(Math.random() * types.length)],
        group: GROUPS[idx % GROUPS.length],
        program: PROGRAMS[idx % PROGRAMS.length],
        topic: topics[Math.floor(Math.random() * topics.length)],
      });
    }
  });
  return sessions;
}

// Non-working days per instructor (weekends + some random days off)
function getOffDays(instructorId: string, year: number, month: number): Set<number> {
  const off = new Set<number>();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(year, month, d).getDay();
    if (dow === 0 || dow === 6) off.add(d);
  }
  // Add some random days off
  const hash = instructorId.charCodeAt(instructorId.length - 1);
  if (hash % 3 === 0) off.add(7);
  if (hash % 4 === 0) off.add(14);
  if (hash % 5 === 0) off.add(21);
  return off;
}

const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

export default function CrewPlanning() {
  const [sessions, setSessions] = useState<PlannedSession[]>(() => generateMockSessions());
  const [activeTab, setActiveTab] = useState('calendar');
  const [currentMonth, setCurrentMonth] = useState(3); // April (0-indexed)
  const [currentYear, setCurrentYear] = useState(2026);
  const [selectedInstructor, setSelectedInstructor] = useState<typeof INSTRUCTORS[0] | null>(null);
  const [editDialog, setEditDialog] = useState(false);
  const [editSession, setEditSession] = useState<PlannedSession | null>(null);

  // Edit form state
  const [formType, setFormType] = useState<SessionType>('theory');
  const [formTime, setFormTime] = useState('09:00');
  const [formDate, setFormDate] = useState('');
  const [formGroup, setFormGroup] = useState('');
  const [formProgram, setFormProgram] = useState('');
  const [formTopic, setFormTopic] = useState('');

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1); }
    else setCurrentMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1); }
    else setCurrentMonth(m => m + 1);
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDow = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7; // Mon=0

  const openAddSession = (instructorId?: string, date?: string) => {
    setEditSession(null);
    setFormType('theory');
    setFormTime('09:00');
    setFormDate(date || `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-15`);
    setFormGroup(GROUPS[0]);
    setFormProgram(PROGRAMS[0]);
    setFormTopic('');
    setEditDialog(true);
  };

  const openEditSession = (session: PlannedSession) => {
    setEditSession(session);
    setFormType(session.type);
    setFormTime(session.time);
    setFormDate(session.date);
    setFormGroup(session.group);
    setFormProgram(session.program);
    setFormTopic(session.topic);
    setEditDialog(true);
  };

  const saveSession = () => {
    if (editSession) {
      setSessions(prev => prev.map(s => s.id === editSession.id ? {
        ...s, type: formType, time: formTime, date: formDate, group: formGroup, program: formProgram, topic: formTopic,
      } : s));
    } else {
      const insId = selectedInstructor?.id || INSTRUCTORS[0].id;
      setSessions(prev => [...prev, {
        id: `ses-new-${Date.now()}`, instructorId: insId,
        date: formDate, time: formTime, type: formType, group: formGroup, program: formProgram, topic: formTopic,
      }]);
    }
    setEditDialog(false);
  };

  // Stats per instructor for current month
  const getStats = (insId: string) => {
    const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    const insSessions = sessions.filter(s => s.instructorId === insId && s.date.startsWith(monthStr));
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const completed = insSessions.filter(s => s.date < todayStr).length;
    const planned = insSessions.filter(s => s.date >= todayStr).length;
    return { total: insSessions.length, completed, planned };
  };

  // Calendar grid for all instructors
  const renderGlobalCalendar = () => {
    const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    return (
      <div className="overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 bg-card z-10 p-2 text-left min-w-[180px] border-b border-r border-border">Инструктор</th>
              {days.map(d => {
                const dow = (new Date(currentYear, currentMonth, d).getDay() + 6) % 7;
                const isWeekend = dow >= 5;
                return (
                  <th key={d} className={cn(
                    "p-1 text-center min-w-[40px] border-b border-border",
                    isWeekend && "bg-muted/50"
                  )}>
                    <div className="font-medium">{d}</div>
                    <div className="text-muted-foreground text-[10px]">{DAY_NAMES[dow]}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {INSTRUCTORS.map(ins => {
              const insSessions = sessions.filter(s => s.instructorId === ins.id && s.date.startsWith(monthStr));
              return (
                <tr key={ins.id} className="border-b border-border hover:bg-muted/30">
                  <td className="sticky left-0 bg-card z-10 p-2 border-r border-border">
                    <button onClick={() => setSelectedInstructor(ins)} className="text-primary hover:underline font-medium text-left">
                      {ins.name}
                    </button>
                    <div className="text-muted-foreground text-[10px]">{ins.aircraft}</div>
                  </td>
                  {days.map(d => {
                    const dateStr = `${monthStr}-${String(d).padStart(2, '0')}`;
                    const daySessions = insSessions.filter(s => s.date === dateStr);
                    const dow = (new Date(currentYear, currentMonth, d).getDay() + 6) % 7;
                    const isWeekend = dow >= 5;
                    return (
                      <td key={d} className={cn(
                        "p-0.5 text-center border-border align-top",
                        isWeekend && "bg-muted/50"
                      )}>
                        {daySessions.map(s => (
                          <button key={s.id} onClick={() => openEditSession(s)}
                            className={cn("block w-full rounded px-0.5 py-0.5 text-[9px] leading-tight mb-0.5 border truncate", SESSION_TYPE_COLORS[s.type])}>
                            {SESSION_TYPE_LABELS[s.type].slice(0, 3)}
                          </button>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  // Instructor detail calendar
  const renderInstructorCalendar = (ins: typeof INSTRUCTORS[0]) => {
    const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    const insSessions = sessions.filter(s => s.instructorId === ins.id && s.date.startsWith(monthStr));
    const offDays = getOffDays(ins.id, currentYear, currentMonth);
    const calCells: (number | null)[] = [];
    for (let i = 0; i < firstDow; i++) calCells.push(null);
    for (let d = 1; d <= daysInMonth; d++) calCells.push(d);
    while (calCells.length % 7 !== 0) calCells.push(null);

    const stats = getStats(ins.id);

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setSelectedInstructor(null)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold text-foreground">{ins.name}</h2>
            <p className="text-sm text-muted-foreground">{ins.position} · {ins.aircraft}</p>
          </div>
          <div className="ml-auto flex gap-3">
            <Card className="px-4 py-2">
              <div className="text-xs text-muted-foreground">Проведено</div>
              <div className="text-lg font-bold text-foreground">{stats.completed}</div>
            </Card>
            <Card className="px-4 py-2">
              <div className="text-xs text-muted-foreground">Запланировано</div>
              <div className="text-lg font-bold text-primary">{stats.planned}</div>
            </Card>
            <Card className="px-4 py-2">
              <div className="text-xs text-muted-foreground">Всего</div>
              <div className="text-lg font-bold text-foreground">{stats.total}</div>
            </Card>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 rounded bg-card border border-border" /> Рабочий день</div>
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 rounded bg-foreground" /> Нерабочий день</div>
          {Object.entries(SESSION_TYPE_LABELS).map(([k, v]) => (
            <div key={k} className="flex items-center gap-1.5">
              <div className={cn("w-4 h-4 rounded border", SESSION_TYPE_COLORS[k as SessionType])} />
              {v}
            </div>
          ))}
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-7 gap-1">
              {DAY_NAMES.map(d => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
              ))}
              {calCells.map((day, i) => {
                if (day === null) return <div key={i} />;
                const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
                const isOff = offDays.has(day);
                const daySessions = insSessions.filter(s => s.date === dateStr);
                return (
                  <div key={i} className={cn(
                    "min-h-[80px] rounded-lg p-1.5 border transition-colors",
                    isOff
                      ? "bg-foreground/90 text-background border-foreground"
                      : "bg-card border-border hover:border-primary/30"
                  )}>
                    <div className={cn("text-xs font-medium mb-1", isOff ? "text-background" : "text-foreground")}>{day}</div>
                    {daySessions.map(s => (
                      <button key={s.id} onClick={() => openEditSession(s)}
                        className={cn("block w-full text-left rounded px-1 py-0.5 text-[10px] leading-tight mb-0.5 border truncate", SESSION_TYPE_COLORS[s.type])}>
                        {s.time} {SESSION_TYPE_LABELS[s.type]}
                      </button>
                    ))}
                    {!isOff && daySessions.length === 0 && (
                      <button onClick={() => openAddSession(ins.id, dateStr)}
                        className="w-full text-[10px] text-muted-foreground hover:text-primary rounded py-0.5">
                        + Добавить
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Sessions list for this instructor */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Занятия за {MONTH_NAMES[currentMonth]}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Дата</TableHead>
                  <TableHead>Время</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Тема</TableHead>
                  <TableHead>Группа</TableHead>
                  <TableHead>Программа</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {insSessions.sort((a, b) => a.date.localeCompare(b.date)).map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.date.split('-').reverse().join('.')}</TableCell>
                    <TableCell>{s.time}</TableCell>
                    <TableCell><Badge variant="outline" className={SESSION_TYPE_COLORS[s.type]}>{SESSION_TYPE_LABELS[s.type]}</Badge></TableCell>
                    <TableCell>{s.topic || '—'}</TableCell>
                    <TableCell>{s.group}</TableCell>
                    <TableCell className="text-xs">{s.program}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditSession(s)}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {insSessions.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">Нет запланированных занятий</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Instructors list tab
  const renderInstructorsList = () => (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Инструктор</TableHead>
              <TableHead>Должность</TableHead>
              <TableHead>Тип ВС</TableHead>
              <TableHead className="text-center">Проведено</TableHead>
              <TableHead className="text-center">Запланировано</TableHead>
              <TableHead className="text-center">Всего</TableHead>
              <TableHead className="w-20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {INSTRUCTORS.map(ins => {
              const stats = getStats(ins.id);
              return (
                <TableRow key={ins.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedInstructor(ins)}>
                  <TableCell className="font-medium">
                    <button className="text-primary hover:underline">{ins.name}</button>
                  </TableCell>
                  <TableCell>{ins.position}</TableCell>
                  <TableCell><Badge variant="outline">{ins.aircraft}</Badge></TableCell>
                  <TableCell className="text-center font-semibold">{stats.completed}</TableCell>
                  <TableCell className="text-center font-semibold text-primary">{stats.planned}</TableCell>
                  <TableCell className="text-center font-semibold">{stats.total}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedInstructor(ins); }}>
                      <Edit className="w-3.5 h-3.5 mr-1" /> Изменить
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6 space-y-6">
      {selectedInstructor ? (
        <>
          {/* Month navigation in instructor detail */}
          <div className="flex items-center justify-between">
            <div />
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="text-lg font-semibold min-w-[180px] text-center">{MONTH_NAMES[currentMonth]} {currentYear}</span>
              <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="w-4 h-4" /></Button>
            </div>
            <Button onClick={() => openAddSession(selectedInstructor.id)}>
              <Plus className="w-4 h-4 mr-1" /> Добавить занятие
            </Button>
          </div>
          {renderInstructorCalendar(selectedInstructor)}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-foreground">Планирование экипажей</h1>
            <Button onClick={() => openAddSession()}>
              <Plus className="w-4 h-4 mr-1" /> Добавить занятие
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="calendar"><CalendarIcon className="w-4 h-4 mr-1" /> Календарь</TabsTrigger>
                <TabsTrigger value="list"><List className="w-4 h-4 mr-1" /> Список инструкторов</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="text-base font-semibold min-w-[160px] text-center">{MONTH_NAMES[currentMonth]} {currentYear}</span>
              <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsContent value="calendar" className="mt-0">
              <Card>
                <CardContent className="p-2">
                  {renderGlobalCalendar()}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="list" className="mt-0">
              {renderInstructorsList()}
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Edit/Add dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editSession ? 'Редактировать занятие' : 'Добавить занятие'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Тип занятия</label>
              <Select value={formType} onValueChange={v => setFormType(v as SessionType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(SESSION_TYPE_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Дата</label>
                <Input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Время</label>
                <Input type="time" value={formTime} onChange={e => setFormTime(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Группа</label>
              <Select value={formGroup} onValueChange={setFormGroup}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GROUPS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Программа</label>
              <Select value={formProgram} onValueChange={setFormProgram}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROGRAMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Тема</label>
              <Input value={formTopic} onChange={e => setFormTopic(e.target.value)} placeholder="Укажите тему занятия" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(false)}>Отмена</Button>
            <Button onClick={saveSession}>{editSession ? 'Сохранить' : 'Добавить'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
