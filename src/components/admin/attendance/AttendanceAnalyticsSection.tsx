import { useEffect, useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as adminAttendanceApi from '../../../api/adminAttendanceApi';
import type { AttendanceAnalyticsResponseDto } from '../../../api/adminAttendanceApi';
import { useTheme } from '../../../context/ThemeContext';

type Props = {
  anchorDateIso: string;
  supervisorId: number | '' | undefined;
};

const CHART_COLORS = ['#1a56db', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];

function statusLabel(key: string) {
  return key.replace(/_/g, ' ');
}

export default function AttendanceAnalyticsSection({ anchorDateIso, supervisorId }: Props) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#334155' : '#e2e8f0';
  const tickFill = isDark ? '#94a3b8' : '#64748b';
  const axisLineStroke = isDark ? '#475569' : '#e2e8f0';
  const tooltipContent = isDark
    ? {
        backgroundColor: '#0f172a',
        border: '1px solid #334155',
        borderRadius: 12,
        color: '#f1f5f9',
      }
    : {
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        color: '#0f172a',
      };
  const legendStyle = { fontSize: 12, color: isDark ? '#cbd5e1' : '#475569' };

  const [includeCompleted, setIncludeCompleted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AttendanceAnalyticsResponseDto | null>(null);

  const { fromIso, toIso } = useMemo(() => {
    const end = parseISO(anchorDateIso);
    const start = subDays(end, 29);
    return { fromIso: format(start, 'yyyy-MM-dd'), toIso: anchorDateIso.slice(0, 10) };
  }, [anchorDateIso]);

  useEffect(() => {
    setLoading(true);
    adminAttendanceApi
      .analytics({
        from: fromIso,
        to: toIso,
        supervisorId: supervisorId === '' ? undefined : supervisorId,
        includeCompleted,
      })
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [fromIso, toIso, supervisorId, includeCompleted]);

  const dailyCombo = useMemo(() => {
    if (!data?.dailyTrend?.length) return [];
    return data.dailyTrend.map((d) => ({
      ...d,
      label: format(parseISO(d.date), 'EEE M/d'),
    }));
  }, [data]);

  const histogramBars = useMemo(() => {
    if (!data?.statusHistogram) return [];
    return Object.entries(data.statusHistogram)
      .filter(([, v]) => (v ?? 0) > 0)
      .map(([name, value]) => ({ name: statusLabel(name), value: value ?? 0 }));
  }, [data]);

  const topInterns = useMemo(() => {
    if (!data?.byIntern?.length) return [];
    return [...data.byIntern]
      .filter((r) => r.expectedWorkdays > 0)
      .sort((a, b) => b.attendanceRatePercent - a.attendanceRatePercent)
      .slice(0, 12)
      .map((r) => ({
        name: `${r.firstName} ${r.lastName}`.slice(0, 18),
        full: `${r.firstName} ${r.lastName}`,
        rate: Math.round(r.attendanceRatePercent * 10) / 10,
        phase: r.contractPhase,
      }));
  }, [data]);

  const completedCount = useMemo(
    () => data?.byIntern?.filter((r) => r.contractPhase === 'COMPLETED').length ?? 0,
    [data]
  );

  /** Theme from React context — avoids mismatch when Tailwind `dark` and toggle disagree */
  const chartCardCls = isDark
    ? 'rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-sm transition-shadow hover:shadow-lg hover:shadow-black/20'
    : 'rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md';

  const headerStripCls = isDark
    ? 'flex flex-col gap-4 rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between'
    : 'flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between';

  if (loading && !data) {
    return (
      <div
        className={`${chartCardCls} flex min-h-[140px] items-center justify-center text-sm font-medium ${
          isDark ? 'text-gray-400' : 'text-gray-500'
        }`}
      >
        Loading analytics…
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`${chartCardCls} flex min-h-[140px] items-center justify-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
        Analytics could not be loaded.
      </div>
    );
  }

  return (
    <section className={`space-y-5 ${isDark ? '' : 'bg-white'}`}>
      <div className={headerStripCls}>
        <div>
          <h2 className={`text-lg font-semibold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Attendance analytics</h2>
          <p className={`mt-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Window: <span className={`font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{fromIso}</span> →{' '}
            <span className={`font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{toIso}</span> (30 days). Rates and breakdowns use eligible
            workdays per contract.
            {includeCompleted && completedCount > 0 && (
              <span className={isDark ? 'text-gray-200' : 'text-gray-800'}>
                {' '}
                · Including <span className="font-medium">{completedCount}</span> completed internship profile(s).
              </span>
            )}
          </p>
        </div>
        <label
          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-sm ${
            isDark ? 'border-gray-700 bg-gray-800 text-gray-300' : 'border-gray-200 bg-gray-50 text-gray-700'
          }`}
        >
          <input
            type="checkbox"
            checked={includeCompleted}
            onChange={(e) => setIncludeCompleted(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-[#1a56db] focus:ring-[#1a56db] dark:border-gray-600"
          />
          Include former interns (contract ended)
        </label>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        <div className={`min-w-0 ${chartCardCls}`}>
          <div className={`border-b pb-3 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Daily attendance rate</h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Line chart — percentage by working day</p>
          </div>
          <div className={`mt-4 w-full min-w-0 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            <ResponsiveContainer width="100%" height={288}>
              <LineChart data={dailyCombo} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: tickFill }} axisLine={{ stroke: axisLineStroke }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipContent} labelStyle={{ fontWeight: 600, color: isDark ? '#f1f5f9' : '#0f172a' }} />
                <Legend wrapperStyle={legendStyle} />
                <Line
                  type="monotone"
                  dataKey="attendanceRatePercent"
                  name="Rate %"
                  stroke="#1a56db"
                  strokeWidth={2.5}
                  dot={{ r: 2, fill: '#1a56db' }}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`min-w-0 ${chartCardCls}`}>
          <div className={`border-b pb-3 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Present vs absent</h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Grouped bar chart — counts per day</p>
          </div>
          <div className="mt-4 w-full min-w-0">
            <ResponsiveContainer width="100%" height={288}>
              <BarChart data={dailyCombo} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: tickFill }} axisLine={{ stroke: axisLineStroke }} />
                <YAxis tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipContent} labelStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }} />
                <Legend wrapperStyle={legendStyle} />
                <Bar dataKey="present" name="Present" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="absent" name="Absent" fill="#dc2626" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`min-w-0 ${chartCardCls}`}>
          <div className={`border-b pb-3 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Status distribution</h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Horizontal histogram — person-days by status</p>
          </div>
          <div className="mt-4 w-full min-w-0">
            <ResponsiveContainer width="100%" height={288}>
              <BarChart data={histogramBars} layout="vertical" margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10, fill: tickFill }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipContent} labelStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }} />
                <Bar dataKey="value" name="Count" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {histogramBars.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`min-w-0 ${chartCardCls}`}>
          <div className={`border-b pb-3 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Late & excused vs roster size</h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Composed — bars + roster line</p>
          </div>
          <div className="mt-4 w-full min-w-0">
            <ResponsiveContainer width="100%" height={288}>
              <ComposedChart data={dailyCombo} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: tickFill }} axisLine={{ stroke: axisLineStroke }} />
                <YAxis tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipContent} labelStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }} />
                <Legend wrapperStyle={legendStyle} />
                <Bar dataKey="late" name="Late" fill="#d97706" radius={[2, 2, 0, 0]} maxBarSize={20} />
                <Bar dataKey="excused" name="Excused" fill="#6366f1" radius={[2, 2, 0, 0]} maxBarSize={20} />
                <Line
                  type="stepAfter"
                  dataKey="totalInterns"
                  name="Interns (day)"
                  stroke={isDark ? '#94a3b8' : '#475569'}
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={`min-w-0 ${chartCardCls}`}>
        <div className={`border-b pb-3 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
          <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Top interns by attendance rate</h3>
          <p className={`mt-0.5 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Bar chart — window rate % (muted bars = completed contract)</p>
        </div>
        <div className="mt-4 w-full min-w-0">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={topInterns} margin={{ top: 8, right: 16, left: 8, bottom: 48 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="name" angle={-32} textAnchor="end" interval={0} height={56} tick={{ fontSize: 10, fill: tickFill }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={tooltipContent}
                labelStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                formatter={(value) => [`${typeof value === 'number' ? value : Number(value) || 0}%`, 'Rate']}
                labelFormatter={(_, p) => (p[0]?.payload?.full as string) ?? ''}
              />
              <Bar dataKey="rate" name="Rate %" radius={[6, 6, 0, 0]} maxBarSize={36}>
                {topInterns.map((e, i) => (
                  <Cell key={i} fill={e.phase === 'COMPLETED' ? '#94a3b8' : CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
