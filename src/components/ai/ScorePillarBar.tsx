import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

function barColor(score: number) {
  if (score > 70) return 'bg-[#22c55e]';
  if (score >= 40) return 'bg-[#f59e0b]';
  return 'bg-[#ef4444]';
}

export default function ScorePillarBar({
  label,
  value,
  cohortAvg,
}: {
  label: string;
  value: number;
  cohortAvg: number;
}) {
  const delta = value - cohortAvg;
  const deltaRounded = Math.round(delta * 10) / 10;
  const Icon = deltaRounded > 0.5 ? ArrowUpRight : deltaRounded < -0.5 ? ArrowDownRight : Minus;
  const deltaCls =
    deltaRounded > 0.5
      ? 'text-emerald-600 dark:text-emerald-400'
      : deltaRounded < -0.5
        ? 'text-red-600 dark:text-red-400'
        : 'text-slate-400';

  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-1">
        <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900 dark:text-white">{value.toFixed(1)}</span>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">avg {cohortAvg.toFixed(1)}</p>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
        <div className={`h-2 rounded transition-all duration-500 ${barColor(value)}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <div className={`mt-1 flex items-center gap-0.5 text-[10px] font-medium ${deltaCls}`}>
        <Icon className="h-3 w-3" />
        <span>
          {deltaRounded > 0 ? '+' : ''}
          {deltaRounded.toFixed(1)} vs avg
        </span>
      </div>
    </div>
  );
}
