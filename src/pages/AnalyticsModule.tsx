import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  BarChart3, FileText, UserCheck, GraduationCap, TrendingUp,
  CheckCircle2, XCircle, ArrowRight, Users, Award, MessageSquare, PieChart,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface FormStats {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  total: number;
  passed: number;
  failed: number;
  avgScore: number;
  trend: number;
  category: 'actual' | 'outdated';
  reportPath?: string;
}

const FORMS: FormStats[] = [
  {
    id: 'opclpc',
    title: 'OPC/LPC',
    subtitle: 'Operator\'s Proficiency Check / License Proficiency Check',
    icon: FileText,
    color: 'sky',
    total: 142, passed: 128, failed: 14, avgScore: 4.2, trend: 3.5,
    category: 'actual',
    reportPath: '/competencies/exam/report',
  },
  {
    id: 'opclpc-v2',
    title: 'OPC/LPC v2',
    subtitle: 'Обновлённая версия с расширенными квалификациями',
    icon: FileText,
    color: 'sky',
    total: 56, passed: 51, failed: 5, avgScore: 4.3, trend: 2.1,
    category: 'actual',
    reportPath: '/competencies/exam/report',
  },
  {
    id: 'pilot',
    title: 'Pilot Competence',
    subtitle: 'Базовые компетенции пилота',
    icon: UserCheck,
    color: 'emerald',
    total: 87, passed: 79, failed: 8, avgScore: 3.9, trend: 1.8,
    category: 'actual',
    reportPath: '/competencies/competence-report?type=pilot',
  },
  {
    id: 'pilot-nontech',
    title: 'Pilot Training (non-tech)',
    subtitle: 'Базовые нетехнические компетенции пилота',
    icon: UserCheck,
    color: 'emerald',
    total: 42, passed: 38, failed: 4, avgScore: 4.0, trend: 2.4,
    category: 'actual',
    reportPath: '/competencies/competence-report?type=pilot',
  },
  {
    id: 'instructor',
    title: 'Instructor Competence',
    subtitle: 'Компетенции пилота-инструктора',
    icon: GraduationCap,
    color: 'violet',
    total: 34, passed: 32, failed: 2, avgScore: 4.5, trend: 5.2,
    category: 'actual',
    reportPath: '/competencies/competence-report?type=instructor',
  },
  {
    id: 'ground-ffs',
    title: '21.1.1 Ground Training and Check FFS A',
    subtitle: 'Наземная подготовка и проверка уровня знаний перед FFS',
    icon: FileText,
    color: 'amber',
    total: 28, passed: 25, failed: 3, avgScore: 3.8, trend: -0.5,
    category: 'outdated',
    reportPath: '/competencies/exam/report',
  },
  {
    id: 'sim-refresh-a',
    title: '21.1.2 SIMULATOR REFRESH_А',
    subtitle: 'Тренировка на FFS сценарий А',
    icon: FileText,
    color: 'amber',
    total: 22, passed: 20, failed: 2, avgScore: 3.9, trend: 0.3,
    category: 'outdated',
    reportPath: '/competencies/exam/report',
  },
  {
    id: 'sim-check-a',
    title: '21.1.3 SIMULATOR CHECK_А',
    subtitle: 'Проверка на FFS сценарий А',
    icon: FileText,
    color: 'amber',
    total: 19, passed: 17, failed: 2, avgScore: 4.0, trend: 1.1,
    category: 'outdated',
    reportPath: '/competencies/exam/report',
  },
];

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; soft: string }> = {
  sky: { bg: 'bg-sky-500', text: 'text-sky-600', border: 'border-sky-200', soft: 'bg-sky-50' },
  emerald: { bg: 'bg-emerald-500', text: 'text-emerald-600', border: 'border-emerald-200', soft: 'bg-emerald-50' },
  violet: { bg: 'bg-violet-500', text: 'text-violet-600', border: 'border-violet-200', soft: 'bg-violet-50' },
  amber: { bg: 'bg-amber-500', text: 'text-amber-600', border: 'border-amber-200', soft: 'bg-amber-50' },
};

