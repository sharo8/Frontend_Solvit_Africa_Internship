import type { RiskLevel } from './types';
import './aiInsights.css';

const styles: Record<RiskLevel, { bg: string; text: string; border: string }> = {
  HIGH: {
    bg: 'bg-[#fee2e2] dark:bg-red-950/50',
    text: 'text-[#991b1b] dark:text-red-300',
    border: 'border-[#fca5a5] dark:border-red-700',
  },
  MEDIUM: {
    bg: 'bg-[#fef9c3] dark:bg-yellow-950/40',
    text: 'text-[#854d0e] dark:text-yellow-200',
    border: 'border-[#fcd34d] dark:border-yellow-700',
  },
  LOW: {
    bg: 'bg-[#dcfce7] dark:bg-emerald-950/40',
    text: 'text-[#166534] dark:text-emerald-300',
    border: 'border-[#86efac] dark:border-emerald-700',
  },
};

export default function RiskBadge({ level, rankText }: { level: RiskLevel; rankText?: string }) {
  const s = styles[level];
  const pulse = level === 'HIGH' ? 'ai-risk-high-pulse' : '';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${s.bg} ${s.text} ${s.border} ${pulse}`}
      >
        {level} risk
      </span>
      {rankText ? (
        <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {rankText}
        </span>
      ) : null}
    </div>
  );
}
