import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { FeedbackScoresTrendDto } from '../../../types/dashboard';

interface Props {
  data: FeedbackScoresTrendDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

export default function FeedbackTrendChart({ data, loading, onRetry, error }: Props) {
  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Feedback Scores Trend</h3>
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">Feedback Scores Trend</h3>
        <div className="h-[280px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Feedback Scores Trend</h3>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis domain={[0, 5]} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
          />
          <Legend />
          <Line type="monotone" dataKey="supervisorScore" name="Supervisor" stroke="#1a56db" strokeWidth={2} dot={{ r: 4 }} />
          <Line type="monotone" dataKey="selfScore" name="Self" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} />
          <Line type="monotone" dataKey="peerScore" name="Peer" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
