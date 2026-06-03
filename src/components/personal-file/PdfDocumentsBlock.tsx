import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Upload, FileText, Download, Trash2, FolderPlus, Folder, FolderOpen, ChevronLeft,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Doc {
  id: string;
  title: string;
  file_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_at: string;
  folder: string | null;
  issue_date: string | null;
  expiry_date: string | null;
}

const DEFAULT_FOLDERS = ['Документы', 'Приказы', 'Сертификаты'];

interface Props {
  source: 'airbus' | 'boeing';
  pilotId: string;
  pilotName: string;
}

const ROOT = '__root__';

const fmtSize = (b?: number | null) => {
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
};

export const PdfDocumentsBlock: React.FC<Props> = ({ source, pilotId, pilotName }) => {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [extraFolders, setExtraFolders] = useState<string[]>([]);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [uploadFolder, setUploadFolder] = useState<string>(ROOT);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase
      .from('personal_file_documents')
      .select('id, title, file_path, mime_type, size_bytes, uploaded_at, folder, issue_date, expiry_date')
      .eq('source', source).eq('pilot_id', pilotId)
      .order('uploaded_at', { ascending: false });
    setDocs((data as unknown as Doc[]) || []);
  };

  useEffect(() => { load(); }, [source, pilotId]);

  const folders = useMemo(() => {
    const set = new Set<string>(DEFAULT_FOLDERS);
    docs.forEach(d => { if (d.folder) set.add(d.folder); });
    extraFolders.forEach(f => set.add(f));
    return Array.from(set).sort((a, b) => {
      const ai = DEFAULT_FOLDERS.indexOf(a);
      const bi = DEFAULT_FOLDERS.indexOf(b);
      if (ai !== -1 || bi !== -1) {
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      }
      return a.localeCompare(b, 'ru');
    });
  }, [docs, extraFolders]);

  const folderCounts = useMemo(() => {
    const map: Record<string, number> = {};
    docs.forEach(d => {
      const k = d.folder || ROOT;
      map[k] = (map[k] || 0) + 1;
    });
    return map;
  }, [docs]);

  const visibleDocs = useMemo(() => {
    if (currentFolder === null) {
      return docs.filter(d => !d.folder);
    }
    return docs.filter(d => d.folder === currentFolder);
  }, [docs, currentFolder]);

  const openUploadDialog = () => {
    setPendingFile(null);
    setDocTitle('');
    setIssueDate('');
    setExpiryDate('');
    setUploadFolder(currentFolder ?? DEFAULT_FOLDERS[0]);
    if (inputRef.current) inputRef.current.value = '';
    setUploadOpen(true);
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    try {
      const file = pendingFile;
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const folderPart = uploadFolder !== ROOT ? `${uploadFolder.replace(/[^a-zA-Z0-9._-]/g, '_')}/` : '';
      const path = `${source}/${pilotId}/${folderPart}${Date.now()}_${safe}`;
      const { error: upErr } = await supabase.storage.from('personal-files').upload(path, file);
      if (upErr) throw upErr;
      await supabase.from('personal_file_documents').insert({
        source, pilot_id: pilotId, pilot_name: pilotName,
        title: docTitle.trim() || file.name,
        file_path: path, mime_type: file.type, size_bytes: file.size,
        folder: uploadFolder !== ROOT ? uploadFolder : null,
        issue_date: issueDate || null,
        expiry_date: expiryDate || null,
      } as any);
      toast({ title: 'Загружено', description: file.name });
      setUploadOpen(false);
      await load();
    } catch (e: any) {
      toast({ title: 'Ошибка загрузки', description: e.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    if (!folders.includes(name)) {
      setExtraFolders(prev => [...prev, name]);
    }
    setNewFolderName('');
    setFolderDialogOpen(false);
    setCurrentFolder(name);
  };

  const handleOpen = (d: Doc) => {
    const { data } = supabase.storage.from('personal-files').getPublicUrl(d.file_path);
    window.open(data.publicUrl, '_blank');
  };

  const handleDelete = async (d: Doc) => {
    await supabase.storage.from('personal-files').remove([d.file_path]);
    await supabase.from('personal_file_documents').delete().eq('id', d.id);
    await load();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          {currentFolder !== null && (
            <Button variant="ghost" size="sm" onClick={() => setCurrentFolder(null)}>
              <ChevronLeft className="w-4 h-4 mr-1" /> К папкам
            </Button>
          )}
          <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-0">
            <FolderOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">{currentFolder ?? 'Все документы (без папки)'}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => setFolderDialogOpen(true)}>
            <FolderPlus className="w-4 h-4 mr-1.5" /> Новая папка
          </Button>
          <Button size="sm" onClick={openUploadDialog}>
            <Upload className="w-4 h-4 mr-1.5" /> Загрузить файл
          </Button>
        </div>
      </div>

      {currentFolder === null && folders.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
          {folders.map(f => (
            <button
              key={f}
              onClick={() => setCurrentFolder(f)}
              className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Folder className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{f}</p>
                <p className="text-xs text-muted-foreground">{folderCounts[f] || 0} файл(ов)</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {visibleDocs.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {currentFolder !== null ? 'В этой папке пока нет файлов' : 'Нет файлов вне папок'}
        </p>
      ) : (
        <div className="space-y-2">
          {visibleDocs.map(d => (
            <div key={d.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
              <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center text-red-600 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-foreground truncate">{d.title}</p>
                <p className="text-xs text-muted-foreground">
                  {d.issue_date ? `Выдан ${new Date(d.issue_date).toLocaleDateString('ru-RU')}` : ''}
                  {d.expiry_date ? `${d.issue_date ? ' · ' : ''}Действует до ${new Date(d.expiry_date).toLocaleDateString('ru-RU')}` : ''}
                  {(d.issue_date || d.expiry_date) ? ' · ' : ''}
                  Загружен {new Date(d.uploaded_at).toLocaleDateString('ru-RU')} · {fmtSize(d.size_bytes)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleOpen(d)}>
                <Download className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(d)}>
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* New folder dialog */}
      <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новая папка</DialogTitle>
            <DialogDescription>Укажите название папки для группировки документов.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Название папки</Label>
            <Input
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              placeholder="Например: Медицина"
              maxLength={80}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFolderDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>Создать</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Загрузить документ</DialogTitle>
            <DialogDescription>Выберите папку и файл. Название и дату можно указать при желании.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Папка</Label>
              <Select value={uploadFolder} onValueChange={setUploadFolder}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ROOT}>Без папки</SelectItem>
                  {folders.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Название (необязательно)</Label>
              <Input value={docTitle} onChange={e => setDocTitle(e.target.value)} placeholder="По умолчанию — имя файла" maxLength={200} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Дата выдачи</Label>
                <Input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Действителен до</Label>
                <Input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Файл</Label>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
                  <Upload className="w-4 h-4 mr-1.5" /> Выбрать файл
                </Button>
                <span className="text-xs text-muted-foreground truncate">
                  {pendingFile ? pendingFile.name : 'Файл не выбран'}
                </span>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,image/*"
                className="hidden"
                onChange={e => setPendingFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)} disabled={uploading}>Отмена</Button>
            <Button onClick={handleConfirmUpload} disabled={uploading || !pendingFile}>
              {uploading ? 'Загрузка...' : 'Загрузить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
