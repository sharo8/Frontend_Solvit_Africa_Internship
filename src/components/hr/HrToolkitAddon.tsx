import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, startOfWeek } from 'date-fns';
import toast from 'react-hot-toast';
import { Check, X, Eye, RefreshCw, Users, Download, Link2 } from 'lucide-react';
import * as usersApi from '../../api/usersApi';
import type { InternResponseDTO } from '../../types/users';
import type { UserStatsDTO } from '../../types/users';

const CHECKLIST_STORAGE = 'hr-checklist-week-v1';

const CHECKLIST_ITEMS = [
  'Onboard new interns with email and university ID',
  'Match each intern to a supervisor',
  'Reassign from Supervisors view when teams shift',
  'Process leave requests on time',
  'Spot-check attendance and QR scans',
];

function currentWeekKey(): string {
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
  return format(monday, 'yyyy-MM-dd');
}

function loadChecklist(): boolean[] {
  const week = currentWeekKey();
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE);
    if (!raw) return CHECKLIST_ITEMS.map(() => false);
    const parsed = JSON.parse(raw) as { week?: string; done?: boolean[] };
    if (parsed.week !== week || !Array.isArray(parsed.done) || parsed.done.length !== CHECKLIST_ITEMS.length) {
      return CHECKLIST_ITEMS.map(() => false);
    }
    return parsed.done;
  } catch {
    return CHECKLIST_ITEMS.map(() => false);
  }
}

function saveChecklist(done: boolean[]) {
  localStorage.setItem(
    CHECKLIST_STORAGE,
    JSON.stringify({ week: currentWeekKey(), done })
  );
}

type Perm = 'yes' | 'no' | 'read';

const PERMISSION_ROWS: { action: string; hr: Perm; sup: Perm; admin: Perm }[] = [
  { action: 'Create user', hr: 'read', sup: 'no', admin: 'yes' },
  { action: 'Edit user', hr: 'read', sup: 'no', admin: 'yes' },
  { action: 'Delete user', hr: 'no', sup: 'no', admin: 'yes' },
  { action: 'Reset password', hr: 'no', sup: 'no', admin: 'yes' },
  { action: 'Assign intern to supervisor', hr: 'yes', sup: 'no', admin: 'yes' },
  { action: 'Create task', hr: 'read', sup: 'yes', admin: 'yes' },
  { action: 'Validate task', hr: 'no', sup: 'yes', admin: 'yes' },
  { action: 'Mark attendance', hr: 'read', sup: 'yes', admin: 'yes' },
  { action: 'Generate report', hr: 'yes', sup: 'read', admin: 'yes' },
];

function PermCell({ v }: { v: Perm }) {
  if (v === 'yes') return <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Yes" />;
  if (v === 'no') return <X className="mx-auto h-4 w-4 text-red-500" aria-label="No" />;
  return <Eye className="mx-auto h-4 w-4 text-amber-600" aria-label="Read-only or partial" />;
}

