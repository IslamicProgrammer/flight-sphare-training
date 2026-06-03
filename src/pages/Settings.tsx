import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ROLE_LABELS } from '@/types';
import { Settings as SettingsIcon } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-foreground mb-5">Настройки</h1>
      <div className="bg-card rounded-xl card-shadow p-6">
        <h3 className="font-semibold text-foreground mb-4">Профиль пользователя</h3>
        {user && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">ФИО</span><span className="text-foreground">{user.fullName}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span className="text-foreground">{user.email}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Роль</span><span className="text-foreground">{ROLE_LABELS[user.role]}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Должность</span><span className="text-foreground">{user.position}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Подразделение</span><span className="text-foreground">{user.department}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">База</span><span className="text-foreground">{user.baseLocation}</span></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
