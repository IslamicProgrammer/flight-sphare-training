import React, { useState } from 'react';
import { references } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Upload, FileText, X, Pencil, Trash2, Check, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';

const refTabs = [
  { key: 'aircraftTypes', label: 'Типы ВС' },
  { key: 'locations', label: 'Базы / Локации' },
  { key: 'simulators', label: 'Тренажеры' },
  { key: 'classrooms', label: 'Аудитории' },
  { key: 'departments', label: 'Подразделения' },
  { key: 'materials', label: 'Материалы' },
];

interface ReferenceItem {
  id: string;
  code: string;
  name: string;
  description: string;
  active: boolean;
}

interface UploadedFile {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
}

const References: React.FC = () => {
  const [activeTab, setActiveTab] = useState('aircraftTypes');
  const [refData, setRefData] = useState<Record<string, ReferenceItem[]>>(() => {
    const copy: Record<string, ReferenceItem[]> = {};
    for (const key of Object.keys(references)) {
      copy[key] = references[key].map(r => ({ ...r }));
    }
    return copy;
  });

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([
    { id: '1', name: 'A320_Systems_Manual.pdf', size: '12.4 MB', type: 'application/pdf', uploadedAt: '2025-04-01' },
    { id: '2', name: 'Emergency_Procedures_v3.pdf', size: '8.2 MB', type: 'application/pdf', uploadedAt: '2025-03-28' },
    { id: '3', name: 'CRM_Training_Guide.docx', size: '3.1 MB', type: 'application/docx', uploadedAt: '2025-03-15' },
  ]);
  const [showUpload, setShowUpload] = useState(false);

  // Add/Edit modal
  const [showRefModal, setShowRefModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ReferenceItem | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formActive, setFormActive] = useState(true);

  const items = refData[activeTab] || [];

  const openAddModal = () => {
    setEditingItem(null);
    setFormCode('');
    setFormName('');
    setFormDesc('');
    setFormActive(true);
    setShowRefModal(true);
  };

  const openEditModal = (item: ReferenceItem) => {
    setEditingItem(item);
    setFormCode(item.code);
    setFormName(item.name);
    setFormDesc(item.description);
    setFormActive(item.active);
    setShowRefModal(true);
  };

  const handleSaveRef = () => {
    if (!formCode || !formName) {
      toast.error('Заполните код и название');
      return;
    }
    if (editingItem) {
      setRefData(prev => ({
        ...prev,
        [activeTab]: prev[activeTab].map(r =>
          r.id === editingItem.id
            ? { ...r, code: formCode, name: formName, description: formDesc, active: formActive }
            : r
        ),
      }));
      toast.success(`"${formName}" обновлено`);
    } else {
      const newItem: ReferenceItem = {
        id: `ref-${Date.now()}`,
        code: formCode,
        name: formName,
        description: formDesc,
        active: formActive,
      };
      setRefData(prev => ({
        ...prev,
        [activeTab]: [...prev[activeTab], newItem],
      }));
      toast.success(`"${formName}" добавлено`);
    }
    setShowRefModal(false);
  };

  const handleDeleteRef = (item: ReferenceItem) => {
    setRefData(prev => ({
      ...prev,
      [activeTab]: prev[activeTab].filter(r => r.id !== item.id),
    }));
    toast.success(`"${item.name}" удалено`);
  };

  const handleToggleActive = (item: ReferenceItem) => {
    setRefData(prev => ({
      ...prev,
      [activeTab]: prev[activeTab].map(r =>
        r.id === item.id ? { ...r, active: !r.active } : r
      ),
    }));
    toast.success(`"${item.name}" ${item.active ? 'деактивировано' : 'активировано'}`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles: UploadedFile[] = Array.from(files).map(f => ({
      id: `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: f.name,
      size: f.size < 1024 * 1024 ? `${(f.size / 1024).toFixed(1)} KB` : `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
      type: f.type,
      uploadedAt: new Date().toISOString().split('T')[0],
    }));
    setUploadedFiles(prev => [...newFiles, ...prev]);
    toast.success(`${newFiles.length} файл(ов) загружено`);
    setShowUpload(false);
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
    toast.success('Файл удалён');
  };

  const currentTabLabel = refTabs.find(t => t.key === activeTab)?.label || '';

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Справочники</h1>
          <p className="text-muted-foreground mt-1">Справочные данные системы</p>
        </div>
        {activeTab === 'materials' ? (
          <Button size="sm" className="rounded-lg" onClick={() => setShowUpload(true)}>
            <Plus className="w-4 h-4 mr-1" /> Добавить материалы
          </Button>
        ) : (
          <Button size="sm" className="rounded-lg" onClick={openAddModal}>
            <Plus className="w-4 h-4 mr-1" /> Добавить
          </Button>
        )}
      </div>

      <div className="flex gap-1 mb-5 border-b border-border overflow-x-auto">
        {refTabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={cn("px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap",
              activeTab === tab.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Add/Edit reference modal */}
      {showRefModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="bg-card rounded-xl card-shadow p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">
                {editingItem ? `Редактировать — ${currentTabLabel}` : `Добавить — ${currentTabLabel}`}
              </h3>
              <button onClick={() => setShowRefModal(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Код</label>
                <Input value={formCode} onChange={e => setFormCode(e.target.value)} placeholder="Напр. A320" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Название</label>
                <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Название..." className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Описание</label>
                <Input value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Описание..." className="mt-1" />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Активен</label>
                <Switch checked={formActive} onCheckedChange={setFormActive} />
              </div>
              <div className="flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setShowRefModal(false)}>Отмена</Button>
                <Button onClick={handleSaveRef}>{editingItem ? 'Сохранить' : 'Добавить'}</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="bg-card rounded-xl card-shadow p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Загрузить материалы</h3>
              <button onClick={() => setShowUpload(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
            </div>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-foreground mb-1">Перетащите файлы или нажмите для выбора</p>
              <p className="text-xs text-muted-foreground mb-4">PDF, DOCX, XLSX, PPTX, JPG, PNG</p>
              <label>
                <input type="file" multiple accept=".pdf,.docx,.xlsx,.pptx,.jpg,.png,.doc,.xls,.ppt" className="hidden" onChange={handleFileUpload} />
                <Button type="button" variant="outline" size="sm" className="cursor-pointer" asChild>
                  <span>Выбрать файлы</span>
                </Button>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Materials tab */}
      {activeTab === 'materials' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Файл</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Размер</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата загрузки</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Действия</th>
                </tr>
              </thead>
              <tbody>
                {uploadedFiles.map(f => (
                  <tr key={f.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-foreground font-medium">{f.name}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{f.size}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{f.type || 'file'}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{f.uploadedAt}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => removeFile(f.id)} className="text-xs text-destructive hover:text-destructive/80">Удалить</button>
                    </td>
                  </tr>
                ))}
                {uploadedFiles.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Нет загруженных материалов</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Standard reference tabs */}
      {activeTab !== 'materials' && (
        <div className="bg-card rounded-xl card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Код</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Название</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Описание</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Действия</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{item.code}</td>
                    <td className="px-4 py-3 text-foreground font-medium">{item.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.description}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleToggleActive(item)}>
                        <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full cursor-pointer transition-colors",
                          item.active ? 'bg-success/10 text-success hover:bg-success/20' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        )}>{item.active ? 'Активен' : 'Неактивен'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditModal(item)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteRef(item)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Нет записей</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default References;
