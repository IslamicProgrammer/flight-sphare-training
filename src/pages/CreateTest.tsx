import React, { useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tests, programModules } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  ArrowLeft, Save, Plus, Trash2, GripVertical, CheckCircle2,
  Copy, ChevronDown, ChevronUp, Settings2, ListChecks, FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { TestQuestion, QuestionOption } from '@/types';

const categories = ['Теоретический тест', 'Тест по SOP', 'Тест по безопасности', 'Тест по CRM', 'Экзамен', 'Check quiz'];
const questionTypes = [
  { value: 'single', label: 'Один правильный', icon: '○' },
  { value: 'multiple', label: 'Несколько правильных', icon: '☑' },
  { value: 'true_false', label: 'Да / Нет', icon: '⊘' },
  { value: 'short_answer', label: 'Короткий ответ', icon: '✎' },
] as const;

const difficultyLabels: Record<string, string> = { easy: 'Легкий', medium: 'Средний', hard: 'Сложный' };
const difficultyColors: Record<string, string> = {
  easy: 'bg-success/10 text-success',
  medium: 'bg-warning/10 text-warning',
  hard: 'bg-destructive/10 text-destructive',
};

type QuestionType = TestQuestion['questionType'];

interface QuestionForm {
  id: string;
  questionText: string;
  questionType: QuestionType;
  category: string;
  difficultyLevel: 'easy' | 'medium' | 'hard';
  scoreWeight: number;
  explanation: string;
  moduleId: string;
  options: { id: string; optionText: string; isCorrect: boolean }[];
  collapsed: boolean;
}

const makeId = () => `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const makeOptId = () => `o-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const defaultOptions = (type: QuestionType): QuestionForm['options'] => {
  if (type === 'true_false') return [
    { id: makeOptId(), optionText: 'Да', isCorrect: true },
    { id: makeOptId(), optionText: 'Нет', isCorrect: false },
  ];
  if (type === 'short_answer') return [];
  return [
    { id: makeOptId(), optionText: '', isCorrect: false },
    { id: makeOptId(), optionText: '', isCorrect: false },
  ];
};

const newQuestion = (): QuestionForm => ({
  id: makeId(),
  questionText: '',
  questionType: 'single',
  category: '',
  difficultyLevel: 'medium',
  scoreWeight: 1,
  explanation: '',
  moduleId: '',
  options: defaultOptions('single'),
  collapsed: false,
});

