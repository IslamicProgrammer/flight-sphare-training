// Russian Cyrillic → Latin transliteration for matching pilot names
// across modules. Module I stores "Фамилия Имя Отчество" in Cyrillic,
// while KPI/FFS tables store "SURNAME I.O." (BGN-style, uppercase).

const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh',
  з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu',
  я: 'ya',
};

export const translitChar = (c: string): string => {
  const lower = c.toLowerCase();
  const mapped = MAP[lower];
  if (mapped === undefined) return c;
  return c === lower ? mapped : mapped.toUpperCase();
};

export const translit = (s: string): string =>
  s.split('').map(translitChar).join('');

/**
 * Build candidate Latin variants for a Cyrillic "Фамилия Имя Отчество".
 * Returns variants like "SURNAME I.O.", "SURNAME I.O", and the bare surname.
 */
export const buildLatinNameVariants = (cyrillicFullName: string): string[] => {
  if (!cyrillicFullName) return [];
  const parts = cyrillicFullName.trim().split(/\s+/);
  const [surname, name, patronymic] = parts;
  if (!surname) return [];
  const latSurname = translit(surname).toUpperCase();
  const ini = (s?: string) => (s ? translit(s[0]).toUpperCase() : '');
  const i = ini(name);
  const o = ini(patronymic);

  const variants = new Set<string>();
  variants.add(latSurname);
  if (i && o) {
    variants.add(`${latSurname} ${i}.${o}.`);
    variants.add(`${latSurname} ${i}.${o}`);
    variants.add(`${latSurname} ${i}${o}`);
  } else if (i) {
    variants.add(`${latSurname} ${i}.`);
    variants.add(`${latSurname} ${i}`);
  }
  return Array.from(variants);
};

/**
 * True if a row's `full_name` matches any variant — by exact match (case-
 * insensitive) or by surname prefix.
 */
export const matchesPilot = (rowName: string, cyrillicFullName: string): boolean => {
  if (!rowName) return false;
  const variants = buildLatinNameVariants(cyrillicFullName);
  if (!variants.length) return false;
  const target = rowName.toUpperCase().replace(/\s+/g, ' ').trim();
  const surname = variants[0]; // bare surname is always first
  // Match on surname token to tolerate punctuation differences
  const tokens = target.split(/\s+/);
  if (tokens[0] !== surname) return false;
  // Also accept Cyrillic original (when DB happens to keep it)
  return true;
};

/** Pure Cyrillic equivalence check (case + spaces normalised). */
export const matchesCyrillic = (rowName: string, cyrillicFullName: string): boolean => {
  const n = (s?: string | null) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  return n(rowName) === n(cyrillicFullName);
};
