import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import {
  ClipboardList,
  ListTodo,
  MessageSquareText,
  TrendingUp,
  LayoutList,
  CalendarCheck,
  Activity,
} from 'lucide-react';
import {
  dashboardApi,
  evaluationsMeApi,
  feedbackApi,
  performanceApi,
  tasksApi,
} from '../../api/endpoints';
import { formatAiCompositeScore } from '../../utils/formatAiCompositeScore';

const BAR_COLORS = ['#2563eb', '#0ea5e9', '#6366f1', '#f59e0b'];

export type InternProfileStats = {
  loading: boolean;
  taskStats: {
    total: number;
    inProgress: number;
    overdue: number;
    completed: number;
    notStarted: number;
  } | null;
  evalTotal: number;
  feedbackTotal: number;
  attendance7: number;
  perfScore: number | null;
  atRisk: boolean;
};

const InternProfileStatsContext = createContext<InternProfileStats | null>(null);

export function InternProfileStatsProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [taskStats, setTaskStats] = useState<InternProfileStats['taskStats']>(null);
  const [evalTotal, setEvalTotal] = useState(0);
  const [feedbackTotal, setFeedbackTotal] = useState(0);
  const [attendance7, setAttendance7] = useState(0);
  const [perfScore, setPerfScore] = useState<number | null>(null);
  const [atRisk, setAtRisk] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      tasksApi.stats().then((r) => r.data).catch(() => null),
      evaluationsMeApi.listMe(0, 1).then((r) => r.data.totalElements ?? 0).catch(() => 0),
      feedbackApi
        .listMe(0)
        .then((r) => {
          const d = r.data as { totalElements?: number; content?: unknown[] };
          return d.totalElements ?? d.content?.length ?? 0;
        })
        .catch(() => 0),
      dashboardApi.kpis().then((r) => r.data).catch(() => ({})),
      performanceApi.listMe(3).then((r) => (Array.isArray(r.data) ? r.data : [])).catch(() => []),
    ])
      .then(([ts, et, ft, kpis, scores]) => {
        setTaskStats(ts);
        setEvalTotal(et);
        setFeedbackTotal(ft);
        setAttendance7(Number((kpis as Record<string, unknown>).attendanceCountLast7Days ?? 0));
        const latest = scores[0] as { overallScore?: number; atRisk?: boolean } | undefined;
        setPerfScore(typeof latest?.overallScore === 'number' ? latest.overallScore : null);
        setAtRisk(scores.some((s: { atRisk?: boolean }) => s.atRisk));
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      loading,
      taskStats,
      evalTotal,
      feedbackTotal,
      attendance7,
      perfScore,
      atRisk,
    }),
    [loading, taskStats, evalTotal, feedbackTotal, attendance7, perfScore, atRisk]
  );

  return (
    <InternProfileStatsContext.Provider value={value}>{children}</InternProfileStatsContext.Provider>
  );
}

function useInternProfileStats() {
  const ctx = useContext(InternProfileStatsContext);
  if (!ctx) throw new Error('useInternProfileStats must be used within InternProfileStatsProvider');
  return ctx;
}

