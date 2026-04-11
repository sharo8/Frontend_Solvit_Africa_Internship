import { addDays, format, startOfWeek } from 'date-fns';

export function localYmd(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentWeekMonFri(): { monday: Date; friday: Date; fromStr: string; toStr: string } {
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
  const friday = addDays(monday, 4);
  return {
    monday,
    friday,
    fromStr: format(monday, 'yyyy-MM-dd'),
    toStr: format(friday, 'yyyy-MM-dd'),
  };
}

export function daysSince(isoDate?: string | null): number | null {
  if (!isoDate) return null;
  const t = new Date(isoDate).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (24 * 60 * 60 * 1000));
}