const AnalyticsModule: React.FC = () => {
  const navigate = useNavigate();

  const total = FORMS.reduce((s, f) => s + f.total, 0);
  const totalPassed = FORMS.reduce((s, f) => s + f.passed, 0);
  const totalFailed = FORMS.reduce((s, f) => s + f.failed, 0);
  const passRate = total > 0 ? Math.round((totalPassed / total) * 100) : 0;
  const avgOverall = (FORMS.reduce((s, f) => s + f.avgScore * f.total, 0) / total).toFixed(2);

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">III. Аналитический модуль</h1>
        <p className="text-muted-foreground mt-1">
          Успеваемость и статистика Pass/Fail по цифровым формам подготовки
        </p>
      </div>

      {/* Overall KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Всего проверок</p>
              <p className="text-2xl font-bold text-foreground">{total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Прошли (Pass)</p>
              <p className="text-2xl font-bold text-emerald-600">{passRate}%</p>
              <p className="text-[11px] text-muted-foreground">{totalPassed} из {total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Не прошли (Fail)</p>
              <p className="text-2xl font-bold text-red-600">{100 - passRate}%</p>
              <p className="text-[11px] text-muted-foreground">{totalFailed} из {total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Award className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Средний балл</p>
              <p className="text-2xl font-bold text-foreground">{avgOverall}</p>
              <p className="text-[11px] text-muted-foreground">из 5.00</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Form cards */}
      <h2 className="text-lg font-semibold text-foreground mb-3">Статистика по формам</h2>

      {(['actual', 'outdated'] as const).map(cat => {
        const items = FORMS.filter(f => f.category === cat);
        if (items.length === 0) return null;
        return (
          <div key={cat} className="mb-6">
            <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {cat === 'actual' ? 'Актуальные' : 'Устаревшие'}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {items.map(form => {
                const c = COLOR_MAP[form.color];
                const pass = Math.round((form.passed / form.total) * 100);
                const Icon = form.icon;
                return (
                  <Card key={form.id} className={cn('p-5 border-2', c.border)}>
                    <div className="flex items-start gap-3 mb-4">
                      <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center', c.soft)}>
                        <Icon className={cn('w-5 h-5', c.text)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground">{form.title}</h3>
                        <p className="text-xs text-muted-foreground leading-snug">{form.subtitle}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-muted-foreground">Pass / Fail</span>
                          <span className="font-semibold text-foreground">{pass}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden flex">
                          <div className={cn('h-full', c.bg)} style={{ width: `${pass}%` }} />
                          <div className="h-full bg-red-400" style={{ width: `${100 - pass}%` }} />
                        </div>
                        <div className="flex justify-between text-[11px] text-muted-foreground mt-1">
                          <span>✓ {form.passed}</span>
                          <span>✗ {form.failed}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-border">
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-[11px] text-muted-foreground">Средний балл</p>
                            <p className="text-2xl font-bold text-foreground leading-none">{form.avgScore.toFixed(1)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] text-muted-foreground">Динамика</p>
                            <p className={cn('text-sm font-semibold flex items-center gap-1', form.trend >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                              <TrendingUp className="w-3.5 h-3.5" /> {form.trend >= 0 ? '+' : ''}{form.trend}%
                            </p>
                          </div>
                        </div>
                        <Progress value={(form.avgScore / 5) * 100} className="h-1.5 mt-2" />
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Users className="w-3.5 h-3.5" />
                          <span>Всего проверок</span>
                        </div>
                        <span className="text-sm font-semibold text-foreground">{form.total}</span>
                      </div>

                      {form.reportPath && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full mt-1"
                          onClick={() => navigate(form.reportPath!)}
                        >
                          Отчёт по экзаменуемому <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => navigate(`/analytics-module/form-analytics?form=${form.id}`)}
                      >
                        <PieChart className="w-3.5 h-3.5 mr-1" /> Аналитика
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => navigate(`/analytics-module/form-remarks?form=${form.id}`)}
                      >
                        <MessageSquare className="w-3.5 h-3.5 mr-1" /> Замечания и комментарии
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AnalyticsModule;
