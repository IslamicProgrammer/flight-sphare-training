import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { users } from '@/data/mockData';
import { pilotDocuments, DOC_STATUS_LABELS, DOC_STATUS_COLORS, DocumentStatus, PilotDocument } from '@/data/assessmentData';
import { trainingStages } from '@/data/competencyData';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Search, FileText, AlertTriangle, Clock, Shield, Lock, Bell,
  Plus, ChevronRight, CheckCircle2, XCircle, Calendar, Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const Documents: React.FC = () => {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mainTab, setMainTab] = useState('all');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);

  // Apply status filter from URL (e.g., ?status=expired)
  useEffect(() => {
    const s = searchParams.get('status');
    if (s && ['valid', 'expiring', 'expired', 'missing'].includes(s)) {
      setFilterStatus(s);
      setMainTab('all');
    }
  }, [searchParams]);


  const isCadet = currentUser?.role === 'cadet';
  const docs = useMemo(() => {
    let d = isCadet ? pilotDocuments.filter(doc => doc.userId === currentUser?.id) : pilotDocuments;
    if (search) d = d.filter(doc => doc.userName.toLowerCase().includes(search.toLowerCase()) || doc.type.toLowerCase().includes(search.toLowerCase()));
    if (filterStatus) d = d.filter(doc => doc.status === filterStatus);
    if (filterType) d = d.filter(doc => doc.type === filterType);
    return d;
  }, [search, filterStatus, filterType, isCadet, currentUser]);

  const docTypes = useMemo(() => [...new Set(pilotDocuments.map(d => d.type))], []);

  // Stats
  const stats = useMemo(() => {
    const all = isCadet ? pilotDocuments.filter(d => d.userId === currentUser?.id) : pilotDocuments;
    return {
      total: all.length,
      valid: all.filter(d => d.status === 'valid').length,
      expiring: all.filter(d => d.status === 'expiring').length,
      expired: all.filter(d => d.status === 'expired').length,
      missing: all.filter(d => d.status === 'missing').length,
      criticalExpired: all.filter(d => d.status === 'expired' && d.isCritical).length,
      criticalExpiring: all.filter(d => d.status === 'expiring' && d.isCritical).length,
    };
  }, [isCadet, currentUser]);

  // Alerts
  const alerts = useMemo(() => {
    const all = isCadet ? pilotDocuments.filter(d => d.userId === currentUser?.id) : pilotDocuments;
    const critical: PilotDocument[] = [];
    const warnings: PilotDocument[] = [];
    const reminders: PilotDocument[] = [];

    all.forEach(d => {
      if (d.status === 'expired' && d.isCritical) critical.push(d);
      else if (d.status === 'expired') warnings.push(d);
      else if (d.status === 'expiring') reminders.push(d);
      else if (d.status === 'missing' && d.isCritical) critical.push(d);
    });
    return { critical, warnings, reminders };
  }, [isCadet, currentUser]);

  // Stage blocking
  const blockedStages = useMemo(() => {
    const all = isCadet ? pilotDocuments.filter(d => d.userId === currentUser?.id) : pilotDocuments;
    const blocked = new Map<string, PilotDocument[]>();
    all.forEach(d => {
      if (d.blocksStage && (d.status === 'expired' || d.status === 'missing')) {
        if (!blocked.has(d.blocksStage)) blocked.set(d.blocksStage, []);
        blocked.get(d.blocksStage)!.push(d);
      }
    });
    return blocked;
  }, [isCadet, currentUser]);

  const detail = selectedDoc ? pilotDocuments.find(d => d.id === selectedDoc) : null;

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Документы</h1>
          <p className="text-muted-foreground mt-1">Лицензии, сертификаты и допуски</p>
        </div>
        <Button size="sm" className="rounded-lg gap-1.5">
          <Plus className="w-4 h-4" /> Добавить документ
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        <KpiCard label="Всего" value={stats.total} icon={<FileText className="w-4 h-4" />} color="text-primary" onClick={() => { setFilterStatus(''); setMainTab('all'); }} active={filterStatus === '' && mainTab === 'all'} />
        <KpiCard label="Действительных" value={stats.valid} icon={<CheckCircle2 className="w-4 h-4" />} color="text-success" onClick={() => { setFilterStatus('valid'); setMainTab('all'); }} active={filterStatus === 'valid'} />
        <KpiCard label="Истекающих" value={stats.expiring} icon={<Clock className="w-4 h-4" />} color="text-warning" onClick={() => { setFilterStatus('expiring'); setMainTab('all'); }} active={filterStatus === 'expiring'} />
        <KpiCard label="Просроченных" value={stats.expired} icon={<AlertTriangle className="w-4 h-4" />} color="text-destructive" onClick={() => { setFilterStatus('expired'); setMainTab('all'); }} active={filterStatus === 'expired'} />
        <KpiCard label="Отсутствующих" value={stats.missing} icon={<XCircle className="w-4 h-4" />} color="text-muted-foreground" onClick={() => { setFilterStatus('missing'); setMainTab('all'); }} active={filterStatus === 'missing'} />
      </div>

      {/* Critical docs & Blocked stages — two columns */}
      {(alerts.critical.length > 0 || blockedStages.size > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          {/* Left: Critical documents */}
          <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20">
            <p className="text-sm font-semibold text-destructive flex items-center gap-1.5 mb-3">
              <AlertTriangle className="w-4 h-4" /> Критические документы
              {alerts.critical.length > 0 && (
                <span className="ml-auto w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                  {alerts.critical.length}
                </span>
              )}
            </p>
            {alerts.critical.length > 0 ? (
              <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
                {alerts.critical.map(d => (
                  <div key={d.id} className="p-2.5 rounded-lg bg-background border border-border flex items-center justify-between cursor-pointer hover:bg-destructive/5 transition-colors"
                    onClick={() => setSelectedDoc(d.id)}>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{d.userName}</p>
                      <p className="text-xs text-destructive">{d.type.split('(')[0].trim()} · {d.status === 'expired' ? `Просрочен с ${d.expiryDate}` : 'Отсутствует'}</p>
                    </div>
                    <Badge className="bg-destructive/10 text-destructive border-0 shrink-0 ml-2">{DOC_STATUS_LABELS[d.status]}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-4 text-center">Нет критических проблем</p>
            )}
          </div>

          {/* Right: Blocked stages */}
          <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20">
            <p className="text-sm font-semibold text-destructive flex items-center gap-1.5 mb-3">
              <Lock className="w-4 h-4" /> Заблокированные этапы
              {blockedStages.size > 0 && (
                <span className="ml-auto w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                  {blockedStages.size}
                </span>
              )}
            </p>
            {blockedStages.size > 0 ? (
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {Array.from(blockedStages.entries()).map(([stageId, stageDocs]) => {
                  const stage = trainingStages.find(s => s.id === stageId);
                  return (
                    <div key={stageId} className="p-2.5 rounded-lg bg-background border border-border">
                      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Lock className="w-3 h-3 text-destructive" /> {stage?.name || stageId}
                      </p>
                      <div className="mt-1.5 space-y-0.5">
                        {stageDocs.map(d => (
                          <p key={d.id} className="text-xs text-destructive cursor-pointer hover:underline" onClick={() => setSelectedDoc(d.id)}>
                            • {d.userName.split(' ').slice(0, 2).join(' ')}: {d.type.split('(')[0].trim()} ({DOC_STATUS_LABELS[d.status]})
                          </p>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-4 text-center">Нет заблокированных этапов</p>
            )}
          </div>
        </div>
      )}

      <Tabs value={mainTab} onValueChange={setMainTab}>
        <TabsList>
          <TabsTrigger value="all">Все документы</TabsTrigger>
          <TabsTrigger value="risks" className="gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Риски
            {(stats.expired + stats.expiring) > 0 && (
              <span className="ml-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                {stats.expired + stats.expiring}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-4 mt-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Поиск по ФИО или типу..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 rounded-lg text-sm" />
            </div>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
              <option value="">Все статусы</option>
              {Object.entries(DOC_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
              <option value="">Все типы</option>
              {docTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="bg-card rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {!isCadet && <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Курсант</th>}
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип документа</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Номер</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата выдачи</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Срок действия</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Крит.</th>
                    <th className="px-4 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map(d => (
                    <tr key={d.id} className={cn("border-b border-border last:border-0 hover:bg-muted/20 transition-colors cursor-pointer",
                      d.status === 'expired' && d.isCritical && 'bg-destructive/5'
                    )} onClick={() => setSelectedDoc(d.id)}>
                      {!isCadet && <td className="px-4 py-3 text-foreground font-medium">{d.userName.split(' ').slice(0, 2).join(' ')}</td>}
                      <td className="px-4 py-3 text-foreground">{d.type}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{d.number || '—'}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{d.issueDate || '—'}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{d.expiryDate || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", DOC_STATUS_COLORS[d.status])}>
                          {DOC_STATUS_LABELS[d.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {d.isCritical && <Shield className="w-4 h-4 text-destructive" />}
                      </td>
                      <td className="px-4 py-3">
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </td>
                    </tr>
                  ))}
                  {docs.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">Нет документов</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="risks">
          <div className="mt-3 space-y-3">
            {/* Expired critical */}
            {alerts.critical.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-destructive mb-2 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Критические — просроченные / отсутствующие</h3>
                <div className="space-y-1.5">
                  {alerts.critical.map(d => (
                    <div key={d.id} className="p-3 rounded-lg bg-destructive/5 border border-destructive/20 flex items-center justify-between cursor-pointer hover:bg-destructive/10 transition-colors"
                      onClick={() => setSelectedDoc(d.id)}>
                      <div>
                        <p className="text-sm font-medium text-foreground">{d.userName}</p>
                        <p className="text-xs text-destructive">{d.type} · {d.status === 'expired' ? `Просрочен с ${d.expiryDate}` : 'Отсутствует'}</p>
                        {d.blocksStage && <p className="text-xs text-destructive flex items-center gap-1 mt-0.5"><Lock className="w-3 h-3" /> Блокирует: {trainingStages.find(s => s.id === d.blocksStage)?.name}</p>}
                      </div>
                      <Badge className="bg-destructive/10 text-destructive border-0">{DOC_STATUS_LABELS[d.status]}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Expiring */}
            {alerts.reminders.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-warning mb-2 flex items-center gap-1.5"><Clock className="w-4 h-4" /> Истекающие — требуют продления</h3>
                <div className="space-y-1.5">
                  {alerts.reminders.map(d => (
                    <div key={d.id} className="p-3 rounded-lg bg-warning/5 border border-warning/20 flex items-center justify-between cursor-pointer hover:bg-warning/10 transition-colors"
                      onClick={() => setSelectedDoc(d.id)}>
                      <div>
                        <p className="text-sm font-medium text-foreground">{d.userName}</p>
                        <p className="text-xs text-warning">{d.type} · Истекает {d.expiryDate}</p>
                      </div>
                      <Badge className="bg-warning/10 text-warning border-0">{DOC_STATUS_LABELS[d.status]}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {alerts.critical.length === 0 && alerts.reminders.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-success" />
                <p className="font-medium">Все документы в порядке</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Detail dialog */}
      <Dialog open={!!selectedDoc} onOpenChange={() => setSelectedDoc(null)}>
        <DialogContent className="max-w-lg">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>{detail.type}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-muted-foreground">Курсант</p><p className="font-medium text-foreground">{detail.userName}</p></div>
                  <div><p className="text-xs text-muted-foreground">Номер</p><p className="font-medium text-foreground font-mono">{detail.number || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Дата выдачи</p><p className="font-medium text-foreground">{detail.issueDate || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Срок действия</p><p className="font-medium text-foreground">{detail.expiryDate || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Кем выдан</p><p className="font-medium text-foreground">{detail.issuedBy}</p></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Статус</p>
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", DOC_STATUS_COLORS[detail.status])}>
                      {DOC_STATUS_LABELS[detail.status]}
                    </span>
                  </div>
                </div>

                {detail.isCritical && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-destructive/5 border border-destructive/20">
                    <Shield className="w-4 h-4 text-destructive" />
                    <span className="text-sm text-destructive font-medium">Критический документ</span>
                  </div>
                )}

                {detail.blocksStage && (detail.status === 'expired' || detail.status === 'missing') && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-destructive/5 border border-destructive/20">
                    <Lock className="w-4 h-4 text-destructive" />
                    <span className="text-sm text-destructive">Блокирует: {trainingStages.find(s => s.id === detail.blocksStage)?.name}</span>
                  </div>
                )}

                {detail.notes && (
                  <div className="p-2 rounded-lg bg-muted/20 border border-border">
                    <p className="text-xs text-muted-foreground font-semibold mb-0.5">Заметки</p>
                    <p className="text-sm text-foreground">{detail.notes}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: number; icon: React.ReactNode; color: string; onClick?: () => void; active?: boolean }> = ({ label, value, icon, color, onClick, active }) => (
  <div
    className={cn("bg-card rounded-xl card-shadow p-4 transition-all", onClick && "cursor-pointer hover:ring-2 hover:ring-primary/30", active && "ring-2 ring-primary")}
    onClick={onClick}
  >
    <div className="flex items-center gap-2 mb-1">
      <span className={color}>{icon}</span>
      <p className="text-xs text-muted-foreground font-medium">{label}</p>
    </div>
    <p className={cn("text-2xl font-bold", color)}>{value}</p>
  </div>
);

export default Documents;
