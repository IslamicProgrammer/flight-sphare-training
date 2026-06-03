import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Pen } from 'lucide-react';
import SignaturePad from './SignaturePad';

interface InlineSignatureProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  width?: number;
  height?: number;
  title?: string;
}

const InlineSignature: React.FC<InlineSignatureProps> = ({
  value,
  onChange,
  width = 160,
  height = 36,
  title = 'Подпись',
}) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string>(value || '');

  const openDialog = () => {
    setDraft(value || '');
    setOpen(true);
  };

  const save = () => {
    onChange(draft);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="border border-foreground/30 rounded bg-white flex items-center justify-center hover:bg-muted/40 transition-colors overflow-hidden"
        style={{ width, height }}
        title="Нажмите чтобы подписать"
      >
        {value ? (
          <img src={value} alt="подпись" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Pen className="w-3 h-3" /> Подписать
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <SignaturePad label="" value={draft} onChange={setDraft} width={460} height={200} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={save}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InlineSignature;
