import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { MonthlyRegistrationsDto } from '../../../types/dashboard';

interface Props {
  data: MonthlyRegistrationsDto[];
  loading?: boolean;
  onRetry?: () => void;
  error?: string | null;
}

export default function MonthlyRegistrationsChart({ data, loading, onRetry, error }: Props) {
  if (error) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-700">Monthly Registrations</h3>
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
        <h3 className="mb-4 text-base font-semibold text-gray-700">Monthly Registrations</h3>
        <div className="h-[260px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-gray-700">Monthly Registrations</h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }} />
          <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px', padding: '8px 12px' }}
          />
          <Legend />
          <Bar dataKey="interns" name="Interns" fill="#1a56db" radius={[4, 4, 0, 0]} />
          <Bar dataKey="supervisors" name="Supervisors" fill="#10b981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
