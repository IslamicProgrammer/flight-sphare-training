import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTestsBank } from '@/hooks/useTestsBank';
import { practicalAssessments, competencyAssessments } from '@/data/assessmentData';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  Search, Plus, ClipboardCheck, BarChart3, Pencil, BookOpen, CheckCircle2,
  XCircle, Clock, Eye, X, ChevronRight, AlertTriangle, Star, FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const Assessment: React.FC = () => {
  const [mainTab, setMainTab] = useState('tests');
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const navigate = useNavigate();

  // Tests + attempts now come from Supabase. Practical/competency tabs still
  // read from mock until Phase 5 (competencies migration).
  const { tests, attempts: testAttempts, loading: testsLoading } = useTestsBank();

  // Detail panels
  const [practicalDetail, setPracticalDetail] = useState<string | null>(null);
  const [compDetail, setCompDetail] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(tests.map(t => t.category))], [tests]);

  const filteredTests = useMemo(() => {
    return tests.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.code.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterCategory && t.category !== filterCategory) return false;
      return true;
    });
  }, [tests, search, filterCategory]);

  const filteredAttempts = useMemo(() => {
    return testAttempts.filter(a => {
      if (search && !a.testTitle.toLowerCase().includes(search.toLowerCase()) && !a.userName.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }, [testAttempts, search]);

  // Stats
  const testStats = useMemo(() => {
    const total = tests.length;
    const published = tests.filter(t => t.status === 'published').length;
    const totalQ = tests.reduce((s, t) => s + t.questionsCount, 0);
    const reviewed = testAttempts.filter(a => a.passed !== null);
    const avgPass = reviewed.length
      ? Math.round(reviewed.filter(a => a.passed === true).length / reviewed.length * 100)
      : 0;
    return { total, published, totalQ, avgPass };
  }, [tests, testAttempts]);

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Оценивание</h1>
          <p className="text-muted-foreground mt-1">Тесты, практические оценки и competency-based оценивание</p>
        </div>
        <Button size="sm" className="rounded-lg" onClick={() => navigate('/assessment/create')}>
          <Plus className="w-4 h-4 mr-1" /> Создать
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <StatCard label="Тестов" value={testStats.total} sub={`${testStats.published} опубл.`} color="text-primary" />
        <StatCard label="Вопросов в банке" value={testStats.totalQ} sub="Всего" color="text-info" />
        <StatCard label="Средний % сдачи" value={`${testStats.avgPass}%`} sub="За все тесты" color="text-success" />
        <StatCard label="Практ. оценок" value={practicalAssessments.length} sub={`${competencyAssessments.length} comp-based`} color="text-warning" />
      </div>

      <Tabs value={mainTab} onValueChange={v => { setMainTab(v); setSearch(''); }}>
        <TabsList>
          <TabsTrigger value="tests" className="gap-1.5"><ClipboardCheck className="w-4 h-4" /> Тесты</TabsTrigger>
          <TabsTrigger value="results" className="gap-1.5"><BarChart3 className="w-4 h-4" /> Результаты</TabsTrigger>
          <TabsTrigger value="practical" className="gap-1.5"><BookOpen className="w-4 h-4" /> Практика</TabsTrigger>
          <TabsTrigger value="competency" className="gap-1.5"><Star className="w-4 h-4" /> Competency</TabsTrigger>
        </TabsList>

        {/* ===== TESTS ===== */}
        <TabsContent value="tests">
          <div className="flex flex-wrap gap-2 mb-4 mt-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Поиск тестов..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 rounded-lg text-sm" />
            </div>
            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="h-9 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
              <option value="">Все категории</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="bg-card rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Код</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Название</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Категория</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип ВС</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Вопросов</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Проходной</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Уровень</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                    <th className="px-4 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {testsLoading && (
                    <tr><td colSpan={9} className="px-4 py-6 text-center text-muted-foreground text-xs">Загрузка...</td></tr>
                  )}
                  {!testsLoading && filteredTests.length === 0 && (
                    <tr><td colSpan={9} className="px-4 py-6 text-center text-muted-foreground text-xs">Нет тестов</td></tr>
                  )}
                  {!testsLoading && filteredTests.map(t => {
                    const attempts = testAttempts.filter(a => a.testId === t.id);
                    const passRate = attempts.length ? Math.round(attempts.filter(a => a.passed).length / attempts.length * 100) : null;
                    return (
                      <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.code}</td>
                        <td className="px-4 py-3 text-foreground font-medium">{t.title}</td>
                        <td className="px-4 py-3 text-muted-foreground">{t.category}</td>
                        <td className="px-4 py-3 text-foreground">{t.aircraftType}</td>
                        <td className="px-4 py-3 text-muted-foreground">{t.questionsCount}</td>
                        <td className="px-4 py-3 text-muted-foreground">{t.passScore}%</td>
                        <td className="px-4 py-3">
                          {passRate !== null ? (
                            <div className="flex items-center gap-1.5">
                              <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div className={cn("h-full rounded-full", passRate >= 70 ? 'bg-success' : 'bg-destructive')} style={{ width: `${passRate}%` }} />
                              </div>
                              <span className="text-xs text-muted-foreground">{passRate}%</span>
                            </div>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                            t.status === 'published' ? 'bg-success/10 text-success' : t.status === 'draft' ? 'bg-muted text-muted-foreground' : 'bg-warning/10 text-warning'
                          )}>{t.status === 'published' ? 'Опубликован' : t.status === 'draft' ? 'Черновик' : 'Архив'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => navigate(`/assessment/create?edit=${t.id}`)}
                            className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-primary" title="Редактировать">
                            <Pencil className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* ===== RESULTS ===== */}
        <TabsContent value="results">
          <div className="flex flex-wrap gap-2 mb-4 mt-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Поиск по имени или тесту..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 rounded-lg text-sm" />
            </div>
          </div>
          <div className="bg-card rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Пользователь</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тест</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Попытка</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Балл</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Результат</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Обновляет компетенцию</th>
                  </tr>
                </thead>
                <tbody>
                  {testsLoading && (
                    <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground text-xs">Загрузка...</td></tr>
                  )}
                  {!testsLoading && filteredAttempts.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground text-xs">Пока нет попыток</td></tr>
                  )}
                  {!testsLoading && filteredAttempts.map(a => (
                    <tr key={a.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-foreground font-medium">{a.userName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{a.testTitle}</td>
                      <td className="px-4 py-3 text-muted-foreground">#{a.attemptNo}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{a.startedAt ? new Date(a.startedAt).toLocaleDateString('ru-RU') : '—'}</td>
                      <td className="px-4 py-3 text-foreground font-bold">{a.score ?? '—'}%</td>
                      <td className="px-4 py-3">
                        {a.passed !== null && (
                          <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                            a.passed ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
                          )}>{a.passed ? 'Сдал' : 'Не сдал'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {a.passed ? (
                          <span className="text-xs text-success flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Да</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* ===== PRACTICAL ===== */}
        <TabsContent value="practical">
          <div className="mt-3 space-y-3">
            {practicalAssessments.map(pa => (
              <div key={pa.id}
                className="bg-card rounded-xl card-shadow p-4 hover:bg-muted/10 transition-colors cursor-pointer"
                onClick={() => setPracticalDetail(pa.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center",
                      pa.overallResult === 'pass' ? 'bg-success/10' : pa.overallResult === 'fail' ? 'bg-destructive/10' : 'bg-muted'
                    )}>
                      {pa.overallResult === 'pass' ? <CheckCircle2 className="w-5 h-5 text-success" /> :
                       pa.overallResult === 'fail' ? <XCircle className="w-5 h-5 text-destructive" /> :
                       <Clock className="w-5 h-5 text-muted-foreground" />}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{pa.userName}</p>
                      <p className="text-xs text-muted-foreground">{pa.type} · {pa.aircraftType} · {pa.assessmentDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full",
                      pa.status === 'reviewed' ? 'bg-success/10 text-success' : pa.status === 'completed' ? 'bg-info/10 text-info' : 'bg-muted text-muted-foreground'
                    )}>{pa.status === 'reviewed' ? 'Проверено' : pa.status === 'completed' ? 'Завершено' : 'Черновик'}</span>
                    <span className="text-xs text-muted-foreground">Инструктор: {pa.instructorName.split(' ').slice(0, 2).join(' ')}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
                {/* Mini checklist summary */}
                <div className="mt-2 flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-success rounded-full" style={{ width: `${Math.round(pa.checklist.filter(c => c.passed).length / pa.checklist.length * 100)}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground">{pa.checklist.filter(c => c.passed).length}/{pa.checklist.length} пунктов</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Ср. оценка: {(pa.checklist.reduce((s, c) => s + c.scale, 0) / pa.checklist.length).toFixed(1)}/5
                  </span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* ===== COMPETENCY-BASED ===== */}
        <TabsContent value="competency">
          <div className="mt-3 space-y-3">
            {competencyAssessments.map(ca => (
              <div key={ca.id}
                className="bg-card rounded-xl card-shadow p-4 hover:bg-muted/10 transition-colors cursor-pointer"
                onClick={() => setCompDetail(ca.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center",
                      ca.result === 'ready' ? 'bg-success/10' : ca.result === 'not_ready' ? 'bg-destructive/10' : 'bg-warning/10'
                    )}>
                      {ca.result === 'ready' ? <CheckCircle2 className="w-5 h-5 text-success" /> :
                       ca.result === 'not_ready' ? <XCircle className="w-5 h-5 text-destructive" /> :
                       <Clock className="w-5 h-5 text-warning" />}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{ca.userName}</p>
                      <p className="text-xs text-muted-foreground">Компетенция: {ca.competencyName} · {ca.assessmentDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={cn("border-0",
                      ca.result === 'ready' ? 'bg-success/10 text-success' : ca.result === 'not_ready' ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning'
                    )}>{ca.result === 'ready' ? 'Готов' : ca.result === 'not_ready' ? 'Не готов' : 'Ожидание'}</Badge>
                    {ca.updatesCompetency && <span className="text-xs text-success flex items-center gap-0.5"><CheckCircle2 className="w-3 h-3" /> Обновляет</span>}
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>Критериев: {ca.criteria.length}</span>
                  <span>Удовлетворительно: {ca.criteria.filter(c => c.rating === 'satisfactory').length}</span>
                  <span>Неудовлетворительно: {ca.criteria.filter(c => c.rating === 'unsatisfactory').length}</span>
                  <span>Инструктор: {ca.instructorName.split(' ').slice(0, 2).join(' ')}</span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Practical detail dialog */}
      <PracticalDetailDialog id={practicalDetail} onClose={() => setPracticalDetail(null)} />
      <CompetencyDetailDialog id={compDetail} onClose={() => setCompDetail(null)} />
    </div>
  );
};

/* ===== STAT CARD ===== */
const StatCard: React.FC<{ label: string; value: string | number; sub: string; color: string }> = ({ label, value, sub, color }) => (
  <div className="bg-card rounded-xl card-shadow p-4">
    <p className="text-xs text-muted-foreground font-medium">{label}</p>
    <p className={cn("text-2xl font-bold mt-1", color)}>{value}</p>
    <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
  </div>
);

/* ===== PRACTICAL DETAIL ===== */
const PracticalDetailDialog: React.FC<{ id: string | null; onClose: () => void }> = ({ id, onClose }) => {
  const pa = id ? practicalAssessments.find(p => p.id === id) : null;
  if (!pa) return null;

  const categories = [...new Set(pa.checklist.map(c => c.category))];

  return (
    <Dialog open={!!id} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Практическая оценка — {pa.userName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Тип:</span> <span className="font-medium text-foreground">{pa.type}</span></div>
            <div><span className="text-muted-foreground">ВС:</span> <span className="font-medium text-foreground">{pa.aircraftType}</span></div>
            <div><span className="text-muted-foreground">Дата:</span> <span className="font-medium text-foreground">{pa.assessmentDate}</span></div>
            <div><span className="text-muted-foreground">Инструктор:</span> <span className="font-medium text-foreground">{pa.instructorName}</span></div>
          </div>

          <div className="flex items-center gap-3">
            <Badge className={cn("border-0 text-sm",
              pa.overallResult === 'pass' ? 'bg-success/10 text-success' : pa.overallResult === 'fail' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
            )}>{pa.overallResult === 'pass' ? 'PASS' : pa.overallResult === 'fail' ? 'FAIL' : 'Ожидание'}</Badge>
            <span className="text-sm text-muted-foreground">
              {pa.checklist.filter(c => c.passed).length}/{pa.checklist.length} пунктов · Ср. {(pa.checklist.reduce((s, c) => s + c.scale, 0) / pa.checklist.length).toFixed(1)}/5
            </span>
          </div>

          {/* Checklist by category */}
          {categories.map(cat => (
            <div key={cat}>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">{cat}</h4>
              <div className="space-y-1">
                {pa.checklist.filter(c => c.category === cat).map(item => (
                  <div key={item.id} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-muted/20">
                    <div className="flex items-center gap-2">
                      {item.passed ? <CheckCircle2 className="w-4 h-4 text-success" /> : <XCircle className="w-4 h-4 text-destructive" />}
                      <span className="text-sm text-foreground">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Scale dots */}
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map(s => (
                          <div key={s} className={cn("w-2 h-2 rounded-full", s <= item.scale ? 'bg-primary' : 'bg-muted')} />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground w-6 text-right">{item.scale}/5</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {pa.instructorComment && (
            <div className="p-3 rounded-lg bg-muted/20 border border-border">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Комментарий инструктора</p>
              <p className="text-sm text-foreground">{pa.instructorComment}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ===== COMPETENCY DETAIL ===== */
const CompetencyDetailDialog: React.FC<{ id: string | null; onClose: () => void }> = ({ id, onClose }) => {
  const ca = id ? competencyAssessments.find(c => c.id === id) : null;
  if (!ca) return null;

  const ratingLabel = (r: string) => r === 'satisfactory' ? 'Удовл.' : r === 'unsatisfactory' ? 'Неудовл.' : 'Не наблюд.';
  const ratingColor = (r: string) => r === 'satisfactory' ? 'bg-success/10 text-success' : r === 'unsatisfactory' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground';

  return (
    <Dialog open={!!id} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Competency-Based оценка — {ca.userName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Компетенция:</span> <span className="font-medium text-foreground">{ca.competencyName}</span></div>
            <div><span className="text-muted-foreground">Дата:</span> <span className="font-medium text-foreground">{ca.assessmentDate}</span></div>
            <div><span className="text-muted-foreground">Инструктор:</span> <span className="font-medium text-foreground">{ca.instructorName}</span></div>
            <div>
              <span className="text-muted-foreground">Результат:</span>{' '}
              <Badge className={cn("border-0",
                ca.result === 'ready' ? 'bg-success/10 text-success' : ca.result === 'not_ready' ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning'
              )}>{ca.result === 'ready' ? 'Готов' : ca.result === 'not_ready' ? 'Не готов' : 'Ожидание'}</Badge>
            </div>
          </div>

          {ca.updatesCompetency && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-success/5 border border-success/20">
              <CheckCircle2 className="w-4 h-4 text-success" />
              <span className="text-sm text-success">Результат автоматически обновляет статус компетенции</span>
            </div>
          )}

          <h4 className="text-xs font-semibold text-muted-foreground uppercase">Поведенческие критерии</h4>
          <div className="space-y-1.5">
            {ca.criteria.map(cr => (
              <div key={cr.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/20">
                <div className="flex items-center gap-2">
                  {cr.observed ? <Eye className="w-4 h-4 text-info" /> : <span className="w-4 h-4 text-muted-foreground opacity-40">—</span>}
                  <span className="text-sm text-foreground">{cr.name}</span>
                </div>
                <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", ratingColor(cr.rating))}>
                  {ratingLabel(cr.rating)}
                </span>
              </div>
            ))}
          </div>

          {ca.overallComment && (
            <div className="p-3 rounded-lg bg-muted/20 border border-border">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Общий комментарий</p>
              <p className="text-sm text-foreground">{ca.overallComment}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Assessment;
