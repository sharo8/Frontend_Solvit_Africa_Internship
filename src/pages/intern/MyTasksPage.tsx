import { useEffect, useMemo, useState } from 'react';
import { tasksApi } from '../../api/endpoints';
import type { Task } from '../../types';
import { format } from 'date-fns';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import {
  X,
  ListTodo,
  Calendar,
  Timer,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Paperclip,
} from 'lucide-react';

const MIN_EVIDENCE = 10;

type TaskStats = {
  total: number;
  inProgress: number;
  completed: number;
  overdue: number;
  notStarted: number;
};

function statusMeta(status: string) {
  const s = status || '';
  if (s === 'VALIDATED' || s === 'IN_REVIEW')
    return {
      label: s.replace('_', ' '),
      chip: 'bg-blue-500/15 text-blue-800 ring-blue-500/20 dark:text-blue-200',
      bar: 'from-blue-500 to-sky-500',
      pulse: false,
    };
  if (s === 'IN_PROGRESS')
    return {
      label: 'In progress',
      chip: 'bg-sky-500/15 text-sky-800 ring-sky-500/20 dark:text-sky-200',
      bar: 'from-sky-500 to-blue-500',
      pulse: false,
    };
  if (s === 'OVERDUE')
    return {
      label: 'Overdue',
      chip: 'bg-red-500/15 text-red-800 ring-red-500/20 dark:text-red-200',
      bar: 'from-red-500 to-rose-500',
      pulse: true,
    };
  if (s === 'REJECTED')
    return {
      label: 'Rejected',
      chip: 'bg-amber-500/15 text-amber-900 ring-amber-500/25 dark:text-amber-200',
      bar: 'from-amber-500 to-orange-500',
      pulse: false,
    };
  return {
    label: s.replace('_', ' '),
    chip: 'bg-slate-500/10 text-slate-700 ring-slate-500/15 dark:text-slate-300',
    bar: 'from-slate-400 to-slate-500',
    pulse: false,
  };
}

