import React, { useState, useMemo } from 'react';
import { scheduledLessons, programTopics, trainingGroups, users } from '@/data/mockData';
import { List, LayoutGrid, Calendar as CalendarIcon, ChevronLeft, ChevronRight, AlertTriangle, Plane, Monitor, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface Props {
  search: string;
}

type ViewMode = 'list' | 'day' | 'week' | 'month';

const LESSON_STATUS: Record<string, { label: string; cls: string }> = {
  planned: { label: 'Запланировано', cls: 'bg-muted text-muted-foreground' },
  confirmed: { label: 'Подтверждено', cls: 'bg-info/10 text-info' },
  completed: { label: 'Завершено', cls: 'bg-success/10 text-success' },
  cancelled: { label: 'Отменено', cls: 'bg-destructive/10 text-destructive' },
  rescheduled: { label: 'Перенесено', cls: 'bg-warning/10 text-warning' },
};

// Mock resources
const resources = {
  simulators: [
    { id: 'sim-1', code: 'FFS-A320-01', name: 'A320 Full Flight Simulator', type: 'A320', status: 'available' },
    { id: 'sim-2', code: 'FFS-B737-01', name: 'B737 Full Flight Simulator', type: 'B737', status: 'available' },
    { id: 'sim-3', code: 'FTD-A320-01', name: 'A320 Flight Training Device', type: 'A320', status: 'maintenance' },
  ],
  aircraft: [
    { id: 'ac-1', code: 'UP-A3201', name: 'A320-214', type: 'A320', status: 'available' },
    { id: 'ac-2', code: 'UP-B7371', name: 'B737-800', type: 'B737', status: 'available' },
  ],
  rooms: [
    { id: 'room-1', name: 'Аудитория 101', capacity: 30 },
    { id: 'room-2', name: 'Аудитория 102', capacity: 20 },
    { id: 'room-3', name: 'Аудитория 103', capacity: 20 },
    { id: 'room-4', name: 'Аудитория 201', capacity: 25 },
    { id: 'room-5', name: 'Аудитория 301', capacity: 15 },
    { id: 'room-6', name: 'Тренажерный зал', capacity: 10 },
  ],
};

const instructors = users.filter(u => u.role === 'instructor');

const ScheduleTab: React.FC<Props> = ({ search }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(new Date('2025-04-14'));
  const [showResources, setShowResources] = useState(false);
  const [filterResource, setFilterResource] = useState<string>('all');

  const filtered = useMemo(() => {
    return scheduledLessons.filter(l => {
      if (search) {
        const topic = programTopics.find(t => t.id === l.topicId);
        if (!topic?.title.toLowerCase().includes(search.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => a.lessonDate.localeCompare(b.lessonDate) || a.startTime.localeCompare(b.startTime));
  }, [search]);

  // Conflict detection
  const conflicts = useMemo(() => {
    const found: string[] = [];
    for (let i = 0; i < filtered.length; i++) {
      for (let j = i + 1; j < filtered.length; j++) {
        const a = filtered[i], b = filtered[j];
        if (a.lessonDate !== b.lessonDate || a.status === 'cancelled' || b.status === 'cancelled') continue;
        const aStart = a.startTime, aEnd = a.endTime, bStart = b.startTime, bEnd = b.endTime;
        const overlaps = aStart < bEnd && bStart < aEnd;
        if (!overlaps) continue;
        // Instructor conflict
        if (a.instructorId === b.instructorId) {
          found.push(`${a.id}-${b.id}-instructor`);
        }
        // Simulator conflict
        if (a.simulatorCode && a.simulatorCode === b.simulatorCode) {
          found.push(`${a.id}-${b.id}-simulator`);
        }
        // Room conflict
        if (a.location === b.location && a.location !== '') {
          found.push(`${a.id}-${b.id}-room`);
        }
      }
    }
    return found;
  }, [filtered]);

  const hasConflict = (lessonId: string) => conflicts.some(c => c.includes(lessonId));

  // Navigation
  const goNext = () => {
    const d = new Date(currentDate);
    if (viewMode === 'day') d.setDate(d.getDate() + 1);
    else if (viewMode === 'week') d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
    setCurrentDate(d);
  };
  const goPrev = () => {
    const d = new Date(currentDate);
    if (viewMode === 'day') d.setDate(d.getDate() - 1);
    else if (viewMode === 'week') d.setDate(d.getDate() - 7);
    else d.setMonth(d.getMonth() - 1);
    setCurrentDate(d);
  };

  // Week days
  const weekDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay() + 1); // Monday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [currentDate]);

  // Month days
  const monthDays = useMemo(() => {
    const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const start = new Date(first);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const days: Date[] = [];
    const cur = new Date(start);
    for (let i = 0; i < 42; i++) {
      days.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  }, [currentDate]);

  const dateStr = (d: Date) => d.toISOString().split('T')[0];
  const todayStr = new Date().toISOString().split('T')[0];

  const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

  const formatDate = () => {
    if (viewMode === 'day') return `${currentDate.getDate()} ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    if (viewMode === 'week') return `${weekDays[0].getDate()} — ${weekDays[6].getDate()} ${monthNames[weekDays[6].getMonth()]} ${weekDays[6].getFullYear()}`;
    return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  };

  const getLessonsForDate = (d: string) => filtered.filter(l => l.lessonDate === d);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goPrev}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm font-semibold text-foreground min-w-[200px] text-center">{formatDate()}</span>
          <Button variant="outline" size="sm" onClick={goNext}><ChevronRight className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setCurrentDate(new Date('2025-04-14'))} className="text-xs">Сегодня</Button>
        </div>

        <div className="flex items-center gap-2">
          {conflicts.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-destructive bg-destructive/10 px-2 py-1 rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5" />
              {conflicts.length} конфликтов
            </div>
          )}
          <Button
            variant={showResources ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowResources(!showResources)}
            className="text-xs"
          >
            Ресурсы
          </Button>
          <div className="flex gap-0.5 bg-muted rounded-lg p-0.5">
            {([['list', 'Список'], ['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц']] as [ViewMode, string][]).map(([mode, label]) => (
              <button key={mode} onClick={() => setViewMode(mode)}
                className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                  viewMode === mode ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Resources panel */}
      {showResources && (
        <div className="bg-card rounded-xl card-shadow p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">Ресурсы и доступность</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1"><User className="w-3 h-3" /> Инструкторы</p>
              <div className="space-y-1.5">
                {instructors.map(ins => {
                  const todayLessons = filtered.filter(l => l.instructorId === ins.id && l.lessonDate === dateStr(currentDate));
                  return (
                    <div key={ins.id} className="flex items-center justify-between text-xs py-1 px-2 rounded-md bg-muted/30">
                      <span className="text-foreground">{ins.lastName} {ins.firstName[0]}.</span>
                      <div className="flex items-center gap-1">
                        {todayLessons.length > 0 ? (
                          <span className="text-warning font-medium">{todayLessons.length} зан.</span>
                        ) : (
                          <span className="text-success">Свободен</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1"><Monitor className="w-3 h-3" /> Тренажёры</p>
              <div className="space-y-1.5">
                {resources.simulators.map(sim => (
                  <div key={sim.id} className="flex items-center justify-between text-xs py-1 px-2 rounded-md bg-muted/30">
                    <span className="text-foreground">{sim.code}</span>
                    <span className={cn("font-medium", sim.status === 'available' ? 'text-success' : 'text-warning')}>
                      {sim.status === 'available' ? 'Доступен' : 'Обслуживание'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1"><Plane className="w-3 h-3" /> Воздушные суда</p>
              <div className="space-y-1.5">
                {resources.aircraft.map(ac => (
                  <div key={ac.id} className="flex items-center justify-between text-xs py-1 px-2 rounded-md bg-muted/30">
                    <span className="text-foreground">{ac.code} ({ac.name})</span>
                    <span className="text-success font-medium">Доступен</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* List view */}
      {viewMode === 'list' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Время</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Группа</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тема</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Место / Ресурс</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Инструктор</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(l => {
                  const topic = programTopics.find(t => t.id === l.topicId);
                  const group = trainingGroups.find(g => g.id === l.groupId);
                  const instr = users.find(u => u.id === l.instructorId);
                  const conflict = hasConflict(l.id);
                  const st = LESSON_STATUS[l.status] || LESSON_STATUS.planned;
                  return (
                    <tr key={l.id} className={cn("border-b border-border last:border-0 hover:bg-muted/20 transition-colors",
                      conflict && "bg-destructive/5"
                    )}>
                      <td className="px-4 py-2.5 text-foreground font-medium whitespace-nowrap">{l.lessonDate}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{l.startTime}–{l.endTime}</td>
                      <td className="px-4 py-2.5 text-sm text-muted-foreground">{group?.name || '—'}</td>
                      <td className="px-4 py-2.5 text-sm text-foreground max-w-[200px] truncate">{topic?.title || '—'}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">
                        {l.location}
                        {l.simulatorCode && <span className="ml-1 text-info font-medium">({l.simulatorCode})</span>}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{instr?.lastName || '—'}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1">
                          <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", st.cls)}>{st.label}</span>
                          {conflict && <AlertTriangle className="w-3.5 h-3.5 text-destructive" />}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Day view */}
      {viewMode === 'day' && (
        <DayView lessons={getLessonsForDate(dateStr(currentDate))} hasConflict={hasConflict} />
      )}

      {/* Week view */}
      {viewMode === 'week' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border">
            {weekDays.map((d, i) => (
              <div key={i} className={cn("px-2 py-2.5 text-center border-r border-border last:border-r-0",
                dateStr(d) === todayStr ? "bg-primary/5" : "bg-muted/30"
              )}>
                <p className="text-[10px] font-medium text-muted-foreground">{dayNames[i]}</p>
                <p className={cn("text-sm font-bold", dateStr(d) === todayStr ? "text-primary" : "text-foreground")}>{d.getDate()}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 min-h-[300px]">
            {weekDays.map((d, i) => {
              const dayLessons = getLessonsForDate(dateStr(d));
              return (
                <div key={i} className={cn("border-r border-border last:border-r-0 p-1.5",
                  dateStr(d) === todayStr && "bg-primary/5"
                )}>
                  {dayLessons.map(l => {
                    const topic = programTopics.find(t => t.id === l.topicId);
                    const group = trainingGroups.find(g => g.id === l.groupId);
                    const conflict = hasConflict(l.id);
                    const st = LESSON_STATUS[l.status] || LESSON_STATUS.planned;
                    return (
                      <div key={l.id} className={cn(
                        "text-[10px] px-1.5 py-1 rounded mb-1 cursor-pointer hover:opacity-80 transition-opacity",
                        conflict ? "bg-destructive/10 border border-destructive/30" : st.cls
                      )}>
                        <p className="font-medium truncate">{l.startTime} {group?.name}</p>
                        <p className="truncate opacity-75">{topic?.title}</p>
                        {conflict && <AlertTriangle className="w-2.5 h-2.5 text-destructive mt-0.5" />}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Month view */}
      {viewMode === 'month' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border">
            {dayNames.map(d => (
              <div key={d} className="px-2 py-2 text-xs font-semibold text-muted-foreground text-center bg-muted/30">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays.map((d, idx) => {
              const ds = dateStr(d);
              const dayLessons = getLessonsForDate(ds);
              const isCurrentMonth = d.getMonth() === currentDate.getMonth();
              return (
                <div key={idx} className={cn("min-h-[80px] border-b border-r border-border p-1",
                  ds === todayStr && "bg-primary/5",
                  !isCurrentMonth && "opacity-40"
                )}>
                  <div className={cn("text-xs font-medium mb-0.5", ds === todayStr ? "text-primary" : "text-muted-foreground")}>
                    {d.getDate()}
                  </div>
                  {dayLessons.slice(0, 2).map(l => {
                    const group = trainingGroups.find(g => g.id === l.groupId);
                    const st = LESSON_STATUS[l.status] || LESSON_STATUS.planned;
                    const conflict = hasConflict(l.id);
                    return (
                      <div key={l.id} className={cn("text-[9px] px-1 py-0.5 rounded mb-0.5 truncate",
                        conflict ? "bg-destructive/10 text-destructive" : st.cls
                      )}>
                        {l.startTime} {group?.name}
                      </div>
                    );
                  })}
                  {dayLessons.length > 2 && (
                    <div className="text-[9px] text-muted-foreground px-1">+{dayLessons.length - 2}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

function DayView({ lessons, hasConflict }: { lessons: typeof scheduledLessons; hasConflict: (id: string) => boolean }) {
  const hours = Array.from({ length: 14 }, (_, i) => i + 7); // 07:00 — 20:00

  return (
    <div className="bg-card rounded-xl card-shadow overflow-hidden">
      <div className="divide-y divide-border">
        {hours.map(h => {
          const hourStr = String(h).padStart(2, '0');
          const hourLessons = lessons.filter(l => {
            const startH = parseInt(l.startTime.split(':')[0]);
            const endH = parseInt(l.endTime.split(':')[0]);
            return startH <= h && endH > h;
          });
          return (
            <div key={h} className="flex min-h-[48px]">
              <div className="w-16 shrink-0 px-2 py-2 text-xs text-muted-foreground font-medium border-r border-border">
                {hourStr}:00
              </div>
              <div className="flex-1 p-1 flex flex-wrap gap-1">
                {hourLessons.map(l => {
                  const topic = programTopics.find(t => t.id === l.topicId);
                  const group = trainingGroups.find(g => g.id === l.groupId);
                  const instr = users.find(u => u.id === l.instructorId);
                  const conflict = hasConflict(l.id);
                  const st = LESSON_STATUS[l.status] || LESSON_STATUS.planned;
                  const startH = parseInt(l.startTime.split(':')[0]);
                  if (startH !== h) return null; // Only render at start hour
                  return (
                    <div key={l.id} className={cn(
                      "text-xs px-2.5 py-1.5 rounded-lg flex-1 min-w-[200px] cursor-pointer",
                      conflict ? "bg-destructive/10 border border-destructive/30" : st.cls
                    )}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{l.startTime}–{l.endTime}</span>
                        {conflict && <AlertTriangle className="w-3 h-3 text-destructive" />}
                      </div>
                      <p className="font-medium mt-0.5">{group?.name} — {topic?.title}</p>
                      <p className="opacity-75">{instr?.lastName} · {l.location}{l.simulatorCode ? ` (${l.simulatorCode})` : ''}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ScheduleTab;
