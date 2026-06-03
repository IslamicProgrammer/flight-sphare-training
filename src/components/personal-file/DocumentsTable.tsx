import React from 'react';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface DocColDef { prefix: string; label: string; hasNumber: boolean; }

const AIRBUS: DocColDef[] = [
  { prefix: 'certificate', label: 'Свидетельство', hasNumber: true },
  { prefix: 'validation', label: 'Валидация', hasNumber: false },
  { prefix: 'sim_check_320', label: 'SIM Check 320 (6 мес)', hasNumber: true },
  { prefix: 'sim_check_330', label: 'SIM Check 330 (6 мес)', hasNumber: true },
  { prefix: 'sim_check_sfi', label: 'SIM Check SFI (2 года)', hasNumber: true },
  { prefix: 'line_check_320', label: 'Line Check 320 (1 год)', hasNumber: true },
  { prefix: 'line_check_330', label: 'Line Check 330 (1 год)', hasNumber: true },
  { prefix: 'vlek_uzb', label: 'ВЛЭК узб', hasNumber: true },
  { prefix: 'vlek_ros', label: 'ВЛЭК рос', hasNumber: true },
  { prefix: 'asp_land_320', label: 'АСП Суша 320', hasNumber: true },
  { prefix: 'asp_water', label: 'АСП Вода (2 года)', hasNumber: true },
  { prefix: 'pog', label: 'ПОГ (2 года)', hasNumber: true },
  { prefix: 'ab', label: 'АБ (2 года)', hasNumber: true },
  { prefix: 'kpk_ls_320', label: 'КПК ЛС 320', hasNumber: true },
  { prefix: 'kpk_ls_330', label: 'КПК ЛС 330', hasNumber: true },
  { prefix: 'crm', label: 'CRM (3 года)', hasNumber: true },
  { prefix: 'subp', label: 'СУБП (1 год)', hasNumber: true },
  { prefix: 'preflight', label: 'Pre-flight (1 год)', hasNumber: true },
  { prefix: 'visa', label: 'Виза', hasNumber: true },
];

const BOEING: DocColDef[] = [
  { prefix: 'certificate', label: 'Свидетельство', hasNumber: true },
  { prefix: 'validation', label: 'Валидация', hasNumber: false },
  { prefix: 'id_card', label: 'ID №', hasNumber: true },
  { prefix: 'sim_check', label: 'SIM Check (6 мес)', hasNumber: true },
  { prefix: 'sim_check_sfi', label: 'SIM Check SFI (2 года)', hasNumber: true },
  { prefix: 'line_check_767', label: 'Line Check Б-767', hasNumber: true },
  { prefix: 'line_check_757', label: 'Line Check Б-757', hasNumber: true },
  { prefix: 'asp_land', label: 'АСП Суша', hasNumber: true },
  { prefix: 'asp_water', label: 'АСП Вода (2 года)', hasNumber: true },
  { prefix: 'pog', label: 'ПОГ (2 года)', hasNumber: true },
  { prefix: 'ab', label: 'АБ (2 года)', hasNumber: true },
  { prefix: 'vlek_uzb', label: 'ВЛЭК узб', hasNumber: true },
  { prefix: 'vlek_ros', label: 'ВЛЭК рос', hasNumber: true },
  { prefix: 'kpk_ls', label: 'КПК ЛС', hasNumber: true },
  { prefix: 'crm', label: 'CRM (3 года)', hasNumber: true },
  { prefix: 'subp', label: 'СУБП (1 год)', hasNumber: true },
  { prefix: 'preflight', label: 'Pre-flight (1 год)', hasNumber: true },
  { prefix: 'visa', label: 'Виза', hasNumber: true },
];

const fmt = (s?: string | null) => {
  if (!s) return '—';
  try {
    const d = new Date(s);
    return d.toLocaleDateString('ru-RU');
  } catch { return s; }
};

const statusOf = (expiry?: string | null) => {
  if (!expiry) return { label: '—', cls: 'bg-muted text-muted-foreground' };
  const d = new Date(expiry);
  const today = new Date();
  const days = Math.floor((d.getTime() - today.getTime()) / 86400000);
  if (days < 0) return { label: 'Просрочен', cls: 'bg-red-50 text-red-700 border-red-200' };
  if (days <= 30) return { label: `${days} дн.`, cls: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { label: 'Актуален', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
};

export const DocumentsTable: React.FC<{ row: any; source: 'airbus' | 'boeing' }> = ({ row, source }) => {
  const cols = source === 'airbus' ? AIRBUS : BOEING;
  const rows = cols.map(c => {
    const issue = row[`${c.prefix}_issue_date`];
    const expiry = row[`${c.prefix}_expiry_date`];
    const num = c.hasNumber ? row[`${c.prefix}_number`] : null;
    if (!num && !issue && !expiry) return null;
    return { ...c, issue, expiry };
  }).filter(Boolean) as any[];

  if (!rows.length) {
    return <p className="text-sm text-muted-foreground">Нет данных по документам</p>;
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            <TableHead className="font-semibold">Документ</TableHead>
            <TableHead>Выдан</TableHead>
            <TableHead>Действителен до</TableHead>
            <TableHead className="text-right">Статус</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(r => {
            const st = statusOf(r.expiry);
            return (
              <TableRow key={r.prefix}>
                <TableCell className="font-medium text-foreground">{r.label}</TableCell>
                <TableCell className="text-sm">{fmt(r.issue)}</TableCell>
                <TableCell className="text-sm">{fmt(r.expiry)}</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className={cn('border', st.cls)}>{st.label}</Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};


export const buildPlan = (row: any, source: 'airbus' | 'boeing') => {
  const cols = source === 'airbus' ? AIRBUS : BOEING;
  const today = new Date();
  const plan: { label: string; date: string; days: number; severity: 'expired' | 'soon' | 'plan' }[] = [];
  for (const c of cols) {
    const expiry = row[`${c.prefix}_expiry_date`];
    if (!expiry) continue;
    const d = new Date(expiry);
    const days = Math.floor((d.getTime() - today.getTime()) / 86400000);
    if (days < 0) plan.push({ label: c.label, date: expiry, days, severity: 'expired' });
    else if (days <= 60) plan.push({ label: c.label, date: expiry, days, severity: 'soon' });
    else if (days <= 180) plan.push({ label: c.label, date: expiry, days, severity: 'plan' });
  }
  return plan.sort((a, b) => a.days - b.days).slice(0, 8);
};
