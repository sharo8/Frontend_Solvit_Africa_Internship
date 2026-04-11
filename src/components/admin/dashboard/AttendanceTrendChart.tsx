import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  ComposedChart,
} from 'recharts';
import type { AttendanceTrendDto } from '../../../types/dashboard';

interface Props {
  data: AttendanceTrendDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

export default function AttendanceTrendChart({ data, loading, onRetry, error }: Props) {
  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Attendance Trend (30 days)</h3>
        <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-gray-500">
          <p>{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">Attendance Trend (30 days)</h3>
        <div className="h-[300px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Attendance Trend (30 days)</h3>
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="attendanceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1a56db" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#1a56db" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
            formatter={(value: unknown) => [value != null ? `${value}%` : '—', 'Rate']}
            labelFormatter={(label) => `Date: ${label}`}
          />
          <ReferenceLine y={80} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Min 80%', position: 'right' }} />
          <Area type="monotone" dataKey="rate" fill="url(#attendanceGradient)" stroke="none" />
          <Line type="monotone" dataKey="rate" stroke="#1a56db" strokeWidth={2} dot={{ r: 3 }} name="Attendance %" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
