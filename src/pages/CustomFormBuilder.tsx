import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ArrowLeft, Plus, Check, Trash2, Save, FileText, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { NON_TECHNICAL, TECHNICAL } from './PilotCompetenceForm';
import { cn } from '@/lib/utils';

type SavedForm = {
  id: string;
  name: string;
  description: string | null;
  section_ids: string[];
  created_at: string;
};

type CustomSection = {
  id: string;
  title: string;
  category: 'tech' | 'non-tech';
  items: { code: string; text: string }[];
  created_at?: string;
};

type SectionLike = {
  id: string;
  title: string;
  items: { code: string; text: string }[];
};

const CustomFormBuilder: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedForms, setSavedForms] = useState<SavedForm[]>([]);
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);

  // New section dialog
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [newSecTitle, setNewSecTitle] = useState('');
  const [newSecCategory, setNewSecCategory] = useState<'tech' | 'non-tech'>('tech');
  const [newSecItems, setNewSecItems] = useState<{ code: string; text: string }[]>([
    { code: '', text: '' },
  ]);
  const [savingSection, setSavingSection] = useState(false);

  const loadAll = async () => {
    const [forms, sections] = await Promise.all([
      supabase.from('custom_forms').select('*').order('created_at', { ascending: false }),
      supabase.from('custom_sections' as any).select('*').order('created_at', { ascending: false }),
    ]);
    if (forms.error) toast.error('Не удалось загрузить сохранённые бланки');
    else setSavedForms((forms.data ?? []) as SavedForm[]);
    if (!sections.error) setCustomSections((sections.data ?? []) as unknown as CustomSection[]);
  };

  useEffect(() => { loadAll(); }, []);

  const toggleSection = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const customTechSections: SectionLike[] = useMemo(
    () => customSections.filter(s => s.category === 'tech'),
    [customSections],
  );
  const customNonTechSections: SectionLike[] = useMemo(
    () => customSections.filter(s => s.category === 'non-tech'),
    [customSections],
  );

  const nonTechSelected = useMemo(() => {
    const baseIds = new Set(NON_TECHNICAL.map(s => s.id));
    const customIds = new Set(customNonTechSections.map(s => s.id));
    return selected.filter(id => baseIds.has(id) || customIds.has(id)).length;
  }, [selected, customNonTechSections]);

  const techSelected = useMemo(() => {
    const baseIds = new Set(TECHNICAL.map(s => s.id));
    const customIds = new Set(customTechSections.map(s => s.id));
    return selected.filter(id => baseIds.has(id) || customIds.has(id)).length;
  }, [selected, customTechSections]);

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Укажите название бланка'); return; }
    if (selected.length === 0) { toast.error('Добавьте хотя бы одну секцию компетенций'); return; }
    setSaving(true);
    const { error } = await supabase.from('custom_forms').insert({
      name: name.trim(),
      description: description.trim() || null,
      section_ids: selected,
    });
    setSaving(false);
    if (error) { toast.error(`Ошибка сохранения: ${error.message}`); return; }
    toast.success('Бланк сохранён и появится в списке во II Цифровом модуле');
    setName(''); setDescription(''); setSelected([]);
    loadAll();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('custom_forms').delete().eq('id', id);
    if (error) { toast.error('Ошибка удаления'); return; }
    toast.success('Бланк удалён');
    loadAll();
  };

  const handleDeleteSection = async (id: string) => {
    const { error } = await supabase.from('custom_sections' as any).delete().eq('id', id);
    if (error) { toast.error('Ошибка удаления секции'); return; }
    toast.success('Секция удалена');
    setSelected(prev => prev.filter(x => x !== id));
    loadAll();
  };

  const resetSectionDialog = () => {
    setNewSecTitle('');
    setNewSecCategory('tech');
    setNewSecItems([{ code: '', text: '' }]);
  };

  const handleSaveSection = async () => {
    if (!newSecTitle.trim()) { toast.error('Укажите название секции'); return; }
    const cleanItems = newSecItems
      .map(i => ({ code: i.code.trim(), text: i.text.trim() }))
      .filter(i => i.code && i.text);
    if (cleanItems.length === 0) { toast.error('Добавьте хотя бы один подпункт'); return; }
    setSavingSection(true);
    const { error } = await supabase.from('custom_sections' as any).insert({
      title: newSecTitle.trim(),
      category: newSecCategory,
      items: cleanItems,
    });
    setSavingSection(false);
    if (error) { toast.error(`Ошибка: ${error.message}`); return; }
    toast.success('Секция сохранена и доступна в конструкторе');
    setSectionDialogOpen(false);
    resetSectionDialog();
    loadAll();
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        <h1 className="text-2xl font-bold text-foreground">Конструктор бланков</h1>
        <div />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* LEFT */}
        <Card className="p-5 space-y-4 lg:col-span-1">
          <div>
            <Label htmlFor="form-name" className="text-xs">Название бланка *</Label>
            <Input id="form-name" value={name} onChange={e => setName(e.target.value)}
              placeholder="Напр. CRM Recurrent Check" className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="form-desc" className="text-xs">Описание</Label>
            <Textarea id="form-desc" value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Краткое описание назначения бланка" rows={4} className="mt-1.5" />
          </div>

          <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1">
            <div className="font-semibold text-foreground">Сводка</div>
            <div className="text-muted-foreground">Нетехнических секций: <strong className="text-foreground">{nonTechSelected}</strong></div>
            <div className="text-muted-foreground">Технических секций: <strong className="text-foreground">{techSelected}</strong></div>
            <div className="text-muted-foreground">Всего: <strong className="text-foreground">{selected.length}</strong></div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Логика оценивания:</strong> идентична Pilot Training (non-tech). Оценка 1 в любой секции = FAIL; одна секция с оценкой 2 = PASS с корригирующим действием; ≥2 низких оценки = FAIL.
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full gap-1.5">
            <Save className="w-4 h-4" /> {saving ? 'Сохранение…' : 'Сохранить бланк'}
          </Button>
        </Card>

        {/* RIGHT: section picker */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">Конструктор: добавьте секции компетенций</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Нажимайте «+» рядом с секцией, чтобы включить её в бланк.</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" variant="outline" className="gap-1.5"
                onClick={() => navigate('/competencies/custom/free')}>
                <FileText className="w-4 h-4" /> Свободный бланк (A4)
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5"
                onClick={() => { resetSectionDialog(); setSectionDialogOpen(true); }}>
                <Sparkles className="w-4 h-4" /> Новая секция
              </Button>
            </div>
          </div>

          <SectionGroup
            title="Базовые нетехнические компетенции"
            sections={NON_TECHNICAL}
            selected={selected}
            onToggle={toggleSection}
            color="emerald"
          />

          {customNonTechSections.length > 0 && (
            <>
              <div className="my-4 h-px bg-border" />
              <SectionGroup
                title="Пользовательские нетехнические секции"
                sections={customNonTechSections}
                selected={selected}
                onToggle={toggleSection}
                color="emerald"
                onDelete={handleDeleteSection}
              />
            </>
          )}

          <div className="my-4 h-px bg-border" />
          <SectionGroup
            title="Базовые технические компетенции"
            sections={TECHNICAL}
            selected={selected}
            onToggle={toggleSection}
            color="sky"
          />

          {customTechSections.length > 0 && (
            <>
              <div className="my-4 h-px bg-border" />
              <SectionGroup
                title="Пользовательские технические секции"
                sections={customTechSections}
                selected={selected}
                onToggle={toggleSection}
                color="sky"
                onDelete={handleDeleteSection}
              />
            </>
          )}
        </Card>
      </div>

      {/* Saved forms list */}
      <Card className="mt-6 p-5">
        <h2 className="text-sm font-bold text-foreground mb-3">Сохранённые бланки</h2>
        {savedForms.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">Пока нет сохранённых бланков</p>
        ) : (
          <div className="space-y-2">
            {savedForms.map(f => (
              <div key={f.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-violet-700" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-foreground truncate">{f.name}</div>
                    {f.description && <div className="text-xs text-muted-foreground truncate">{f.description}</div>}
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Секций: {f.section_ids.length} · {new Date(f.created_at).toLocaleDateString('ru-RU')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline"
                    onClick={() => navigate(`/competencies/custom/${f.id}/fill`)}>
                    Открыть
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(f.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* New Section Dialog */}
      <Dialog open={sectionDialogOpen} onOpenChange={setSectionDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Создание новой секции компетенций</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-xs">Название секции *</Label>
              <Input value={newSecTitle} onChange={e => setNewSecTitle(e.target.value)}
                placeholder="Напр. Cybersecurity Awareness" className="mt-1.5" />
            </div>
            <div>
              <Label className="text-xs">Категория</Label>
              <div className="flex gap-2 mt-1.5">
                {(['tech', 'non-tech'] as const).map(c => (
                  <button key={c} type="button" onClick={() => setNewSecCategory(c)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-xs border transition-colors',
                      newSecCategory === c
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:border-primary/50',
                    )}>
                    {c === 'tech' ? 'Техническая' : 'Нетехническая'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs">Подпункты (поведенческие индикаторы) *</Label>
                <Button size="sm" variant="ghost" className="h-7 gap-1 text-xs"
                  onClick={() => setNewSecItems(p => [...p, { code: '', text: '' }])}>
                  <Plus className="w-3.5 h-3.5" /> Добавить
                </Button>
              </div>
              <div className="space-y-2">
                {newSecItems.map((it, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <Input value={it.code}
                      onChange={e => setNewSecItems(p => p.map((x, i) => i === idx ? { ...x, code: e.target.value } : x))}
                      placeholder="Код" className="w-24 shrink-0" />
                    <Textarea value={it.text} rows={2}
                      onChange={e => setNewSecItems(p => p.map((x, i) => i === idx ? { ...x, text: e.target.value } : x))}
                      placeholder="Описание поведенческого индикатора" className="flex-1" />
                    <Button size="icon" variant="ghost" className="shrink-0"
                      onClick={() => setNewSecItems(p => p.filter((_, i) => i !== idx))}
                      disabled={newSecItems.length === 1}>
                      <X className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSectionDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleSaveSection} disabled={savingSection} className="gap-1.5">
              <Save className="w-4 h-4" /> {savingSection ? 'Сохранение…' : 'Сохранить секцию'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SectionGroup: React.FC<{
  title: string;
  sections: SectionLike[];
  selected: string[];
  onToggle: (id: string) => void;
  color: 'emerald' | 'sky';
  onDelete?: (id: string) => void;
}> = ({ title, sections, selected, onToggle, color, onDelete }) => {
  const colorMap = {
    emerald: 'border-emerald-200 bg-emerald-50/50',
    sky: 'border-sky-200 bg-sky-50/50',
  };
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">{title}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {sections.map(sec => {
          const isSel = selected.includes(sec.id);
          return (
            <div key={sec.id} className="relative">
              <button
                type="button"
                onClick={() => onToggle(sec.id)}
                className={cn(
                  'group w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all',
                  isSel
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : `${colorMap[color]} hover:border-primary/40`,
                )}
              >
                <div className={cn(
                  'w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors',
                  isSel ? 'bg-primary text-primary-foreground' : 'bg-background border border-border text-muted-foreground group-hover:text-foreground',
                )}>
                  {isSel ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1 pr-6">
                  <div className="text-xs font-semibold text-foreground leading-snug">{sec.title}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{sec.items.length} индикаторов</div>
                </div>
                {isSel && <Badge className="bg-primary/10 text-primary border-primary/30 text-[10px]">В бланке</Badge>}
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onDelete(sec.id); }}
                  className="absolute top-2 right-2 w-6 h-6 rounded-md flex items-center justify-center hover:bg-red-50 transition-colors"
                  title="Удалить секцию"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CustomFormBuilder;
