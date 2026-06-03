import React from 'react';
import { users, trainingPrograms } from '@/data/mockData';
import { useData } from '@/contexts/DataContext';
import airplane from '@/assets/airplane-hero.png';

const CentrumHero: React.FC = () => {
  const { assignments } = useData();

  const cadets = users.filter(u => u.role === 'cadet');
  const pilots = cadets.filter(u => u.personnelType === 'Летный состав');
  const airbusPilots = pilots.filter(u => (u.aircraftType || '').toUpperCase().startsWith('A')).length;
  const boeingPilots = pilots.filter(u => (u.aircraftType || '').toUpperCase().startsWith('B')).length;

  // Бортпровідники: оскільки в моках немає окремої ролі — рахуємо як persons типу "Кабинный экипаж" або фолбек.
  const cabinCrew = users.filter(u =>
    (u.personnelType || '').toLowerCase().includes('кабин') ||
    (u.position || '').toLowerCase().includes('бортпровод')
  ).length || 18;

  const cabinAirbus = Math.round(cabinCrew * 0.55);
  const cabinBoeing = cabinCrew - cabinAirbus;

  const inTraining = users.filter(u => u.qualificationStatus === 'in_training').length;
  const overdueDocs = assignments.filter(a =>
    a.dueDate && a.status !== 'completed' && a.status !== 'exempted' && new Date(a.dueDate) < new Date()
  ).length;
  const activePrograms = trainingPrograms.filter(p => p.status === 'active').length;
  const pendingApproval = assignments.filter(a => a.status === 'completed' && !a.validated).length;

  const stats = [
    {
      title: `${pilots.length} пилотов`,
      breakdown: `Airbus — ${airbusPilots} · Boeing — ${boeingPilots}`,
    },
    {
      title: `${cabinCrew} бортпроводников`,
      breakdown: `Airbus — ${cabinAirbus} · Boeing — ${cabinBoeing}`,
    },
    {
      title: `${inTraining} на обучении`,
      breakdown: 'Активные курсанты в программах',
    },
    {
      title: `${overdueDocs} просроченных`,
      breakdown: 'Документов требуют обновления',
    },
    {
      title: `${activePrograms} активных программ`,
      breakdown: 'Текущие программы подготовки',
    },
    {
      title: `${pendingApproval} на согласовании`,
      breakdown: 'Документов в очереди валидации',
    },
  ];

  return (
    <div className="centrum-hero relative grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start mb-8 min-h-[480px] px-6 md:px-10">
      {/* Left: title + airplane (airplane positioned below title, can extend wider) */}
      <div className="relative">
        <div className="space-y-0 relative z-10">
          <h1
            className="text-3xl md:text-[2.4rem] font-medium tracking-tight text-foreground leading-tight"
            style={{ fontFamily: "'DM Sans', 'Inter', sans-serif" }}
          >
            Панель управления
          </h1>
          <h2
            className="text-6xl md:text-7xl leading-[0.95] text-foreground tracking-tight"
            style={{ fontFamily: "'DM Sans', 'Inter', sans-serif", fontWeight: 900, letterSpacing: '-0.04em' }}
          >
            Flight Sphere Training
          </h2>
        </div>
        <img
          src={airplane}
          alt="Самолет"
          className="absolute left-0 top-[210px] w-[760px] max-w-none object-contain select-none pointer-events-none -ml-20"
          draggable={false}
        />
      </div>

      {/* Right: 6 stat blocks — compact card, top-aligned */}
      <div className="centrum-hero-grid bg-card/80 border border-border/60 rounded-2xl p-5 w-full max-w-[380px] justify-self-end relative z-10">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          {stats.map((s, i) => (
            <div key={i} className="centrum-stat">
              <div className="h-px bg-border/70 mb-2" />
              <p
                className="text-sm font-bold text-foreground leading-tight"
                style={{ fontFamily: "'DM Sans', 'Inter', sans-serif" }}
              >
                {s.title}
              </p>
              <p className="text-xs text-muted-foreground mt-1 leading-snug">
                {s.breakdown}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CentrumHero;
