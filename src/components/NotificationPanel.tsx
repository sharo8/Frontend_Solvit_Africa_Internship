import { useEffect, useState, useCallback } from 'react';
import { notificationsApi } from '../api/endpoints';
import type { Notification } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Calendar, CheckCircle2, ClipboardList, KeyRound, UserPlus, XCircle } from 'lucide-react';

function panelIcon(notificationType?: string) {
  switch (notificationType) {
    case 'LEAVE_APPROVED':
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />;
    case 'LEAVE_REJECTED':
      return <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden />;
    case 'LEAVE_SUBMITTED':
      return <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden />;
    case 'TASK_ASSIGNED':
      return <ClipboardList className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden />;
    case 'PENDING_INTERN_REGISTRATION':
      return <UserPlus className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden />;
    case 'OTP_SENT':
    case 'PASSWORD_CHANGED':
      return <KeyRound className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden />;
    default:
      return <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden />;
  }
}

function panelIconWrapClass(notificationType?: string): string {
  switch (notificationType) {
    case 'LEAVE_APPROVED':
      return 'bg-emerald-100 dark:bg-emerald-950/50';
    case 'LEAVE_REJECTED':
      return 'bg-red-100 dark:bg-red-950/50';
    case 'LEAVE_SUBMITTED':
      return 'bg-blue-100 dark:bg-blue-950/50';
    case 'TASK_ASSIGNED':
      return 'bg-violet-100 dark:bg-violet-950/50';
    case 'PENDING_INTERN_REGISTRATION':
      return 'bg-amber-100 dark:bg-amber-950/50';
    case 'OTP_SENT':
    case 'PASSWORD_CHANGED':
      return 'bg-slate-200 dark:bg-slate-800';
    default:
      return 'bg-blue-100 dark:bg-blue-950/50';
  }
}

export default function NotificationPanel({
  onClose: _onClose,
  embedded,
  unreadOnly = true,
  onNotificationRead,
}: {
  onClose: () => void;
  embedded?: boolean;
  unreadOnly?: boolean;
  onNotificationRead?: () => void;
}) {
  const [list, setList] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(() => {
    setLoading(true);
    notificationsApi
      .list(0, 50)
      .then((r) => {
        const all = r.data.content || [];
        setList(unreadOnly ? all.filter((n) => !n.readAt) : all);
      })
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [unreadOnly]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markRead = (id: number) => {
    notificationsApi.markRead(id).then(() => {
      setList((prev) =>
        unreadOnly ? prev.filter((n) => n.id !== id) : prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      onNotificationRead?.();
    });
  };

  const listContent = (
    <div className={embedded ? 'np-list' : 'max-h-80 overflow-y-auto'}>
      {loading ? (
        <div className="np-empty">Loading…</div>
      ) : list.length === 0 ? (
        <div className="np-empty">{unreadOnly ? 'No unread notifications' : 'No notifications'}</div>
      ) : (
        list.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => markRead(n.id)}
            className={`np-item flex w-full gap-3 text-left ${!n.readAt ? 'unread' : ''}`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${panelIconWrapClass(n.notificationType)}`}
            >
              {panelIcon(n.notificationType)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="np-msg line-clamp-2">{n.title}</div>
              {n.message && <div className="np-msg mt-0.5 line-clamp-2 opacity-90">{n.message}</div>}
              <div className="np-time">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</div>
            </div>
          </button>
        ))
      )}
    </div>
  );

  if (embedded) return listContent;

  return (
    <div className="absolute right-0 top-full z-20 mt-1 w-96 rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
      <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">Notifications</h3>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Private to your account — tap to mark read</p>
      </div>
      {listContent}
    </div>
  );
}
