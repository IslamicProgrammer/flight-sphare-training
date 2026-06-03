import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Upload, FileText, X, Download, Eye, AlertTriangle, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const DOCUMENT_TYPES = [
  { id: 'medical', name: 'Медицинский сертификат (Class 1)', category: 'Медицинские' },
  { id: 'license', name: 'Лицензия пилота (ATPL/CPL)', category: 'Лицензии' },
  { id: 'type_rating', name: 'Допуск к типу ВС (Type Rating)', category: 'Лицензии' },
  { id: 'english', name: 'Сертификат английского языка (ICAO)', category: 'Сертификаты' },
  { id: 'crm', name: 'Сертификат CRM', category: 'Сертификаты' },
  { id: 'dgr', name: 'Сертификат DGR (Опасные грузы)', category: 'Сертификаты' },
  { id: 'avsec', name: 'Сертификат AVSEC', category: 'Сертификаты' },
  { id: 'passport', name: 'Паспорт', category: 'Личные документы' },
  { id: 'visa', name: 'Виза / разрешение на работу', category: 'Личные документы' },
  { id: 'insurance', name: 'Страховой полис', category: 'Личные документы' },
  { id: 'opc', name: 'OPC (Operator Proficiency Check)', category: 'Проверки' },
  { id: 'lpc', name: 'LPC (Licence Proficiency Check)', category: 'Проверки' },
  { id: 'line_check', name: 'Line Check', category: 'Проверки' },
];

interface CadetDocument {
  id: string;
  typeId: string;
  typeName: string;
  documentNumber: string;
  issueDate: string;
  expiryDate: string;
  issuedBy: string;
  status: 'valid' | 'expiring' | 'expired' | 'missing';
  fileName: string | null;
  notes: string;
}

const initialDocuments: CadetDocument[] = [
  { id: 'cd-1', typeId: 'medical', typeName: 'Медицинский сертификат (Class 1)', documentNumber: 'MED-2025-001', issueDate: '2025-01-20', expiryDate: '2026-01-20', issuedBy: 'ВЛЭК ГА', status: 'valid', fileName: 'medical_cert.pdf', notes: '' },
  { id: 'cd-2', typeId: 'license', typeName: 'Лицензия пилота (ATPL/CPL)', documentNumber: 'CPL-RU-2024-1234', issueDate: '2024-06-15', expiryDate: '2029-06-15', issuedBy: 'Росавиация', status: 'valid', fileName: 'pilot_license.pdf', notes: '' },
  { id: 'cd-3', typeId: 'english', typeName: 'Сертификат английского языка (ICAO)', documentNumber: 'ELP-2024-567', issueDate: '2024-03-10', expiryDate: '2027-03-10', issuedBy: 'ICAO Test Center', status: 'valid', fileName: null, notes: 'Level 4' },
  { id: 'cd-4', typeId: 'dgr', typeName: 'Сертификат DGR (Опасные грузы)', documentNumber: 'DGR-2024-89', issueDate: '2024-05-20', expiryDate: '2025-05-20', issuedBy: 'УТЦ', status: 'expiring', fileName: 'dgr_cert.pdf', notes: '' },
  { id: 'cd-5', typeId: 'crm', typeName: 'Сертификат CRM', documentNumber: '', issueDate: '', expiryDate: '', issuedBy: '', status: 'missing', fileName: null, notes: 'Ожидает прохождения курса' },
];

interface Props {
  pilotId: string;
  pilotName: string;
  isCadet: boolean;
}

