import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  loading?: boolean;
  className?: string;
  /** Highlight style for KPIs like Absent (red) */
  variant?: 'default' | 'absent';
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  loading,
  className = '',
  variant = 'default',
}: StatCardProps) {
  const variantShell =
    variant === 'absent'
      ? 'border-red-200 bg-gradient-to-br from-red-50/95 to-white shadow-sm shadow-red-900/5 dark:border-red-900/45 dark:from-red-950/35 dark:to-[var(--surface)] dark:shadow-red-950/20'
      : 'border-slate-200 bg-white dark:border-[var(--border)] dark:bg-[var(--surface)]';

  const iconWrap =
    variant === 'absent'
      ? 'bg-red-100 text-red-600 dark:bg-red-950/70 dark:text-red-400'
      : 'bg-slate-100 text-slate-600 dark:bg-[var(--surface2)] dark:text-[var(--text-m)]';

  const titleCls =
    variant === 'absent'
      ? 'text-red-800/90 dark:text-red-300/90'
      : 'text-slate-500 dark:text-[var(--text-m)]';

  const valueCls =
    variant === 'absent'
      ? 'text-red-900 dark:text-red-100'
      : 'text-slate-800 dark:text-[var(--text-h)]';

  return (
    <div className={`rounded-xl border p-4 shadow-sm ${variantShell} ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-medium ${titleCls}`}>{title}</p>
          {loading ? (
            <div
              className={`mt-1 h-8 w-16 animate-pulse rounded ${
                variant === 'absent' ? 'bg-red-200/60 dark:bg-red-950/50' : 'bg-slate-200 dark:bg-[var(--surface3)]'
              }`}
            />
          ) : (
            <p className={`mt-1 text-2xl font-bold ${valueCls}`}>{value}</p>
          )}
        </div>
        {Icon && (
          <div className={`rounded-lg p-2 ${iconWrap}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
