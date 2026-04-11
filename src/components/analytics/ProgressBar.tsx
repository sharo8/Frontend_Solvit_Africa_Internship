export default function ProgressBar({ value, max = 100 }: { value: number; max?: number }) {
  const safeMax = max <= 0 ? 1 : max;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  return (
    <div className="w-full">
      <div className="h-2 w-full rounded-full bg-slate-200">
        <div className="h-2 rounded-full bg-[#1a56db]" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        {value} ({pct}%)
      </p>
    </div>
  );
}
