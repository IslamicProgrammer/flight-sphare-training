import React from 'react';
import { useNavigate } from 'react-router-dom';
import { trainingPrograms, programModules, programTopics } from '@/data/mockData';
import { TRAINING_TYPE_LABELS } from '@/types';
import { Eye, Pencil, BookOpen, Layers, Clock, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface Props {
  search: string;
  filterType: string;
  filterAircraft: string;
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Черновик', cls: 'bg-muted text-muted-foreground' },
  active: { label: 'Активна', cls: 'bg-success/10 text-success' },
  archived: { label: 'Архив', cls: 'bg-warning/10 text-warning' },
};

const ProgramsTab: React.FC<Props> = ({ search, filterType, filterAircraft }) => {
  const navigate = useNavigate();

  const filtered = trainingPrograms.filter(p => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.code.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterType && p.trainingType !== filterType) return false;
    if (filterAircraft && p.aircraftType !== filterAircraft) return false;
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {filtered.map(p => {
        const modules = programModules.filter(m => m.programId === p.id);
        const topics = programTopics.filter(t => t.programId === p.id);
        const requiredTopics = topics.filter(t => t.isRequired);
        const status = STATUS_MAP[p.status] || STATUS_MAP.draft;

        return (
          <div key={p.id} className="bg-card rounded-xl card-shadow overflow-hidden hover:shadow-md transition-shadow">
            {/* Header */}
            <div className="p-5 pb-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs text-muted-foreground">{p.code}</span>
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", status.cls)}>
                      {status.label}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground truncate">{p.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>
                </div>
                <div className="flex gap-1 ml-2 shrink-0">
                  <button onClick={() => navigate(`/training/detail?id=${p.id}`)} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" title="Просмотреть">
                    <Eye className="w-4 h-4" />
                  </button>
                  <button onClick={() => navigate(`/training/create?edit=${p.id}`)} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-primary" title="Редактировать">
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                  {TRAINING_TYPE_LABELS[p.trainingType]}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-info/10 text-info font-medium">
                  {p.aircraftType}
                </span>
                {p.isMandatory && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium">
                    Обязательная
                  </span>
                )}
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-4 border-t border-border">
              <MetricCell icon={Clock} label="Всего" value={`${p.totalHours}ч`} />
              <MetricCell icon={BookOpen} label="Теория" value={`${p.theoryHours}ч`} />
              <MetricCell icon={Layers} label="Модулей" value={String(modules.length)} />
              <MetricCell icon={CheckCircle2} label="Тем" value={`${requiredTopics.length}/${topics.length}`} />
            </div>

            {/* Stages roadmap preview */}
            {modules.length > 0 && (
              <div className="px-5 py-3 border-t border-border bg-muted/20">
                <p className="text-xs font-medium text-muted-foreground mb-2">Этапы программы</p>
                <div className="flex items-center gap-1">
                  {modules.slice(0, 6).map((mod, i) => (
                    <React.Fragment key={mod.id}>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                          {i + 1}
                        </div>
                        <span className="text-[11px] text-foreground truncate max-w-[100px]">{mod.title}</span>
                      </div>
                      {i < modules.slice(0, 6).length - 1 && (
                        <div className="w-4 h-px bg-border shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                  {modules.length > 6 && (
                    <span className="text-[10px] text-muted-foreground shrink-0">+{modules.length - 6}</span>
                  )}
                </div>
              </div>
            )}

            {/* Prerequisites info */}
            <div className="px-5 py-2.5 border-t border-border flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>v{p.version}</span>
                <span>·</span>
                <span>Утв. {p.approvalDate}</span>
              </div>
              <button
                onClick={() => navigate(`/training/detail?id=${p.id}`)}
                className="text-xs text-primary font-medium hover:underline"
              >
                Подробнее →
              </button>
            </div>
          </div>
        );
      })}
      {filtered.length === 0 && (
        <div className="col-span-2 text-center py-12 text-muted-foreground">
          Программы не найдены
        </div>
      )}
    </div>
  );
};

function MetricCell({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="px-3 py-2.5 text-center">
      <div className="flex items-center justify-center gap-1 mb-0.5">
        <Icon className="w-3 h-3 text-muted-foreground" />
        <span className="text-sm font-bold text-foreground">{value}</span>
      </div>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

export default ProgramsTab;
