import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, FileText, CalendarClock, BarChart3, Folder, Activity, AlertTriangle, Clock, CheckCircle2, CalendarDays } from 'lucide-react';
import { DocumentsTable, buildPlan } from '@/components/personal-file/DocumentsTable';
import { FormsStatsBlock } from '@/components/personal-file/FormsStatsBlock';
import { SignatureRequestsBlock } from '@/components/personal-file/SignatureRequestsBlock';
import { PdfDocumentsBlock } from '@/components/personal-file/PdfDocumentsBlock';
import { KpiPersonalBlock } from '@/components/personal-file/KpiPersonalBlock';
import { VacationPersonalBlock } from '@/components/personal-file/VacationPersonalBlock';
import { cn } from '@/lib/utils';

const Section: React.FC<{ icon: React.ElementType; title: string; subtitle?: string; compact?: boolean; className?: string; children: React.ReactNode }> =
  ({ icon: Icon, title, subtitle, compact, className, children }) => (
    <Card className={cn(compact ? 'p-4' : 'p-5', className)}>
      <div className={cn('flex items-start gap-3', compact ? 'mb-3' : 'mb-4')}>
        <div className={cn('rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0', compact ? 'w-8 h-8' : 'w-10 h-10')}>
          <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
        </div>
        <div>
          <h2 className={cn('font-semibold text-foreground', compact ? 'text-base' : 'text-lg')}>{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {children}
    </Card>
  );

type ModuleKey = 'docs' | 'forms' | 'kpi' | 'vacation';

const PersonalFileDetail: React.FC = () => {
  const { source, id } = useParams<{ source: 'airbus' | 'boeing'; id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [row, setRow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const sectionParam = (searchParams.get('section') || 'docs') as ModuleKey;
  const activeModule: ModuleKey = ['docs', 'forms', 'kpi', 'vacation'].includes(sectionParam) ? sectionParam : 'docs';

  const setModule = (m: ModuleKey) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', m);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (!source || !id) return;
    (async () => {
      setLoading(true);
      const table = source === 'airbus' ? 'pilot_documents_airbus' : 'pilot_documents_boeing';
      const { data } = await supabase.from(table).select('*').eq('id', id).maybeSingle();
      setRow(data);
      setLoading(false);
    })();
  }, [source, id]);

  if (loading) return <div className="p-6 text-muted-foreground">Загрузка...</div>;
  if (!row || !source) return <div className="p-6 text-muted-foreground">Не найдено</div>;

  const plan = buildPlan(row, source);

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in space-y-5">
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/personal-file')}>
          <ArrowLeft className="w-4 h-4 mr-1" /> К списку
        </Button>
      </div>

      <Card className="p-6 bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary shrink-0">
            {row.full_name.split(' ').map((s: string) => s[0]).slice(0, 2).join('')}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground">{row.full_name}</h1>
            <p className="text-muted-foreground mt-1">{row.position || '—'}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge variant="outline">{source === 'airbus' ? 'Airbus A320/A330' : 'Boeing B757/B767'}</Badge>
              {row.tab_number && <Badge variant="outline">Таб. № {row.tab_number}</Badge>}
              {row.certificate_id && <Badge variant="outline">Свид. {row.certificate_id}</Badge>}
              {row.english_level && <Badge variant="outline">English {row.english_level}</Badge>}
            </div>
          </div>
        </div>
      </Card>

      <Tabs value={activeModule} onValueChange={(v) => setModule(v as ModuleKey)}>
        <TabsList className="bg-muted">
          <TabsTrigger value="docs" className="data-[state=active]:bg-foreground data-[state=active]:text-background">
            <FileText className="w-3.5 h-3.5 mr-1.5" />Документы
          </TabsTrigger>
          <TabsTrigger value="forms" className="data-[state=active]:bg-foreground data-[state=active]:text-background">
            <BarChart3 className="w-3.5 h-3.5 mr-1.5" />Бланки и статистика
          </TabsTrigger>
          <TabsTrigger value="kpi" className="data-[state=active]:bg-foreground data-[state=active]:text-background">
            <Activity className="w-3.5 h-3.5 mr-1.5" />KPI
          </TabsTrigger>
          <TabsTrigger value="vacation" className="data-[state=active]:bg-foreground data-[state=active]:text-background">
            <CalendarDays className="w-3.5 h-3.5 mr-1.5" />Отпуск
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-5 min-w-0">

        {activeModule === 'docs' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              <Section icon={FileText} title="Документы и даты" compact
                subtitle="Квалификации и проверки из Модуля I"
                className="lg:col-span-3">
                <DocumentsTable row={row} source={source} />
              </Section>

              <Section icon={CalendarClock} title="План подготовки" compact
                subtitle="Ближайшие 6 месяцев"
                className="lg:col-span-2">
                {plan.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">
                    <CheckCircle2 className="w-4 h-4" /> Все квалификации актуальны более чем на 6 месяцев
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {plan.map((p, i) => {
                      const cfg =
                        p.severity === 'expired'
                          ? { icon: AlertTriangle, cls: 'bg-red-50 border-red-200 text-red-700', label: `Просрочен ${Math.abs(p.days)} дн.` }
                          : p.severity === 'soon'
                          ? { icon: Clock, cls: 'bg-amber-50 border-amber-200 text-amber-700', label: `${p.days} дн.` }
                          : { icon: CalendarClock, cls: 'bg-sky-50 border-sky-200 text-sky-700', label: `${p.days} дн.` };
                      const Icon = cfg.icon;
                      return (
                        <div key={i} className={cn('flex items-center gap-2 px-2.5 py-2 rounded-lg border', cfg.cls)}>
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{p.label}</p>
                            <p className="text-[10px] opacity-70">До {new Date(p.date).toLocaleDateString('ru-RU')}</p>
                          </div>
                          <Badge variant="outline" className="bg-white text-slate-900 text-[10px] px-1.5 py-0 h-5 shrink-0">{cfg.label}</Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Section>
            </div>

            <Section icon={Folder} title="Документы (PDF)"
              subtitle="Трудовой договор, медкнижка, копии лицензий и иные сканы">
              <PdfDocumentsBlock source={source} pilotId={id!} pilotName={row.full_name} />
            </Section>
          </>
        )}

        {activeModule === 'forms' && (
          <Section icon={BarChart3} title="Бланки и статистика"
            subtitle="Все формы Модуля III, по которым пилот проходил проверки">
            <div className="mb-4">
              <SignatureRequestsBlock pilotName={row.full_name} />
            </div>
            <FormsStatsBlock pilotName={row.full_name} />
          </Section>
        )}

        {activeModule === 'kpi' && (
          <Section icon={Activity} title="KPI"
            subtitle="Налёт, маршруты, 3×3, FFS по конкретному человеку (Модуль VI)">
            <KpiPersonalBlock pilotName={row.full_name} />
          </Section>
        )}

        {activeModule === 'vacation' && (
          <Section icon={CalendarDays} title="Отпуск"
            subtitle="Параметры отпуска пилота">
            <VacationPersonalBlock pilotName={row.full_name} />
          </Section>
        )}
      </div>
    </div>
  );
};

export default PersonalFileDetail;
