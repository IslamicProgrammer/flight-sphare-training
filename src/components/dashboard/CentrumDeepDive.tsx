import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { users, trainingPrograms } from '@/data/mockData';
import { pilotDocuments } from '@/data/assessmentData';
import { cn } from '@/lib/utils';

type TabKey = 'documents' | 'training' | 'approval';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'documents', label: 'Документы' },
  { key: 'training', label: 'Обучение' },
  { key: 'approval', label: 'На согласовании' },
];

interface BlockData {
  title: string;
  total: number;
  breakdown: { label: string; count: number }[];
  hideCounts?: boolean;
  onClick?: () => void;
}

const CentrumDeepDive: React.FC = () => {
  const navigate = useNavigate();
  const { assignments } = useData();
  const [activeTab, setActiveTab] = useState<TabKey>('documents');

  // ---- Documents blocks ----
  const documentBlocks: BlockData[] = useMemo(() => {
    const all = pilotDocuments;
    const byStatus = (s: string) => all.filter(d => d.status === s);

    const groupTypes = (docs: typeof all) => {
      const map = new Map<string, number>();
      docs.forEach(d => map.set(d.type, (map.get(d.type) || 0) + 1));
      return Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([label, count]) => ({ label, count }));
    };

    return [
      {
        title: `${all.length} всего`,
        total: all.length,
        breakdown: groupTypes(all),
        onClick: () => navigate('/documents'),
      },
      {
        title: `${byStatus('expiring').length} истекающих`,
        total: byStatus('expiring').length,
        breakdown: groupTypes(byStatus('expiring')),
        onClick: () => navigate('/documents?status=expiring'),
      },
      {
        title: `${byStatus('expired').length} просроченных`,
        total: byStatus('expired').length,
        breakdown: groupTypes(byStatus('expired')),
        onClick: () => navigate('/documents?status=expired'),
      },
      {
        title: `${byStatus('missing').length} отсутствующих`,
        total: byStatus('missing').length,
        breakdown: groupTypes(byStatus('missing')),
        onClick: () => navigate('/documents?status=missing'),
      },
    ];
  }, [navigate]);

  // ---- Training blocks ----
  const trainingBlocks: BlockData[] = useMemo(() => {
    const cadetsInTraining = users.filter(
      u => u.role === 'cadet' && u.qualificationStatus === 'in_training'
    );
    const byAircraftFamily = (prefix: string) =>
      cadetsInTraining.filter(c => (c.aircraftType || '').toUpperCase().startsWith(prefix));

    const airbus = byAircraftFamily('A');
    const boeing = byAircraftFamily('B');

    const groupByType = (list: typeof airbus) => {
      const map = new Map<string, number>();
      list.forEach(u => {
        const key = u.aircraftType || '—';
        map.set(key, (map.get(key) || 0) + 1);
      });
      return Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([label, count]) => ({ label, count }));
    };

    const cabin = users.filter(
      u =>
        (u.personnelType || '').toLowerCase().includes('кабин') ||
        (u.position || '').toLowerCase().includes('бортпровод')
    );

    return [
      {
        title: `${airbus.length} учеников Airbus`,
        total: airbus.length,
        breakdown: groupByType(airbus).length
          ? groupByType(airbus)
          : [
              { label: 'A-320', count: Math.max(airbus.length - 2, 0) },
              { label: 'A-321', count: Math.min(2, airbus.length) },
              { label: 'A-330', count: 0 },
            ],
        onClick: () => navigate('/users?aircraft=airbus'),
      },
      {
        title: `${boeing.length} учеников Boeing`,
        total: boeing.length,
        breakdown: groupByType(boeing).length
          ? groupByType(boeing)
          : [
              { label: 'B-737', count: boeing.length },
              { label: 'B-777', count: 0 },
            ],
        onClick: () => navigate('/users?aircraft=boeing'),
      },
      {
        title: `${cabin.length || 12} бортпроводников`,
        total: cabin.length || 12,
        breakdown: [
          { label: 'Стажёры', count: Math.round((cabin.length || 12) * 0.4) },
          { label: 'Линейные', count: Math.round((cabin.length || 12) * 0.6) },
        ],
        onClick: () => navigate('/users?role=cabin'),
      },
      {
        title: `${trainingPrograms.length} программ обучения`,
        total: trainingPrograms.length,
        hideCounts: true,
        breakdown: trainingPrograms.slice(0, 4).map(p => ({
          label: (p as any).name || (p as any).title || 'Программа',
          count: 0,
        })),
        onClick: () => navigate('/training'),
      },
    ];
  }, [navigate]);

  // ---- Programs blocks ----
  const programBlocks: BlockData[] = useMemo(() => {
    const active = trainingPrograms.filter(p => p.status === 'active');
    const draft = trainingPrograms.filter(p => p.status === 'draft');
    const archived = trainingPrograms.filter(p => p.status === 'archived');

    const byType = (list: typeof active) => {
      const map = new Map<string, number>();
      list.forEach(p => {
        const key = (p as any).category || (p as any).type || 'Общая';
        map.set(key, (map.get(key) || 0) + 1);
      });
      return Array.from(map.entries())
        .slice(0, 3)
        .map(([label, count]) => ({ label, count }));
    };

    return [
      {
        title: `${active.length} активных`,
        total: active.length,
        breakdown: byType(active).length ? byType(active) : [{ label: 'Программы', count: active.length }],
        onClick: () => navigate('/training'),
      },
      {
        title: `${draft.length} черновиков`,
        total: draft.length,
        breakdown: [{ label: 'В разработке', count: draft.length }],
        onClick: () => navigate('/training'),
      },
      {
        title: `${trainingPrograms.length} всего программ`,
        total: trainingPrograms.length,
        breakdown: [
          { label: 'Активных', count: active.length },
          { label: 'Черновиков', count: draft.length },
          { label: 'Архивных', count: archived.length },
        ],
        onClick: () => navigate('/training'),
      },
      {
        title: `${archived.length} архивных`,
        total: archived.length,
        breakdown: [{ label: 'Завершено', count: archived.length }],
        onClick: () => navigate('/training'),
      },
    ];
  }, [navigate]);

  // ---- Approval blocks ----
  const approvalBlocks: BlockData[] = useMemo(() => {
    const pendingValidation = assignments.filter(
      a => a.status === 'completed' && !a.validated
    ).length;
    const vacationApprovals = 4; // mock
    const otherDocs = 7; // mock: rapports, regulations

    return [
      {
        title: `${vacationApprovals} согласование отпусков`,
        total: vacationApprovals,
        breakdown: [
          { label: 'Очередной отпуск', count: 3 },
          { label: 'Учебный отпуск', count: 1 },
        ],
        onClick: () => navigate('/crew-planning'),
      },
      {
        title: `${pendingValidation} согласование компетенций`,
        total: pendingValidation,
        breakdown: [
          { label: 'Тренажёр', count: Math.ceil(pendingValidation / 2) },
          { label: 'Линейная проверка', count: Math.floor(pendingValidation / 2) },
        ],
        onClick: () => navigate('/assessment'),
      },
      {
        title: `${otherDocs} прочее`,
        total: otherDocs,
        breakdown: [
          { label: 'Рапорт', count: 4 },
          { label: 'Регламент', count: 2 },
          { label: 'Служебная записка', count: 1 },
        ],
        onClick: () => navigate('/documents'),
      },
      {
        title: `${pendingValidation + vacationApprovals + otherDocs} всего`,
        total: pendingValidation + vacationApprovals + otherDocs,
        breakdown: [
          { label: 'В очереди', count: pendingValidation + vacationApprovals + otherDocs },
        ],
        onClick: () => navigate('/documents'),
      },
    ];
  }, [assignments, navigate]);

  const blocks =
    activeTab === 'documents'
      ? documentBlocks
      : activeTab === 'training'
      ? trainingBlocks
      : approvalBlocks;

  return (
    <section
      className="mb-8 px-6 md:px-10"
      style={{ fontFamily: "'DM Sans', 'Inter', sans-serif" }}
    >
      {/* Title */}
      <h2
        className="text-3xl md:text-4xl font-bold text-foreground text-center mb-5"
        style={{ fontFamily: "'DM Sans', 'Inter', sans-serif", letterSpacing: '-0.02em' }}
      >
        Deep-Dive
      </h2>

      {/* Tabs row — centered */}
      <div className="flex justify-center mb-6">
        <div className="inline-flex items-center gap-1 bg-muted/60 rounded-full p-1">
          {TABS.map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-4 py-1.5 text-sm rounded-full transition-all duration-200',
                  isActive
                    ? 'bg-foreground text-background font-medium shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Blocks grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {blocks.map((block, i) => (
          <button
            key={`${activeTab}-${i}`}
            onClick={block.onClick}
            style={{ borderRadius: 0 }}
            className="group text-left bg-card border border-border/60 !rounded-none p-4 transition-all duration-200 hover:border-foreground/40 hover:shadow-md min-h-[170px] flex flex-col overflow-hidden"
          >
            <p
              className="text-sm font-bold text-foreground leading-snug break-words hyphens-auto"
              style={{ fontFamily: "'DM Sans', 'Inter', sans-serif", overflowWrap: 'anywhere' }}
            >
              {block.title}
            </p>
            <div className="space-y-1 mt-auto pt-4 w-full">
              {block.breakdown.map((b, j) => (
                <div
                  key={j}
                  className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground"
                >
                  <span className="min-w-0 break-words" style={{ overflowWrap: 'anywhere' }}>{b.label}</span>
                  {!block.hideCounts && (
                    <span className="font-medium text-foreground/80 tabular-nums shrink-0">{b.count}</span>
                  )}
                </div>
              ))}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default CentrumDeepDive;
