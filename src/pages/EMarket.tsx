import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import {
  Plane, Plus, Heart, MapPin, Calendar as CalendarIcon, FileDown, Copy, CheckCircle2,
  XCircle, AlertTriangle, Sparkles, Clock, Users, Plus as PlusIcon, RefreshCcw, Lightbulb,
  Settings, Trash2, Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AIRPORTS, findAirport } from '@/lib/airports';
import { FlightMap, MapRoute } from '@/components/emarket/FlightMap';
import {
  VACATION_TOTAL_DAYS, VACATION_MAIN_PART_DAYS, daysBetween, dateRangeOverlaps,
  getMainPartDeadline, daysUntilDeadline, formatDateRu,
} from '@/lib/vacationRules';
import { generateVacationPdf } from '@/lib/vacationPdf';

interface Pilot {
  id: string;
  full_name: string;
  position: string;
  aircraft_type: string;
  base: string;
  vacation_days_total: number;
}

interface FlightOffer {
  id: string;
  owner_pilot_id: string | null;
  owner_name: string;
  flight_number: string;
  from_city: string;
  from_iata: string | null;
  to_city: string;
  to_iata: string | null;
  from_lat: number | null;
  from_lng: number | null;
  to_lat: number | null;
  to_lng: number | null;
  departure_at: string;
  arrival_at: string;
  flight_date: string;
  aircraft_type: string;
  status: 'active' | 'taken' | 'cancelled';
  taken_by_pilot_id: string | null;
  taken_by_name: string | null;
  taken_at: string | null;
  notes: string | null;
  created_at: string;
}

interface VacationRequest {
  id: string;
  pilot_id: string | null;
  pilot_name: string;
  pilot_position: string;
  pilot_aircraft_type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  is_main_part: boolean;
  is_flexible: boolean;
  status: 'pending' | 'approved' | 'rejected';
  reason: string | null;
}

interface EMarketSettings {
  id: string;
  monthly_offer_limit: number;
  monthly_take_limit: number;
  vacation_total_days: number;
  main_part_days: number;
  main_part_deadline: string | null;
  additional_part_days: number;
  additional_part_deadline: string | null;
}

const DEFAULT_SETTINGS: EMarketSettings = {
  id: '',
  monthly_offer_limit: 3,
  monthly_take_limit: 3,
  vacation_total_days: 42,
  main_part_days: 22,
  main_part_deadline: null,
  additional_part_days: 20,
  additional_part_deadline: null,
};

// =============================================================================
// MAIN PAGE
// =============================================================================
export default function EMarket() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'training_manager';

  const [pilots, setPilots] = useState<Pilot[]>([]);
  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [vacations, setVacations] = useState<VacationRequest[]>([]);
  const [currentPilotId, setCurrentPilotId] = useState<string>('');
  const [settings, setSettings] = useState<EMarketSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const loadAll = async () => {
    const [p, o, v, s] = await Promise.all([
      supabase.from('pilots').select('*').order('full_name'),
      supabase.from('flight_offers').select('*').order('created_at', { ascending: false }),
      supabase.from('vacation_requests').select('*').order('start_date', { ascending: false }),
      supabase.from('emarket_settings').select('*').limit(1).maybeSingle(),
    ]);
    if (p.data) {
      setPilots(p.data as Pilot[]);
      if (!currentPilotId && p.data[0]) setCurrentPilotId((p.data[0] as Pilot).id);
    }
    if (o.data) setOffers(o.data as FlightOffer[]);
    if (v.data) setVacations(v.data as VacationRequest[]);
    if (s.data) setSettings(s.data as EMarketSettings);
  };

  useEffect(() => { loadAll(); /* eslint-disable-next-line */ }, []);

  const currentPilot = pilots.find(p => p.id === currentPilotId);

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-accent" />
            V. E-Market
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Маркетплейс обмена рейсами и подача заявок на отпуск
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
              <Settings className="w-4 h-4 mr-2" />Настройки
            </Button>
          )}

          {/* Show "logged-in pilot" badge for non-admins (no selection — он подаёт только от себя) */}
          {!isAdmin && currentPilot && (
            <div className="flex items-center gap-3 px-4 py-2 rounded-2xl border bg-card">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                {currentPilot.full_name.split(' ').map(s => s[0]).slice(0, 2).join('')}
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">{currentPilot.full_name}</p>
                <p className="text-xs text-muted-foreground">{currentPilot.position} · {currentPilot.aircraft_type}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <Tabs defaultValue="vacation" className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="vacation"><Heart className="w-4 h-4 mr-2" />Отпуска</TabsTrigger>
          <TabsTrigger value="market"><Plane className="w-4 h-4 mr-2" />Обмен рейсами</TabsTrigger>
        </TabsList>

        <TabsContent value="vacation">
          {isAdmin ? (
            <AdminVacationView vacations={vacations} pilots={pilots} settings={settings} onReload={loadAll} />
          ) : (
            <PilotVacationView
              vacations={vacations}
              pilots={pilots}
              currentPilot={currentPilot}
              settings={settings}
              onReload={loadAll}
            />
          )}
        </TabsContent>

        <TabsContent value="market">
          {isAdmin ? (
            <AdminMarketView offers={offers} pilots={pilots} onReload={loadAll} />
          ) : (
            <PilotMarketView
              offers={offers}
              pilots={pilots}
              currentPilot={currentPilot}
              settings={settings}
              onReload={loadAll}
            />
          )}
        </TabsContent>
      </Tabs>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} settings={settings} onSaved={loadAll} />
    </div>
  );
}

