import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { LogIn, UserX, CalendarClock, AlertTriangle, FileBarChart, QrCode, UserPlus } from 'lucide-react';
import * as adminAttendanceApi from '../../api/adminAttendanceApi';
import { tasksApi } from '../../api/endpoints';
import { api } from '../../api/client';
import * as usersApi from '../../api/usersApi';
import type { InternResponseDTO } from '../../types/users';
import type { Task } from '../../types';
import { localYmd, currentWeekMonFri, daysSince } from './hrDates';

type AlertItem = { id: string; label: string; priority: number; handlePath: string };

function presentLike(status: string) {
  return ['PRESENT', 'LATE', 'REMOTE', 'HALF_DAY', 'VALIDATED', 'EXCUSED', 'LEAVE'].includes(status);
}

function absentLike(status: string) {
  return status === 'ABSENT' || status === 'PENDING';
}

export default function HrDashboardAddon() {
  const navigate = useNavigate();
  const today = useMemo(() => localYmd(), []);

  const [checkedInNames, setCheckedInNames] = useState<string[]>([]);
  const [absentNames, setAbsentNames] = useState<string[]>([]);
  const [checkedInCount, setCheckedInCount] = useState<number | null>(null);
  const [absentCount, setAbsentCount] = useState<number | null>(null);
  const [pendingLeave, setPendingLeave] = useState<number | null>(null);
  const [overdueTasks, setOverdueTasks] = useState<number | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [weekBars, setWeekBars] = useState<{ label: string; rate: number }[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [alertsLoading, setAlertsLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [addFirst, setAddFirst] = useState('');
  const [addLast, setAddLast] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addUniversityId, setAddUniversityId] = useState('');
  const [addSupervisorId, setAddSupervisorId] = useState<number | ''>('');
  const [supervisors, setSupervisors] = useState<{ id: number; name: string }[]>([]);
  const [addSubmitting, setAddSubmitting] = useState(false);

  const loadLive = useCallback(async () => {
    setLiveLoading(true);
    try {
      const [combined, leaveRes, taskRes] = await Promise.all([
        adminAttendanceApi.listCombined({ date: today, limit: 500, page: 0 }).catch(() => null),
        api.get<{ content: unknown[] }>('/leave-requests/pending', { params: { page: 0, size: 100 } }).catch(() => ({ data: { content: [] } })),
        tasksApi.list({ status: 'OVERDUE', page: 0, size: 400 }).catch(() => ({ data: { content: [] as Task[] } })),
      ]);

      if (combined?.data) {
        const recs = combined.data.records ?? [];
        const present = recs.filter((r) => presentLike(r.status));
        const absent = recs.filter((r) => absentLike(r.status));
        setCheckedInNames(present.map((r) => `${r.firstName} ${r.lastName}`));
        setAbsentNames(absent.map((r) => `${r.firstName} ${r.lastName}`));
        setCheckedInCount(combined.data.stats?.present ?? present.length);
        setAbsentCount(combined.data.stats?.absent ?? absent.length);
      } else {
        setCheckedInNames([]);
        setAbsentNames([]);
        setCheckedInCount(null);
        setAbsentCount(null);
      }

      const leaveContent = leaveRes.data?.content ?? [];
      setPendingLeave(leaveContent.length);
      const tasks = (taskRes.data as { content?: Task[] })?.content ?? [];
      setOverdueTasks(tasks.length);
    } catch {
      setCheckedInCount(null);
      setAbsentCount(null);
      setPendingLeave(null);
      setOverdueTasks(null);
    } finally {
      setLiveLoading(false);
    }
  }, [today]);

  const loadChart = useCallback(async () => {
    setChartLoading(true);
    try {
      const { fromStr, toStr, monday } = currentWeekMonFri();
      const res = await adminAttendanceApi.analytics({ from: fromStr, to: toStr, includeCompleted: true });
      const trend = res.data.dailyTrend ?? [];
      const byWeekday: { label: string; rate: number }[] = [];
      for (let i = 0; i < 5; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const key = format(d, 'yyyy-MM-dd');
        const row = trend.find((t) => t.date === key);
        byWeekday.push({
          label: format(d, 'EEE'),
          rate: row?.attendanceRatePercent ?? 0,
        });
      }
      setWeekBars(byWeekday);
    } catch {
      setWeekBars([]);
    } finally {
      setChartLoading(false);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsLoading(true);
    try {
      const start = new Date();
      start.setDate(1);
      const fromStr = format(start, 'yyyy-MM-dd');
      const toStr = localYmd();

      const [analyticsRes, internsRes, leaveRes, tasksRes] = await Promise.all([
        adminAttendanceApi.analytics({ from: fromStr, to: toStr }).catch(() => null),
        usersApi.getInterns(undefined, true, undefined, 0, 500).catch(() => null),
        api
          .get<{ content: { id: number; createdAt?: string }[] }>('/leave-requests/pending', { params: { page: 0, size: 100 } })
          .catch(() => ({ data: { content: [] } })),
        tasksApi.list({ status: 'OVERDUE', page: 0, size: 400 }).catch(() => ({ data: { content: [] as Task[] } })),
      ]);

      const list: AlertItem[] = [];
      const byIntern = analyticsRes?.data.byIntern ?? [];
      byIntern
        .filter((i) => i.attendanceRatePercent < 70)
        .forEach((i) => {
          list.push({
            id: `att-${i.internId}`,
            label: `${i.firstName} ${i.lastName}: attendance ${Math.round(i.attendanceRatePercent)}% this month`,
            priority: 1,
            handlePath: '/app/attendance',
          });
        });

      const interns = internsRes?.data.content ?? [];
      interns
        .filter((i: InternResponseDTO) => !i.supervisorName)
        .forEach((i: InternResponseDTO) => {
          list.push({
            id: `nosup-${i.id}`,
            label: `${i.firstName} ${i.lastName}: no supervisor assigned`,
            priority: 2,
            handlePath: '/app/interns',
          });
        });

      const leaves = (leaveRes.data?.content ?? []).filter((l) => {
        const d = daysSince(l.createdAt);
        return d != null && d > 3;
      });
      leaves.forEach((l) => {
        list.push({
          id: `leave-${l.id}`,
          label: `Leave request #${l.id} pending over3 days`,
          priority: 3,
          handlePath: '/app/leave-requests',
        });
      });

      const tasks = (tasksRes.data as { content?: Task[] })?.content ?? [];
      const overdue5 = tasks.filter((t) => (t.daysOverdue ?? 0) > 5 || overdueMoreThanFiveDays(t.dueDate));
      overdue5.slice(0, 25).forEach((t) => {
        list.push({
          id: `task-${t.id}`,
          label: `${t.title} — overdue ${t.daysOverdue ?? '5+'} days (${t.assignedToName ?? 'assignee'})`,
          priority: 4,
          handlePath: '/app/tasks',
        });
      });

      list.sort((a, b) => a.priority - b.priority);
      setAlerts(list);
    } catch {
      setAlerts([]);
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLive();
    loadChart();
    loadAlerts();
  }, [loadLive, loadChart, loadAlerts]);

  useEffect(() => {
    usersApi.getSupervisors(undefined, true, 0, 200)
      .then((r) =>
        setSupervisors(
          (r.data.content ?? []).map((s) => ({
            id: s.id,
            name: `${s.firstName} ${s.lastName}`,
          }))
        )
      )
      .catch(() => setSupervisors([]));
  }, [addOpen]);

  const alertCount = alerts.length;

  const submitQuickIntern = async () => {
    if (!addFirst.trim() || !addLast.trim() || !addEmail.trim() || addPassword.length < 8 || !addUniversityId.trim()) {
      toast.error('Fill all required fields (password min 8 characters).');
      return;
    }
    setAddSubmitting(true);
    try {
      const created = await usersApi.createUser({
        firstName: addFirst.trim(),
        lastName: addLast.trim(),
        email: addEmail.trim(),
        password: addPassword,
        role: 'INTERN',
        universityId: addUniversityId.trim(),
      });
      const newId = created.data.id;
      if (addSupervisorId !== '') {
        await usersApi.assignInternToSupervisor(addSupervisorId, newId);
      }
      toast.success('Intern created');
      setAddOpen(false);
      setAddFirst('');
      setAddLast('');
      setAddEmail('');
      setAddPassword('');
      setAddUniversityId('');
      setAddSupervisorId('');
      loadLive();
      loadAlerts();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string }; status?: number } };
      toast.error(err.response?.data?.message ?? 'Could not create intern');
    } finally {
      setAddSubmitting(false);
    }
  };

  const maxBar = Math.max(1, ...weekBars.map((b) => b.rate));

  return (
    <div className="mt-10 space-y-10 border-t border-slate-200 pt-10 dark:border-slate-700">
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Today&apos;s live overview</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Snapshot from attendance, leave, and tasks (refreshes with the page).</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <OverviewCard
            title="Interns checked in today"
            value={checkedInCount}
            loading={liveLoading}
            icon={LogIn}
            iconClass="text-blue-600"
            tooltip={checkedInNames.length ? checkedInNames.join(', ') : undefined}
          />
          <OverviewCard
            title="Interns absent today"
            value={absentCount}
            loading={liveLoading}
            icon={UserX}
            iconClass="text-red-600"
            tooltip={absentNames.length ? absentNames.join(', ') : undefined}
            tone="danger"
          />
          <OverviewCard
            title="Pending leave requests"
            value={pendingLeave}
            loading={liveLoading}
            icon={CalendarClock}
            iconClass="text-amber-600"
            badge
          />
          <OverviewCard
            title="Tasks overdue (all interns)"
            value={overdueTasks}
            loading={liveLoading}
            icon={AlertTriangle}
            iconClass="text-orange-600"
            tone="warn"
          />
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Alerts requiring action</h2>
          {alertCount > 0 && (
            <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white">{alertCount}</span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Prioritized issues for HR follow-up. Use Handle to jump to the right screen.</p>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {alertsLoading ? (
            <p className="p-6 text-sm text-slate-500">Loading alerts…</p>
          ) : alerts.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No alerts match the current rules. Great job.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {alerts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm text-slate-800 dark:text-slate-200">{a.label}</span>
                  <button
                    type="button"
                    onClick={() => navigate(a.handlePath)}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Handle
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4 text-blue-600" />
            Add intern
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/leave-requests')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
          >
            <CalendarClock className="h-4 w-4 text-blue-600" />
            Process leave
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/attendance/scan-qr')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
          >
            <QrCode className="h-4 w-4 text-blue-600" />
            Scan QR
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/reports')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
          >
            <FileBarChart className="h-4 w-4 text-blue-600" />
            Generate report
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Attendance this week (Mon–Fri)</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">From attendance analytics for the current work week.</p>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {chartLoading ? (
            <p className="text-sm text-slate-500">Loading chart…</p>
          ) : weekBars.length === 0 ? (
            <p className="text-sm text-slate-500">No attendance trend data for this week.</p>
          ) : (
            <div className="flex h-40 items-end gap-3">
              {weekBars.map((b) => (
                <div key={b.label} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full max-w-[48px] rounded-t-md bg-blue-500 transition-all dark:bg-blue-600"
                    style={{ height: `${Math.max(8, (b.rate / maxBar) * 120)}px` }}
                    title={`${b.rate}%`}
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{b.label}</span>
                  <span className="text-[10px] text-slate-400">{Math.round(b.rate)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {addOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-slate-900/50" aria-label="Close" onClick={() => setAddOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Quick add intern</h3>
            <p className="mt-1 text-sm text-slate-500">Creates an intern account; optional supervisor assignment.</p>
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="First name" value={addFirst} onChange={(e) => setAddFirst(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800" />
                <input placeholder="Last name" value={addLast} onChange={(e) => setAddLast(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800" />
              </div>
              <input placeholder="Email" type="email" value={addEmail} onChange={(e) => setAddEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800" />
              <input placeholder="Password (min 8)" type="password" value={addPassword} onChange={(e) => setAddPassword(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800" />
              <input placeholder="University ID" value={addUniversityId} onChange={(e) => setAddUniversityId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800" />
              <select
                value={addSupervisorId === '' ? '' : String(addSupervisorId)}
                onChange={(e) => setAddSupervisorId(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
              >
                <option value="">Supervisor (optional)</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-600">Cancel</button>
              <button type="button" disabled={addSubmitting} onClick={() => void submitQuickIntern()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                {addSubmitting ? 'Saving…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function overdueMoreThanFiveDays(due?: string | null) {
  if (!due) return false;
  try {
    const d = parseISO(due);
    const diff = (Date.now() - d.getTime()) / (24 * 60 * 60 * 1000);
    return diff > 5;
  } catch {
    return false;
  }
}

function OverviewCard({
  title,
  value,
  loading,
  icon: Icon,
  iconClass,
  tooltip,
  tone,
  badge,
}: {
  title: string;
  value: number | null;
  loading: boolean;
  icon: typeof LogIn;
  iconClass: string;
  tooltip?: string;
  tone?: 'danger' | 'warn';
  badge?: boolean;
}) {
  const border =
    tone === 'danger' ? 'border-red-200 dark:border-red-900/50' : tone === 'warn' ? 'border-orange-200 dark:border-orange-900/50' : 'border-slate-200 dark:border-slate-700';
  return (
    <div
      className={`rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900 ${border}`}
      title={tooltip}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
        <Icon className={`h-5 w-5 shrink-0 ${iconClass}`} />
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
        {loading ? <span className="text-slate-400">…</span> : value ?? '—'}
      </p>
      {badge && value != null && value > 0 && (
        <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">{value} open</span>
      )}
    </div>
  );
}
