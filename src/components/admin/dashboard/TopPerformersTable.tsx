import type { TopPerformerDto } from '../../../types/dashboard';

interface Props {
  data: TopPerformerDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

const RANK_STYLES = [
  { bg: 'bg-amber-100', text: 'text-amber-800', label: '🥇' },
  { bg: 'bg-slate-100', text: 'text-slate-700', label: '🥈' },
  { bg: 'bg-orange-100', text: 'text-orange-800', label: '🥉' },
];

export default function TopPerformersTable({ data, loading, onRetry, error }: Props) {
  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Top Performers</h3>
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">Top Performers</h3>
        <div className="h-[260px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Top Performers</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-600">
              <th className="pb-2 font-medium">Rank</th>
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Score</th>
              <th className="pb-2 font-medium">Attendance</th>
              <th className="pb-2 font-medium">Tasks Done</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => {
              const rankStyle = RANK_STYLES[index] ?? {};
              const scoreColor = row.score >= 80 ? 'bg-green-500' : row.score >= 60 ? 'bg-amber-500' : 'bg-red-500';
              return (
                <tr key={row.internId} className="border-b border-gray-100 transition hover:bg-gray-50">
                  <td className="py-3">
                    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${rankStyle.bg ?? ''} ${rankStyle.text ?? ''}`}>
                      {rankStyle.label ?? index + 1}
                    </span>
                  </td>
                  <td className="py-3 font-medium text-gray-800">{row.name}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-16 overflow-hidden rounded-full bg-gray-200">
                        <div
                          className={`h-full ${scoreColor}`}
                          style={{ width: `${Math.min(100, row.score)}%` }}
                        />
                      </div>
                      <span className="text-gray-700">{row.score.toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="py-3 text-gray-700">{row.attendance.toFixed(1)}%</td>
                  <td className="py-3 text-gray-700">{row.tasksCompleted}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