// =============================================================================
// PILOT MARKET VIEW
// =============================================================================
function PilotMarketView({ offers, pilots, currentPilot, settings, onReload }: {
  offers: FlightOffer[]; pilots: Pilot[]; currentPilot?: Pilot; settings: EMarketSettings; onReload: () => void;
}) {
  const MONTHLY_OFFER_LIMIT = settings.monthly_offer_limit;
  const MONTHLY_TAKE_LIMIT = settings.monthly_take_limit;
  const [createOpen, setCreateOpen] = useState(false);

  if (!currentPilot) return <div className="text-muted-foreground">Загрузка...</div>;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const myOffersThisMonth = offers.filter(o =>
    o.owner_pilot_id === currentPilot.id && new Date(o.created_at) >= monthStart
  );
  const myTakesThisMonth = offers.filter(o =>
    o.taken_by_pilot_id === currentPilot.id && o.taken_at && new Date(o.taken_at) >= monthStart
  );

  const offersLeft = MONTHLY_OFFER_LIMIT - myOffersThisMonth.length;
  const takesLeft = MONTHLY_TAKE_LIMIT - myTakesThisMonth.length;

  const activeOffers = offers.filter(o => o.status === 'active' && o.owner_pilot_id !== currentPilot.id);
  const myActive = offers.filter(o => o.owner_pilot_id === currentPilot.id && o.status === 'active');

  const mapRoutes: MapRoute[] = activeOffers
    .filter(o => o.from_lat && o.to_lat)
    .map(o => ({
      id: o.id,
      fromLat: Number(o.from_lat), fromLng: Number(o.from_lng),
      toLat: Number(o.to_lat), toLng: Number(o.to_lng),
      fromCity: o.from_city, toCity: o.to_city,
      flightNumber: o.flight_number,
      status: 'active' as const,
    }));

  const handleTake = async (offer: FlightOffer) => {
    if (takesLeft <= 0) {
      toast.error('Месячный лимит принятых рейсов исчерпан (3)');
      return;
    }
    const { error } = await supabase
      .from('flight_offers')
      .update({
        status: 'taken',
        taken_by_pilot_id: currentPilot.id,
        taken_by_name: currentPilot.full_name,
        taken_at: new Date().toISOString(),
      })
      .eq('id', offer.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Рейс ${offer.flight_number} принят!`);
    onReload();
  };

  return (
    <div className="space-y-5">
      {/* Hearts / limits header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Осталось публикаций</p>
                <p className="text-2xl font-bold mt-1">{Math.max(0, offersLeft)} / {MONTHLY_OFFER_LIMIT}</p>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: MONTHLY_OFFER_LIMIT }).map((_, i) => (
                  <Heart
                    key={i}
                    className={cn('w-7 h-7 transition-all', i < offersLeft
                      ? 'fill-red-500 text-red-500 animate-pulse'
                      : 'text-muted-foreground/30')}
                  />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Можно принять ещё</p>
                <p className="text-2xl font-bold mt-1">{Math.max(0, takesLeft)} / {MONTHLY_TAKE_LIMIT}</p>
              </div>
              <CheckCircle2 className="w-10 h-10 text-emerald-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Button size="lg" className="w-full h-full min-h-[60px] gap-2"
              disabled={offersLeft <= 0}
              onClick={() => setCreateOpen(true)}>
              <Plus className="w-5 h-5" />
              Создать предложение
            </Button>
          </CardContent>
        </Card>
      </div>


      {/* Catalog of offers */}
      <Card>
        <CardHeader>
          <CardTitle>Активные предложения ({activeOffers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {activeOffers.length === 0 ? (
            <p className="text-muted-foreground text-sm">Пока ничего нет. Будь первым!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeOffers.map(o => (
                <OfferCard key={o.id} offer={o} onTake={() => handleTake(o)} canTake={takesLeft > 0} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* My active offers */}
      {myActive.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Мои активные предложения ({myActive.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myActive.map(o => (
                <OfferCard key={o.id} offer={o} mine onCancel={async () => {
                  await supabase.from('flight_offers').update({ status: 'cancelled' }).eq('id', o.id);
                  toast.success('Отменено');
                  onReload();
                }} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <CreateOfferDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        pilot={currentPilot}
        onCreated={onReload}
      />
    </div>
  );
}

// =============================================================================
// OFFER CARD
// =============================================================================
function OfferCard({ offer, onTake, onCancel, canTake, mine }: {
  offer: FlightOffer; onTake?: () => void; onCancel?: () => void; canTake?: boolean; mine?: boolean;
}) {
  const dep = new Date(offer.departure_at);
  const arr = new Date(offer.arrival_at);
  return (
    <div className="rounded-2xl border bg-card p-4 hover:shadow-lg transition-all hover:-translate-y-0.5">
      <div className="flex items-center justify-between mb-3">
        <Badge variant="outline" className="font-mono">{offer.flight_number}</Badge>
        <Badge className="bg-primary/10 text-primary hover:bg-primary/10">{offer.aircraft_type}</Badge>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 text-center">
          <p className="text-xs text-muted-foreground">{offer.from_iata}</p>
          <p className="font-bold text-sm">{offer.from_city}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{format(dep, 'HH:mm')}</p>
        </div>
        <div className="flex-shrink-0 text-accent">
          <Plane className="w-5 h-5 rotate-90" />
        </div>
        <div className="flex-1 text-center">
          <p className="text-xs text-muted-foreground">{offer.to_iata}</p>
          <p className="font-bold text-sm">{offer.to_city}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{format(arr, 'HH:mm')}</p>
        </div>
      </div>
      <div className="text-xs text-muted-foreground border-t pt-2 space-y-1">
        <div className="flex items-center gap-1.5"><CalendarIcon className="w-3 h-3" />{formatDateRu(offer.flight_date)}</div>
        <div className="flex items-center gap-1.5"><Users className="w-3 h-3" />{offer.owner_name}</div>
      </div>
      {!mine && onTake && (
        <Button size="sm" className="w-full mt-3" onClick={onTake} disabled={!canTake}>
          {canTake ? 'Принять рейс' : 'Лимит исчерпан'}
        </Button>
      )}
      {mine && onCancel && (
        <Button size="sm" variant="outline" className="w-full mt-3" onClick={onCancel}>
          Отменить
        </Button>
      )}
    </div>
  );
}

// =============================================================================
// CREATE OFFER DIALOG
// =============================================================================
function CreateOfferDialog({ open, onOpenChange, pilot, onCreated }: {
  open: boolean; onOpenChange: (v: boolean) => void; pilot: Pilot; onCreated: () => void;
}) {
  const [flightNumber, setFlightNumber] = useState('');
  const [from, setFrom] = useState('TAS');
  const [to, setTo] = useState('IST');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [depTime, setDepTime] = useState('08:00');
  const [arrTime, setArrTime] = useState('11:30');
  const [aircraftType, setAircraftType] = useState(pilot.aircraft_type);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setFlightNumber(''); setFrom('TAS'); setTo('IST');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setDepTime('08:00'); setArrTime('11:30');
    setAircraftType(pilot.aircraft_type); setNotes('');
  };

  const handleSubmit = async () => {
    if (!flightNumber.trim()) { toast.error('Введите номер рейса'); return; }
    if (from === to) { toast.error('Город вылета и прилёта должны различаться'); return; }
    setSaving(true);
    const fromAirport = findAirport(from)!;
    const toAirport = findAirport(to)!;
    const { error } = await supabase.from('flight_offers').insert({
      owner_pilot_id: pilot.id,
      owner_name: pilot.full_name,
      flight_number: flightNumber.trim().toUpperCase(),
      from_city: fromAirport.city, from_iata: fromAirport.iata,
      to_city: toAirport.city, to_iata: toAirport.iata,
      from_lat: fromAirport.lat, from_lng: fromAirport.lng,
      to_lat: toAirport.lat, to_lng: toAirport.lng,
      departure_at: `${date}T${depTime}:00.000Z`,
      arrival_at: `${date}T${arrTime}:00.000Z`,
      flight_date: date,
      aircraft_type: aircraftType,
      notes: notes || null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Предложение создано! 🎉');
    reset();
    onOpenChange(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Новое предложение обмена</DialogTitle>
          <DialogDescription>Предложи свой рейс другому пилоту</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Номер рейса *</Label>
            <Input value={flightNumber} onChange={e => setFlightNumber(e.target.value)} placeholder="CA-501" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Откуда *</Label>
              <Select value={from} onValueChange={setFrom}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{AIRPORTS.map(a => (
                  <SelectItem key={a.iata} value={a.iata}>{a.iata} — {a.city}</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Куда *</Label>
              <Select value={to} onValueChange={setTo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{AIRPORTS.map(a => (
                  <SelectItem key={a.iata} value={a.iata}>{a.iata} — {a.city}</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Дата *</Label>
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Время вылета</Label>
              <Input type="time" value={depTime} onChange={e => setDepTime(e.target.value)} />
            </div>
            <div>
              <Label>Время посадки</Label>
              <Input type="time" value={arrTime} onChange={e => setArrTime(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Тип борта</Label>
            <Select value={aircraftType} onValueChange={setAircraftType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="A320">A320</SelectItem>
                <SelectItem value="B737">B737</SelectItem>
                <SelectItem value="E190">E190</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Примечания</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Отменить</Button>
          <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Сохранение...' : 'Опубликовать'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =============================================================================
// ADMIN MARKET VIEW
// =============================================================================
function AdminMarketView({ offers, pilots, onReload }: {
  offers: FlightOffer[]; pilots: Pilot[]; onReload: () => void;
}) {
  const totalCreated = offers.length;
  const totalTaken = offers.filter(o => o.status === 'taken').length;
  const totalActive = offers.filter(o => o.status === 'active').length;

  const mapRoutes: MapRoute[] = offers
    .filter((o): o is FlightOffer & { status: 'active' | 'taken' } =>
      (o.status === 'active' || o.status === 'taken') && !!o.from_lat && !!o.to_lat
    )
    .map(o => ({
      id: o.id,
      fromLat: Number(o.from_lat), fromLng: Number(o.from_lng),
      toLat: Number(o.to_lat), toLng: Number(o.to_lng),
      fromCity: o.from_city, toCity: o.to_city,
      flightNumber: o.flight_number,
      status: o.status,
    }));

  const copyTable = () => {
    const header = 'Дата\tРейс\tОткуда\tКуда\tВылет\tПосадка\tТип\tВладелец\tПринял\tСтатус';
    const rows = offers.map(o => [
      formatDateRu(o.flight_date), o.flight_number, o.from_city, o.to_city,
      format(new Date(o.departure_at), 'HH:mm'),
      format(new Date(o.arrival_at), 'HH:mm'),
      o.aircraft_type, o.owner_name, o.taken_by_name || '—', o.status,
    ].join('\t')).join('\n');
    navigator.clipboard.writeText(`${header}\n${rows}`);
    toast.success('Данные скопированы');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Создано предложений" value={totalCreated} icon={<PlusIcon className="w-5 h-5" />} />
        <StatCard label="Активных" value={totalActive} icon={<Clock className="w-5 h-5 text-amber-500" />} />
        <StatCard label="Принятых" value={totalTaken} icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />} />
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="w-5 h-5" />Карта рейсов</CardTitle></CardHeader>
        <CardContent>
          {mapRoutes.length > 0
            ? <FlightMap routes={mapRoutes} height={460} />
            : <div className="h-[460px] flex items-center justify-center text-muted-foreground border border-dashed rounded-2xl">Данные отсутствуют</div>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Журнал обменов</CardTitle>
          <Button variant="outline" size="sm" onClick={copyTable}><Copy className="w-4 h-4 mr-2" />Скопировать</Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Дата</TableHead>
                  <TableHead>Рейс</TableHead>
                  <TableHead>Маршрут</TableHead>
                  <TableHead>Время</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Владелец</TableHead>
                  <TableHead>Принял</TableHead>
                  <TableHead>Статус</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {offers.map(o => (
                  <TableRow key={o.id}>
                    <TableCell className="text-xs">{formatDateRu(o.flight_date)}</TableCell>
                    <TableCell className="font-mono text-xs">{o.flight_number}</TableCell>
                    <TableCell className="text-xs">{o.from_iata} → {o.to_iata}</TableCell>
                    <TableCell className="text-xs">{format(new Date(o.departure_at), 'HH:mm')}–{format(new Date(o.arrival_at), 'HH:mm')}</TableCell>
                    <TableCell className="text-xs">{o.aircraft_type}</TableCell>
                    <TableCell className="text-xs">{o.owner_name}</TableCell>
                    <TableCell className="text-xs">{o.taken_by_name || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={o.status === 'taken' ? 'default' : o.status === 'active' ? 'secondary' : 'outline'}>
                        {o.status === 'taken' ? 'принято' : o.status === 'active' ? 'активно' : 'отменено'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {offers.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Нет данных</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="pt-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
        </div>
        <div className="text-muted-foreground">{icon}</div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// PILOT VACATION VIEW
// =============================================================================
function PilotVacationView({ vacations, pilots, currentPilot, settings, onReload }: {
  vacations: VacationRequest[]; pilots: Pilot[]; currentPilot?: Pilot; settings: EMarketSettings; onReload: () => void;
}) {
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [isFlexible, setIsFlexible] = useState(false);
  const [isMain, setIsMain] = useState(false);

  if (!currentPilot) return <div className="text-muted-foreground">Загрузка...</div>;

  const myVacations = vacations.filter(v => v.pilot_id === currentPilot.id);
  const usedDays = myVacations.filter(v => v.status !== 'rejected').reduce((s, v) => s + v.days_count, 0);
  const usedMain = myVacations.filter(v => v.status !== 'rejected' && v.is_main_part).reduce((s, v) => s + v.days_count, 0);
  const usedAdditional = usedDays - usedMain;
  const totalDays = settings.vacation_total_days;
  const mainPartTotal = settings.main_part_days;
  const additionalPartTotal = settings.additional_part_days;
  const daysLeft = totalDays - usedDays;
  const mainLeft = Math.max(0, mainPartTotal - usedMain);
  const additionalLeft = Math.max(0, additionalPartTotal - usedAdditional);
  const mainDeadline = settings.main_part_deadline ? new Date(settings.main_part_deadline) : null;
  const additionalDeadline = settings.additional_part_deadline ? new Date(settings.additional_part_deadline) : null;
  const daysToMainDeadline = mainDeadline ? daysUntilDeadline(mainDeadline) : null;
  const daysToAdditionalDeadline = additionalDeadline ? daysUntilDeadline(additionalDeadline) : null;

  // Check availability against 10% rule
  const checkAvailability = (start: string, end: string): { ok: boolean; conflict?: string; suggestion?: { start: string; end: string } } => {
    const samePool = pilots.filter(p =>
      p.aircraft_type === currentPilot.aircraft_type || p.position === currentPilot.position
    );
    const limit = Math.max(1, Math.floor(samePool.length * 0.1));

    const overlapping = vacations.filter(v =>
      v.status !== 'rejected' &&
      v.pilot_id !== currentPilot.id &&
      (v.pilot_aircraft_type === currentPilot.aircraft_type || v.pilot_position === currentPilot.position) &&
      dateRangeOverlaps(start, end, v.start_date, v.end_date)
    );

    if (overlapping.length >= limit) {
      // try shifting +/- 1..7 days
      for (let shift = 1; shift <= 7; shift++) {
        for (const dir of [1, -1]) {
          const s2 = new Date(start); s2.setDate(s2.getDate() + dir * shift);
          const e2 = new Date(end); e2.setDate(e2.getDate() + dir * shift);
          const s2s = s2.toISOString().slice(0, 10);
          const e2s = e2.toISOString().slice(0, 10);
          const conflict2 = vacations.filter(v =>
            v.status !== 'rejected' &&
            v.pilot_id !== currentPilot.id &&
            (v.pilot_aircraft_type === currentPilot.aircraft_type || v.pilot_position === currentPilot.position) &&
            dateRangeOverlaps(s2s, e2s, v.start_date, v.end_date)
          );
          if (conflict2.length < limit) {
            return { ok: false, conflict: `${overlapping.length} пилотов вашей категории уже в отпуске (лимит ${limit})`, suggestion: { start: s2s, end: e2s } };
          }
        }
      }
      return { ok: false, conflict: `${overlapping.length} пилотов вашей категории уже в отпуске (лимит ${limit})` };
    }
    return { ok: true };
  };

  const startStr = startDate?.toISOString().slice(0, 10);
  const endStr = endDate?.toISOString().slice(0, 10);
  const days = startStr && endStr ? daysBetween(startStr, endStr) : 0;
  const availability = startStr && endStr ? checkAvailability(startStr, endStr) : null;

  const handleSubmit = async () => {
    if (!startStr || !endStr) return;
    if (days > daysLeft) { toast.error(`Осталось только ${daysLeft} дней отпуска`); return; }
    const { error } = await supabase.from('vacation_requests').insert({
      pilot_id: currentPilot.id,
      pilot_name: currentPilot.full_name,
      pilot_position: currentPilot.position,
      pilot_aircraft_type: currentPilot.aircraft_type,
      start_date: startStr, end_date: endStr,
      days_count: days,
      is_main_part: isMain,
      is_flexible: isFlexible,
      status: 'approved', // auto-approve since check passed
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Заявка на отпуск подана! 🌴');
    setStartDate(undefined); setEndDate(undefined);
    onReload();
  };

  return (
    <div className="space-y-5">
      {/* Top KPI: total balance */}
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/30">
        <CardContent className="pt-6 flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Общий баланс отпуска</p>
            <p className="text-4xl font-bold mt-1 text-primary">{daysLeft} <span className="text-lg text-muted-foreground font-normal">из {totalDays} дн.</span></p>
          </div>
          <Heart className="w-12 h-12 text-primary/40" />
        </CardContent>
      </Card>

      {/* Two separate sections — Main part / Additional part */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Main part */}
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              Основная часть отпуска
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold">{mainLeft} <span className="text-sm text-muted-foreground font-normal">/ {mainPartTotal} дн.</span></p>
                <p className="text-xs text-muted-foreground">осталось подать</p>
              </div>
            </div>
            <div className="pt-2 border-t">
              {mainDeadline ? (
                <>
                  <p className="text-xs text-muted-foreground">Дедлайн подачи заявки</p>
                  <p className={cn('text-base font-semibold', daysToMainDeadline! < 30 ? 'text-destructive' : 'text-foreground')}>
                    {format(mainDeadline, 'dd MMMM yyyy', { locale: ru })}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {daysToMainDeadline! > 0 ? `осталось ${daysToMainDeadline} дн.` : 'дедлайн прошёл'}
                  </p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground italic">Дедлайна нет</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Additional part */}
        <Card className="border-l-4 border-l-accent">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="w-4 h-4 text-accent" />
              Дополнительная часть отпуска
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold">{additionalLeft} <span className="text-sm text-muted-foreground font-normal">/ {additionalPartTotal} дн.</span></p>
                <p className="text-xs text-muted-foreground">осталось подать</p>
              </div>
            </div>
            <div className="pt-2 border-t">
              {additionalDeadline ? (
                <>
                  <p className="text-xs text-muted-foreground">Дедлайн подачи заявки</p>
                  <p className={cn('text-base font-semibold', daysToAdditionalDeadline! < 30 ? 'text-destructive' : 'text-foreground')}>
                    {format(additionalDeadline, 'dd MMMM yyyy', { locale: ru })}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {daysToAdditionalDeadline! > 0 ? `осталось ${daysToAdditionalDeadline} дн.` : 'дедлайн прошёл'}
                  </p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground italic">Дедлайна нет</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Date picker block */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CalendarIcon className="w-5 h-5 text-accent" />Проверка даты</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Начало отпуска</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, 'dd.MM.yyyy') : 'Выберите дату'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={startDate} onSelect={setStartDate} className={cn('p-3 pointer-events-auto')} />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <Label>Конец отпуска</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, 'dd.MM.yyyy') : 'Выберите дату'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={endDate} onSelect={setEndDate} className={cn('p-3 pointer-events-auto')} />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={isFlexible} onCheckedChange={setIsFlexible} />
              <span className="text-sm">Дата гибкая (готов сдвинуть)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={isMain} onCheckedChange={setIsMain} />
              <span className="text-sm">Основная часть ({mainPartTotal} дн.)</span>
            </label>
          </div>

          {availability && (
            <div className={cn(
              'rounded-xl p-4 border-2 transition-all',
              availability.ok ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300' : 'bg-red-50 dark:bg-red-950/30 border-red-300'
            )}>
              {availability.ok ? (
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  <div>
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">Дата свободна!</p>
                    <p className="text-sm text-muted-foreground">Можно подать заявку на {days} дн.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <XCircle className="w-6 h-6 text-red-600" />
                    <div>
                      <p className="font-bold text-red-700 dark:text-red-400">Недоступно</p>
                      <p className="text-xs text-muted-foreground">{availability.conflict}</p>
                    </div>
                  </div>
                  {isFlexible && availability.suggestion && (
                    <div className="flex items-start gap-2 mt-2 pt-2 border-t border-amber-300/40 bg-amber-50 dark:bg-amber-950/30 -mx-4 -mb-4 px-4 py-3 rounded-b-xl">
                      <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">Подсказка</p>
                        <p className="text-xs">Если сдвинуть на {formatDateRu(availability.suggestion.start)} — {formatDateRu(availability.suggestion.end)}, отпуск возможен.</p>
                        <Button size="sm" variant="outline" className="mt-2" onClick={() => {
                          setStartDate(new Date(availability.suggestion!.start));
                          setEndDate(new Date(availability.suggestion!.end));
                        }}>
                          <RefreshCcw className="w-3 h-3 mr-1" />Применить
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {availability?.ok && (
            <Button size="lg" className="w-full" onClick={handleSubmit}>
              Подать заявку на отпуск ({days} дн.)
            </Button>
          )}
        </CardContent>
      </Card>

      {/* My active requests */}
      <Card>
        <CardHeader><CardTitle>Мои заявки ({myVacations.length})</CardTitle></CardHeader>
        <CardContent>
          {myVacations.length === 0 ? (
            <p className="text-muted-foreground text-sm">Заявок пока нет</p>
          ) : (
            <div className="space-y-2">
              {myVacations.map(v => {
                const handleCancel = async () => {
                  if (!confirm(`Отменить заявку на отпуск с ${formatDateRu(v.start_date)} по ${formatDateRu(v.end_date)}?`)) return;
                  const { error } = await supabase.from('vacation_requests').delete().eq('id', v.id);
                  if (error) { toast.error(error.message); return; }
                  toast.success('Заявка отменена');
                  onReload();
                };
                return (
                  <div key={v.id} className="flex items-center justify-between p-3 rounded-xl border bg-card flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className={cn('w-10 h-10 rounded-full flex items-center justify-center',
                        v.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                        v.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')}>
                        {v.status === 'approved' ? <CheckCircle2 className="w-5 h-5" /> :
                         v.status === 'rejected' ? <XCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{formatDateRu(v.start_date)} — {formatDateRu(v.end_date)}</p>
                        <p className="text-xs text-muted-foreground">{v.days_count} дн. {v.is_main_part && '· основная часть'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => generateVacationPdf({ ...v, pilot: currentPilot })}>
                        <FileDown className="w-4 h-4 mr-2" />PDF
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleCancel}>
                        <Trash2 className="w-4 h-4 mr-1" />Отменить
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// =============================================================================
// ADMIN VACATION VIEW
// =============================================================================
function AdminVacationView({ vacations, pilots, settings, onReload }: {
  vacations: VacationRequest[]; pilots: Pilot[]; settings: EMarketSettings; onReload: () => void;
}) {
  const today = new Date();
  const [detailsVacation, setDetailsVacation] = useState<VacationRequest | null>(null);
  const detailsPilot = detailsVacation ? pilots.find(p => p.id === detailsVacation.pilot_id) : null;

  const onVacationNow = vacations.filter(v =>
    v.status === 'approved' &&
    new Date(v.start_date) <= today && new Date(v.end_date) >= today
  );

  const copyTable = () => {
    const header = 'Пилот\tДолжность\tТип\tНачало\tКонец\tДней\tОсновная\tСтатус';
    const rows = vacations.map(v => [
      v.pilot_name, v.pilot_position, v.pilot_aircraft_type,
      formatDateRu(v.start_date), formatDateRu(v.end_date),
      v.days_count, v.is_main_part ? 'да' : 'нет', v.status,
    ].join('\t')).join('\n');
    navigator.clipboard.writeText(`${header}\n${rows}`);
    toast.success('Список скопирован');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Всего заявок" value={vacations.length} icon={<CalendarIcon className="w-5 h-5" />} />
        <StatCard label="Сейчас в отпуске" value={onVacationNow.length} icon={<Heart className="w-5 h-5 text-red-500" />} />
        <StatCard label="Ожидают" value={vacations.filter(v => v.status === 'pending').length} icon={<Clock className="w-5 h-5 text-amber-500" />} />
      </div>

      {/* Calendar with month filter, pilot names, colored stripes */}
      <VacationCalendarCard
        vacations={vacations.filter(v => v.status === 'approved')}
        onSegmentClick={setDetailsVacation}
      />

      <PilotDetailsDialog
        open={!!detailsVacation}
        onOpenChange={(o) => !o && setDetailsVacation(null)}
        vacation={detailsVacation}
        pilot={detailsPilot}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Все заявки</CardTitle>
          <Button variant="outline" size="sm" onClick={copyTable}><Copy className="w-4 h-4 mr-2" />Скопировать список</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Пилот</TableHead>
                <TableHead>Должность/Тип</TableHead>
                <TableHead>Период</TableHead>
                <TableHead>Дней</TableHead>
                <TableHead>Основная</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>PDF</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vacations.map(v => {
                const pilot = pilots.find(p => p.id === v.pilot_id);
                return (
                  <TableRow key={v.id}>
                    <TableCell className="text-sm">{v.pilot_name}</TableCell>
                    <TableCell className="text-xs">{v.pilot_position} · {v.pilot_aircraft_type}</TableCell>
                    <TableCell className="text-xs">{formatDateRu(v.start_date)} — {formatDateRu(v.end_date)}</TableCell>
                    <TableCell className="text-xs font-bold">{v.days_count}</TableCell>
                    <TableCell>{v.is_main_part ? <Badge variant="default">да</Badge> : '—'}</TableCell>
                    <TableCell>
                      <Badge variant={v.status === 'approved' ? 'default' : v.status === 'pending' ? 'secondary' : 'destructive'}>
                        {v.status === 'approved' ? 'одобрено' : v.status === 'pending' ? 'ожидает' : 'отклонено'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" onClick={() => pilot && generateVacationPdf({ ...v, pilot })}>
                        <FileDown className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {vacations.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Заявок нет</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// =============================================================================
// VACATION CALENDAR — Google-Calendar-style with month filter, pilot names, colored stripes
// =============================================================================
const PILOT_COLORS = [
  { bg: 'hsl(210 80% 55%)', text: '#fff' },
  { bg: 'hsl(340 75% 55%)', text: '#fff' },
  { bg: 'hsl(160 70% 40%)', text: '#fff' },
  { bg: 'hsl(28 90% 55%)',  text: '#fff' },
  { bg: 'hsl(265 65% 55%)', text: '#fff' },
  { bg: 'hsl(190 75% 45%)', text: '#fff' },
  { bg: 'hsl(0 70% 55%)',   text: '#fff' },
  { bg: 'hsl(45 90% 50%)',  text: '#222' },
  { bg: 'hsl(120 50% 40%)', text: '#fff' },
  { bg: 'hsl(290 55% 50%)', text: '#fff' },
];

const colorForPilot = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PILOT_COLORS[h % PILOT_COLORS.length];
};

const RU_MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

function VacationCalendarCard({ vacations, onSegmentClick }: { vacations: VacationRequest[]; onSegmentClick?: (v: VacationRequest) => void }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const goPrev = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1);
  };
  const goNext = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between flex-wrap gap-3">
        <CardTitle className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-accent" />
          Календарь отпусков
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goPrev}>‹</Button>
          <Select value={String(month)} onValueChange={v => setMonth(Number(v))}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RU_MONTHS.map((m, i) => <SelectItem key={i} value={String(i)}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
            <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={goNext}>›</Button>
        </div>
      </CardHeader>
      <CardContent>
        <VacationCalendar vacations={vacations} year={year} month={month} onSegmentClick={onSegmentClick} />
      </CardContent>
    </Card>
  );
}

function VacationCalendar({ vacations, year, month, onSegmentClick }: { vacations: VacationRequest[]; year: number; month: number; onSegmentClick?: (v: VacationRequest) => void }) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const totalCells = offset + daysInMonth;
  const weeks = Math.ceil(totalCells / 7);

  // Filter vacations that overlap this month
  const monthStartIso = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const monthEndIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
  const monthVacations = vacations.filter(v =>
    v.end_date >= monthStartIso && v.start_date <= monthEndIso
  );

  // Build per-week segments (Google-Calendar-style) — split each vacation across week boundaries
  type Seg = { v: VacationRequest; weekIdx: number; startCol: number; span: number; isStart: boolean; isEnd: boolean; lane: number };
  const segments: Seg[] = [];

  for (const v of monthVacations) {
    // clamp to current month
    const vs = v.start_date < monthStartIso ? monthStartIso : v.start_date;
    const ve = v.end_date > monthEndIso ? monthEndIso : v.end_date;
    const startDay = parseInt(vs.split('-')[2], 10);
    const endDay = parseInt(ve.split('-')[2], 10);
    const startCellIdx = offset + startDay - 1;
    const endCellIdx = offset + endDay - 1;
    let cur = startCellIdx;
    while (cur <= endCellIdx) {
      const weekIdx = Math.floor(cur / 7);
      const colInWeek = cur % 7;
      const weekEnd = weekIdx * 7 + 6;
      const segEndCell = Math.min(endCellIdx, weekEnd);
      const span = segEndCell - cur + 1;
      segments.push({
        v,
        weekIdx,
        startCol: colInWeek,
        span,
        isStart: cur === startCellIdx,
        isEnd: segEndCell === endCellIdx,
        lane: 0, // assigned below
      });
      cur = segEndCell + 1;
    }
  }

  // Assign lanes per week (avoid overlap)
  for (let w = 0; w < weeks; w++) {
    const segsInWeek = segments.filter(s => s.weekIdx === w)
      .sort((a, b) => a.startCol - b.startCol || a.v.start_date.localeCompare(b.v.start_date));
    const lanes: Array<{ endCol: number }[]> = [];
    for (const s of segsInWeek) {
      let placed = false;
      for (let l = 0; l < lanes.length; l++) {
        const last = lanes[l][lanes[l].length - 1];
        if (last.endCol < s.startCol) {
          lanes[l].push({ endCol: s.startCol + s.span - 1 });
          s.lane = l;
          placed = true;
          break;
        }
      }
      if (!placed) {
        lanes.push([{ endCol: s.startCol + s.span - 1 }]);
        s.lane = lanes.length - 1;
      }
    }
  }

  const maxLanes = Math.max(2, ...segments.map(s => s.lane + 1));
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground mb-2">
        {['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d => <div key={d}>{d}</div>)}
      </div>

      <div className="space-y-1">
        {Array.from({ length: weeks }).map((_, wIdx) => {
          const weekSegs = segments.filter(s => s.weekIdx === wIdx);
          return (
            <div key={wIdx} className="relative">
              {/* day cells */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 7 }).map((__, c) => {
                  const cellIdx = wIdx * 7 + c;
                  const day = cellIdx - offset + 1;
                  const inMonth = day >= 1 && day <= daysInMonth;
                  const dayIso = inMonth ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
                  const isToday = dayIso === todayIso;
                  return (
                    <div
                      key={c}
                      className={cn(
                        'rounded-lg border p-1 text-xs',
                        inMonth ? 'bg-card' : 'bg-muted/30',
                        isToday && 'ring-2 ring-primary'
                      )}
                      style={{ minHeight: `${28 + maxLanes * 22}px` }}
                    >
                      {inMonth && (
                        <div className={cn('font-bold text-right pr-1', isToday && 'text-primary')}>{day}</div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* overlay stripes */}
              <div className="absolute inset-x-0 top-6 pointer-events-none">
                {weekSegs.map((s, i) => {
                  const color = colorForPilot(s.v.pilot_name);
                  const leftPct = (s.startCol / 7) * 100;
                  const widthPct = (s.span / 7) * 100;
                  const top = s.lane * 22;
                  return (
                    <div
                      key={`${s.v.id}-${i}`}
                      className={cn("absolute h-[18px] flex items-center px-2 text-[10px] font-semibold truncate shadow-sm pointer-events-auto", onSegmentClick && "cursor-pointer hover:brightness-110 hover:shadow-md transition-all")}
                      onClick={() => onSegmentClick?.(s.v)}
                      style={{
                        left: `calc(${leftPct}% + 4px)`,
                        width: `calc(${widthPct}% - 8px)`,
                        top: `${top}px`,
                        background: color.bg,
                        color: color.text,
                        borderTopLeftRadius: s.isStart ? 6 : 2,
                        borderBottomLeftRadius: s.isStart ? 6 : 2,
                        borderTopRightRadius: s.isEnd ? 6 : 2,
                        borderBottomRightRadius: s.isEnd ? 6 : 2,
                      }}
                      title={`${s.v.pilot_name} · ${formatDateRu(s.v.start_date)} — ${formatDateRu(s.v.end_date)} (${s.v.days_count} дн.)`}
                    >
                      {s.isStart ? `${s.v.pilot_name} · ${s.v.pilot_position}/${s.v.pilot_aircraft_type}` : '…'}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend of pilots in this month */}
      {monthVacations.length > 0 && (
        <div className="mt-4 pt-3 border-t">
          <p className="text-xs font-semibold text-muted-foreground mb-2">В отпуске в этом месяце:</p>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Map(monthVacations.map(v => [v.pilot_name, v])).values()).map(v => {
              const c = colorForPilot(v.pilot_name);
              return (
                <div key={v.id} className="flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: c.bg, color: c.text }}>
                  <span>{v.pilot_name}</span>
                  <span className="opacity-80">{formatDateRu(v.start_date)}–{formatDateRu(v.end_date)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// SETTINGS DIALOG (admin)
// =============================================================================
function SettingsDialog({ open, onOpenChange, settings, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void; settings: EMarketSettings; onSaved: () => void;
}) {
  const [form, setForm] = useState<EMarketSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(settings); }, [settings, open]);

  const upd = <K extends keyof EMarketSettings>(k: K, v: EMarketSettings[K]) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      monthly_offer_limit: form.monthly_offer_limit,
      monthly_take_limit: form.monthly_take_limit,
      vacation_total_days: form.vacation_total_days,
      main_part_days: form.main_part_days,
      main_part_deadline: form.main_part_deadline || null,
      additional_part_days: form.additional_part_days,
      additional_part_deadline: form.additional_part_deadline || null,
    };
    const { error } = form.id
      ? await supabase.from('emarket_settings').update(payload).eq('id', form.id)
      : await supabase.from('emarket_settings').insert({ ...payload, singleton: true });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Настройки сохранены');
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Settings className="w-5 h-5" />Настройки E-Market</DialogTitle>
          <DialogDescription>Лимиты обмена рейсами и параметры отпусков</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Flight exchange limits */}
          <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Plane className="w-4 h-4" />Обмен рейсами (в месяц)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Лимит публикаций</Label>
                <Input type="number" min={0} value={form.monthly_offer_limit} onChange={e => upd('monthly_offer_limit', Number(e.target.value))} />
              </div>
              <div>
                <Label>Лимит принятий</Label>
                <Input type="number" min={0} value={form.monthly_take_limit} onChange={e => upd('monthly_take_limit', Number(e.target.value))} />
              </div>
            </div>
          </div>

          {/* Vacation total */}
          <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Heart className="w-4 h-4" />Отпуск (общий)</h3>
            <div>
              <Label>Всего дней отпуска в году</Label>
              <Input type="number" min={1} value={form.vacation_total_days} onChange={e => upd('vacation_total_days', Number(e.target.value))} />
            </div>
          </div>

          {/* Main part */}
          <div className="rounded-xl border-l-4 border-l-primary border border-border bg-card p-4 space-y-3">
            <h3 className="font-semibold text-sm">Основная часть отпуска</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Дней (обязательно)</Label>
                <Input type="number" min={0} value={form.main_part_days} onChange={e => upd('main_part_days', Number(e.target.value))} />
              </div>
              <div>
                <Label>Дедлайн подачи (пусто = нет)</Label>
                <Input type="date" value={form.main_part_deadline || ''} onChange={e => upd('main_part_deadline', e.target.value || null)} />
              </div>
            </div>
          </div>

          {/* Additional part */}
          <div className="rounded-xl border-l-4 border-l-accent border border-border bg-card p-4 space-y-3">
            <h3 className="font-semibold text-sm">Дополнительная часть отпуска</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Дней</Label>
                <Input type="number" min={0} value={form.additional_part_days} onChange={e => upd('additional_part_days', Number(e.target.value))} />
              </div>
              <div>
                <Label>Дедлайн подачи (пусто = нет)</Label>
                <Input type="date" value={form.additional_part_deadline || ''} onChange={e => upd('additional_part_deadline', e.target.value || null)} />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Сохранение...' : 'Сохранить'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =============================================================================
// PILOT DETAILS DIALOG (admin clicks calendar segment)
// =============================================================================
function PilotDetailsDialog({ open, onOpenChange, vacation, pilot }: {
  open: boolean; onOpenChange: (v: boolean) => void; vacation: VacationRequest | null; pilot: Pilot | null | undefined;
}) {
  if (!vacation) return null;
  const color = colorForPilot(vacation.pilot_name);
  const positionRu = (p: string) => p === 'CPT' ? 'Командир ВС (КВС)' : p === 'FO' ? 'Второй пилот' : p;

  const handlePdf = () => {
    if (!pilot) { toast.error('Данные пилота не найдены'); return; }
    generateVacationPdf({ ...vacation, pilot });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-base" style={{ background: color.bg, color: color.text }}>
              {vacation.pilot_name.split(' ').map(s => s[0]).slice(0, 2).join('')}
            </div>
            <div>
              <DialogTitle>{vacation.pilot_name}</DialogTitle>
              <DialogDescription>{positionRu(vacation.pilot_position)} · {vacation.pilot_aircraft_type}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-xl border p-3 bg-muted/30 space-y-1.5">
            <div className="flex items-center gap-2 text-sm">
              <CalendarIcon className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold">{formatDateRu(vacation.start_date)} — {formatDateRu(vacation.end_date)}</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {vacation.days_count} календарных дней
              {vacation.is_main_part && ' · основная часть'}
            </div>
          </div>

          {pilot && (
            <div className="rounded-xl border p-3 space-y-1 text-sm">
              <div><span className="text-muted-foreground">Должность:</span> <b>{positionRu(pilot.position)}</b></div>
              <div><span className="text-muted-foreground">Тип ВС:</span> <b>{pilot.aircraft_type}</b></div>
              {pilot.base && <div><span className="text-muted-foreground">База:</span> <b>{pilot.base}</b></div>}
              {(pilot as any).email && <div><span className="text-muted-foreground">Email:</span> <b>{(pilot as any).email}</b></div>}
              <div><span className="text-muted-foreground">Лимит отпуска:</span> <b>{pilot.vacation_days_total} дн./год</b></div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Статус:</span>
            <Badge variant={vacation.status === 'approved' ? 'default' : vacation.status === 'pending' ? 'secondary' : 'destructive'}>
              {vacation.status === 'approved' ? 'одобрено' : vacation.status === 'pending' ? 'ожидает' : 'отклонено'}
            </Badge>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Закрыть</Button>
          <Button onClick={handlePdf} disabled={!pilot}>
            <FileDown className="w-4 h-4 mr-2" />Скачать PDF заявления
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
