import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { ROLE_LABELS } from '@/types';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import InstructorDashboard from '@/components/dashboard/InstructorDashboard';
import CadetDashboard from '@/components/dashboard/CadetDashboard';
import CentrumHero from '@/components/dashboard/CentrumHero';
import CentrumDeepDive from '@/components/dashboard/CentrumDeepDive';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const role = user?.role;

  // Cadets/pilots get their dedicated dashboard
  if (role === 'cadet') return <Navigate to="/pilot-dashboard" replace />;

  const isCentrum = theme === 'centrum';
  const isAdminLike = role === 'admin' || role === 'training_manager' || role === 'auditor';

  const title = `Панель управления`;
  const subtitle = role === 'instructor'
    ? `Инструктор: ${user?.fullName}`
    : `${ROLE_LABELS[role || 'admin']} · Учебно-тренировочный центр`;

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      {isCentrum && isAdminLike ? (
        <>
          <CentrumHero />
          <CentrumDeepDive />
        </>
      ) : (
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <p className="text-muted-foreground mt-1">{subtitle}</p>
        </div>
      )}

      {isAdminLike && !isCentrum && <AdminDashboard hideKpis={isCentrum} />}
      {role === 'instructor' && <InstructorDashboard />}
    </div>
  );
};

export default Dashboard;
