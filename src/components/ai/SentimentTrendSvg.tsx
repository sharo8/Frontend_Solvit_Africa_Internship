import { useState } from 'react';

/**
 * Multi-line SVG chart: estimated Positive / Negative / Neutral counts per month.
 * API provides only `count` and `averageSentiment` per period — split is a visualization estimate.
 */

export type TrendPoint = { period: string; averageSentiment: number; count: number };

function estimateSplit(count: number, avg: number) {
  if (count <= 0) return { pos: 0, neg: 0, neu: 0 };
  const p = Math.max(0.15, Math.min(0.85, (avg + 1) / 2));
  const n = Math.max(0.1, Math.min(0.85, (1 - avg) / 2));
  const neu = Math.max(0.05, 1 - Math.abs(avg) * 0.35);
  const sum = p + n + neu;
  return {
    pos: (count * p) / sum,
    neg: (count * n) / sum,
    neu: (count * neu) / sum,
  };
}

export default function SentimentTrendSvg({ data }: { data: TrendPoint[] }) {
  const w = 720;
  const h = 280;
  const padL = 48;
  const padR = 24;
  const padT = 20;
  const padB = 44;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const splits = data.map((d) => estimateSplit(d.count, d.averageSentiment));
  const maxY = Math.max(1, ...splits.flatMap((s) => [s.pos, s.neg, s.neu]));

  const xPos = (i: number) => padL + (innerW * (data.length <= 1 ? 0.5 : i / (data.length - 1)));
  const yPos = (v: number) => padT + innerH - (v / maxY) * innerH;

  function linePath(getter: (i: number) => number) {
    if (data.length === 0) return '';
    return data
      .map((_, i) => {
        const x = xPos(i);
        const y = yPos(getter(i));
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  }

  const [hover, setHover] = useState<number | null>(null);

  return (
    <div className="w-full">
      <p className="mb-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
        Lines estimate positive / negative / neutral volumes from monthly total count and average sentiment (API does not return per-label
        monthly counts).
      </p>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Sentiment trend">
        <rect x={0} y={0} width={w} height={h} fill="transparent" />
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const y = padT + innerH * (1 - g);
          return (
            <g key={g}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="currentColor" strokeWidth={0.5} className="text-slate-200 dark:text-slate-700" />
              <text x={8} y={y + 4} className="fill-slate-400 text-[10px]">
                {Math.round(maxY * g)}
              </text>
            </g>
          );
        })}
        <path d={linePath((i) => splits[i].pos)} fill="none" stroke="#22c55e" strokeWidth={2.5} />
        <path d={linePath((i) => splits[i].neg)} fill="none" stroke="#ef4444" strokeWidth={2.5} />
        <path d={linePath((i) => splits[i].neu)} fill="none" stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="4 3" />
        {data.map((d, i) => {
          const x = xPos(i);
          const y = yPos(splits[i].pos);
          const active = hover === i;
          return (
            <g key={d.period}>
              <circle
                cx={x}
                cy={y}
                r={active ? 7 : 5}
                fill="#22c55e"
                className="cursor-pointer"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <title>
                  {d.period}: count {d.count}, avg sentiment {d.averageSentiment.toFixed(2)} — est. pos {splits[i].pos.toFixed(1)}, neg{' '}
                  {splits[i].neg.toFixed(1)}, neu {splits[i].neu.toFixed(1)}
                </title>
              </circle>
            </g>
          );
        })}
        {data.map((d, i) => (
          <text
            key={`lbl-${d.period}`}
            x={xPos(i)}
            y={h - 12}
            textAnchor="middle"
            className="fill-slate-600 text-[10px] font-medium dark:fill-slate-400"
          >
            {d.period}
          </text>
        ))}
        <g transform={`translate(${padL}, ${padT - 4})`}>
          <line x1={0} y1={0} x2={20} y2={0} stroke="#22c55e" strokeWidth={2} />
          <text x={26} y={4} className="fill-slate-600 text-[11px] dark:fill-slate-300">
            Positive (est.)
          </text>
          <line x1={120} y1={0} x2={140} y2={0} stroke="#ef4444" strokeWidth={2} />
          <text x={146} y={4} className="fill-slate-600 text-[11px] dark:fill-slate-300">
            Negative (est.)
          </text>
          <line x1={260} y1={0} x2={280} y2={0} stroke="#94a3b8" strokeWidth={2} strokeDasharray="4 3" />
          <text x={286} y={4} className="fill-slate-600 text-[11px] dark:fill-slate-300">
            Neutral (est.)
          </text>
        </g>
      </svg>
      {hover != null && data[hover] ? (
        <div className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
          <strong>{data[hover].period}</strong> — total feedback: {data[hover].count}, avg sentiment: {data[hover].averageSentiment.toFixed(2)}
        </div>
      ) : null}
    </div>
  );
}
