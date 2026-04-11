import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';
import type { PerformanceByCohortDto } from '../../../types/dashboard';

const COHORT_COLORS: Record<string, string> = {
  'Cohort A': '#1a56db',
  'Cohort B': '#10b981',
  'Cohort C': '#f59e0b',
  'Cohort D': '#8b5cf6',
};

function getColor(cohort: string, index: number): string {
  return COHORT_COLORS[cohort] ?? ['#1a56db', '#10b981', '#f59e0b', '#8b5cf6'][index % 4];
}

interface Props {
  data: PerformanceByCohortDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

export default function PerformanceByCohortChart({ data, loading, onRetry, error }: Props) {
  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Performance by Cohort</h3>
        <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-gray-500">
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">Performance by Cohort</h3>
        <div className="h-[280px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Performance by Cohort</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="cohort" tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
            formatter={(value: unknown) => [typeof value === 'number' ? value.toFixed(1) : String(value ?? ''), 'Avg Score']}
          />
          <ReferenceLine y={70} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Target 70%', position: 'right' }} />
          <Bar dataKey="averageScore" name="Average Score" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 12 }}>
            {data.map((entry, index) => (
              <Cell key={entry.cohort} fill={getColor(entry.cohort, index)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
