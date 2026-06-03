import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Транслитерация ru -> en (для матчинга русских ФИО с английскими в Excel-файлах KPI)
const RU_EN: Record<string, string> = {
  а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ё:'e', ж:'zh', з:'z', и:'i', й:'i',
  к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f',
  х:'kh', ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya',
  і:'i', ї:'i', є:'e', ґ:'g',
};

const normKey = (s: string) =>
  String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/^\ufeff/, '').trim();

const translitRuEn = (s: string) =>
  s.toLowerCase().split('').map((c) => RU_EN[c] ?? c).join('');

// Возвращает набор ключей: исходник, транслит, и отсортированные токены обеих версий.
export const nameKeys = (raw: string): string[] => {
  const base = normKey(raw).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!base) return [];
  const tr = translitRuEn(base);
  const variants = new Set<string>([base, tr]);
  for (const v of [base, tr]) {
    const tokens = v.split(' ').filter(Boolean);
    if (!tokens.length) continue;
    const sorted = [...tokens].sort().join(' ');
    if (sorted) variants.add(sorted);
    // Surname + initials key: requires ≥2 initials after surname (so brothers
    // with the same surname but different patronymics don't collide).
    const surname = tokens[0];
    const rest = tokens.slice(1);
    const initials = rest.map((t) => t[0]).filter(Boolean);
    if (surname && initials.length >= 2) {
      variants.add(`${surname}|${initials[0]}|${initials[1]}`);
    }
  }
  return Array.from(variants);
};


export interface ActiveEmployees {
  airbus: Set<string>;
  boeing: Set<string>;
  cabin: Set<string>;
  /** Совокупный set всех действующих сотрудников */
  all: Set<string>;
  loading: boolean;
}

const toKeys = (rows: any[]) => {
  const set = new Set<string>();
  rows.forEach((r) => nameKeys(r?.full_name || '').forEach((k) => set.add(k)));
  return set;
};

/**
 * Загружает список действующих сотрудников из Модуля 1 (документы пилотов и БП),
 * нормализует и транслитерирует ФИО для матчинга с английскими именами в KPI-файлах.
 */
export function useActiveEmployees(): ActiveEmployees {
  const [data, setData] = useState<ActiveEmployees>({
    airbus: new Set(),
    boeing: new Set(),
    cabin: new Set(),
    all: new Set(),
    loading: true,
  });

  useEffect(() => {
    (async () => {
      const [a, b, c] = await Promise.all([
        supabase.from('pilot_documents_airbus' as any).select('full_name'),
        supabase.from('pilot_documents_boeing' as any).select('full_name'),
        supabase.from('cabin_documents' as any).select('full_name'),
      ]);
      const airbus = toKeys((a.data as any[]) || []);
      const boeing = toKeys((b.data as any[]) || []);
      const cabin = toKeys((c.data as any[]) || []);
      const all = new Set<string>([...airbus, ...boeing, ...cabin]);
      setData({ airbus, boeing, cabin, all, loading: false });
    })();
  }, []);

  return data;
}

export const isActive = (full_name: string, set: Set<string>): boolean => {
  const keys = nameKeys(full_name);
  return keys.some((k) => set.has(k));
};