export default function HrToolkitAddon() {
  const navigate = useNavigate();
  const [checked, setChecked] = useState<boolean[]>(() => loadChecklist());

  const [interns, setInterns] = useState<InternResponseDTO[]>([]);
  const [bulkSelected, setBulkSelected] = useState<Set<number>>(new Set());
  const [bulkSupervisorId, setBulkSupervisorId] = useState<number | ''>('');
  const [bulkWorking, setBulkWorking] = useState(false);

  const [stats, setStats] = useState<UserStatsDTO | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [internsNoSup, setInternsNoSup] = useState<number | null>(null);
  const [supNoInterns, setSupNoInterns] = useState<number | null>(null);

  useEffect(() => {
    setChecked(loadChecklist());
  }, []);

  const doneCount = checked.filter(Boolean).length;

  const toggleItem = (idx: number) => {
    const next = checked.map((c, i) => (i === idx ? !c : c));
    setChecked(next);
    saveChecklist(next);
  };

  const markAll = () => {
    const next = CHECKLIST_ITEMS.map(() => true);
    setChecked(next);
    saveChecklist(next);
  };

  const resetWeek = () => {
    const next = CHECKLIST_ITEMS.map(() => false);
    setChecked(next);
    saveChecklist(next);
  };

  const loadInternsAndSup = useCallback(async () => {
    const [intRes, supRes] = await Promise.all([
      usersApi.getInterns(undefined, true, undefined, 0, 500).catch(() => null),
      usersApi.getSupervisors(undefined, true, 0, 200).catch(() => null),
    ]);
    const list = intRes?.data.content ?? [];
    setInterns(list);
    const sups = supRes?.data.content ?? [];
    const noSup = list.filter((i) => !i.supervisorName).length;
    setInternsNoSup(noSup);
    const idle = sups.filter((s) => (s.assignedInternsCount ?? 0) === 0).length;
    setSupNoInterns(idle);
  }, []);

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const r = await usersApi.getUserStats();
      setStats(r.data);
      await loadInternsAndSup();
    } catch {
      setStats(null);
      setInternsNoSup(null);
      setSupNoInterns(null);
    } finally {
      setHealthLoading(false);
    }
  }, [loadInternsAndSup]);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const [supervisorOptions, setSupervisorOptions] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    usersApi
      .getSupervisors(undefined, true, 0, 200)
      .then((r) =>
        setSupervisorOptions(
          (r.data.content ?? []).map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}` }))
        )
      )
      .catch(() => setSupervisorOptions([]));
  }, []);

  const toggleBulk = (id: number) => {
    setBulkSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const runBulkAssign = async () => {
    if (bulkSupervisorId === '' || bulkSelected.size === 0) {
      toast.error('Select interns and a supervisor');
      return;
    }
    setBulkWorking(true);
    try {
      for (const id of bulkSelected) {
        await usersApi.assignInternToSupervisor(bulkSupervisorId, id);
      }
      toast.success(`Assigned ${bulkSelected.size} intern(s)`);
      setBulkSelected(new Set());
      setBulkSupervisorId('');
      await loadInternsAndSup();
    } catch {
      toast.error('Bulk assign failed partway — refresh and retry');
    } finally {
      setBulkWorking(false);
    }
  };

  const exportInternsCsv = () => {
    if (interns.length === 0) {
      toast.error('No intern data loaded');
      return;
    }
    const headers = ['firstName', 'lastName', 'email', 'supervisor', 'internshipStart', 'internshipEnd'];
    const rows = interns.map((i) =>
      [i.firstName, i.lastName, i.email, i.supervisorName ?? '', i.internshipStartDate ?? '', i.internshipEndDate ?? '']
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interns-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV downloaded');
  };

  const activeRatio =
    stats && stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : null;

  return (
    <div className="mt-10 space-y-10 border-t border-slate-200 pt-10 dark:border-slate-700">
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Checklist tracker</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Progress resets each Monday (stored in this browser).</p>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="h-2 flex-1 min-w-[120px] overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${(doneCount / CHECKLIST_ITEMS.length) * 100}%` }}
              />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {doneCount}/{CHECKLIST_ITEMS.length} done this week
            </span>
            <button type="button" onClick={markAll} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-600">
              Mark all done
            </button>
            <button type="button" onClick={resetWeek} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-600">
              Reset week
            </button>
          </div>
          <ul className="space-y-2">
            {CHECKLIST_ITEMS.map((label, idx) => (
              <li key={label}>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-transparent px-2 py-2 hover:border-blue-200 hover:bg-blue-50/50 dark:hover:border-blue-900 dark:hover:bg-blue-950/20">
                  <input
                    type="checkbox"
                    checked={checked[idx] ?? false}
                    onChange={() => toggleItem(idx)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span className="text-sm text-slate-800 dark:text-slate-200">{label}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Bulk operations</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Bulk assign supervisor</h3>
            <p className="mt-1 text-xs text-slate-500">Select interns, choose supervisor, assign sequentially.</p>
            <select
              value={bulkSupervisorId === '' ? '' : String(bulkSupervisorId)}
              onChange={(e) => setBulkSupervisorId(e.target.value === '' ? '' : Number(e.target.value))}
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
            >
              <option value="">Supervisor</option>
              {supervisorOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <div className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-100 p-2 dark:border-slate-800">
              {interns.length === 0 ? (
                <p className="text-xs text-slate-500">No interns loaded.</p>
              ) : (
                interns.map((i) => (
                  <label key={i.id} className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={bulkSelected.has(i.id)} onChange={() => toggleBulk(i.id)} />
                    <span>{i.firstName} {i.lastName}</span>
                  </label>
                ))
              )}
            </div>
            <button
              type="button"
              disabled={bulkWorking}
              onClick={() => void runBulkAssign()}
              className="mt-3 w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {bulkWorking ? 'Assigning…' : 'Assign selected'}
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-white">
              <Download className="h-4 w-4 text-blue-600" />
              Export interns list
            </h3>
            <p className="mt-1 text-xs text-slate-500">CSV of active interns (name, email, supervisor, contract dates).</p>
            <button
              type="button"
              onClick={exportInternsCsv}
              className="mt-4 w-full rounded-lg border border-slate-300 py-2 text-sm font-semibold dark:border-slate-600"
            >
              Download CSV
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-white">
              <Link2 className="h-4 w-4 text-blue-600" />
              Export attendance report
            </h3>
            <p className="mt-1 text-xs text-slate-500">Opens Reports to build an attendance export.</p>
            <button
              type="button"
              onClick={() => navigate('/app/reports')}
              className="mt-4 w-full rounded-lg border border-slate-300 py-2 text-sm font-semibold dark:border-slate-600"
            >
              Open reports
            </button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Permission reference</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Summary matrix (HR vs supervisor vs admin). Icons: allowed, blocked, read/partial.</p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/80">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Action</th>
                <th className="px-4 py-3 text-center font-medium text-slate-600 dark:text-slate-300">HR</th>
                <th className="px-4 py-3 text-center font-medium text-slate-600 dark:text-slate-300">Supervisor</th>
                <th className="px-4 py-3 text-center font-medium text-slate-600 dark:text-slate-300">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {PERMISSION_ROWS.map((row) => (
                <tr key={row.action}>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{row.action}</td>
                  <td className="px-4 py-3"><PermCell v={row.hr} /></td>
                  <td className="px-4 py-3"><PermCell v={row.sup} /></td>
                  <td className="px-4 py-3"><PermCell v={row.admin} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">System health snapshot</h2>
          <button
            type="button"
            onClick={() => void refreshHealth()}
            disabled={healthLoading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-600"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
              <Users className="h-4 w-4" />
              Total users
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats?.total ?? '—'}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase text-slate-500">Active / inactive</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {stats ? `${stats.active} / ${stats.inactive}` : '—'}
            </p>
            {activeRatio != null && <p className="mt-1 text-xs text-slate-500">{activeRatio}% active</p>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase text-slate-500">Interns without supervisor</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{internsNoSup ?? '—'}</p>
            <p className="mt-1 text-xs text-slate-500">Group/project coverage not in user stats API.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase text-slate-500">Supervisors with no interns</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{supNoInterns ?? '—'}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
