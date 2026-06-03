// Vacation rules for Centrum Air pilots
// 42 days/year total. 22 must be requested before September 1 (main part).
// Remaining 20 — by December 31.
// Concurrent rule: max 10% of pilots of same aircraft type OR same position can be on vacation simultaneously.

export const VACATION_TOTAL_DAYS = 42;
export const VACATION_MAIN_PART_DAYS = 22;
export const MAIN_PART_DEADLINE_MONTH = 8; // September (0-indexed)
export const MAIN_PART_DEADLINE_DAY = 1;
export const SECONDARY_DEADLINE_MONTH = 11; // December
export const SECONDARY_DEADLINE_DAY = 31;

export const daysBetween = (start: string, end: string): number => {
  const s = new Date(start);
  const e = new Date(end);
  const ms = e.getTime() - s.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1;
};

export const dateRangeOverlaps = (
  aStart: string, aEnd: string, bStart: string, bEnd: string
): boolean => {
  return new Date(aStart) <= new Date(bEnd) && new Date(bStart) <= new Date(aEnd);
};

export const getMainPartDeadline = (year?: number) => {
  const y = year ?? new Date().getFullYear();
  return new Date(y, MAIN_PART_DEADLINE_MONTH, MAIN_PART_DEADLINE_DAY);
};

export const daysUntilDeadline = (deadline: Date): number => {
  const now = new Date();
  const ms = deadline.getTime() - now.getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
};

export const formatDateRu = (iso: string): string => {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
};
