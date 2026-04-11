import { useMemo, useState } from 'react';
import type { AiPerfRow, AtRiskBrief } from './types';

type InternOption = { id: number; name: string };

function MiniLine({
  label,
  color,
  points,
  maxY,
}: {
  label: string;
  color: string;
  points: { x: string; y: number }[];
  maxY: number;
}) {
  const w = 400;
  const h = 72;
  const pad = 8;
  const innerW = w - 2 * pad;
  const innerH = h - 2 * pad;
  const max = Math.max(maxY, 1);
  if (points.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-400 dark:border-slate-700">No data</div>
    );
  }
  const path = points
    .map((p, i) => {
      const xi = pad + (innerW * (points.length <= 1 ? 0.5 : i / (points.length - 1)));
      const yi = pad + innerH - (p.y / max) * innerH;
      return `${i === 0 ? 'M' : 'L'} ${xi} ${yi}`;
    })
    .join(' ');
  return (
    <div className="rounded-lg border border-slate-100 bg-white p-2 dark:border-slate-800 dark:bg-slate-900/50">
      {label ? (
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      ) : null}
      <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full">
        <path d={path} fill="none" stroke={color} strokeWidth={2} />
        {points.map((p, i) => (
          <text key={`${p.x}-${i}`} x={pad + (innerW * (points.length <= 1 ? 0.5 : i / (points.length - 1)))} y={h - 2} textAnchor="middle" className="fill-slate-400 text-[9px]">
            {p.x.slice(0, 7)}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function ScoreHistoryChart({
  internOptions,
  performanceRows,
  atRisk,
}: {
  internOptions: InternOption[];
  performanceRows: AiPerfRow[];
  atRisk: AtRiskBrief[];
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return internOptions;
    return internOptions.filter((o) => o.name.toLowerCase().includes(s) || String(o.id).includes(s));
  }, [internOptions, q]);

  const selected = internOptions.find((o) => o.id === selectedId);

  const compositeSeries = useMemo(() => {
    if (selectedId == null) return [] as { x: string; y: number }[];
    const byPeriod = new Map<string, number>();
    for (const r of atRisk) {
      if (r.internId !== selectedId || r.overallScore == null || !r.periodValue) continue;
      byPeriod.set(r.periodValue, r.overallScore);
    }
    const pts = Array.from(byPeriod.entries())
      .map(([x, y]) => ({ x, y }))
      .sort((a, b) => a.x.localeCompare(b.x));
    const row = performanceRows.find((r) => r.internId === selectedId);
    if (row) {
      pts.push({ x: 'Latest', y: row.compositeScore });
    }
    return pts;
  }, [selectedId, atRisk, performanceRows]);

  const pillarRow = performanceRows.find((r) => r.internId === selectedId);

  const pillarSeries = (key: 'attendanceScore' | 'taskCompletionScore' | 'skillDevelopmentScore' | 'engagementScore') => {
    if (!pillarRow) return [] as { x: string; y: number }[];
    return [{ x: 'Latest', y: pillarRow[key] }];
  };

  const maxComp = Math.max(100, ...compositeSeries.map((p) => p.y), 1);

  const noHistory = compositeSeries.filter((p) => p.x !== 'Latest').length < 1;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Score evolution over time</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Composite trend uses at-risk history rows (when present) plus the latest AI evaluation. Pillars show the latest month only unless
        additional history is exposed by the API.
      </p>

      <div className="relative mt-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          {selected ? `${selected.name} (#${selected.id})` : 'Select intern…'}
        </button>
        {open && (
          <div className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-600 dark:bg-slate-800">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search intern…"
              className="w-full border-b border-slate-200 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
            {filtered.map((o) => (
              <button
                key={o.id}
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                onClick={() => {
                  setSelectedId(o.id);
                  setOpen(false);
                }}
              >
                {o.name} (#{o.id})
              </button>
            ))}
          </div>
        )}
      </div>

      {!selectedId ? (
        <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Select an intern to view score evolution.</p>
      ) : null}

      {selectedId != null && noHistory ? (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          No multi-month history yet in at-risk snapshots — scores are computed monthly. Showing latest evaluation only.
        </p>
      ) : null}

      {selectedId != null && (
        <div className="mt-6 space-y-4">
          <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Composite score</p>
            <MiniLine label="" color="#2563eb" points={compositeSeries} maxY={maxComp} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <MiniLine label="Attendance" color="#22c55e" points={pillarSeries('attendanceScore')} maxY={100} />
            <MiniLine label="Tasks" color="#f59e0b" points={pillarSeries('taskCompletionScore')} maxY={100} />
            <MiniLine label="Skills" color="#8b5cf6" points={pillarSeries('skillDevelopmentScore')} maxY={100} />
            <MiniLine label="Engagement" color="#06b6d4" points={pillarSeries('engagementScore')} maxY={100} />
          </div>
        </div>
      )}
    </section>
  );
}
