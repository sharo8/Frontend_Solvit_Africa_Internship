import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { notificationsApi } from '../../api/endpoints';
import type { Notification } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';

function typeStyle(notificationType?: string): {
  ring: string;
  bg: string;
  icon: string;
  label: string;
} {
  switch (notificationType) {
    case 'LEAVE_APPROVED':
      return {
        ring: 'ring-emerald-500/25',
        bg: 'bg-emerald-50 dark:bg-emerald-950/35',
        icon: 'text-emerald-600 dark:text-emerald-400',
        label: 'Leave',
      };
    case 'LEAVE_REJECTED':
      return {
        ring: 'ring-red-500/20',
        bg: 'bg-red-50 dark:bg-red-950/30',
        icon: 'text-red-600 dark:text-red-400',
        label: 'Leave',
      };
    case 'LEAVE_SUBMITTED':
      return {
        ring: 'ring-blue-500/25',
        bg: 'bg-blue-50 dark:bg-blue-950/35',
        icon: 'text-blue-600 dark:text-blue-400',
        label: 'Workflow',
      };
    case 'TASK_ASSIGNED':
      return {
        ring: 'ring-violet-500/20',
        bg: 'bg-violet-50 dark:bg-violet-950/30',
        icon: 'text-violet-600 dark:text-violet-400',
        label: 'Tasks',
      };
    case 'PENDING_INTERN_REGISTRATION':
      return {
        ring: 'ring-amber-500/25',
        bg: 'bg-amber-50 dark:bg-amber-950/30',
        icon: 'text-amber-700 dark:text-amber-400',
        label: 'HR',
      };
    case 'OTP_SENT':
    case 'PASSWORD_CHANGED':
      return {
        ring: 'ring-slate-400/25',
        bg: 'bg-slate-100 dark:bg-slate-800/80',
        icon: 'text-slate-600 dark:text-slate-400',
        label: 'Security',
      };
    default:
      return {
        ring: 'ring-[#1a56db]/20',
        bg: 'bg-blue-50/80 dark:bg-blue-950/25',
        icon: 'text-[#1a56db]',
        label: 'Alert',
      };
  }
}

export default function NotificationsPage() {
  const [rows, setRows] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [markingId, setMarkingId] = useState<number | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    notificationsApi
      .list(0, 100)
      .then((r) => setRows(r.data.content ?? []))
      .catch(() => {
        toast.error('Failed to load notifications');
        setRows([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((n) => {
      if (showUnreadOnly && n.readAt) return false;
      if (!q) return true;
      return (n.title ?? '').toLowerCase().includes(q) || (n.message ?? '').toLowerCase().includes(q);
    });
  }, [rows, query, showUnreadOnly]);

  const unreadCount = useMemo(() => rows.filter((n) => !n.readAt).length, [rows]);

  const markRead = (id: number) => {
    setMarkingId(id);
    notificationsApi
      .markRead(id)
      .then(() => setRows((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))))
      .catch(() => toast.error('Could not mark as read'))
      .finally(() => setMarkingId(null));
  };

  const markAllRead = () => {
    notificationsApi
      .markAllRead()
      .then(() => {
        toast.success('All your notifications are marked as read');
        setRows((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
      })
      .catch(() => toast.error('Could not mark all as read'));
  };

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div className="overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <Bell className="h-7 w-7 text-blue-100" aria-hidden />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200/90">Your inbox</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Notifications</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100/90">
                Alerts and updates are stored <strong>per account</strong>. Marking items as read here only affects{' '}
                <strong>your</strong> session — other users keep their own unread items.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-right backdrop-blur-sm">
              <p className="text-xs font-medium text-blue-100/85">Unread (you)</p>
              <p className="text-2xl font-bold tabular-nums">{unreadCount}</p>
            </div>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#1a56db] shadow-lg shadow-black/10 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="h-4 w-4" aria-hidden />
              Mark all as read
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or message…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#1a56db] focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={showUnreadOnly}
            onChange={(e) => setShowUnreadOnly(e.target.checked)}
            className="rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
          />
          Unread only
        </label>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-slate-700 dark:border-blue-900/40 dark:bg-blue-950/25 dark:text-slate-300">
        <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#1a56db]" aria-hidden />
        <p>
          Each role signs in with its own account. Notification rows are tied to <strong>your user id</strong> from the
          server — nothing is shared across people, and read state never leaks between logins.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-md dark:border-slate-700 dark:bg-slate-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-[#1a56db]" aria-hidden />
            <p className="text-sm font-medium">Loading notifications…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 text-center text-slate-500">
            <Sparkles className="h-10 w-10 opacity-40" aria-hidden />
            <p className="font-medium">No notifications match your filters.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((n) => {
              const st = typeStyle(n.notificationType);
              const isRead = !!n.readAt;
              return (
                <li
                  key={n.id}
                  className={`flex flex-wrap items-start gap-4 p-5 transition-colors ${!isRead ? 'bg-blue-50/30 dark:bg-blue-950/15' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'}`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${st.ring} ${st.bg}`}
                  >
                    <Bell className={`h-5 w-5 ${st.icon}`} aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {st.label}
                      </span>
                      {n.notificationType ? (
                        <span className="text-[10px] font-mono text-slate-400">{n.notificationType}</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    {n.message ? (
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{n.message}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {isRead ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        Read
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={markingId === n.id}
                        onClick={() => markRead(n.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                      >
                        {markingId === n.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        Mark read
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
