import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';
import type { SkillDistributionDto } from '../../../types/dashboard';

function getScoreColor(score: number): string {
  if (score < 60) return '#ef4444';
  if (score <= 75) return '#f59e0b';
  return '#10b981';
}

interface Props {
  data: SkillDistributionDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

export default function SkillDistributionChart({ data, loading, onRetry, error }: Props) {
  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Skill Distribution</h3>
        <div className="flex h-[320px] flex-col items-center justify-center gap-2 text-gray-500">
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">Skill Distribution</h3>
        <div className="h-[320px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Skill Distribution</h3>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 30, left: 80, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis type="category" dataKey="skill" width={80} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
            formatter={(value: unknown) => [typeof value === 'number' ? value.toFixed(0) : String(value ?? ''), 'Avg Score']}
          />
          <ReferenceLine x={70} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Target 70', position: 'top' }} />
          <Bar dataKey="averageScore" name="Score" radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 12 }}>
            {data.map((entry) => (
              <Cell key={entry.skill} fill={getScoreColor(entry.averageScore)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
