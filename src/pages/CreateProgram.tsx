import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { trainingPrograms } from '@/data/mockData';
import { TRAINING_TYPE_LABELS, TrainingType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';

const CreateProgram: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const existing = editId ? trainingPrograms.find(p => p.id === editId) : null;

  const [form, setForm] = useState({
    code: existing?.code || '',
    name: existing?.name || '',
    description: existing?.description || '',
    trainingType: existing?.trainingType || 'initial' as TrainingType,
    personnelCategory: existing?.personnelCategory || 'Летный состав',
    aircraftType: existing?.aircraftType || 'A320',
    totalHours: existing?.totalHours || 0,
    theoryHours: existing?.theoryHours || 0,
    simulatorHours: existing?.simulatorHours || 0,
    practiceHours: existing?.practiceHours || 0,
    isMandatory: existing?.isMandatory ?? true,
    version: existing?.version || '1.0',
    approvalDate: existing?.approvalDate || '',
    notes: existing?.notes || '',
    startDate: existing?.startDate || '',
    endDate: existing?.endDate || '',
    status: existing?.status || 'draft' as 'draft' | 'active' | 'archived',
  });

  const set = (key: string, val: any) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code || !form.name) {
      toast.error('Заполните обязательные поля: Код и Название');
      return;
    }
    toast.success(editId ? 'Программа обновлена' : 'Программа создана');
    navigate('/training');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in">
      <button onClick={() => navigate('/training')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Назад к программам
      </button>

      <h1 className="text-2xl font-bold text-foreground mb-5">{editId ? 'Редактирование программы' : 'Создание программы'}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-card rounded-xl card-shadow p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Основная информация</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Код программы *</label>
              <Input value={form.code} onChange={e => set('code', e.target.value)} placeholder="A320-INIT-2025" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Название *</label>
              <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="A320 Initial Type Rating" className="mt-1" />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">Описание</label>
              <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3}
                className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Тип подготовки</label>
              <select value={form.trainingType} onChange={e => set('trainingType', e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                {Object.entries(TRAINING_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Тип ВС</label>
              <select value={form.aircraftType} onChange={e => set('aircraftType', e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                <option value="A320">A320</option>
                <option value="B737">B737</option>
                <option value="Все">Все</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Категория персонала</label>
              <Input value={form.personnelCategory} onChange={e => set('personnelCategory', e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Статус</label>
              <select value={form.status} onChange={e => set('status', e.target.value as any)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                <option value="draft">Черновик</option>
                <option value="active">Активна</option>
                <option value="archived">Архив</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl card-shadow p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Часы и сроки</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Всего часов</label>
              <Input type="number" value={form.totalHours} onChange={e => set('totalHours', +e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Теория</label>
              <Input type="number" value={form.theoryHours} onChange={e => set('theoryHours', +e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Тренажер</label>
              <Input type="number" value={form.simulatorHours} onChange={e => set('simulatorHours', +e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Практика</label>
              <Input type="number" value={form.practiceHours} onChange={e => set('practiceHours', +e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Дата начала</label>
              <Input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Дата окончания</label>
              <Input type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Версия</label>
              <Input value={form.version} onChange={e => set('version', e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Дата утверждения</label>
              <Input type="date" value={form.approvalDate} onChange={e => set('approvalDate', e.target.value)} className="mt-1" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={form.isMandatory} onChange={e => set('isMandatory', e.target.checked)} id="mandatory" />
            <label htmlFor="mandatory" className="text-sm text-foreground">Обязательная программа</label>
          </div>
        </div>

        <div className="bg-card rounded-xl card-shadow p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Примечания</h2>
          <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3}
            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" placeholder="Дополнительные заметки..." />
        </div>

        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate('/training')}>Отмена</Button>
          <Button type="submit"><Save className="w-4 h-4 mr-1" /> {editId ? 'Сохранить изменения' : 'Создать программу'}</Button>
        </div>
      </form>
    </div>
  );
};

export default CreateProgram;
