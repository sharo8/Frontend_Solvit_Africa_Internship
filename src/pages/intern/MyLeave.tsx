import { useEffect, useMemo, useState } from 'react';
import { leaveApi } from '../../api/endpoints';
import type { LeaveRequest } from '../../types';
import { format } from 'date-fns';
import {
  Plane,
  CalendarRange,
  Plus,
  X,
  ClipboardList,
  CheckCircle2,
  Clock,
  XCircle,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';

const LEAVE_TYPES = ['SICK', 'PERSONAL', 'ACADEMIC', 'OTHER'];

function statusStyle(status: string) {
  if (status === 'APPROVED') return 'bg-blue-500/15 text-blue-800 ring-blue-500/25 dark:text-blue-200';
  if (status === 'REJECTED') return 'bg-red-500/15 text-red-800 ring-red-500/25 dark:text-red-200';
  return 'bg-amber-500/15 text-amber-900 ring-amber-500/25 dark:text-amber-100';
}

export default function MyLeave() {
  const [list, setList] = useState<LeaveRequest[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ leaveType: 'PERSONAL', startDate: '', endDate: '', reason: '' });

  const load = () => {
    leaveApi
      .listMe(0, 20)
      .then((r) => {
        const data = r.data as { content?: LeaveRequest[] };
        setList(data.content || []);
      })
      .catch((e: unknown) => {
        setList([]);
        const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg || 'Could not load leave requests');
      });
  };

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(() => {
    const pending = list.filter((l) => l.status === 'PENDING').length;
    const approved = list.filter((l) => l.status === 'APPROVED').length;
    const rejected = list.filter((l) => l.status === 'REJECTED').length;
    return { total: list.length, pending, approved, rejected };
  }, [list]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate) return;
    setSaving(true);
    try {
      await leaveApi.create({
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason || undefined,
      });
      setForm({ leaveType: 'PERSONAL', startDate: '', endDate: '', reason: '' });
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.45s ease both' }}>
      {/* Hero */}
      <div className="overflow-hidden rounded-2xl border border-blue-500/25 bg-gradient-to-r from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200/90">Time away</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Leave requests</h1>
            <p className="mt-2 text-sm leading-relaxed text-blue-100/95">
              Request leave in advance when possible. Your supervisor will review pending requests. You can track status below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow-lg backdrop-blur-sm transition hover:bg-white/25"
          >
            {showForm ? (
              <>
                <X className="h-4 w-4" />
                Close form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                New request
              </>
            )}
          </button>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total', value: summary.total, icon: ClipboardList },
            { label: 'Pending', value: summary.pending, icon: Clock },
            { label: 'Approved', value: summary.approved, icon: CheckCircle2 },
            { label: 'Rejected', value: summary.rejected, icon: XCircle },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-md transition hover:bg-white/10"
            >
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-blue-200/80">
                <Icon className="h-4 w-4 opacity-90" />
                {label}
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-gray-700 dark:bg-gray-900 md:p-8"
        >
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-gray-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-[#1a56db] text-white shadow-md">
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">New leave request</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Fill in the dates and optional context for your supervisor.</p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Leave type</label>
              <select
                value={form.leaveType}
                onChange={(e) => setForm((f) => ({ ...f, leaveType: e.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium outline-none ring-blue-500/20 transition focus:border-blue-500 focus:ring-2 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                required
              >
                {LEAVE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Start date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none ring-blue-500/20 transition focus:border-blue-500 focus:ring-2 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">End date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none ring-blue-500/20 transition focus:border-blue-500 focus:ring-2 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Reason (optional)</label>
              <textarea
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                rows={3}
                placeholder="Short note for your supervisor…"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none ring-blue-500/20 transition focus:border-blue-500 focus:ring-2 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-[#1a56db] px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-blue-700 hover:to-blue-800 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {saving ? 'Submitting…' : 'Submit request'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-gray-600 dark:text-slate-300 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* History */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <CalendarRange className="h-5 w-5 text-[var(--accent)]" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">History</h2>
        </div>

        <div className="space-y-3">
          {list.map((l) => (
            <article
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-md transition hover:border-blue-200/50 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white">{l.leaveType}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {format(new Date(l.startDate), 'd MMM')} – {format(new Date(l.endDate), 'd MMM yyyy')}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Submitted {l.createdAt ? format(new Date(l.createdAt), 'd MMM yyyy') : '—'}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide ring-1 ${statusStyle(l.status)}`}
              >
                {l.status}
              </span>
            </article>
          ))}
        </div>

        {list.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900/40">
            <Plane className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
            <p className="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-200">No leave requests yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
              When you submit a request, it will appear here with its approval status.
            </p>
            {!showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:from-blue-700 hover:to-blue-800"
              >
                <Plus className="h-4 w-4" />
                Create your first request
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
