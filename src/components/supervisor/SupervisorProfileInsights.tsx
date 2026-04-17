import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Users, ListTodo, MessageSquareText, ClipboardList, TrendingUp, LayoutList } from 'lucide-react';
import { evaluationsApi, feedbackApi, supervisorScopeApi, tasksApi } from '../../api/endpoints';

const BAR_COLORS = ['#1a56db', '#2563eb', '#7c3aed', '#0ea5e9'];

export type SupervisorProfileStats = {
  loading: boolean;
  internCount: number;
  taskStats: {
    total: number;
    inProgress: number;
    overdue: number;
    completed: number;
    notStarted: number;
  } | null;
  feedbackTotal: number;
  evalTotal: number;
};

const SupervisorProfileStatsContext = createContext<SupervisorProfileStats | null>(null);

export function SupervisorProfileStatsProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [internCount, setInternCount] = useState(0);
  const [taskStats, setTaskStats] = useState<SupervisorProfileStats['taskStats']>(null);
  const [feedbackTotal, setFeedbackTotal] = useState(0);
  const [evalTotal, setEvalTotal] = useState(0);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      supervisorScopeApi.interns().then((r) => r.data?.length ?? 0).catch(() => 0),
      tasksApi.stats().then((r) => r.data).catch(() => null),
      feedbackApi.listSent(0).then((r) => r.data.totalElements ?? (r.data.content?.length ?? 0)).catch(() => 0),
      evaluationsApi.list({ page: 0, size: 1 }).then((r) => r.data.totalElements ?? 0).catch(() => 0),
    ])
      .then(([ic, ts, ft, et]) => {
        setInternCount(ic);
        setTaskStats(ts);
        setFeedbackTotal(ft);
        setEvalTotal(et);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      loading,
      internCount,
      taskStats,
      feedbackTotal,
      evalTotal,
    }),
    [loading, internCount, taskStats, feedbackTotal, evalTotal]
  );

  return (
    <SupervisorProfileStatsContext.Provider value={value}>{children}</SupervisorProfileStatsContext.Provider>
  );
}

function useSupervisorProfileStats() {
  const ctx = useContext(SupervisorProfileStatsContext);
  if (!ctx) {
    throw new Error('useSupervisorProfileStats must be used within SupervisorProfileStatsProvider');
  }
  return ctx;
}

/** Right column: KPI cards + overdue alert only (no chart). */
export function SupervisorProfileKpiSidebar() {
  const { loading, internCount, taskStats, feedbackTotal, evalTotal } = useSupervisorProfileStats();

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-[#1a56db]" />
        <h2 className="text-lg font-bold text-slate-900">Supervision overview</h2>
      </div>
      <p className="text-sm text-slate-500">
        Performance indicators for your assigned interns and tasks. Data is scoped to your account only.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
          <Users className="mb-2 h-5 w-5 text-[#1a56db]" />
          <p className="text-2xl font-bold text-slate-900">{internCount}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Assigned interns</p>
          <Link to="/app/my-interns" className="mt-2 inline-block text-xs font-semibold text-[#1a56db] hover:underline">
            View list →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
          <ListTodo className="mb-2 h-5 w-5 text-emerald-600" />
          <p className="text-2xl font-bold text-slate-900">{taskStats?.total ?? 0}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Active tasks</p>
          <Link to="/app/tasks" className="mt-2 inline-block text-xs font-semibold text-[#1a56db] hover:underline">
            Task board →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
          <MessageSquareText className="mb-2 h-5 w-5 text-violet-600" />
          <p className="text-2xl font-bold text-slate-900">{feedbackTotal}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Feedback sent</p>
          <Link to="/app/supervisor/feedback/history" className="mt-2 inline-block text-xs font-semibold text-[#1a56db] hover:underline">
            History →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
          <ClipboardList className="mb-2 h-5 w-5 text-amber-600" />
          <p className="text-2xl font-bold text-slate-900">{evalTotal}</p>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Evaluations</p>
          <Link to="/app/evaluations" className="mt-2 inline-block text-xs font-semibold text-[#1a56db] hover:underline">
            Open →
          </Link>
        </div>
      </div>

      {taskStats && (taskStats.overdue ?? 0) > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>{taskStats.overdue}</strong> task(s) overdue — review them on the{' '}
          <Link to="/app/tasks" className="font-semibold underline">
            task board
          </Link>
          .
        </div>
      )}
    </div>
  );
}

/** Full-width block below the main grid: large Task distribution chart only. */
export function SupervisorTaskDistributionWide() {
  const { loading, taskStats } = useSupervisorProfileStats();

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
        <p className="mt-1 text-sm text-slate-500">No task data to display yet.</p>
      </div>
    );
  }

  return (
    <section className="mt-8 w-full" aria-labelledby="task-distribution-heading">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="task-distribution-heading" className="text-xl font-bold text-slate-900 md:text-2xl">
              Task distribution
            </h2>
            <p className="mt-1 text-sm text-slate-500">Breakdown of your supervised tasks by status.</p>
          </div>
          <Link
            to="/app/tasks"
            className="shrink-0 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a56db]/90"
          >
            Open task board
          </Link>
        </div>
        <div className="h-[320px] min-h-0 min-w-0 w-full md:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 16, right: 24, left: 8, bottom: 48 }}>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 13 }}
                interval={0}
                height={40}
                label={{ value: 'Status', position: 'insideBottom', offset: -4, fill: '#64748b', fontSize: 12 }}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 13 }} width={44} label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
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
