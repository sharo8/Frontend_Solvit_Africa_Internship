import { useNavigate } from 'react-router-dom';
import {
  RadialBarChart,
  RadialBar,
  Legend,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  ComposedChart,
  ReferenceLine,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts';
import { useAnalyticsData } from '../../hooks/useAnalyticsData';

const ROLE_COLORS: Record<string, string> = { INTERN: '#1a56db', SUPERVISOR: '#10b981', HR: '#f59e0b', ADMIN: '#8b5cf6' };
const ATTENDANCE_RANGE_COLORS: Record<string, string> = { '0-20%': '#ef4444', '21-40%': '#f97316', '41-60%': '#f59e0b', '61-80%': '#84cc16', '81-100%': '#10b981' };
const TASK_STATUS_COLORS: Record<string, string> = {
  PENDING: '#f59e0b',
  IN_PROGRESS: '#1a56db',
  IN_REVIEW: '#8b5cf6',
  VALIDATED: '#10b981',
  OVERDUE: '#ef4444',
  CANCELLED: '#6b7280',
};
/** Human-readable labels for task status strings returned by the API */
const TASK_STATUS_LABELS: Record<string, string> = {
  PENDING: 'TODO',
  IN_PROGRESS: 'In progress',
  IN_REVIEW: 'Completed',
  VALIDATED: 'Validated',
  OVERDUE: 'Overdue',
  CANCELLED: 'Cancelled',
};
const SCORE_RANGE_COLORS: Record<string, string> = { '0-20': '#ef4444', '21-40': '#f97316', '41-60': '#f59e0b', '61-80': '#84cc16', '81-100': '#10b981' };
const LEAVE_TYPE_COLORS: Record<string, string> = { SICK: '#ef4444', PERSONAL: '#f59e0b', ACADEMIC: '#1a56db', EMERGENCY: '#8b5cf6', OTHER: '#6b7280' };
const AUDIT_ACTION_COLORS: Record<string, string> = { CREATE: '#10b981', UPDATE: '#1a56db', DELETE: '#ef4444', LOGIN: '#8b5cf6', EXPORT: '#f59e0b' };

function NoData() {
  return <div className="flex h-[280px] items-center justify-center rounded-2xl bg-gray-50 text-sm text-gray-500">No data available yet for this section</div>;
}

function ChartSkeleton() {
  return <div className="h-[280px] animate-pulse rounded-2xl bg-gray-100" />;
}

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { data, loading } = useAnalyticsData();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Analytics</h1>

      <div className="mt-6 space-y-6">
        {/* Intro card */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-blue-800">
            📊 Welcome to the Analytics Center
          </h2>
          <p className="text-sm leading-relaxed text-blue-700">
            This section provides deep insights into every aspect of
            the SOLVIT AFRICA internship program. Use the sidebar to
            navigate between modules and explore real-time data on
            interns, supervisors, attendance, tasks, performance,
            feedback, and learning progress.
          </p>
        </div>

        {/* What you can analyze */}
        <div>
          <h3 className="mb-3 text-base font-semibold text-gray-700">
            What you can analyze in this system:
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">👥</div>
              <h4 className="mb-1 font-semibold text-gray-800">People & Users</h4>
              <p className="text-sm text-gray-500">
                Track total users, interns, supervisors and HR staff.
                Monitor registrations, role distribution,
                active vs inactive accounts, and user growth over time.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Users · Interns · Supervisors
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">🕐</div>
              <h4 className="mb-1 font-semibold text-gray-800">Attendance & Presence</h4>
              <p className="text-sm text-gray-500">
                Monitor daily check-ins and check-outs, calculate
                attendance rates per intern, detect absences,
                late arrivals, and generate monthly attendance reports.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Internship Ops · Attendance
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">✅</div>
              <h4 className="mb-1 font-semibold text-gray-800">Tasks & Projects</h4>
              <p className="text-sm text-gray-500">
                Analyze task completion rates, track overdue tasks,
                measure productivity per intern and per cohort,
                and visualize weekly progress trends.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Internship Ops · Tasks & Projects
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">📝</div>
              <h4 className="mb-1 font-semibold text-gray-800">Leave Requests</h4>
              <p className="text-sm text-gray-500">
                View all leave request statuses, pending approvals,
                most common leave types, and the impact of absences
                on overall internship progress.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Internship Ops · Leave Requests
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">⭐</div>
              <h4 className="mb-1 font-semibold text-gray-800">Performance & Evaluations</h4>
              <p className="text-sm text-gray-500">
                Review AI-generated performance scores, identify
                at-risk interns, compare cohort averages, and
                track individual improvement over time.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Internship Ops · Evaluations
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">💬</div>
              <h4 className="mb-1 font-semibold text-gray-800">Feedback & Reviews</h4>
              <p className="text-sm text-gray-500">
                Analyze supervisor feedback trends, self-assessment
                scores, peer reviews, and sentiment analysis
                across all evaluations submitted in the program.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Learning · Feedback
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">🎓</div>
              <h4 className="mb-1 font-semibold text-gray-800">Learning & Skills</h4>
              <p className="text-sm text-gray-500">
                Track skill development progress, learning path
                completion rates, badge achievements, and
                identify skill gaps across the entire intern cohort.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Learning · Learning Paths
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">📢</div>
              <h4 className="mb-1 font-semibold text-gray-800">Communications</h4>
              <p className="text-sm text-gray-500">
                Monitor announcement reach, message activity,
                notification delivery rates, and overall
                engagement with program communications.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Communication · Announcements
              </span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="mb-2 text-2xl">🔒</div>
              <h4 className="mb-1 font-semibold text-gray-800">Audit & Security</h4>
              <p className="text-sm text-gray-500">
                Review all system actions logged automatically:
                logins, data changes, exports, and deletions.
                Full traceability for compliance and security.
              </p>
              <span className="mt-3 block text-xs text-blue-600">
                → Navigate to: Reports & Data · Audit Log
              </span>
            </div>
          </div>
        </div>

        {/* Quick navigation buttons */}
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-gray-700">Quick Navigation</h3>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/app/dashboard')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white transition hover:bg-blue-700"
            >
              📊 Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/interns')}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
            >
              🎓 Interns
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/attendance')}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
            >
              🕐 Attendance
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/reports')}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
            >
              📈 Reports
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/leave-requests')}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
            >
              📝 Leave Requests
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/audit')}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
            >
              🔒 Audit Log
            </button>
          </div>
        </div>

        {/* ——— SECTION 1: User Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">👥 User Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Users by Role</h3>
              {loading ? <ChartSkeleton /> : data.usersByRole.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <RadialBarChart data={data.usersByRole.map((d) => ({ name: d.role, value: d.count, fill: ROLE_COLORS[d.role] ?? '#6b7280' }))} innerRadius="20%" outerRadius="90%">
                    <RadialBar dataKey="value" />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Legend />
                  </RadialBarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">User Growth (6 months)</h3>
              {loading ? <ChartSkeleton /> : data.userGrowth.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={data.userGrowth}>
                    <defs><linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a56db" stopOpacity={0.3} /><stop offset="100%" stopColor="#1a56db" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Area type="monotone" dataKey="newUsers" stroke="#1a56db" fill="url(#growthGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ——— SECTION 2: Attendance Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">🕐 Attendance Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Daily (14 days) — Present / Late / Absent</h3>
              {loading ? <ChartSkeleton /> : data.attendanceDaily.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={data.attendanceDaily.map((d) => ({ ...d, dateShort: d.date.slice(5).replace('-', '/') }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="dateShort" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} labelFormatter={(_, payload) => payload[0]?.payload?.date} />
                    <Area type="monotone" dataKey="present" stackId="attendance" stroke="#10b981" fill="#10b981" />
                    <Area type="monotone" dataKey="late" stackId="attendance" stroke="#f59e0b" fill="#f59e0b" />
                    <Area type="monotone" dataKey="absent" stackId="attendance" stroke="#ef4444" fill="#ef4444" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Attendance Rate Distribution</h3>
              {loading ? <ChartSkeleton /> : data.attendanceRateDistribution.length === 0 ? <NoData /> : (
                <>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={data.attendanceRateDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                      <Bar dataKey="internCount" name="Interns" radius={[4, 4, 0, 0]} label={{ position: 'top' }}>
                        {data.attendanceRateDistribution.map((entry) => (
                          <Cell key={entry.range} fill={ATTENDANCE_RANGE_COLORS[entry.range] ?? '#6b7280'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <p className="mt-2 text-center text-xs text-slate-500">Distribution of intern attendance rates</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ——— SECTION 3: Tasks Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">✅ Tasks & Projects Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Tasks by Status</h3>
              {loading ? <ChartSkeleton /> : data.taskStatusSummary.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.taskStatusSummary} layout="vertical" margin={{ left: 80 }}>
                    <XAxis type="number" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis
                      type="category"
                      dataKey="status"
                      width={110}
                      tick={{ fontSize: 12, fill: '#6b7280' }}
                      tickFormatter={(v: string) => TASK_STATUS_LABELS[v] ?? v}
                    />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {data.taskStatusSummary.map((entry) => (
                        <Cell key={entry.status} fill={TASK_STATUS_COLORS[entry.status] ?? '#6b7280'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Weekly Trend (6 weeks)</h3>
              {loading ? <ChartSkeleton /> : data.taskWeeklyTrend.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={data.taskWeeklyTrend.map((d) => ({ ...d, rate: d.assigned > 0 ? Math.round((d.completed / d.assigned) * 100) : 0 }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#6b7280' }} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Bar yAxisId="left" dataKey="assigned" name="Assigned" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="left" dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="rate" name="Completion %" stroke="#1a56db" strokeWidth={2} dot={{ r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ——— SECTION 4: Performance Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">⭐ Performance Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Score Distribution</h3>
              {loading ? <ChartSkeleton /> : data.performanceScoreDistribution.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.performanceScoreDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <ReferenceLine x="61-80" stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Target Zone', position: 'top' }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top' }}>
                      {data.performanceScoreDistribution.map((entry) => (
                        <Cell key={entry.range} fill={SCORE_RANGE_COLORS[entry.range] ?? '#6b7280'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">By Supervisor</h3>
              {loading ? <ChartSkeleton /> : data.performanceBySupervisor.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.performanceBySupervisor} layout="vertical" margin={{ left: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis type="category" dataKey="supervisorName" width={80} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <ReferenceLine x={70} stroke="#f59e0b" strokeDasharray="4 4" />
                    <Bar dataKey="avgScore" name="Avg Score" radius={[0, 4, 4, 0]} label={{ position: 'right' }}>
                      {data.performanceBySupervisor.map((entry) => (
                        <Cell key={entry.supervisorName} fill={entry.avgScore >= 80 ? '#10b981' : entry.avgScore >= 70 ? '#1a56db' : '#f59e0b'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ——— SECTION 5: Feedback Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">💬 Feedback & Evaluation Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Scores by Type</h3>
              {loading ? <ChartSkeleton /> : data.feedbackScoresByType.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={data.feedbackScoresByType.map((d) => ({ subject: d.type, A: d.avgRating, fullMark: 5 }))}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 5]} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Radar name="Avg Rating" dataKey="A" stroke="#1a56db" fill="#1a56db" fillOpacity={0.2} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Monthly Avg (6 months)</h3>
              {loading ? <ChartSkeleton /> : data.feedbackMonthlyAvg.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={data.feedbackMonthlyAvg}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <ReferenceLine y={3.5} stroke="#94a3b8" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="supervisor" name="Supervisor" stroke="#1a56db" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="self" name="Self" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="peer" name="Peer" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ——— SECTION 6: Leave Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">📝 Leave Requests Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Leave by Type</h3>
              {loading ? <ChartSkeleton /> : data.leaveByType.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={[...data.leaveByType].sort((a, b) => b.count - a.count)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Bar dataKey="count" name="Count" radius={[4, 4, 0, 0]} label={{ position: 'top' }}>
                      {data.leaveByType.map((entry) => (
                        <Cell key={entry.type} fill={LEAVE_TYPE_COLORS[entry.type] ?? '#6b7280'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Status Monthly (6 months)</h3>
              {loading ? <ChartSkeleton /> : data.leaveStatusMonthly.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.leaveStatusMonthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Bar dataKey="approved" name="Approved" stackId="leave" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="rejected" name="Rejected" stackId="leave" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" stackId="leave" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ——— SECTION 7: Learning Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">🎓 Learning Path Analytics</h2>
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            {loading ? <ChartSkeleton /> : data.learningCompletionByPath.length === 0 ? <NoData /> : (
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={data.learningCompletionByPath.map((d) => ({ ...d, pathShort: d.pathName.length > 18 ? d.pathName.slice(0, 18) + '…' : d.pathName }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="pathShort" tick={{ fontSize: 12, fill: '#6b7280' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#6b7280' }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 12, fill: '#6b7280' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} formatter={(value: unknown, name?: unknown) => [String(name) === 'enrolledCount' ? String(value) : (typeof value === 'number' ? value + '%' : String(value)), String(name) === 'enrolledCount' ? 'Enrolled' : 'Avg Completion %']} />
                  <Bar yAxisId="left" dataKey="enrolledCount" name="Enrolled" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="avgCompletion" name="Avg Completion %" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* ——— SECTION 8: Audit Analytics ——— */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-800">🔒 System Activity Analytics</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Actions by Type</h3>
              {loading ? <ChartSkeleton /> : data.auditActionsByType.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <RadialBarChart data={data.auditActionsByType.map((d) => ({ name: d.action, value: d.count, fill: AUDIT_ACTION_COLORS[d.action] ?? '#6b7280' }))} innerRadius="25%" outerRadius="85%">
                    <RadialBar dataKey="value" />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} />
                    <Legend />
                  </RadialBarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-medium text-slate-600">Daily Activity (7 days)</h3>
              {loading ? <ChartSkeleton /> : data.auditDailyActivity.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={data.auditDailyActivity.map((d) => ({ ...d, dateShort: d.date.slice(5).replace('-', '/') }))}>
                    <defs><linearGradient id="auditGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="dateShort" tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', color: '#fff', borderRadius: '8px' }} labelFormatter={(_, payload) => payload[0]?.payload?.date} />
                    <Area type="monotone" dataKey="actions" stroke="#8b5cf6" fill="url(#auditGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
