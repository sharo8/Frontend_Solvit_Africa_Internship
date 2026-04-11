import { useMemo } from 'react';
import type { Task } from '../../types';
import { addWeeks, format, parseISO, startOfWeek, subWeeks } from 'date-fns';

type InternAgg = {
  key: string;
  name: string;
  tasks: Task[];
};

function completionRate(tasks: Task[]) {
  const total = tasks.filter((t) => t.status !== 'CANCELLED').length;
  if (!total) return 0;
  const done = tasks.filter((t) => t.status === 'VALIDATED').length;
  return Math.round((done / total) * 100);
}

function punctuality(tasks: Task[]) {
  const done = tasks.filter((t) => t.status === 'VALIDATED' && t.dueDate && t.completedAt);
  if (!done.length) return 0;
  let onTime = 0;
  for (const t of done) {
    const due = parseISO(t.dueDate!);
    const comp = parseISO(t.completedAt!);
    if (comp <= due || format(comp, 'yyyy-MM-dd') === format(due, 'yyyy-MM-dd')) onTime++;
  }
  return Math.round((onTime / done.length) * 100);
}

function weeklySpark(tasks: Task[]) {
  const now = new Date();
  const buckets: number[] = [];
  for (let i = 3; i >= 0; i--) {
    const wStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
    const wEnd = addWeeks(wStart, 1);
    const n = tasks.filter((t) => {
      if (t.status !== 'VALIDATED' || !t.validatedAt) return false;
      const v = parseISO(t.validatedAt);
      return v >= wStart && v < wEnd;
    }).length;
    buckets.push(n);
  }
  const max = Math.max(1, ...buckets);
  return buckets.map((v) => Math.round((v / max) * 100));
}

function badgeFor(rate: number): { label: string; className: string } {
  if (rate >= 75) return { label: 'On track', className: 'bg-emerald-100 text-emerald-900 ring-emerald-200' };
  if (rate >= 50) return { label: 'Needs attention', className: 'bg-amber-100 text-amber-900 ring-amber-200' };
  return { label: 'At risk', className: 'bg-red-100 text-red-900 ring-red-200' };
}

export default function ProductivityDashboard({ tasks }: { tasks: Task[] }) {
  const groups = useMemo(() => {
    const map = new Map<string, InternAgg>();
    for (const t of tasks) {
      const id = t.assignee?.id ?? 0;
      const name =
        t.assignedToName ||
        (t.assignee ? `${t.assignee.firstName ?? ''} ${t.assignee.lastName ?? ''}`.trim() : `Intern #${id}`);
      const key = String(id);
      if (!map.has(key)) map.set(key, { key, name: name || `Intern #${id}`, tasks: [] });
      map.get(key)!.tasks.push(t);
    }
    return Array.from(map.values());
  }, [tasks]);

  if (!groups.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-600">
        No intern tasks in this view yet.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {groups.map((g) => {
        const cr = completionRate(g.tasks);
        const punct = punctuality(g.tasks);
        const barTone = cr > 75 ? 'from-emerald-500 to-teal-500' : cr >= 50 ? 'from-amber-400 to-orange-500' : 'from-red-500 to-rose-600';
        const badge = badgeFor(cr);
        const spark = weeklySpark(g.tasks);
        const byStatus = (s: string) => g.tasks.filter((t) => t.status === s).length;

        return (
          <div key={g.key} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{g.name}</p>
                <p className="text-xs text-slate-500">{g.tasks.length} tasks</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${badge.className}`}>{badge.label}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 px-2 py-1.5 dark:bg-gray-800">
                <p className="text-slate-500">Completion</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{cr}%</p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-1.5 dark:bg-gray-800">
                <p className="text-slate-500">Punctuality</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{punct}%</p>
              </div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-gray-800">
              <div className={`h-full rounded-full bg-gradient-to-r ${barTone}`} style={{ width: `${cr}%` }} />
            </div>
            <div className="mt-4 flex h-10 items-end gap-1">
              {spark.map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-emerald-500/80" style={{ height: `${Math.max(8, h)}%` }} title={`Week ${i + 1}`} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {['PENDING', 'IN_PROGRESS', 'IN_REVIEW', 'VALIDATED', 'OVERDUE', 'REJECTED'].map((s) => {
                const n = byStatus(s);
                if (!n) return null;
                return (
                  <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-gray-800 dark:text-slate-300">
                    {s}: {n}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
