import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function ComparisonChart({
  data,
  leftKey,
  rightKey,
  leftLabel,
  rightLabel,
}: {
  data: Record<string, unknown>[];
  leftKey: string;
  rightKey: string;
  leftLabel: string;
  rightLabel: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar dataKey={leftKey} name={leftLabel} fill="#1a56db" />
          <Bar dataKey={rightKey} name={rightLabel} fill="#10b981" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
