import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TRAINING_TYPE_LABELS } from '@/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Plus, Calendar, Users as UsersIcon, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import ProgramsTab from '@/components/training/ProgramsTab';
import GroupsTab from '@/components/training/GroupsTab';
import ScheduleTab from '@/components/training/ScheduleTab';

const tabs = ['Программы', 'Группы', 'Расписание'];

const TrainingPrograms: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterAircraft, setFilterAircraft] = useState('');
  const navigate = useNavigate();

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Управление учебным процессом</h1>
          <p className="text-muted-foreground mt-1">Программы, группы, расписание</p>
        </div>
        <Button size="sm" className="rounded-lg" onClick={() => navigate('/training/create')}>
          <Plus className="w-4 h-4 mr-1" /> Создать программу
        </Button>
      </div>

      <div className="flex gap-1 mb-5 border-b border-border">
        {tabs.map((tab, i) => (
          <button key={tab} onClick={() => { setActiveTab(i); setSearch(''); }}
            className={cn("px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-2",
              activeTab === i ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {i === 0 && <BookOpen className="w-4 h-4" />}
            {i === 1 && <UsersIcon className="w-4 h-4" />}
            {i === 2 && <Calendar className="w-4 h-4" />}
            {tab}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Поиск..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 rounded-lg text-sm" />
        </div>
        {activeTab === 0 && (
          <>
            <select value={filterType} onChange={e => setFilterType(e.target.value)}
              className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
              <option value="">Все типы подготовки</option>
              {Object.entries(TRAINING_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={filterAircraft} onChange={e => setFilterAircraft(e.target.value)}
              className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
              <option value="">Все типы ВС</option>
              <option value="A320">A320</option>
              <option value="B737">B737</option>
              <option value="Все">Все</option>
            </select>
          </>
        )}
        {activeTab === 1 && (
          <select value={filterAircraft} onChange={e => setFilterAircraft(e.target.value)}
            className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
            <option value="">Все типы ВС</option>
            <option value="A320">A320</option>
            <option value="B737">B737</option>
            <option value="Все">Все</option>
          </select>
        )}
      </div>

      {activeTab === 0 && <ProgramsTab search={search} filterType={filterType} filterAircraft={filterAircraft} />}
      {activeTab === 1 && <GroupsTab search={search} filterAircraft={filterAircraft} />}
      {activeTab === 2 && <ScheduleTab search={search} />}
    </div>
  );
};

export default TrainingPrograms;
