type MetricCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: string;
};

export default function MetricCard({ title, value, subtitle, trend }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-slate-800">{value}</p>
      {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
      {trend ? <p className="mt-2 text-xs font-medium text-[#1a56db]">{trend}</p> : null}
    </div>
  );
}
