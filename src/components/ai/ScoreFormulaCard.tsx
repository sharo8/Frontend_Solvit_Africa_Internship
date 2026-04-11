import { Clock, Check, Star, MessageCircle } from 'lucide-react';

const COLS = [
  { pct: '30%', label: 'Attendance', bg: 'bg-[#dbeafe] dark:bg-blue-950/50', border: 'border-blue-200 dark:border-blue-800', Icon: Clock, bar: 30 },
  { pct: '30%', label: 'Tasks', bg: 'bg-[#fef3c7] dark:bg-amber-950/40', border: 'border-amber-200 dark:border-amber-800', Icon: Check, bar: 30 },
  { pct: '25%', label: 'Skills', bg: 'bg-[#ede9fe] dark:bg-violet-950/40', border: 'border-violet-200 dark:border-violet-800', Icon: Star, bar: 25 },
  { pct: '15%', label: 'Engagement', bg: 'bg-[#dcfce7] dark:bg-emerald-950/35', border: 'border-emerald-200 dark:border-emerald-800', Icon: MessageCircle, bar: 15 },
] as const;

export default function ScoreFormulaCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/80">
      <div className="grid grid-cols-2 gap-px bg-slate-200 dark:bg-slate-700 md:grid-cols-4">
        {COLS.map(({ pct, label, bg, border, Icon, bar }) => (
          <div key={label} className={`flex min-h-[140px] flex-col p-4 ${bg} ${border} border-r border-b md:border-b-0 last:border-r-0`}>
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/80 text-slate-700 shadow-sm dark:bg-slate-900/60 dark:text-slate-200">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{pct}</p>
            <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded bg-black/10 dark:bg-white/10">
              <div className="h-2 rounded bg-slate-800/70 dark:bg-white/50" style={{ width: `${bar}%` }} />
            </div>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-600/80 dark:text-slate-400">Weight</p>
          </div>
        ))}
      </div>
    </div>
  );
}
