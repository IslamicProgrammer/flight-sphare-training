import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Plane, Activity, GraduationCap, CalendarDays } from 'lucide-react';
import { buildLatinNameVariants, matchesCyrillic } from '@/lib/translitName';

const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];

const fmt = (s?: string | null) => s ? new Date(s).toLocaleDateString('ru-RU') : '—';

interface Props { pilotName: string }

export const KpiPersonalBlock: React.FC<Props> = ({ pilotName }) => {
  const [time, setTime] = useState<any[]>([]);
  const [flights, setFlights] = useState<any[]>([]);
  const [tbt, setTbt] = useState<any[]>([]);
  const [ffsRec, setFfsRec] = useState<any[]>([]);
  const [ffsFut, setFfsFut] = useState<any[]>([]);
  const [vacationSettings, setVacationSettings] = useState<any>(null);

  useEffect(() => {
    (async () => {
      // Матчинг по фамилии + первой букве имени, чтобы различать
      // братьев и однофамильцев (напр. IVANOV A.* и IVANOV S.*).
      const parts = pilotName.trim().split(/\s+/);
      const variants = buildLatinNameVariants(pilotName);
      const surname = variants[0];
      const firstInitial = parts[1] ? (variants.find(v => v.startsWith(surname + ' '))?.split(' ')[1]?.[0] || '') : '';
      const matches = (rowName?: string | null) => {
        if (!rowName) return false;
        if (matchesCyrillic(rowName, pilotName)) return true;
        const target = rowName.toUpperCase().replace(/\s+/g, ' ').trim();
        const tokens = target.split(/\s+/);
        if (tokens[0] !== surname) return false;
        if (!firstInitial) return true;
        // Второй токен обычно "I.O." или "I.O" или "IO"
        const second = (tokens[1] || '').replace(/[^A-Z]/g, '');
        return second.startsWith(firstInitial);
      };


      const [t, f, tt, fr, ff, vs] = await Promise.all([
        supabase.from('kpi_time_records').select('*'),
        supabase.from('kpi_flights').select('*').order('departure_date', { ascending: false }).limit(2000),
        supabase.from('kpi_three_by_three_records').select('*'),
        supabase.from('ffs_records').select('*'),
        supabase.from('ffs_future_records').select('*'),
        supabase.from('emarket_settings').select('*').limit(1).maybeSingle(),
      ]);
      setTime((t.data || []).filter((r: any) => matches(r.full_name)));
      setFlights((f.data || []).filter((r: any) => matches(r.full_name)).slice(0, 50));
      setTbt((tt.data || []).filter((r: any) => matches(r.full_name)));
      setFfsRec((fr.data || []).filter((r: any) => matches(r.full_name)));
      setFfsFut((ff.data || []).filter((r: any) => matches(r.full_name)));
      setVacationSettings(vs.data);
    })();
  }, [pilotName]);


  return (
    <Tabs defaultValue="time">
      <TabsList>
        <TabsTrigger value="time"><Clock className="w-3.5 h-3.5 mr-1.5" />Time</TabsTrigger>
        <TabsTrigger value="routes"><Plane className="w-3.5 h-3.5 mr-1.5" />Routes</TabsTrigger>
        <TabsTrigger value="tbt"><Activity className="w-3.5 h-3.5 mr-1.5" />3×3</TabsTrigger>
        <TabsTrigger value="ffs"><GraduationCap className="w-3.5 h-3.5 mr-1.5" />FFS</TabsTrigger>
        
      </TabsList>

      <TabsContent value="time" className="mt-4">
        {time.length === 0 ? (
          <p className="text-sm text-muted-foreground">Нет данных по налёту</p>
        ) : (
          <div className="space-y-3">
            {time.map(r => (
              <Card key={r.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-semibold text-foreground">{r.year} · {r.category}</p>
                  </div>
                  <div className="flex gap-4 text-sm">
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground uppercase">Налёт</p>
                      <p className="font-bold">{r.total_flight ?? '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground uppercase">Ночь</p>
                      <p className="font-bold">{r.total_night ?? '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground uppercase">Рабочее</p>
                      <p className="font-bold">{r.total_work ?? '—'}</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  {MONTHS.map((m, i) => {
                    const k = String(i + 1);
                    const v = r.monthly?.[k] || r.monthly?.[m];
                    return (
                      <div key={m} className="text-center p-1.5 rounded bg-muted">
                        <p className="text-[10px] text-muted-foreground">{m}</p>
                        <p className="text-xs font-semibold">{v?.flight ?? v ?? '—'}</p>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="routes" className="mt-4">
        {flights.length === 0 ? (
          <p className="text-sm text-muted-foreground">Нет данных по полётам</p>
        ) : (
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Дата</TableHead>
                  <TableHead>Рейс</TableHead>
                  <TableHead>Маршрут</TableHead>
                  <TableHead>ВС</TableHead>
                  <TableHead>Роль</TableHead>
                  <TableHead className="text-right">Налёт</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flights.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm">{fmt(r.departure_date)}</TableCell>
                    <TableCell className="text-sm font-medium">{r.flight_number || '—'}</TableCell>
                    <TableCell className="text-sm">{r.port_departure || '—'} → {r.port_arrival || '—'}</TableCell>
                    <TableCell className="text-sm">{r.aircraft_type || '—'}</TableCell>
                    <TableCell className="text-sm">{r.role || '—'}</TableCell>
                    <TableCell className="text-sm text-right font-semibold">{r.flight_hours || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </TabsContent>

      <TabsContent value="tbt" className="mt-4">
        {tbt.length === 0 ? (
          <p className="text-sm text-muted-foreground">Нет данных по 3×3</p>
        ) : tbt.map(r => (
          <Card key={r.id} className="p-4 mb-3">
            <div className="flex items-center justify-between mb-3">
              <p className="font-semibold">{r.year}</p>
              <div className="flex gap-4 text-sm">
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground uppercase">Взлёты</p>
                  <p className="font-bold">{r.total_takeoffs ?? '—'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground uppercase">Посадки</p>
                  <p className="font-bold">{r.total_landings ?? '—'}</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-1">
              {MONTHS.map((m, i) => {
                const v = r.monthly?.[String(i + 1)] || r.monthly?.[m] || {};
                return (
                  <div key={m} className="text-center p-1.5 rounded bg-muted">
                    <p className="text-[10px] text-muted-foreground">{m}</p>
                    <p className="text-xs font-semibold">{v.takeoffs ?? '—'}/{v.landings ?? '—'}</p>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </TabsContent>

      <TabsContent value="ffs" className="mt-4 space-y-4">
        <div>
          <h4 className="text-sm font-semibold mb-2">Выполненные проверки</h4>
          {ffsRec.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет записей</p>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Тип</TableHead>
                    <TableHead>Подтип</TableHead>
                    <TableHead>Действует с</TableHead>
                    <TableHead>Действует до</TableHead>
                    <TableHead>Оценка</TableHead>
                    <TableHead>Экзаменатор</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ffsRec.map(r => (
                    <TableRow key={r.id}>
                      <TableCell className="text-sm">{r.aircraft_group}</TableCell>
                      <TableCell className="text-sm">{r.subtype}</TableCell>
                      <TableCell className="text-sm">{fmt(r.valid_from)}</TableCell>
                      <TableCell className="text-sm">{fmt(r.valid_to)}</TableCell>
                      <TableCell className="text-sm"><Badge variant="outline">{r.grade || '—'}</Badge></TableCell>
                      <TableCell className="text-sm">{r.examiner || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-2">Запланированные</h4>
          {ffsFut.length === 0 ? (
            <p className="text-sm text-muted-foreground">Запланированных проверок нет</p>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Документ</TableHead>
                    <TableHead>Тип</TableHead>
                    <TableHead>Действует до</TableHead>
                    <TableHead>Дата сдачи</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ffsFut.map(r => (
                    <TableRow key={r.id}>
                      <TableCell className="text-sm">{r.doc_name || '—'}</TableCell>
                      <TableCell className="text-sm">{r.doc_type || '—'}</TableCell>
                      <TableCell className="text-sm">{fmt(r.valid_to)}</TableCell>
                      <TableCell className="text-sm">{fmt(r.pass_date)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </TabsContent>

    </Tabs>
  );
};
