const tone: Record<string, string> = {
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-rose-100 text-rose-700',
  info: 'bg-blue-100 text-blue-700',
  neutral: 'bg-slate-100 text-slate-700',
};

export default function StatusBadge({
  label,
  variant = 'neutral',
}: {
  label: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone[variant]}`}>{label}</span>;
}
