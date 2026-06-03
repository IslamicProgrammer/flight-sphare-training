import React, { useState, useMemo } from 'react';
import { notifications, automationRules, workflowTasks } from '@/data/mockData';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Bell, Cog, ListTodo, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = ['Уведомления', 'Правила автоматизации', 'Задачи'];

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-info/10 text-info',
  high: 'bg-warning/10 text-warning',
  critical: 'bg-destructive/10 text-destructive',
};

const Automation: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      if (search && !n.title.toLowerCase().includes(search.toLowerCase()) && !n.message.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterPriority && n.priority !== filterPriority) return false;
      return true;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [search, filterPriority]);

  const filteredTasks = useMemo(() => {
    return workflowTasks.filter(t => {
      if (search && !t.entityName.toLowerCase().includes(search.toLowerCase()) && !t.taskType.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterPriority && t.priority !== filterPriority) return false;
      return true;
    }).sort((a, b) => {
      const statusOrder: Record<string, number> = { pending: 0, in_progress: 1, completed: 2, cancelled: 3 };
      return (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9);
    });
  }, [search, filterPriority]);

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-foreground">Автоматизация процессов УТЦ</h1>
        <p className="text-muted-foreground mt-1">Уведомления, правила, задачи</p>
      </div>

      <div className="flex gap-1 mb-5 border-b border-border">
        {tabs.map((tab, i) => (
          <button key={tab} onClick={() => { setActiveTab(i); setSearch(''); setFilterPriority(''); }}
            className={cn("px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-2",
              activeTab === i ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {i === 0 && <Bell className="w-4 h-4" />}
            {i === 1 && <Cog className="w-4 h-4" />}
            {i === 2 && <ListTodo className="w-4 h-4" />}
            {tab}
            {i === 0 && <span className="ml-1 text-xs bg-accent text-accent-foreground rounded-full w-5 h-5 flex items-center justify-center">
              {notifications.filter(n => n.status === 'unread').length}
            </span>}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Поиск..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 rounded-lg text-sm" />
        </div>
        {(activeTab === 0 || activeTab === 2) && (
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
            className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
            <option value="">Все приоритеты</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        )}
      </div>

      {/* Notifications */}
      {activeTab === 0 && (
        <div className="space-y-2">
          {filteredNotifications.map(n => (
            <div key={n.id} className={cn("bg-card rounded-xl card-shadow p-4 flex items-start gap-4 transition-colors", n.status === 'unread' && 'border-l-4 border-l-primary')}>
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                n.type === 'expiring_check' ? 'bg-warning/10' :
                n.type === 'overdue_topic' ? 'bg-destructive/10' :
                n.type === 'failed_test' ? 'bg-destructive/10' :
                n.type === 'validation_required' ? 'bg-accent/10' :
                'bg-info/10'
              )}>
                <Bell className={cn("w-4 h-4",
                  n.type === 'expiring_check' ? 'text-warning' :
                  n.type === 'overdue_topic' ? 'text-destructive' :
                  n.type === 'failed_test' ? 'text-destructive' :
                  n.type === 'validation_required' ? 'text-accent' :
                  'text-info'
                )} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-semibold text-foreground">{n.title}</h4>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full", priorityColors[n.priority])}>{n.priority}</span>
                </div>
                <p className="text-sm text-muted-foreground">{n.message}</p>
                <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                  <span>{new Date(n.createdAt).toLocaleString('ru-RU')}</span>
                  <span>Кому: {n.recipientName}</span>
                </div>
              </div>
              <span className={cn("text-xs px-2 py-0.5 rounded-full shrink-0",
                n.status === 'unread' ? 'bg-primary/10 text-primary' : n.status === 'read' ? 'bg-muted text-muted-foreground' : 'bg-success/10 text-success'
              )}>{n.status}</span>
            </div>
          ))}
        </div>
      )}

      {/* Automation Rules */}
      {activeTab === 1 && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Название</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Описание</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Триггер</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Действие</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Частота</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Активно</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Последний запуск</th>
                </tr>
              </thead>
              <tbody>
                {automationRules.map(r => (
                  <tr key={r.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 text-foreground font-medium">{r.name}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-[250px] truncate">{r.description}</td>
                    <td className="px-4 py-3 text-xs"><span className="bg-muted px-2 py-0.5 rounded">{r.triggerType}</span></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{r.action}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{r.checkFrequency}</td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                        r.active ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
                      )}>{r.active ? 'Активно' : 'Выкл.'}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{r.lastRun ? new Date(r.lastRun).toLocaleString('ru-RU') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Workflow Tasks */}
      {activeTab === 2 && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип задачи</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Объект</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Ответственный</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Срок</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Приоритет</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Комментарий</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map(t => (
                  <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 text-foreground font-medium">{t.taskType}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{t.entityName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.assignedToName}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{t.dueDate}</td>
                    <td className="px-4 py-3"><span className={cn("text-xs px-2 py-0.5 rounded-full", priorityColors[t.priority])}>{t.priority}</span></td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                        t.status === 'pending' ? 'bg-warning/10 text-warning' :
                        t.status === 'in_progress' ? 'bg-info/10 text-info' :
                        t.status === 'completed' ? 'bg-success/10 text-success' :
                        'bg-muted text-muted-foreground'
                      )}>{t.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px] truncate">{t.comment || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Automation;