const ProfileDocumentsTab: React.FC<Props> = ({ pilotId, pilotName, isCadet }) => {
  const [documents, setDocuments] = useState<CadetDocument[]>(initialDocuments);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addStep, setAddStep] = useState<'select' | 'fill'>('select');
  const [selectedType, setSelectedType] = useState<typeof DOCUMENT_TYPES[0] | null>(null);
  const [newDoc, setNewDoc] = useState({ documentNumber: '', issueDate: '', expiryDate: '', issuedBy: '', notes: '' });
  const [newFile, setNewFile] = useState<File | null>(null);
  const [viewDoc, setViewDoc] = useState<CadetDocument | null>(null);

  const statusColors: Record<string, string> = {
    valid: 'bg-success/10 text-success',
    expiring: 'bg-warning/10 text-warning',
    expired: 'bg-destructive/10 text-destructive',
    missing: 'bg-muted text-muted-foreground',
  };
  const statusLabels: Record<string, string> = {
    valid: 'Действителен',
    expiring: 'Истекает',
    expired: 'Просрочен',
    missing: 'Отсутствует',
  };

  const handleAddDocument = () => {
    if (!selectedType) return;
    const doc: CadetDocument = {
      id: `cd-${Date.now()}`,
      typeId: selectedType.id,
      typeName: selectedType.name,
      documentNumber: newDoc.documentNumber,
      issueDate: newDoc.issueDate,
      expiryDate: newDoc.expiryDate,
      issuedBy: newDoc.issuedBy,
      status: newDoc.expiryDate ? (new Date(newDoc.expiryDate) < new Date() ? 'expired' : 'valid') : 'valid',
      fileName: newFile?.name || null,
      notes: newDoc.notes,
    };
    setDocuments(prev => [...prev, doc]);
    toast.success('Документ добавлен');
    resetAddForm();
  };

  const resetAddForm = () => {
    setShowAddModal(false);
    setAddStep('select');
    setSelectedType(null);
    setNewDoc({ documentNumber: '', issueDate: '', expiryDate: '', issuedBy: '', notes: '' });
    setNewFile(null);
  };

  const categories = [...new Set(DOCUMENT_TYPES.map(t => t.category))];

  const openAddForType = (dtype: typeof DOCUMENT_TYPES[0]) => {
    setSelectedType(dtype);
    setAddStep('fill');
    setShowAddModal(true);
  };

  // Build full list: existing docs + missing types
  const allRows = DOCUMENT_TYPES.map(dtype => {
    const existing = documents.find(d => d.typeId === dtype.id);
    return { dtype, doc: existing || null };
  });

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(['valid', 'expiring', 'expired', 'missing'] as const).map(status => {
          const count = documents.filter(d => d.status === status).length;
          return (
            <div key={status} className="bg-card rounded-xl card-shadow p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{count}</p>
              <p className={cn("text-xs font-medium px-2 py-0.5 rounded-full inline-block mt-1", statusColors[status])}>{statusLabels[status]}</p>
            </div>
          );
        })}
      </div>

      {/* Add button */}
      <div className="flex justify-end">
        <Button size="sm" className="rounded-lg" onClick={() => setShowAddModal(true)}>
          <Plus className="w-4 h-4 mr-1" /> Добавить документ
        </Button>
      </div>

      {/* Documents table — all types */}
      <div className="bg-card rounded-xl card-shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Тип документа</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Номер</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Дата выдачи</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Срок действия</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Кем выдан</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Статус</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Файл</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {allRows.map(({ dtype, doc }) => (
                <tr key={dtype.id} className={cn("border-b border-border last:border-0 hover:bg-muted/20", !doc && "bg-muted/10")}>
                  <td className="px-4 py-2.5 text-sm font-medium max-w-[200px]">
                    <span className={doc ? "text-foreground" : "text-muted-foreground"}>{dtype.name}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground font-mono">{doc?.documentNumber || '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{doc?.issueDate || '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{doc?.expiryDate || '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{doc?.issuedBy || '—'}</td>
                  <td className="px-4 py-2.5">
                    {doc ? (
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", statusColors[doc.status])}>
                        {statusLabels[doc.status]}
                      </span>
                    ) : (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Не добавлен</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {doc?.fileName ? (
                      <span className="flex items-center gap-1 text-primary">
                        <FileText className="w-3 h-3" /> {doc.fileName}
                      </span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    {doc ? (
                      <button onClick={() => setViewDoc(doc)} className="text-muted-foreground hover:text-primary">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg px-2" onClick={() => openAddForType(dtype)}>
                        <Plus className="w-3 h-3 mr-1" /> Добавить
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Document Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center" onClick={resetAddForm}>
          <div className="bg-card rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-foreground">
                {addStep === 'select' ? 'Выберите тип документа' : `Добавить: ${selectedType?.name}`}
              </h3>
              <button onClick={resetAddForm} className="p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-6">
              {addStep === 'select' && (
                <div className="space-y-4">
                  {categories.map(cat => (
                    <div key={cat}>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">{cat}</p>
                      <div className="space-y-1">
                        {DOCUMENT_TYPES.filter(t => t.category === cat).map(dtype => {
                          const exists = documents.some(d => d.typeId === dtype.id);
                          return (
                            <button
                              key={dtype.id}
                              onClick={() => { setSelectedType(dtype); setAddStep('fill'); }}
                              className={cn(
                                "w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between",
                                exists ? "bg-muted/50 text-muted-foreground" : "hover:bg-muted text-foreground"
                              )}
                            >
                              <span>{dtype.name}</span>
                              {exists && <span className="text-xs text-success flex items-center gap-1"><Check className="w-3 h-3" /> Добавлен</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {addStep === 'fill' && selectedType && (
                <div className="space-y-4">
                  <button onClick={() => setAddStep('select')} className="text-sm text-primary hover:underline">← Назад к выбору</button>

                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1">Номер документа</label>
                    <Input value={newDoc.documentNumber} onChange={e => setNewDoc({ ...newDoc, documentNumber: e.target.value })} placeholder="Например: MED-2025-123" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-foreground block mb-1">Дата выдачи</label>
                      <Input type="date" value={newDoc.issueDate} onChange={e => setNewDoc({ ...newDoc, issueDate: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-foreground block mb-1">Срок действия</label>
                      <Input type="date" value={newDoc.expiryDate} onChange={e => setNewDoc({ ...newDoc, expiryDate: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1">Кем выдан</label>
                    <Input value={newDoc.issuedBy} onChange={e => setNewDoc({ ...newDoc, issuedBy: e.target.value })} placeholder="Организация" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1">Примечания</label>
                    <Input value={newDoc.notes} onChange={e => setNewDoc({ ...newDoc, notes: e.target.value })} placeholder="Дополнительная информация" />
                  </div>

                  {/* File upload */}
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1">Прикрепить файл</label>
                    <div
                      className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = '.pdf,.jpg,.jpeg,.png,.doc,.docx';
                        input.onchange = (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (file) setNewFile(file);
                        };
                        input.click();
                      }}
                    >
                      {newFile ? (
                        <div className="flex items-center justify-center gap-2 text-sm text-foreground">
                          <FileText className="w-4 h-4 text-primary" />
                          {newFile.name}
                          <button onClick={(e) => { e.stopPropagation(); setNewFile(null); }} className="text-destructive"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <div className="text-muted-foreground text-sm">
                          <Upload className="w-5 h-5 mx-auto mb-1" />
                          Нажмите для загрузки (PDF, JPG, DOC)
                        </div>
                      )}
                    </div>
                  </div>

                  <Button className="w-full rounded-lg" onClick={handleAddDocument}>
                    Добавить документ
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Document Modal */}
      {viewDoc && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center" onClick={() => setViewDoc(null)}>
          <div className="bg-card rounded-xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="border-b border-border px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-foreground">{viewDoc.typeName}</h3>
              <button onClick={() => setViewDoc(null)} className="p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Номер</span><span className="text-foreground font-mono">{viewDoc.documentNumber || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Дата выдачи</span><span className="text-foreground">{viewDoc.issueDate || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Срок действия</span><span className="text-foreground">{viewDoc.expiryDate || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Кем выдан</span><span className="text-foreground">{viewDoc.issuedBy || '—'}</span></div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Статус</span>
                <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", statusColors[viewDoc.status])}>{statusLabels[viewDoc.status]}</span>
              </div>
              {viewDoc.notes && <div className="flex justify-between"><span className="text-muted-foreground">Примечания</span><span className="text-foreground">{viewDoc.notes}</span></div>}
              {viewDoc.fileName && (
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Файл</span>
                  <span className="text-primary flex items-center gap-1 text-xs"><FileText className="w-3 h-3" />{viewDoc.fileName}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDocumentsTab;
