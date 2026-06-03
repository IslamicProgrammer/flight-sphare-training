import React, { createContext, useContext, useState, useCallback } from 'react';
import { UserTopicAssignment } from '@/types';
import { userAssignments, users, programTopics } from '@/data/mockData';

interface DataContextType {
  assignments: UserTopicAssignment[];
  updateAssignment: (updated: UserTopicAssignment) => void;
  addAssignment: (assignment: UserTopicAssignment) => void;
  getAssignmentsForUser: (userId: string) => UserTopicAssignment[];
  getPilotStats: (userId: string) => { total: number; completed: number; percent: number; overdue: number; needsValidation: number };
  globalStats: { pilots: number; activePrograms: number; completedToday: number; overdueTopics: number; pendingValidation: number };
}

const DataContext = createContext<DataContextType | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [assignments, setAssignments] = useState<UserTopicAssignment[]>(() => {
    const saved = localStorage.getItem('competence_assignments');
    return saved ? JSON.parse(saved) : userAssignments;
  });

  const updateAssignment = useCallback((updated: UserTopicAssignment) => {
    setAssignments(prev => {
      const next = prev.map(a => a.id === updated.id ? updated : a);
      localStorage.setItem('competence_assignments', JSON.stringify(next));
      return next;
    });
  }, []);

  const addAssignment = useCallback((assignment: UserTopicAssignment) => {
    setAssignments(prev => {
      const next = [...prev, assignment];
      localStorage.setItem('competence_assignments', JSON.stringify(next));
      return next;
    });
  }, []);

  const getAssignmentsForUser = useCallback((userId: string) => {
    return assignments.filter(a => a.userId === userId);
  }, [assignments]);

  const getPilotStats = useCallback((userId: string) => {
    const userAssigns = assignments.filter(a => a.userId === userId);
    const total = userAssigns.length;
    const completed = userAssigns.filter(a => a.status === 'completed').length;
    const overdue = userAssigns.filter(a => a.dueDate && a.status !== 'completed' && a.status !== 'exempted' && new Date(a.dueDate) < new Date()).length;
    const needsValidation = userAssigns.filter(a => a.status === 'completed' && !a.validated).length;
    return { total, completed, percent: total ? Math.round((completed / total) * 100) : 0, overdue, needsValidation };
  }, [assignments]);

  const globalStats = React.useMemo(() => {
    const cadets = users.filter(u => u.role === 'cadet');
    return {
      pilots: cadets.length,
      activePrograms: 6,
      completedToday: assignments.filter(a => a.status === 'completed' && a.completionDate === '2025-04-12').length || 3,
      overdueTopics: assignments.filter(a => a.dueDate && a.status !== 'completed' && a.status !== 'exempted' && new Date(a.dueDate) < new Date()).length,
      pendingValidation: assignments.filter(a => a.status === 'completed' && !a.validated).length,
    };
  }, [assignments]);

  return (
    <DataContext.Provider value={{ assignments, updateAssignment, addAssignment, getAssignmentsForUser, getPilotStats, globalStats }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};