const CreateTest: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const existing = editId ? tests.find(t => t.id === editId) : null;

  const [activeTab, setActiveTab] = useState('settings');

  const [form, setForm] = useState({
    code: existing?.code || '',
    title: existing?.title || '',
    description: existing?.description || '',
    category: existing?.category || categories[0],
    aircraftType: existing?.aircraftType || 'A320',
    language: existing?.language || 'Русский',
    passScore: existing?.passScore || 75,
    timeLimitMinutes: existing?.timeLimitMinutes || 60,
    maxAttempts: existing?.maxAttempts || 3,
    shuffleQuestions: existing?.shuffleQuestions ?? true,
    shuffleAnswers: existing?.shuffleAnswers ?? true,
    selfStudyAvailable: existing?.selfStudyAvailable ?? false,
    requiresProctoring: existing?.requiresProctoring ?? false,
    status: existing?.status || 'draft' as 'draft' | 'published' | 'archived',
  });

  const [questions, setQuestions] = useState<QuestionForm[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const set = (key: string, val: any) => setForm(prev => ({ ...prev, [key]: val }));

  /* ---- Question management ---- */
  const addQuestion = () => {
    setQuestions(prev => [...prev, newQuestion()]);
    setActiveTab('questions');
  };

  const updateQuestion = useCallback((id: string, patch: Partial<QuestionForm>) => {
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, ...patch } : q));
  }, []);

  const removeQuestion = (id: string) => setQuestions(prev => prev.filter(q => q.id !== id));

  const duplicateQuestion = (id: string) => {
    setQuestions(prev => {
      const idx = prev.findIndex(q => q.id === id);
      if (idx < 0) return prev;
      const copy = { ...prev[idx], id: makeId(), options: prev[idx].options.map(o => ({ ...o, id: makeOptId() })), collapsed: false };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const changeType = (id: string, type: QuestionType) => {
    updateQuestion(id, { questionType: type, options: defaultOptions(type) });
  };

  /* Option management */
  const addOption = (qId: string) => {
    setQuestions(prev => prev.map(q =>
      q.id === qId ? { ...q, options: [...q.options, { id: makeOptId(), optionText: '', isCorrect: false }] } : q
    ));
  };

  const updateOption = (qId: string, oId: string, patch: Partial<QuestionForm['options'][0]>) => {
    setQuestions(prev => prev.map(q => {
      if (q.id !== qId) return q;
      let opts = q.options.map(o => o.id === oId ? { ...o, ...patch } : o);
      // For single-choice, ensure only one correct
      if (patch.isCorrect && q.questionType === 'single') {
        opts = opts.map(o => ({ ...o, isCorrect: o.id === oId }));
      }
      return { ...q, options: opts };
    }));
  };

  const removeOption = (qId: string, oId: string) => {
    setQuestions(prev => prev.map(q =>
      q.id === qId ? { ...q, options: q.options.filter(o => o.id !== oId) } : q
    ));
  };

  /* Drag & drop reorder */
  const handleDragStart = (idx: number) => setDragIdx(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    setQuestions(prev => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(idx, 0, moved);
      return next;
    });
    setDragIdx(idx);
  };
  const handleDragEnd = () => setDragIdx(null);

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= questions.length) return;
    setQuestions(prev => {
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next;
    });
  };

  /* Submit */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code || !form.title) {
      toast.error('Заполните обязательные поля: Код и Название');
      return;
    }
    toast.success(editId ? 'Тест обновлен' : 'Тест создан');
    navigate('/assessment');
  };

  const totalPoints = questions.reduce((s, q) => s + q.scoreWeight, 0);
  const validQuestions = questions.filter(q => {
    if (!q.questionText.trim()) return false;
    if (q.questionType === 'short_answer') return true;
    return q.options.length >= 2 && q.options.some(o => o.isCorrect) && q.options.every(o => o.optionText.trim());
  });

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in">
      <button onClick={() => navigate('/assessment')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Назад к тестам
      </button>

      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-bold text-foreground">{editId ? 'Редактирование теста' : 'Создание теста'}</h1>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">{questions.length} вопросов</Badge>
          <Badge variant="outline" className="text-xs">{totalPoints} баллов</Badge>
          <Badge variant="outline" className="text-xs">{validQuestions.length} валидных</Badge>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="settings" className="gap-1.5"><Settings2 className="w-4 h-4" /> Настройки</TabsTrigger>
            <TabsTrigger value="questions" className="gap-1.5"><ListChecks className="w-4 h-4" /> Вопросы ({questions.length})</TabsTrigger>
            <TabsTrigger value="preview" className="gap-1.5"><FileText className="w-4 h-4" /> Предпросмотр</TabsTrigger>
          </TabsList>

          {/* ===== SETTINGS TAB ===== */}
          <TabsContent value="settings" className="space-y-5">
            <div className="bg-card rounded-xl border border-border p-5 space-y-4">
              <h2 className="font-semibold text-foreground">Основная информация</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Код теста *</label>
                  <Input value={form.code} onChange={e => set('code', e.target.value)} placeholder="TST-001" className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Название *</label>
                  <Input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Тест по системам A320" className="mt-1" />
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-foreground">Описание</label>
                  <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3}
                    className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Категория</label>
                  <select value={form.category} onChange={e => set('category', e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Тип ВС</label>
                  <select value={form.aircraftType} onChange={e => set('aircraftType', e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                    <option value="A320">A320</option><option value="B737">B737</option><option value="Все">Все</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Статус</label>
                  <select value={form.status} onChange={e => set('status', e.target.value as any)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-input bg-card text-sm text-foreground">
                    <option value="draft">Черновик</option><option value="published">Опубликован</option><option value="archived">Архив</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-xl border border-border p-5 space-y-4">
              <h2 className="font-semibold text-foreground">Параметры прохождения</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Проходной балл (%)</label>
                  <Input type="number" min={0} max={100} value={form.passScore} onChange={e => set('passScore', +e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Время (мин)</label>
                  <Input type="number" value={form.timeLimitMinutes} onChange={e => set('timeLimitMinutes', +e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Макс. попыток</label>
                  <Input type="number" value={form.maxAttempts} onChange={e => set('maxAttempts', +e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Язык</label>
                  <Input value={form.language} onChange={e => set('language', e.target.value)} className="mt-1" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                {[
                  ['shuffleQuestions', 'Перемешивание вопросов'],
                  ['shuffleAnswers', 'Перемешивание ответов'],
                  ['selfStudyAvailable', 'Доступен для самоподготовки'],
                  ['requiresProctoring', 'Требуется прокторинг'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                    <input type="checkbox" checked={(form as any)[key]} onChange={e => set(key, e.target.checked)}
                      className="rounded border-input" />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* ===== QUESTIONS TAB ===== */}
          <TabsContent value="questions" className="space-y-4">
            {questions.length === 0 && (
              <div className="bg-card rounded-xl border border-border p-12 text-center">
                <ListChecks className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground mb-4">Вопросов пока нет. Добавьте первый вопрос.</p>
                <Button type="button" onClick={addQuestion}><Plus className="w-4 h-4 mr-1" /> Добавить вопрос</Button>
              </div>
            )}

            {questions.map((q, idx) => (
              <div
                key={q.id}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={e => handleDragOver(e, idx)}
                onDragEnd={handleDragEnd}
                className={cn(
                  'bg-card rounded-xl border border-border transition-all',
                  dragIdx === idx && 'opacity-50 border-primary',
                )}
              >
                {/* Question header */}
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                  <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab shrink-0" />
                  <span className="text-xs font-bold text-muted-foreground w-7">{idx + 1}.</span>

                  <div className="flex-1 min-w-0">
                    {q.collapsed ? (
                      <span className="text-sm text-foreground truncate block">{q.questionText || 'Без текста'}</span>
                    ) : null}
                  </div>

                  <Badge className={cn('text-xs', difficultyColors[q.difficultyLevel])}>
                    {difficultyLabels[q.difficultyLevel]}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {questionTypes.find(t => t.value === q.questionType)?.label}
                  </Badge>

                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveQuestion(idx, -1)} className="p-1 hover:bg-muted rounded" disabled={idx === 0}>
                      <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <button type="button" onClick={() => moveQuestion(idx, 1)} className="p-1 hover:bg-muted rounded" disabled={idx === questions.length - 1}>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <button type="button" onClick={() => duplicateQuestion(q.id)} className="p-1 hover:bg-muted rounded">
                      <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <button type="button" onClick={() => removeQuestion(q.id)} className="p-1 hover:bg-destructive/10 rounded">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                    <button type="button" onClick={() => updateQuestion(q.id, { collapsed: !q.collapsed })} className="p-1 hover:bg-muted rounded">
                      {q.collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Question body */}
                {!q.collapsed && (
                  <div className="p-4 space-y-4">
                    {/* Question text */}
                    <textarea
                      value={q.questionText}
                      onChange={e => updateQuestion(q.id, { questionText: e.target.value })}
                      placeholder="Введите текст вопроса..."
                      rows={2}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground resize-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    />

                    {/* Meta row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-xs text-muted-foreground">Тип ответа</label>
                        <select
                          value={q.questionType}
                          onChange={e => changeType(q.id, e.target.value as QuestionType)}
                          className="mt-1 w-full h-9 px-2 rounded-lg border border-input bg-background text-xs text-foreground"
                        >
                          {questionTypes.map(t => (
                            <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Сложность</label>
                        <select
                          value={q.difficultyLevel}
                          onChange={e => updateQuestion(q.id, { difficultyLevel: e.target.value as any })}
                          className="mt-1 w-full h-9 px-2 rounded-lg border border-input bg-background text-xs text-foreground"
                        >
                          <option value="easy">Легкий</option>
                          <option value="medium">Средний</option>
                          <option value="hard">Сложный</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Модуль</label>
                        <select
                          value={q.moduleId}
                          onChange={e => updateQuestion(q.id, { moduleId: e.target.value })}
                          className="mt-1 w-full h-9 px-2 rounded-lg border border-input bg-background text-xs text-foreground"
                        >
                          <option value="">— Без модуля —</option>
                          {programModules.map(m => (
                            <option key={m.id} value={m.id}>{m.code} — {m.title}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Баллы</label>
                        <Input
                          type="number" min={1} max={100}
                          value={q.scoreWeight}
                          onChange={e => updateQuestion(q.id, { scoreWeight: +e.target.value })}
                          className="mt-1 h-9 text-xs"
                        />
                      </div>
                    </div>

                    {/* Options */}
                    {q.questionType !== 'short_answer' && (
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Варианты ответа {q.questionType === 'single' ? '(один правильный)' : q.questionType === 'multiple' ? '(несколько правильных)' : ''}
                        </label>
                        {q.options.map((opt, oIdx) => (
                          <div key={opt.id} className="flex items-center gap-2 group">
                            <button
                              type="button"
                              onClick={() => updateOption(q.id, opt.id, { isCorrect: !opt.isCorrect })}
                              className={cn(
                                'shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all',
                                opt.isCorrect
                                  ? 'border-success bg-success/10 text-success'
                                  : 'border-input hover:border-muted-foreground text-transparent hover:text-muted-foreground',
                              )}
                              title={opt.isCorrect ? 'Правильный ответ' : 'Отметить как правильный'}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>

                            {q.questionType === 'true_false' ? (
                              <span className="text-sm text-foreground flex-1">{opt.optionText}</span>
                            ) : (
                              <Input
                                value={opt.optionText}
                                onChange={e => updateOption(q.id, opt.id, { optionText: e.target.value })}
                                placeholder={`Вариант ${oIdx + 1}`}
                                className="flex-1 h-9 text-sm"
                              />
                            )}

                            {q.questionType !== 'true_false' && q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeOption(q.id, opt.id)}
                                className="p-1 opacity-0 group-hover:opacity-100 hover:bg-destructive/10 rounded transition-opacity"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-destructive" />
                              </button>
                            )}
                          </div>
                        ))}

                        {q.questionType !== 'true_false' && (
                          <button
                            type="button"
                            onClick={() => addOption(q.id)}
                            className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 mt-1 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" /> Добавить вариант
                          </button>
                        )}
                      </div>
                    )}

                    {q.questionType === 'short_answer' && (
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground">Курсант вводит ответ в текстовое поле. Проверяется вручную или по ключевым словам.</p>
                      </div>
                    )}

                    {/* Explanation */}
                    <div>
                      <label className="text-xs text-muted-foreground">Пояснение к правильному ответу (опционально)</label>
                      <textarea
                        value={q.explanation}
                        onChange={e => updateQuestion(q.id, { explanation: e.target.value })}
                        placeholder="Объяснение, которое увидит курсант после ответа..."
                        rows={2}
                        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}

            {questions.length > 0 && (
              <div className="flex justify-center pt-2">
                <Button type="button" variant="outline" onClick={addQuestion} className="rounded-full gap-1.5">
                  <Plus className="w-4 h-4" /> Добавить вопрос
                </Button>
              </div>
            )}
          </TabsContent>

          {/* ===== PREVIEW TAB ===== */}
          <TabsContent value="preview">
            <div className="bg-card rounded-xl border border-border p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-foreground">{form.title || 'Без названия'}</h2>
                <p className="text-sm text-muted-foreground mt-1">{form.description || 'Нет описания'}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge variant="outline">{form.category}</Badge>
                  <Badge variant="outline">{form.aircraftType}</Badge>
                  <Badge variant="outline">{form.timeLimitMinutes} мин</Badge>
                  <Badge variant="outline">Проходной: {form.passScore}%</Badge>
                </div>
              </div>

              {questions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Вопросов пока нет</p>
              ) : (
                <div className="space-y-5">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="border border-border rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <span className="text-sm font-bold text-primary mt-0.5">{idx + 1}.</span>
                        <div className="flex-1">
                          <p className="text-sm text-foreground font-medium">{q.questionText || 'Текст вопроса не заполнен'}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge className={cn('text-xs', difficultyColors[q.difficultyLevel])}>
                              {difficultyLabels[q.difficultyLevel]}
                            </Badge>
                            <Badge variant="outline" className="text-xs">{q.scoreWeight} б.</Badge>
                            {q.moduleId && (
                              <Badge variant="outline" className="text-xs">
                                {programModules.find(m => m.id === q.moduleId)?.code}
                              </Badge>
                            )}
                          </div>

                          {q.questionType !== 'short_answer' && (
                            <div className="mt-3 space-y-1.5">
                              {q.options.map(opt => (
                                <div key={opt.id} className={cn(
                                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                                  opt.isCorrect ? 'bg-success/10 text-success font-medium' : 'bg-muted/50 text-foreground',
                                )}>
                                  {q.questionType === 'single' ? (
                                    <span className={cn('w-4 h-4 rounded-full border-2 shrink-0', opt.isCorrect ? 'border-success bg-success' : 'border-muted-foreground')} />
                                  ) : (
                                    <span className={cn('w-4 h-4 rounded border-2 shrink-0', opt.isCorrect ? 'border-success bg-success' : 'border-muted-foreground')} />
                                  )}
                                  {opt.optionText || '—'}
                                  {opt.isCorrect && <CheckCircle2 className="w-3.5 h-3.5 ml-auto" />}
                                </div>
                              ))}
                            </div>
                          )}

                          {q.questionType === 'short_answer' && (
                            <div className="mt-3 bg-muted/30 rounded-lg p-3 border border-dashed border-border">
                              <span className="text-xs text-muted-foreground">Поле для текстового ответа</span>
                            </div>
                          )}

                          {q.explanation && (
                            <div className="mt-2 bg-info/5 border border-info/20 rounded-lg p-2">
                              <p className="text-xs text-info">💡 {q.explanation}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Bottom actions */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={addQuestion} className="gap-1.5">
            <Plus className="w-4 h-4" /> Добавить вопрос
          </Button>
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => navigate('/assessment')}>Отмена</Button>
            <Button type="submit" className="gap-1.5"><Save className="w-4 h-4" /> {editId ? 'Сохранить' : 'Создать тест'}</Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateTest;
