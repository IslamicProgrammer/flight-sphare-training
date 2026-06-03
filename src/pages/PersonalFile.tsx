import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Search, Folder, Plane, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

type Source = 'airbus' | 'boeing';

interface Pilot {
  id: string;
  source: Source;
  full_name: string;
  tab_number: string | null;
  position: string | null;
  aircraft: string;
  expired: number;
  expiring: number;
  total: number;
}

const DATE_COLS_AIRBUS = [
  'certificate_expiry_date', 'validation_expiry_date', 'sim_check_320_expiry_date',
  'sim_check_330_expiry_date', 'line_check_320_expiry_date', 'line_check_330_expiry_date',
  'crm_expiry_date', 'subp_expiry_date', 'preflight_expiry_date', 'vlek_uzb_expiry_date',
  'vlek_ros_expiry_date', 'kpk_ls_320_expiry_date', 'kpk_ls_330_expiry_date',
];
const DATE_COLS_BOEING = [
  'certificate_expiry_date', 'validation_expiry_date', 'sim_check_expiry_date',
  'line_check_767_expiry_date', 'line_check_757_expiry_date', 'crm_expiry_date',
  'subp_expiry_date', 'preflight_expiry_date', 'vlek_uzb_expiry_date',
  'vlek_ros_expiry_date', 'kpk_ls_expiry_date',
];

const computeStatus = (row: any, cols: string[]) => {
  const today = new Date();
  const in30 = new Date(); in30.setDate(today.getDate() + 30);
  let expired = 0, expiring = 0, total = 0;
  for (const c of cols) {
    const v = row[c];
    if (!v) continue;
    total++;
    const d = new Date(v);
    if (d < today) expired++;
    else if (d < in30) expiring++;
  }
  return { expired, expiring, total };
};

const PersonalFile: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCadet = user?.role === 'cadet';
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Source>('airbus');
  const [airbus, setAirbus] = useState<Pilot[]>([]);
  const [boeing, setBoeing] = useState<Pilot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [a, b] = await Promise.all([
        supabase.from('pilot_documents_airbus').select('*').order('sort_order'),
        supabase.from('pilot_documents_boeing').select('*').order('sort_order'),
      ]);
      const aMapped = (a.data || []).map((r: any) => ({
        id: r.id, source: 'airbus' as const, full_name: r.full_name,
        tab_number: r.tab_number, position: r.position, aircraft: 'A320/A330',
        ...computeStatus(r, DATE_COLS_AIRBUS),
      }));
      const bMapped = (b.data || []).map((r: any) => ({
        id: r.id, source: 'boeing' as const, full_name: r.full_name,
        tab_number: r.tab_number, position: r.position, aircraft: 'B757/B767',
        ...computeStatus(r, DATE_COLS_BOEING),
      }));
      setAirbus(aMapped);
      setBoeing(bMapped);
      setLoading(false);

      // Pilots auto-open their own personal file
      if (isCadet && user?.fullName) {
        const own = user.fullName.toLowerCase();
        const mine = [...aMapped, ...bMapped].find(p => p.full_name.toLowerCase() === own);
        if (mine) navigate(`/personal-file/${mine.source}/${mine.id}?section=docs`, { replace: true });
      }
    })();
  }, [isCadet, user?.fullName, navigate]);


  const filter = (list: Pilot[]) => {
    let res = list;
    if (isCadet && user?.fullName) {
      const own = user.fullName.toLowerCase();
      res = res.filter(p => p.full_name.toLowerCase() === own);
    }
    const q = search.trim().toLowerCase();
    if (!q) return res;
    return res.filter(p =>
      p.full_name.toLowerCase().includes(q) ||
      (p.tab_number || '').toLowerCase().includes(q) ||
      (p.position || '').toLowerCase().includes(q)
    );
  };

  const renderCard = (p: Pilot) => {
    const status =
      p.expired > 0 ? { label: `${p.expired} просрочено`, color: 'bg-red-50 text-red-700 border-red-200', icon: AlertTriangle } :
      p.expiring > 0 ? { label: `${p.expiring} скоро истекут`, color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock } :
      { label: 'Документы в порядке', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 };
    const Icon = status.icon;
    return (
      <Card
        key={`${p.source}_${p.id}`}
        onClick={() => navigate(`/personal-file/${p.source}/${p.id}`)}
        className="p-4 cursor-pointer hover:shadow-md hover:border-primary/40 transition-all"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
            {p.full_name.split(' ').map(s => s[0]).slice(0, 2).join('')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-foreground truncate">{p.full_name}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{p.position || '—'}</div>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-muted-foreground">
              <Plane className="w-3 h-3" />
              <span>{p.aircraft}</span>
              {p.tab_number && <><span>·</span><span>таб. {p.tab_number}</span></>}
            </div>
          </div>
        </div>
        <div className={cn('mt-3 flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border', status.color)}>
          <Icon className="w-3.5 h-3.5" />
          <span>{status.label}</span>
          <span className="ml-auto text-[11px] opacity-70">{p.total} док.</span>
        </div>
      </Card>
    );
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Folder className="w-6 h-6 text-primary" /> VII. Личное дело
        </h1>
        <p className="text-muted-foreground mt-1">
          Полное досье по каждому пилоту: документы, план, экзамены, KPI
        </p>
      </div>

      <Card className="p-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск по ФИО, табельному номеру или должности..."
            className="pl-9"
          />
        </div>
      </Card>

      <Tabs value={tab} onValueChange={v => setTab(v as Source)}>
        <TabsList>
          <TabsTrigger value="airbus">
            Airbus <Badge variant="secondary" className="ml-2">{airbus.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="boeing">
            Boeing <Badge variant="secondary" className="ml-2">{boeing.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="airbus" className="mt-4">
          {loading ? (
            <p className="text-muted-foreground text-sm">Загрузка...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filter(airbus).map(renderCard)}
            </div>
          )}
        </TabsContent>
        <TabsContent value="boeing" className="mt-4">
          {loading ? (
            <p className="text-muted-foreground text-sm">Загрузка...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filter(boeing).map(renderCard)}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PersonalFile;
