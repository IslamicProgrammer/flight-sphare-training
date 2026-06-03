import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { ROLE_LABELS, UserRole } from '@/types';
import {
  LayoutDashboard, Shield, ClipboardCheck, BookOpen, BarChart3, GraduationCap,
  LogOut, Plane, ChevronLeft, Menu, Bell, Search, Settings, Users, MessageCircle, FileText,
  Moon, Sun, Leaf, MoreHorizontal, ChevronDown, UserPlus, Sparkles, Activity, Folder, CalendarDays,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { notifications } from '@/data/mockData';

interface NavItem {
  label: string;
  icon: React.ElementType;
  path: string;
  roles?: UserRole[]; // if undefined, all roles can see
  children?: NavItem[];
}

const topItems: NavItem[] = [];

const moduleItems: NavItem[] = [
  {
    label: 'I. Контроль квалификаций',
    icon: Shield,
    path: '/qualification-control',
    roles: ['admin', 'training_manager', 'instructor', 'auditor'],
  },
  {
    label: 'II. Заполнение бланков',
    icon: FileText,
    path: '/competencies',
    roles: ['admin', 'training_manager', 'instructor', 'auditor'],
  },
  {
    label: 'III. Аналитика',
    icon: BarChart3,
    path: '/analytics-module',
    roles: ['admin', 'training_manager', 'auditor'],
  },
  {
    label: 'IV. Личное дело',
    icon: Folder,
    path: '/personal-file',
    roles: ['admin', 'training_manager', 'auditor', 'cadet'],
  },
  {
    label: 'V. Отпуск',
    icon: CalendarDays,
    path: '/e-market',
  },
  {
    label: 'VI. KPI',
    icon: Activity,
    path: '/kpi',
    roles: ['admin', 'training_manager', 'auditor'],
  },
];

const adminItems: NavItem[] = [
  { label: 'Пользователи', icon: Users, path: '/users', roles: ['admin'] },
];

const moreNavItems: NavItem[] = [
  { label: 'Onboarding', icon: UserPlus, path: '/onboarding', roles: ['admin', 'training_manager'] },
  { label: 'Учебный процесс', icon: GraduationCap, path: '/training', roles: ['admin', 'training_manager'] },
  { label: 'Справочники', icon: BookOpen, path: '/references', roles: ['admin', 'training_manager'] },
  { label: 'Отчеты', icon: BarChart3, path: '/reports', roles: ['admin', 'training_manager', 'auditor'] },
  { label: 'Обсуждение', icon: MessageCircle, path: '/discussion', roles: ['admin', 'training_manager', 'instructor', 'auditor'] },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = React.useState(false);

  // E-signature view: render bare (no sidebar/header), used when embedded in iframe
  const isSignView = new URLSearchParams(location.search).has('signView');
  if (isSignView) {
    return (
      <div className="min-h-screen w-full bg-white">
        <Outlet />
      </div>
    );
  }

  const unreadCount = notifications.filter(n => n.status === 'unread').length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isCadet = user?.role === 'cadet';
  const isExaminer = isCadet && /\bП(И)?Э\b|экзаменатор/i.test(user?.position || '');
  const filterByRole = (item: NavItem) => !item.roles || (user && item.roles.includes(user.role));

  // Cadets (пилоты/бортпроводники) видят ТОЛЬКО Личное дело (+ Модуль II для экзаменаторов)
  const visibleTop = isCadet ? [] : topItems.filter(filterByRole);
  const cadetModules: NavItem[] = isCadet ? [
    { label: 'Модуль I', icon: Folder, path: '/personal-file' },
    ...(isExaminer ? [{
      label: 'Модуль II',
      icon: FileText,
      path: '/competencies',
      children: [
        { label: 'Цифровой блок заполнение бланков', icon: FileText, path: '/competencies?tab=create' },
        { label: 'Мои бланки', icon: FileText, path: '/competencies?tab=history' },
        { label: 'Аналитика по бланкам', icon: BarChart3, path: '/analytics-module/form-analytics' },
      ] as NavItem[],
    } as NavItem] : []),
  ] : [];
  const visibleModules = isCadet ? cadetModules : moduleItems.filter(filterByRole).map(m => ({
    ...m,
    children: m.children?.filter(filterByRole),
  }));
  const visibleAdmin = isCadet ? [] : adminItems.filter(filterByRole);
  const visibleMore = isCadet ? [] : moreNavItems.filter(filterByRole);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const moreActive = visibleMore.some(i => location.pathname.startsWith(i.path));


  const renderItem = (item: NavItem, opts?: { bold?: boolean }) => {
    const active = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
    return (
      <button
        key={item.path}
        onClick={() => navigate(item.path)}
        className={cn(
          "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors",
          opts?.bold ? "font-semibold uppercase tracking-wide text-[12px]" : "font-medium",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
        )}
      >
        <item.icon className="w-[18px] h-[18px] shrink-0" />
        {!collapsed && <span className="text-left leading-tight">{item.label}</span>}
      </button>
    );
  };

  const renderChild = (child: NavItem) => {
    const [childPath, childQuery] = child.path.split('?');
    const currentSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;
    const active = childQuery
      ? location.pathname === childPath && currentSearch === childQuery
      : location.pathname.startsWith(child.path);
    return (
      <button
        key={child.path}
        onClick={() => navigate(child.path)}
        className={cn(
          "flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-xs font-medium transition-colors",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-muted hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
        )}
      >
        <child.icon className="w-[14px] h-[14px] shrink-0" />
        <span>{child.label}</span>
      </button>
    );
  };


  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Sidebar */}
      <aside className={cn(
        "flex flex-col bg-sidebar text-sidebar-foreground transition-all duration-300 shrink-0",
        collapsed ? "w-[68px]" : "w-[250px]"
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shrink-0">
            <Plane className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <span className="text-base font-bold text-sidebar-primary tracking-tight">Flight Sphere Training</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          {/* Top: Dashboard */}
          <div className="space-y-0.5">
            {visibleTop.map(item => renderItem(item))}
          </div>

          {/* Modules */}
          <div className="space-y-1 pt-2">
            {visibleModules.map(m => (
              <div key={m.path}>
                {renderItem(m, { bold: true })}
                {!collapsed && m.children && m.children.length > 0 && (
                  <div className="ml-6 mt-0.5 space-y-0.5 border-l border-sidebar-border pl-2">
                    {m.children.map(renderChild)}
                  </div>
                )}
              </div>
            ))}
          </div>

          {visibleAdmin.length > 0 && (
            <div className="space-y-0.5 pt-2">{visibleAdmin.map(item => renderItem(item))}</div>
          )}

          {/* More dropdown */}
          {visibleMore.length > 0 && (
            <div className="pt-1">
              <button
                onClick={() => setMoreOpen(o => !o)}
                className={cn(
                  "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  moreActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                )}
              >
                <MoreHorizontal className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-left">И ещё</span>
                    <ChevronDown className={cn("w-4 h-4 transition-transform", moreOpen && "rotate-180")} />
                  </>
                )}
              </button>
              {!collapsed && moreOpen && (
                <div className="ml-6 mt-0.5 space-y-0.5 border-l border-sidebar-border pl-2">
                  {visibleMore.map(item => {
                    const active = location.pathname.startsWith(item.path);
                    return (
                      <button
                        key={item.path}
                        onClick={() => navigate(item.path)}
                        className={cn(
                          "flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-xs font-medium transition-colors",
                          active
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-muted hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                        )}
                      >
                        <item.icon className="w-[14px] h-[14px] shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Bottom */}
        <div className="p-2 border-t border-sidebar-border">
          {!collapsed && user && (
            <div className="px-3 py-2 mb-1">
              <p className="text-sm font-medium text-sidebar-primary truncate">{user.fullName}</p>
              <p className="text-xs text-sidebar-muted">{ROLE_LABELS[user.role]}</p>
            </div>
          )}
          <button
            onClick={() => navigate('/settings')}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Настройки</span>}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Выйти</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center h-9 border-t border-sidebar-border text-sidebar-muted hover:text-sidebar-primary transition-colors"
        >
          {collapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-card border-b border-border flex items-center justify-between px-6 shrink-0">
          <div />

          <div className="flex items-center gap-4">
            {/* Theme toggle: Moon = классический, Sun = Centrum */}
            <div className="theme-toggle-pill" role="group" aria-label="Переключение темы">
              <button
                type="button"
                onClick={() => setTheme('default')}
                className={theme === 'default' ? 'active' : ''}
                title="Классическая тема"
                aria-pressed={theme === 'default'}
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('centrum')}
                className={theme === 'centrum' ? 'active' : ''}
                title="Centrum Post (светлая)"
                aria-pressed={theme === 'centrum'}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('emerald')}
                className={theme === 'emerald' ? 'active' : ''}
                title="Изумруд / хаки"
                aria-pressed={theme === 'emerald'}
              >
                <Leaf className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </div>
              {user && (
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-foreground leading-tight">{user.fullName}</p>
                  <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
