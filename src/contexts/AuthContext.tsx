import React, { createContext, useContext, useState, useCallback } from 'react';
import { User, UserRole } from '@/types';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('competence_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    const normalizedEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error || !data.user) return 'Неверный email или пароль';

    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', data.user.id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', data.user.id),
    ]);

    const metadata = data.user.user_metadata || {};
    const rawRole = roles?.[0]?.role || metadata.role || 'cadet';
    const role = (rawRole === 'methodologist' ? 'training_manager' : rawRole) as UserRole;
    const fullName = profile?.full_name || metadata.full_name || data.user.email || '';
    const parts = fullName.trim().split(/\s+/);
    const found: User = {
      id: data.user.id,
      employeeNumber: profile?.employee_number || '',
      fullName,
      firstName: profile?.first_name || parts[1] || parts[0] || '',
      lastName: profile?.last_name || parts[0] || '',
      email: data.user.email || normalizedEmail,
      phone: '',
      role,
      personnelType: role === 'cadet' ? 'Лётный состав' : 'Наземный персонал',
      position: profile?.position || metadata.position || '',
      department: profile?.department || metadata.department || '',
      baseLocation: profile?.base_location || '',
      aircraftType: profile?.aircraft_type || '',
      assignedProgramId: null,
      groupId: null,
      hireDate: new Date().toISOString().slice(0, 10),
      trainingStartDate: null,
      trainingEndDate: null,
      qualificationStatus: 'active',
      active: profile?.active ?? true,
      moduleAccess: profile?.module_access || metadata.module_access || ['personal-file'],
    } as User;

    setUser(found);
    localStorage.setItem('competence_user', JSON.stringify(found));
    return null;
  }, []);

  const logout = useCallback(() => {
    supabase.auth.signOut();
    setUser(null);
    localStorage.removeItem('competence_user');
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
