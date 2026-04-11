/** Pure SVG radar: intern (blue) vs cohort (gray). Values 0–100. */

const N = 5;
const LABELS = ['Attendance', 'Tasks', 'Skills', 'Engagement', 'Overall'];

function polar(cx: number, cy: number, r: number, i: number) {
  const a = (-Math.PI / 2 + (i * 2 * Math.PI) / N) % (2 * Math.PI);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
}

function polygonPoints(values: number[], cx: number, cy: number, maxR: number) {
  return values
    .map((v, i) => {
      const rr = (Math.min(100, Math.max(0, v)) / 100) * maxR;
      const [x, y] = polar(cx, cy, rr, i);
      return `${x},${y}`;
    })
    .join(' ');
}

export default function RadarChartSvg({
  internVals,
  cohortVals,
}: {
  internVals: [number, number, number, number, number];
  cohortVals: [number, number, number, number, number];
}) {
  const w = 400;
  const h = 380;
  const cx = w / 2;
  const cy = h / 2 + 8;
  const maxR = 118;

  const gridLevels = [0.25, 0.5, 0.75, 1];
  const labelR = maxR + 28;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full max-w-md" role="img" aria-label="Radar comparison intern vs cohort">
      {gridLevels.map((g) => (
        <polygon
          key={g}
          fill="none"
          stroke="currentColor"
          strokeWidth={0.5}
          className="text-slate-300 dark:text-slate-600"
          points={Array.from({ length: N }, (_, i) => {
            const [x, y] = polar(cx, cy, maxR * g, i);
            return `${x},${y}`;
          }).join(' ')}
        />
      ))}
      {Array.from({ length: N }, (_, i) => {
        const [x1, y1] = polar(cx, cy, maxR, i);
        return <line key={i} x1={cx} y1={cy} x2={x1} y2={y1} stroke="currentColor" strokeWidth={0.5} className="text-slate-300 dark:text-slate-600" />;
      })}
      <polygon
        fill="rgba(148, 163, 184, 0.25)"
        stroke="rgb(148, 163, 184)"
        strokeWidth={2}
        points={polygonPoints([...cohortVals], cx, cy, maxR)}
      />
      <polygon
        fill="rgba(37, 99, 235, 0.2)"
        stroke="rgb(37, 99, 235)"
        strokeWidth={2}
        points={polygonPoints([...internVals], cx, cy, maxR)}
      />
      {LABELS.map((label, i) => {
        const [x, y] = polar(cx, cy, labelR, i);
        return (
          <text
            key={label}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-slate-600 text-[11px] font-medium dark:fill-slate-300"
          >
            {label}
          </text>
        );
      })}
      <g transform={`translate(${cx - 72}, ${h - 36})`}>
        <rect x={0} y={0} width={10} height={10} fill="rgb(37, 99, 235)" rx={2} />
        <text x={16} y={9} className="fill-slate-600 text-[11px] dark:fill-slate-300">
          Intern
        </text>
        <rect x={88} y={0} width={10} height={10} fill="rgb(148, 163, 184)" rx={2} />
        <text x={104} y={9} className="fill-slate-600 text-[11px] dark:fill-slate-300">
          Cohort avg
        </text>
      </g>
    </svg>
  );
}