function dueCountdown(due?: string | null) {
  if (!due) return 'No deadline';
  const d = parseISO(due);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = differenceInCalendarDays(d, today);
  if (days < 0) return `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due in 1 day';
  return `Due in ${days} days`;
}

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [evidenceModal, setEvidenceModal] = useState<Task | null>(null);
  const [evidenceText, setEvidenceText] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');

  const load = () => {
    tasksApi
      .listMe(page, 10)
      .then((r) => {
        const data = r.data as { content?: Task[]; totalElements?: number };
        setTasks(data.content || []);
        setTotal(data.totalElements || 0);
      })
      .catch(() => setTasks([]));
  };

  useEffect(() => {
    void load();
  }, [page]);

  useEffect(() => {
    tasksApi
      .stats()
      .then((r) => {
        const d = r.data as Record<string, number>;
        setStats({
          total: Number(d.total ?? 0),
          inProgress: Number(d.inProgress ?? 0),
          completed: Number(d.completed ?? 0),
          overdue: Number(d.overdue ?? 0),
          notStarted: Number(d.notStarted ?? 0),
        });
      })
      .catch(() => setStats(null));
  }, []);

  const updateProgress = async (id: number, progressPercent: number) => {
    setUpdating(id);
    try {
      await tasksApi.updateProgress(id, { progressPercent });
      load();
      tasksApi
        .stats()
        .then((r) => {
          const d = r.data as Record<string, number>;
          setStats({
            total: Number(d.total ?? 0),
            inProgress: Number(d.inProgress ?? 0),
            completed: Number(d.completed ?? 0),
            overdue: Number(d.overdue ?? 0),
            notStarted: Number(d.notStarted ?? 0),
          });
        })
        .catch(() => {});
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Could not update progress');
    } finally {
      setUpdating(null);
    }
  };

  const onProgressChange = (t: Task, value: number) => {
    if (value === 100) {
      setEvidenceModal(t);
      setEvidenceText('');
      setEvidenceUrl('');
      setEvidenceNotes('');
      return;
    }
    void updateProgress(t.id, value);
  };

  const submitCompletion = async () => {
    if (!evidenceModal) return;
    const trimmed = evidenceText.trim();
    if (trimmed.length < MIN_EVIDENCE) {
      toast.error(`Describe what you completed (at least ${MIN_EVIDENCE} characters). Links to repos or docs are welcome.`);
      return;
    }
    setUpdating(evidenceModal.id);
    try {
      await tasksApi.patchStatus(evidenceModal.id, {
        status: 'IN_REVIEW',
        completionEvidence: trimmed,
        ...(evidenceUrl.trim() ? { evidenceUrl: evidenceUrl.trim() } : {}),
        ...(evidenceNotes.trim() ? { evidenceNotes: evidenceNotes.trim() } : {}),
      });
      load();
      tasksApi.stats().then((r) => {
        const d = r.data as Record<string, number>;
        setStats({
          total: Number(d.total ?? 0),
          inProgress: Number(d.inProgress ?? 0),
          completed: Number(d.completed ?? 0),
          overdue: Number(d.overdue ?? 0),
          notStarted: Number(d.notStarted ?? 0),
        });
      });
      toast.success('Submitted for supervisor review');
      setEvidenceModal(null);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Could not submit');
    } finally {
      setUpdating(null);
    }
  };

  const addTime = async (id: number, seconds: number) => {
    setUpdating(id);
    try {
      await tasksApi.logTime(id, seconds);
      load();
    } finally {
      setUpdating(null);
    }
  };

  const formatLogged = (sec?: number) => {
    if (sec == null || sec <= 0) return '—';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const kpis = useMemo(() => {
    if (!stats) return null;
    return [
      { label: 'Total', value: stats.total, icon: ListTodo, tone: 'text-white/90' },
      { label: 'In progress', value: stats.inProgress, icon: TrendingUp, tone: 'text-blue-100' },
      { label: 'Completed', value: stats.completed, icon: CheckCircle2, tone: 'text-sky-100' },
      { label: 'Overdue', value: stats.overdue, icon: AlertTriangle, tone: stats.overdue > 0 ? 'text-amber-200' : 'text-white/70' },
    ];
  }, [stats]);

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.45s ease both' }}>
      <div className="overflow-hidden rounded-2xl border border-blue-500/25 bg-gradient-to-r from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200/90">Workspace</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">My tasks</h1>
            <p className="mt-2 text-sm leading-relaxed text-blue-100/95">
              Track progress with the slider; at <strong>100%</strong>, submit evidence for review (check-in required on submission day). Progress
              alone does not notify your supervisor until you submit.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-2 text-right backdrop-blur-sm">
            <p className="text-xs uppercase tracking-wide text-blue-200">This page</p>
            <p className="text-lg font-bold tabular-nums">{total}</p>
            <p className="text-xs text-blue-100/80">tasks listed</p>
          </div>
        </div>

        {kpis && (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kpis.map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-md transition hover:bg-white/10"
              >
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-blue-200/80">
                  <Icon className="h-4 w-4 opacity-90" />
                  {label}
                </div>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {tasks.map((t) => {
          const meta = statusMeta(t.status);
          const locked = t.status === 'VALIDATED' || t.status === 'IN_REVIEW' || t.status === 'CANCELLED';
          const pct = Math.max(0, Math.min(100, t.progressPercent ?? 0));
          const subs = t.submissionCount ?? 0;

          return (
            <article
              key={t.id}
              className={`group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-md transition hover:border-blue-200/60 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900 ${
                meta.pulse ? 'ring-2 ring-red-400/40' : ''
              }`}
            >
              <div className={`absolute left-0 top-0 h-full w-1 bg-gradient-to-b ${meta.bar}`} aria-hidden />
              <div className="p-5 pl-6 md:flex md:gap-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t.title}</h2>
                      {t.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{t.description}</p>}
                      {t.instructions && (
                        <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-sm text-slate-700 dark:border-gray-600 dark:bg-gray-800/60 dark:text-slate-300">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Instructions</p>
                          <p className="mt-1 whitespace-pre-wrap">{t.instructions}</p>
                        </div>
                      )}
                      {(t.completionEvidence || t.evidenceUrl) && (t.status === 'IN_REVIEW' || t.status === 'VALIDATED') && (
                        <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                          <Paperclip className="h-3.5 w-3.5" />
                          Evidence on file
                          {subs > 1 ? (
                            <span className="text-amber-700 dark:text-amber-300"> · Re-submitted ×{subs}</span>
                          ) : null}
                        </p>
                      )}
                      {t.rejectionReason && (
                        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/90 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                          <p className="text-xs font-semibold uppercase tracking-wide">Supervisor feedback</p>
                          <p className="mt-1 whitespace-pre-wrap">{t.rejectionReason}</p>
                        </div>
                      )}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${meta.chip} ${
                        meta.pulse ? 'animate-pulse' : ''
                      }`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[var(--accent)]" />
                      {t.dueDate ? format(new Date(t.dueDate), 'd MMM yyyy') : '—'} · {dueCountdown(t.dueDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Timer className="h-4 w-4 text-slate-400" />
                      {formatLogged(t.loggedSeconds ?? t.timeLoggedSeconds)}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                      <span>Progress</span>
                      <span className="tabular-nums text-slate-900 dark:text-white">{pct}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-gray-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${meta.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={pct}
                      onChange={(e) => onProgressChange(t, Number(e.target.value))}
                      disabled={updating === t.id || locked}
                      className="mt-3 w-full max-w-md accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
                    />
                    {!locked && (
                      <button
                        type="button"
                        onClick={() => void updateProgress(t.id, pct)}
                        className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-gray-600 dark:text-slate-200 dark:hover:bg-gray-800"
                      >
                        Save progress
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex shrink-0 flex-col justify-end gap-2 border-t border-slate-100 pt-4 md:mt-0 md:w-44 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                  {t.status !== 'VALIDATED' && t.status !== 'IN_REVIEW' && t.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => addTime(t.id, 15 * 60)}
                      disabled={updating === t.id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-sm font-semibold text-blue-900 transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100 dark:hover:bg-blue-900/50"
                    >
                      <Timer className="h-4 w-4" />
                      +15 min
                    </button>
                  )}
                  {updating === t.id ? (
                    <span className="flex items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {tasks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900/40">
          <ListTodo className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
          <p className="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-200">No tasks yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
            When your supervisor assigns work, it will show up here with progress and due dates.
          </p>
        </div>
      )}

      {total > 10 && (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium transition hover:bg-slate-50 disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-800"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Page <span className="tabular-nums">{page + 1}</span>
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={(page + 1) * 10 >= total}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium transition hover:bg-slate-50 disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-800"
          >
            Next
          </button>
        </div>
      )}

      {evidenceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setEvidenceModal(null)} aria-hidden />
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <div className="bg-gradient-to-r from-blue-700 to-[#1a56db] px-6 py-4 text-white">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold">Submit evidence</h2>
                <button
                  type="button"
                  onClick={() => setEvidenceModal(null)}
                  className="rounded-lg p-1 text-white/90 hover:bg-white/10"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-1 text-sm text-blue-100">
                Task: <span className="font-semibold text-white">{evidenceModal.title}</span>
              </p>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Describe what you delivered (min. {MIN_EVIDENCE} characters). Optional URL and notes below.
              </p>
              <textarea
                value={evidenceText}
                onChange={(e) => setEvidenceText(e.target.value)}
                rows={5}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm outline-none ring-blue-500/30 transition focus:border-blue-500 focus:ring-2 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                placeholder="e.g. Implemented login API + PR link: https://…"
              />
              <input
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                placeholder="Evidence URL (optional)"
              />
              <textarea
                value={evidenceNotes}
                onChange={(e) => setEvidenceNotes(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                placeholder="Short notes (optional)"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEvidenceModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 dark:border-gray-600 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void submitCompletion()}
                  disabled={updating === evidenceModal.id}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:from-blue-700 hover:to-blue-800 disabled:opacity-50"
                >
                  {updating === evidenceModal.id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    'Submit for review'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
