import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { users } from '@/data/mockData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  StickyNote, MessageSquare, LayoutDashboard, Plus, X, Trash2,
  Send, GripVertical, Calendar, User, MoreVertical, Edit2, Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// ─── Types ───
interface Sticker {
  id: string;
  text: string;
  color: string;
  author: string;
  createdAt: string;
  x: number;
  y: number;
}

interface ChatMessage {
  id: string;
  author: string;
  authorId: string;
  text: string;
  createdAt: string;
}

interface PlannerTask {
  id: string;
  title: string;
  assigneeId: string | null;
  dueDate: string;
  completed: boolean;
  columnId: string;
}

interface PlannerColumn {
  id: string;
  title: string;
  tasks: PlannerTask[];
}

const STICKER_COLORS = [
  'bg-yellow-200 border-yellow-400',
  'bg-blue-200 border-blue-400',
  'bg-green-200 border-green-400',
  'bg-pink-200 border-pink-400',
  'bg-purple-200 border-purple-400',
  'bg-orange-200 border-orange-400',
];

// ─── Sticker Board ───
const StickerBoard: React.FC = () => {
  const { user } = useAuth();
  const [stickers, setStickers] = useState<Sticker[]>(() => {
    const saved = localStorage.getItem('competence_stickers');
    return saved ? JSON.parse(saved) : [
      { id: '1', text: 'Обновить расписание тренажеров на июнь', color: STICKER_COLORS[0], author: 'Петров А.С.', createdAt: '2025-04-10', x: 40, y: 40 },
      { id: '2', text: 'Подготовить материалы к CRM-сессии', color: STICKER_COLORS[1], author: 'Козлова И.А.', createdAt: '2025-04-11', x: 320, y: 60 },
      { id: '3', text: 'Проверить сертификаты группы GRP-2025-002', color: STICKER_COLORS[2], author: 'Иванова М.Д.', createdAt: '2025-04-12', x: 600, y: 100 },
    ];
  });
  const [newText, setNewText] = useState('');
  const [selectedColor, setSelectedColor] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [dragging, setDragging] = useState<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const boardRef = React.useRef<HTMLDivElement>(null);

  const save = (s: Sticker[]) => {
    setStickers(s);
    localStorage.setItem('competence_stickers', JSON.stringify(s));
  };

  const addSticker = () => {
    if (!newText.trim()) return;
    const s: Sticker = {
      id: Date.now().toString(),
      text: newText.trim(),
      color: STICKER_COLORS[selectedColor],
      author: user?.fullName || '',
      createdAt: new Date().toISOString().split('T')[0],
      x: 40 + Math.random() * 500,
      y: 40 + Math.random() * 200,
    };
    save([...stickers, s]);
    setNewText('');
    setShowAdd(false);
    toast.success('Стикер добавлен');
  };

  const removeSticker = (id: string) => {
    save(stickers.filter(s => s.id !== id));
  };

  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    const el = (e.currentTarget as HTMLElement);
    const rect = el.getBoundingClientRect();
    setDragging({ id, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging || !boardRef.current) return;
    const boardRect = boardRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - boardRect.left - dragging.offsetX, boardRect.width - 224));
    const y = Math.max(0, Math.min(e.clientY - boardRect.top - dragging.offsetY, boardRect.height - 80));
    setStickers(prev => prev.map(s => s.id === dragging.id ? { ...s, x, y } : s));
  };

  const handleMouseUp = () => {
    if (dragging) {
      localStorage.setItem('competence_stickers', JSON.stringify(stickers));
      setDragging(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">Доска стикеров</h3>
        <Button size="sm" onClick={() => setShowAdd(!showAdd)}>
          <Plus className="w-4 h-4 mr-1" /> Добавить стикер
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <Textarea placeholder="Текст стикера..." value={newText} onChange={e => setNewText(e.target.value)} rows={2} />
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Цвет:</span>
              {STICKER_COLORS.map((c, i) => (
                <button key={i} onClick={() => setSelectedColor(i)}
                  className={cn('w-6 h-6 rounded border-2', c, i === selectedColor && 'ring-2 ring-primary ring-offset-1')} />
              ))}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={addSticker}>Создать</Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>Отмена</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div ref={boardRef} className="relative min-h-[500px] bg-muted/30 rounded-xl border border-border overflow-hidden"
        onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
        {stickers.map(s => (
          <div key={s.id}
            onMouseDown={e => handleMouseDown(e, s.id)}
            className={cn('absolute w-56 p-3 rounded-lg border shadow-md select-none', s.color, dragging?.id === s.id ? 'cursor-grabbing z-50 shadow-lg scale-105' : 'cursor-grab')}
            style={{ left: s.x, top: s.y }}
          >
            <div className="flex items-start justify-between gap-1">
              <p className="text-sm text-foreground font-medium flex-1">{s.text}</p>
              <button onClick={() => removeSticker(s.id)} className="shrink-0 opacity-50 hover:opacity-100">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">{s.author}</span>
              <span className="text-[10px] text-muted-foreground">{s.createdAt}</span>
            </div>
          </div>
        ))}
        {stickers.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            Нет стикеров. Добавьте первый!
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Chat ───
const ChatBoard: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('competence_chat');
    return saved ? JSON.parse(saved) : [
      { id: '1', author: 'Петров А.С.', authorId: '1', text: 'Коллеги, напоминаю: завтра в 10:00 совещание по расписанию тренажеров.', createdAt: '2025-04-12 09:30' },
      { id: '2', author: 'Козлова И.А.', authorId: '3', text: 'Принято! Подготовлю отчет по загрузке за прошлый месяц.', createdAt: '2025-04-12 09:45' },
      { id: '3', author: 'Иванова М.Д.', authorId: '2', text: 'Нужно также обсудить расписание экзаменов для группы GRP-2025-001.', createdAt: '2025-04-12 10:00' },
    ];
  });
  const [input, setInput] = useState('');

  const sendMessage = () => {
    if (!input.trim()) return;
    const msg: ChatMessage = {
      id: Date.now().toString(),
      author: user?.fullName || '',
      authorId: user?.id || '',
      text: input.trim(),
      createdAt: new Date().toLocaleString('ru-RU', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
    };
    const next = [...messages, msg];
    setMessages(next);
    localStorage.setItem('competence_chat', JSON.stringify(next));
    setInput('');
  };

  return (
    <div className="flex flex-col h-[600px]">
      <h3 className="text-lg font-semibold text-foreground mb-3">Обсуждение</h3>
      <div className="flex-1 overflow-auto space-y-3 bg-muted/20 rounded-xl border border-border p-4 mb-3">
        {messages.map(m => {
          const isMe = m.authorId === user?.id;
          return (
            <div key={m.id} className={cn('flex', isMe ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[70%] rounded-xl px-4 py-2.5', isMe ? 'bg-primary text-primary-foreground' : 'bg-card border border-border')}>
                {!isMe && <p className="text-xs font-semibold mb-0.5 text-muted-foreground">{m.author}</p>}
                <p className="text-sm">{m.text}</p>
                <p className={cn('text-[10px] mt-1', isMe ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{m.createdAt}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Input
          placeholder="Написать сообщение..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          className="flex-1"
        />
        <Button onClick={sendMessage}><Send className="w-4 h-4" /></Button>
      </div>
    </div>
  );
};

// ─── Planner ───
const PlannerBoard: React.FC = () => {
  const { user } = useAuth();
  const [columns, setColumns] = useState<PlannerColumn[]>(() => {
    const saved = localStorage.getItem('competence_planner');
    return saved ? JSON.parse(saved) : [
      {
        id: 'col-1', title: 'К выполнению', tasks: [
          { id: 't1', title: 'Обновить учебный план A320 v3.2', assigneeId: '2', dueDate: '2025-04-20', completed: false, columnId: 'col-1' },
          { id: 't2', title: 'Подготовить тест по метеорологии', assigneeId: '3', dueDate: '2025-04-18', completed: false, columnId: 'col-1' },
        ],
      },
      {
        id: 'col-2', title: 'В работе', tasks: [
          { id: 't3', title: 'Провести тренажерные сессии группы 001', assigneeId: '3', dueDate: '2025-04-15', completed: false, columnId: 'col-2' },
        ],
      },
      {
        id: 'col-3', title: 'Завершено', tasks: [
          { id: 't4', title: 'Загрузить материалы CRM', assigneeId: '2', dueDate: '2025-04-10', completed: true, columnId: 'col-3' },
        ],
      },
    ];
  });

  const [newColTitle, setNewColTitle] = useState('');
  const [showAddCol, setShowAddCol] = useState(false);
  const [addingTaskColId, setAddingTaskColId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');

  const staffUsers = users.filter(u => u.role !== 'cadet');

  const save = (cols: PlannerColumn[]) => {
    setColumns(cols);
    localStorage.setItem('competence_planner', JSON.stringify(cols));
  };

  const addColumn = () => {
    if (!newColTitle.trim()) return;
    save([...columns, { id: Date.now().toString(), title: newColTitle.trim(), tasks: [] }]);
    setNewColTitle('');
    setShowAddCol(false);
  };

  const removeColumn = (colId: string) => {
    save(columns.filter(c => c.id !== colId));
  };

  const addTask = (colId: string) => {
    if (!newTaskTitle.trim()) return;
    const task: PlannerTask = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      assigneeId: newTaskAssignee || null,
      dueDate: newTaskDue || '',
      completed: false,
      columnId: colId,
    };
    save(columns.map(c => c.id === colId ? { ...c, tasks: [...c.tasks, task] } : c));
    setNewTaskTitle('');
    setNewTaskAssignee('');
    setNewTaskDue('');
    setAddingTaskColId(null);
    toast.success('Задача создана');
  };

  const toggleTask = (colId: string, taskId: string) => {
    save(columns.map(c => c.id === colId ? {
      ...c, tasks: c.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t),
    } : c));
  };

  const removeTask = (colId: string, taskId: string) => {
    save(columns.map(c => c.id === colId ? { ...c, tasks: c.tasks.filter(t => t.id !== taskId) } : c));
  };

  const getUserName = (id: string | null) => {
    if (!id) return 'Не назначен';
    return users.find(u => u.id === id)?.fullName || 'Неизвестный';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">Планировщик задач</h3>
        <Button size="sm" variant="outline" onClick={() => setShowAddCol(true)}>
          <Plus className="w-4 h-4 mr-1" /> Добавить колонку
        </Button>
      </div>

      {showAddCol && (
        <div className="flex gap-2 items-center">
          <Input placeholder="Название колонки" value={newColTitle} onChange={e => setNewColTitle(e.target.value)} className="w-64" />
          <Button size="sm" onClick={addColumn}>Создать</Button>
          <Button size="sm" variant="ghost" onClick={() => setShowAddCol(false)}>Отмена</Button>
        </div>
      )}

      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map(col => (
          <div key={col.id} className="min-w-[300px] w-[300px] bg-muted/30 rounded-xl border border-border flex flex-col">
            {/* Column Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-sm text-foreground">{col.title}</h4>
                <Badge variant="secondary" className="text-xs">{col.tasks.length}</Badge>
              </div>
              <button onClick={() => removeColumn(col.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Tasks */}
            <div className="flex-1 p-2 space-y-2 overflow-auto max-h-[500px]">
              {col.tasks.map(task => (
                <Card key={task.id} className={cn('shadow-sm', task.completed && 'opacity-60')}>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-start gap-2">
                      <button onClick={() => toggleTask(col.id, task.id)} className={cn(
                        'mt-0.5 w-4 h-4 rounded border shrink-0 flex items-center justify-center',
                        task.completed ? 'bg-primary border-primary' : 'border-input'
                      )}>
                        {task.completed && <Check className="w-3 h-3 text-primary-foreground" />}
                      </button>
                      <p className={cn('text-sm font-medium flex-1', task.completed && 'line-through text-muted-foreground')}>{task.title}</p>
                      <button onClick={() => removeTask(col.id, task.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><User className="w-3 h-3" />{getUserName(task.assigneeId)}</span>
                      {task.dueDate && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{task.dueDate}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}

              {addingTaskColId === col.id ? (
                <Card>
                  <CardContent className="p-3 space-y-2">
                    <Input placeholder="Название задачи" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} />
                    <Select value={newTaskAssignee} onValueChange={setNewTaskAssignee}>
                      <SelectTrigger><SelectValue placeholder="Ответственный" /></SelectTrigger>
                      <SelectContent>
                        {staffUsers.map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input type="date" value={newTaskDue} onChange={e => setNewTaskDue(e.target.value)} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => addTask(col.id)}>Добавить</Button>
                      <Button size="sm" variant="ghost" onClick={() => setAddingTaskColId(null)}>Отмена</Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={() => setAddingTaskColId(col.id)}>
                  <Plus className="w-4 h-4 mr-1" /> Добавить задачу
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Main Page ───
const Discussion: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Обсуждение</h1>
        <p className="text-sm text-muted-foreground mt-1">Доска стикеров, чат команды и планировщик задач</p>
      </div>

      <Tabs defaultValue="board">
        <TabsList>
          <TabsTrigger value="board" className="gap-1.5"><StickyNote className="w-4 h-4" /> Доска</TabsTrigger>
          <TabsTrigger value="chat" className="gap-1.5"><MessageSquare className="w-4 h-4" /> Обсуждение</TabsTrigger>
          <TabsTrigger value="planner" className="gap-1.5"><LayoutDashboard className="w-4 h-4" /> Планировщик</TabsTrigger>
        </TabsList>

        <TabsContent value="board"><StickerBoard /></TabsContent>
        <TabsContent value="chat"><ChatBoard /></TabsContent>
        <TabsContent value="planner"><PlannerBoard /></TabsContent>
      </Tabs>
    </div>
  );
};

export default Discussion;