export function InternProfileKpiSidebar() {
  const {
    loading,
    taskStats,
    evalTotal,
    feedbackTotal,
    attendance7,
    perfScore,
    atRisk,
  } = useInternProfileStats();

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-[var(--accent)]" />
        <h2 className="text-lg font-bold text-slate-900">Your analytics</h2>
      </div>
      <p className="text-sm text-slate-500">
        Personal metrics from your dashboard: tasks, attendance, evaluations, and performance.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-blue-50/90 to-white p-4 shadow-sm dark:from-blue-950/40 dark:to-[var(--surface)]">
          <CalendarCheck className="mb-2 h-5 w-5 text-[var(--accent)]" />
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{attendance7}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Days present (7d)</p>
          <Link to="/app/attendance" className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] hover:underline">
            Attendance →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-sky-50/80 to-white p-4 shadow-sm dark:from-sky-950/30 dark:to-[var(--surface)]">
          <ListTodo className="mb-2 h-5 w-5 text-sky-600 dark:text-sky-400" />
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{taskStats?.total ?? 0}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Your tasks</p>
          <Link to="/app/tasks" className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] hover:underline">
            Task board →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-violet-50/80 to-white p-4 shadow-sm">
          <ClipboardList className="mb-2 h-5 w-5 text-violet-600" />
          <p className="text-2xl font-bold text-slate-900">{evalTotal}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Evaluations</p>
          <Link to="/app/evaluations" className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] hover:underline">
            Open →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-amber-50/80 to-white p-4 shadow-sm">
          <MessageSquareText className="mb-2 h-5 w-5 text-amber-600" />
          <p className="text-2xl font-bold text-slate-900">{feedbackTotal}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Feedback received</p>
          <Link to="/app/feedback" className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] hover:underline">
            View →
          </Link>
        </div>
      </div>

      <div
        className={`rounded-xl border p-4 shadow-sm ${
          atRisk ? 'border-amber-200 bg-amber-50' : 'border-blue-100 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-950/25'
        }`}
      >
        <div className="flex items-start gap-3">
          <Activity
            className={`mt-0.5 h-5 w-5 shrink-0 ${atRisk ? 'text-amber-600' : 'text-[var(--accent)]'}`}
          />
          <div>
            <p className="text-sm font-semibold text-slate-900">Performance score</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatAiCompositeScore(perfScore)}
            </p>
            <p className={`mt-1 text-xs ${atRisk ? 'text-amber-800' : 'text-slate-700 dark:text-slate-300'}`}>
              {atRisk
                ? 'Follow-up suggested — check your report and tasks.'
                : 'You are on track. Keep up the good work.'}
            </p>
            <Link
              to="/app/intern/my-report"
              className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Full report →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InternTaskDistributionWide() {
  const { loading, taskStats } = useInternProfileStats();

  const chartData = useMemo(() => {
    if (!taskStats) return [];
    return [
      { label: 'Not started', value: taskStats.notStarted ?? 0 },
      { label: 'In progress', value: taskStats.inProgress ?? 0 },
      { label: 'Completed', value: taskStats.completed ?? 0 },
      { label: 'Overdue', value: taskStats.overdue ?? 0 },
    ];
  }, [taskStats]);

  const hasData = chartData.some((d) => d.value > 0);

  if (loading) {
    return (
      <div className="mt-8 w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-100" />
        <div className="mt-6 h-80 animate-pulse rounded-xl bg-slate-50" />
      </div>
    );
  }

  if (!taskStats || !hasData) {
    return (
      <div className="mt-8 w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <LayoutList className="mx-auto mb-2 h-10 w-10 text-slate-300" />
        <p className="font-medium text-slate-700">Task distribution</p>
        <p className="mt-1 text-sm text-slate-500">No task data yet — your assigned tasks will appear here.</p>
        <Link
          to="/app/tasks"
          className="mt-4 inline-block rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          style={{ background: 'var(--accent)' }}
        >
          Go to tasks
        </Link>
      </div>
    );
  }

  return (
    <section className="mt-8 w-full" aria-labelledby="intern-task-distribution-heading">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="intern-task-distribution-heading" className="text-xl font-bold text-slate-900 md:text-2xl">
              Task distribution
            </h2>
            <p className="mt-1 text-sm text-slate-500">Your tasks by status — full width overview.</p>
          </div>
          <Link
            to="/app/tasks"
            className="shrink-0 rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            style={{ background: 'var(--accent)' }}
          >
            Open task board
          </Link>
        </div>
        {taskStats.overdue > 0 && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>{taskStats.overdue}</strong> task(s) overdue — prioritize them on your board.
          </div>
        )}
        <div className="h-[320px] min-h-0 min-w-0 w-full md:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 16, right: 24, left: 8, bottom: 48 }}>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 13 }}
                interval={0}
                height={40}
                label={{
                  value: 'Status',
                  position: 'insideBottom',
                  offset: -4,
                  fill: '#64748b',
                  fontSize: 12,
                }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 13 }}
                width={44}
                label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
                labelStyle={{ fontWeight: 600 }}
              />
              <Bar dataKey="value" name="Tasks" radius={[8, 8, 0, 0]} maxBarSize={72}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
