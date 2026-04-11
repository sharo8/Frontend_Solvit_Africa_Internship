import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { InternStatusDistributionDto } from '../../../types/dashboard';

const STATUS_COLORS: Record<string, string> = {
  Active: '#10b981',
  'At-Risk': '#ef4444',
  Completed: '#1a56db',
  Terminated: '#6b7280',
  'On Leave': '#f59e0b',
};

interface Props {
  data: InternStatusDistributionDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

export default function InternStatusChart({ data, loading, onRetry, error }: Props) {
  const total = data.reduce((s, d) => s + d.count, 0);
  const dataWithPct = data.map((d) => ({
    ...d,
    pct: total > 0 ? ((d.count / total) * 100).toFixed(1) : '0',
  }));

  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Intern Status Distribution</h3>
        <div className="flex h-[260px] flex-col items-center justify-center gap-2 text-gray-500">
          <p>{error}</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Intern Status Distribution</h3>
        <div className="h-[260px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Intern Status Distribution</h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={dataWithPct} layout="vertical" margin={{ top: 10, right: 80, left: 80, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis type="number" tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis type="category" dataKey="status" width={80} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
            formatter={(value: unknown, _name: unknown, props: { payload?: { pct?: string } }) => [
              `${value ?? 0} (${props.payload?.pct ?? '0'}%)`,
              'Count',
            ]}
          />
          <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]} label={{ position: 'right' }}>
            {dataWithPct.map((entry) => (
              <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#6b7280'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
