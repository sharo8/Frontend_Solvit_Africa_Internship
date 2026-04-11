import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { AttendanceHistogramDto } from '../../../types/dashboard';

const RANGE_COLORS: Record<string, string> = {
  '0-20%': '#ef4444',
  '21-40%': '#f97316',
  '41-60%': '#f59e0b',
  '61-80%': '#84cc16',
  '81-100%': '#10b981',
};

interface Props {
  data: AttendanceHistogramDto[];
  month: number;
  year: number;
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function AttendanceHistogram({ data, month, year, loading, onRetry, error }: Props) {
  const title = `Intern Attendance Distribution - ${MONTH_NAMES[month - 1]} ${year}`;

  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">{title}</h3>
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">{title}</h3>
        <div className="h-[260px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">{title}</h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
            formatter={(value: unknown) => [String(value ?? 0), 'Interns']}
          />
          <Bar dataKey="count" name="Interns" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 12 }}>
            {data.map((entry) => (
              <Cell key={entry.range} fill={RANGE_COLORS[entry.range] ?? '#6b7280'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
