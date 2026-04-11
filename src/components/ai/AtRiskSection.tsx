import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import type { AtRiskBrief } from './types';

function Sparkline({ values }: { values: number[] }) {
  const w = 120;
  const h = 36;
  const pad = 4;
  if (values.length === 0) return <span className="text-xs text-slate-400">—</span>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + ((w - 2 * pad) * (values.length <= 1 ? 0.5 : i / (values.length - 1)));
    const y = pad + (1 - (v - min) / range) * (h - 2 * pad);
    return `${x},${y}`;
  });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-28 opacity-90">
      <polyline fill="none" stroke="currentColor" strokeWidth={1.5} className="text-red-400" points={pts.join(' ')} />
    </svg>
  );
}

export default function AtRiskSection({ atRisk }: { atRisk: AtRiskBrief[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const byPeriod = useMemo(() => {
    const map = new Map<string, AtRiskBrief[]>();
    for (const row of atRisk) {
      const p = row.periodValue ?? 'Unknown';
      if (!map.has(p)) map.set(p, []);
      map.get(p)!.push(row);
    }
    const periods = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));
    return { map, periods };
  }, [atRisk]);

  const historyByIntern = useMemo(() => {
    const m = new Map<number, { period: string; score: number }[]>();
    for (const row of atRisk) {
      if (row.overallScore == null || !row.periodValue) continue;
      if (!m.has(row.internId)) m.set(row.internId, []);
      m.get(row.internId)!.push({ period: row.periodValue, score: row.overallScore });
    }
    for (const arr of m.values()) {
      arr.sort((a, b) => a.period.localeCompare(b.period));
    }
    return m;
  }, [atRisk]);

  const count = atRisk.length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
      <div className="flex flex-wrap items-center gap-3">
        <AlertTriangle className="h-6 w-6 text-orange-500" />
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Predicted at-risk interns</h2>
        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
          {count}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        From persisted monthly scores: composite, attendance ratio, overdue tasks.
      </p>

      {count === 0 ? (
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">No at-risk records. Run recompute after data exists.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {byPeriod.periods.map((period) => {
            const rows = byPeriod.map.get(period) ?? [];
            const isOpen = open[period] ?? true;
            return (
              <div key={period} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 dark:bg-slate-800/80 dark:text-slate-100"
                  onClick={() => setOpen((s) => ({ ...s, [period]: !isOpen }))}
                >
                  {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                  <span>{period}</span>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({rows.length})</span>
                </button>
                {isOpen ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((r) => {
                      const hist = historyByIntern.get(r.internId)?.map((x) => x.score) ?? (r.overallScore != null ? [r.overallScore] : []);
                      const spark = hist.length >= 2 ? hist : hist.length === 1 ? [Math.max(0, hist[0] - 5), hist[0]] : [];
                      const pct = r.peerPercentile;
                      const pctLabel = pct == null ? '—' : pct <= 0 ? 'Below all peers' : `${pct.toFixed(0)}th`;
                      return (
                        <div
                          key={`${period}-${r.internId}`}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-800 dark:bg-red-950/50 dark:text-red-200">
                              {r.name
                                .split(' ')
                                .map((x) => x[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900 dark:text-white">{r.name}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">Period {r.periodValue ?? '—'}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            <div>
                              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Composite</p>
                              <p className="text-lg font-bold text-red-600 dark:text-red-400">
                                {r.overallScore != null ? r.overallScore.toFixed(1) : '—'}
                                <span className="text-sm font-normal text-slate-400"> / 100</span>
                              </p>
                            </div>
                            <div className="min-w-[140px]">
                              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Peer percentile</p>
                              <div className="mt-1 h-2 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                                <div
                                  className="h-2 rounded bg-orange-500"
                                  style={{ width: `${Math.min(100, Math.max(0, pct ?? 0))}%` }}
                                />
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{pctLabel}</p>
                            </div>
                            <div className="flex flex-col items-center">
                              <span className="text-[10px] font-medium uppercase text-slate-400">Trend</span>
                              <Sparkline values={spark} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
