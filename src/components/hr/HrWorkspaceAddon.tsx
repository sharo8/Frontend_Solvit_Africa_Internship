import { useCallback, useEffect, useMemo, useState } from 'react';
import * as adminAttendanceApi from '../../api/adminAttendanceApi';
import type { AttendanceInternSummaryDto } from '../../api/adminAttendanceApi';
import { useNavigate } from 'react-router-dom';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';
import toast from 'react-hot-toast';
import { api } from '../../api/client';
import { leaveApi, tasksApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import type { InternResponseDTO, SupervisorResponseDTO } from '../../types/users';
import type { LeaveRequest, Task } from '../../types';
import AvatarInitials from '../admin/shared/AvatarInitials';

function loadColor(count: number) {
  if (count < 8) return 'bg-emerald-500';
  if (count <= 12) return 'bg-amber-500';
  return 'bg-red-500';
}

export default function HrWorkspaceAddon() {
  const navigate = useNavigate();
  const [interns, setInterns] = useState<InternResponseDTO[]>([]);
  const [supervisors, setSupervisors] = useState<SupervisorResponseDTO[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [analyticsInterns, setAnalyticsInterns] = useState<AttendanceInternSummaryDto[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [assignSelections, setAssignSelections] = useState<Record<number, number | ''>>({});
  const [rebalance, setRebalance] = useState<{ supervisor: SupervisorResponseDTO } | null>(null);
  const [rebalanceInternId, setRebalanceInternId] = useState<number | ''>('');
  const [rebalanceTargetSup, setRebalanceTargetSup] = useState<number | ''>('');

  const [extendIntern, setExtendIntern] = useState<InternResponseDTO | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [extendSaving, setExtendSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const start = new Date();
      start.setDate(1);
      const fromStr = format(start, 'yyyy-MM-dd');
      const toStr = format(new Date(), 'yyyy-MM-dd');

      const [intRes, supRes, taskRes, anRes, pendRes] = await Promise.all([
        usersApi.getInterns(undefined, true, undefined, 0, 500).catch(() => null),
        usersApi.getSupervisors(undefined, true, 0, 200).catch(() => null),
        tasksApi.list({ page: 0, size: 600 }).catch(() => ({ data: { content: [] as Task[] } })),
        adminAttendanceApi.analytics({ from: fromStr, to: toStr }).catch(() => ({ data: { byIntern: [] as AttendanceInternSummaryDto[] } })),
        api.get<{ content: LeaveRequest[] }>('/leave-requests/pending', { params: { page: 0, size: 100 } }).catch(() => ({ data: { content: [] } })),
      ]);

      setInterns(intRes?.data.content ?? []);
      setSupervisors(supRes?.data.content ?? []);
      setTasks((taskRes.data as { content?: Task[] })?.content ?? []);
      setAnalyticsInterns(anRes.data.byIntern ?? []);
      setPendingLeaves(pendRes.data?.content ?? []);
    } catch {
      toast.error('Could not load HR workspace data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const needSetup = useMemo(() => interns.filter((i) => !i.supervisorName), [interns]);

  const expiringSoon = useMemo(() => {
    const now = new Date();
    return interns
      .filter((i) => {
        if (!i.internshipEndDate) return false;
        try {
          const end = parseISO(i.internshipEndDate);
          const days = differenceInCalendarDays(end, now);
          return days >= 0 && days <= 30;
        } catch {
          return false;
        }
      })
      .sort((a, b) => {
        const da = a.internshipEndDate ? parseISO(a.internshipEndDate).getTime() : 0;
        const db = b.internshipEndDate ? parseISO(b.internshipEndDate).getTime() : 0;
        return da - db;
      });
  }, [interns]);

  const workloadRows = useMemo(() => {
    return supervisors.map((s) => {
      const supInterns = interns.filter((i) => i.supervisorName === `${s.firstName} ${s.lastName}`);
      const count = supInterns.length;
      const taskCount = tasks.filter(
        (t) => t.supervisorName === `${s.firstName} ${s.lastName}` || t.supervisor?.id === s.id
      ).length;
      const rates = analyticsInterns
        .filter((row) => row.supervisorName === `${s.firstName} ${s.lastName}`)
        .map((r) => r.attendanceRatePercent);
      const avgAtt =
        rates.length > 0 ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null;
      return { supervisor: s, count, taskCount, avgAtt };
    });
  }, [supervisors, interns, tasks, analyticsInterns]);

  const assignSupervisor = async (internId: number, supId: number | '') => {
    if (supId === '') return;
    try {
      await usersApi.assignInternToSupervisor(supId, internId);
      toast.success('Supervisor assigned');
      setAssignSelections((m) => ({ ...m, [internId]: '' }));
      await refresh();
    } catch {
      toast.error('Assignment failed');
    }
  };

  const submitRebalance = async () => {
    if (rebalance == null || rebalanceInternId === '' || rebalanceTargetSup === '') return;
    try {
      await usersApi.assignInternToSupervisor(rebalanceTargetSup, rebalanceInternId);
      toast.success('Intern reassigned');
      setRebalance(null);
      setRebalanceInternId('');
      setRebalanceTargetSup('');
      await refresh();
    } catch {
      toast.error('Reassign failed');
    }
  };

  const submitExtend = async () => {
    if (!extendIntern || !extendDate) return;
    setExtendSaving(true);
    try {
      await usersApi.extendInternship(extendIntern.id, extendDate);
      toast.success('Contract extended');
      setExtendIntern(null);
      setExtendDate('');
      await refresh();
    } catch {
      toast.error('Extend failed');
    } finally {
      setExtendSaving(false);
    }
  };

  const approveLeave = async (id: number) => {
    try {
      await leaveApi.approve(id);
      toast.success('Approved');
      await refresh();
    } catch {
      toast.error('Approve failed');
    }
  };

  const rejectLeave = async (id: number) => {
    try {
      await leaveApi.reject(id, 'Rejected from HR workspace');
      toast.success('Rejected');
      await refresh();
    } catch {
      toast.error('Reject failed');
    }
  };

  if (loading && interns.length === 0 && supervisors.length === 0) {
    return (
      <div className="mt-10 border-t border-slate-200 pt-10 dark:border-slate-700">
        <p className="text-sm text-slate-500">Loading HR operations…</p>
      </div>
    );
  }

  return (
    <div className="mt-10 space-y-10 border-t border-slate-200 pt-10 dark:border-slate-700">
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Intern onboarding pipeline</h2>
          {needSetup.length > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
              {needSetup.length} interns need setup
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Recently active interns without a supervisor assignment.</p>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {needSetup.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">All tracked interns have a supervisor.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {needSetup.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                  <AvatarInitials firstName={i.firstName} lastName={i.lastName} profilePhotoUrl={i.profilePhotoUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 dark:text-white">{i.firstName} {i.lastName}</p>
                    <p className="text-xs text-slate-500">Created {i.createdAt ? format(parseISO(i.createdAt), 'd MMM yyyy') : '—'}</p>
                  </div>
                  <select
                    value={assignSelections[i.id] === undefined ? '' : String(assignSelections[i.id])}
                    onChange={(e) => {
                      const v = e.target.value === '' ? '' : Number(e.target.value);
                      setAssignSelections((m) => ({ ...m, [i.id]: v }));
                    }}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
                  >
                    <option value="">Select supervisor</option>
                    {supervisors.map((s) => (
                      <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void assignSupervisor(i.id, assignSelections[i.id] ?? '')}
                    disabled={assignSelections[i.id] === '' || assignSelections[i.id] === undefined}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Assign
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Supervisor workload balance</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Load by intern count; tasks where this supervisor is accountable.</p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/80">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Supervisor</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Interns</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Tasks</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Avg attendance %</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Load</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {workloadRows.map((row) => (
                <tr key={row.supervisor.id}>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{row.supervisor.firstName} {row.supervisor.lastName}</td>
                  <td className="px-4 py-3">{row.count}</td>
                  <td className="px-4 py-3">{row.taskCount}</td>
                  <td className="px-4 py-3">{row.avgAtt != null ? `${row.avgAtt}%` : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className={`h-full ${loadColor(row.count)}`} style={{ width: `${Math.min(100, (row.count / 15) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setRebalance({ supervisor: row.supervisor })}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Rebalance
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Internship timeline</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Contracts ending within the next 30 days.</p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {expiringSoon.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No internships ending in this window.</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Name</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Supervisor</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">End date</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Days left</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {expiringSoon.map((i) => {
                  const end = i.internshipEndDate ? parseISO(i.internshipEndDate) : null;
                  const daysLeft = end ? differenceInCalendarDays(end, new Date()) : null;
                  return (
                    <tr key={i.id}>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{i.firstName} {i.lastName}</td>
                      <td className="px-4 py-3">{i.supervisorName ?? '—'}</td>
                      <td className="px-4 py-3">{i.internshipEndDate ? format(end!, 'd MMM yyyy') : '—'}</td>
                      <td className="px-4 py-3">{daysLeft != null ? daysLeft : '—'}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setExtendIntern(i);
                            setExtendDate(i.internshipEndDate?.slice(0, 10) ?? '');
                          }}
                          className="rounded-lg border border-blue-200 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950/40"
                        >
                          Extend
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Leave requests board</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pending queue and a placeholder for weekly processed items (no list API yet).</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Pending</h3>
            <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto">
              {pendingLeaves.length === 0 ? (
                <li className="text-sm text-slate-500">No pending requests.</li>
              ) : (
                pendingLeaves.map((lr) => (
                  <li key={lr.id} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <p className="text-xs font-medium text-slate-500">Request #{lr.id}</p>
                    <p className="text-sm text-slate-800 dark:text-slate-200">{lr.leaveType} · {lr.startDate} → {lr.endDate}</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => void approveLeave(lr.id)} className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-700">Approve</button>
                      <button type="button" onClick={() => void rejectLeave(lr.id)} className="rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300">Reject</button>
                      <button type="button" onClick={() => navigate('/app/leave-requests')} className="text-xs font-semibold text-blue-600 hover:underline">Open page</button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-900/50">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Processed this week</h3>
            <p className="mt-2 text-sm text-slate-500">
              Historical leave rows by week are not exposed on a dedicated endpoint yet. Use the main Leave requests page for full history.
            </p>
            <button
              type="button"
              onClick={() => navigate('/app/leave-requests')}
              className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
            >
              Go to leave requests
            </button>
          </div>
        </div>
      </section>

      {rebalance && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-slate-900/50" aria-label="Close" onClick={() => setRebalance(null)} />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Rebalance — {rebalance.supervisor.firstName} {rebalance.supervisor.lastName}</h3>
            <p className="mt-1 text-sm text-slate-500">Pick an intern currently under this supervisor and reassign.</p>
            <div className="mt-4 space-y-3">
              <select
                value={rebalanceInternId === '' ? '' : String(rebalanceInternId)}
                onChange={(e) => setRebalanceInternId(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
              >
                <option value="">Intern to move</option>
                {interns
                  .filter((i) => i.supervisorName === `${rebalance.supervisor.firstName} ${rebalance.supervisor.lastName}`)
                  .map((i) => (
                    <option key={i.id} value={i.id}>{i.firstName} {i.lastName}</option>
                  ))}
              </select>
              <select
                value={rebalanceTargetSup === '' ? '' : String(rebalanceTargetSup)}
                onChange={(e) => setRebalanceTargetSup(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
              >
                <option value="">New supervisor</option>
                {supervisors
                  .filter((s) => s.id !== rebalance.supervisor.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                  ))}
              </select>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setRebalance(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-600">Cancel</button>
              <button type="button" onClick={() => void submitRebalance()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save</button>
            </div>
          </div>
        </div>
      )}

      {extendIntern && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-slate-900/50" aria-label="Close" onClick={() => setExtendIntern(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Extend contract</h3>
            <p className="mt-1 text-sm text-slate-500">{extendIntern.firstName} {extendIntern.lastName}</p>
            <label className="mt-4 block text-sm font-medium text-slate-700 dark:text-slate-300">New end date</label>
            <input type="date" value={extendDate} onChange={(e) => setExtendDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800" />
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setExtendIntern(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-600">Cancel</button>
              <button type="button" disabled={extendSaving} onClick={() => void submitExtend()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
