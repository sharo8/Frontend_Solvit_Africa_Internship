import type { LucideIcon } from 'lucide-react';

export type AttendanceKpiAccent = 'total' | 'present' | 'absent' | 'late' | 'excused' | 'rate';

const ACCENT: Record<AttendanceKpiAccent, { bar: string; iconWrap: string }> = {
  total: {
    bar: 'border-l-blue-500',
    iconWrap: 'rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  },
  present: {
    bar: 'border-l-green-500',
    iconWrap: 'rounded-lg bg-green-50 p-2 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  },
  absent: {
    bar: 'border-l-red-500',
    iconWrap: 'rounded-lg bg-red-50 p-2 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  },
  late: {
    bar: 'border-l-yellow-500',
    iconWrap: 'rounded-lg bg-yellow-50 p-2 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
  },
  excused: {
    bar: 'border-l-sky-400',
    iconWrap: 'rounded-lg bg-sky-50 p-2 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400',
  },
  rate: {
    bar: 'border-l-indigo-500',
    iconWrap: 'rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400',
  },
};

function rateTextClass(percent: number): string {
  if (percent >= 80) return 'text-green-600 dark:text-green-400';
  if (percent >= 50) return 'text-yellow-600 dark:text-yellow-400';
  return 'text-red-600 dark:text-red-400';
}

type Props = {
  title: string;
  value: string | number;
  icon: LucideIcon;
  accent: AttendanceKpiAccent;
  loading?: boolean;
  ratePercent?: number | null;
};

export default function AttendanceKpiCard({ title, value, icon: Icon, accent, loading, ratePercent }: Props) {
  const a = ACCENT[accent];
  const valueClass =
    accent === 'rate' && ratePercent != null && Number.isFinite(ratePercent)
      ? `text-3xl font-bold ${rateTextClass(ratePercent)}`
      : 'text-3xl font-bold text-gray-900 dark:text-white';

  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900 border-l-4 ${a.bar}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          {loading ? (
            <div className="mt-2 h-9 w-20 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700" />
          ) : (
            <p className={`mt-1 ${valueClass}`}>{value}</p>
          )}
        </div>
        <div className={a.iconWrap}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      </div>
    </div>
  );
}
