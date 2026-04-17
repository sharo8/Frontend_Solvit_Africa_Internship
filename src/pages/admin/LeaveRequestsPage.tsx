import { useCallback, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { leaveApi } from '../../api/endpoints';
import type { LeaveRequest } from '../../types';
import MainAreaModalFrame from '../../components/admin/shared/MainAreaModalFrame';
import {
  CalendarRange,
  Check,
  Eye,
  FileText,
  Loader2,
  UserRound,
  X,
  Clock3,
  Inbox,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

type Tab = 'all' | 'pending' | 'approved' | 'rejected';

function internLabel(lr: LeaveRequest): string {
  const u = lr.user;
  if (!u) return '—';
  const name = `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim();
  return name || u.email || '—';
}

function profileSrc(user: LeaveRequest['user']): string | null {
  if (!user?.profilePhotoUrl) return null;
  const u = user.profilePhotoUrl;
  return u.startsWith('http') ? u : `${import.meta.env.VITE_API_URL || ''}${u}`;
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-100 text-amber-900 ring-amber-500/20 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-500/30';
    case 'APPROVED':
      return 'bg-emerald-100 text-emerald-900 ring-emerald-500/20 dark:bg-emerald-950/60 dark:text-emerald-200 dark:ring-emerald-500/30';
    case 'REJECTED':
      return 'bg-red-100 text-red-900 ring-red-500/20 dark:bg-red-950/60 dark:text-red-200 dark:ring-red-500/30';
    case 'CANCELLED':
      return 'bg-slate-100 text-slate-700 ring-slate-400/20 dark:bg-slate-800 dark:text-slate-300';
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-400/20';
  }
}

function leaveTypeLabel(t: string): string {
  return t.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function LeaveRequestsPage() {
  const { user } = useAuth();
  const canReviewLeave = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR';
  const [tab, setTab] = useState<Tab>('all');
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [actioning, setActioning] = useState<number | null>(null);
  const [detail, setDetail] = useState<LeaveRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LeaveRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const refreshPendingBadge = useCallback(() => {
    leaveApi
      .pending(0, 1)
      .then((r) => setPendingTotal(r.data.totalElements ?? 0))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const statusParam =
        tab === 'all'
          ? undefined
          : tab === 'pending'
            ? 'PENDING'
            : tab === 'approved'
              ? 'APPROVED'
              : 'REJECTED';
      const r = await leaveApi.listStaff({ status: statusParam, page: 0, size: 200 });
      setRequests(r.data.content ?? []);
    } catch {
      setRequests([]);
      toast.error('Could not load leave requests.');
    } finally {
      setLoading(false);
      refreshPendingBadge();
    }
  }, [tab, refreshPendingBadge]);

  useEffect(() => {
    void load();
  }, [load]);

  const openReject = (lr: LeaveRequest) => {
    setRejectReason('');
    setRejectTarget(lr);
  };

  const handleApprove = async (lr: LeaveRequest) => {
    if (lr.status !== 'PENDING') return;
    setActioning(lr.id);
    try {
      await leaveApi.approve(lr.id);
      toast.success('Leave approved.');
      setDetail((d) => (d?.id === lr.id ? { ...d, status: 'APPROVED' } : d));
      await load();
      refreshPendingBadge();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Could not approve this request.');
    } finally {
      setActioning(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      toast.error('Please enter a rejection reason.');
      return;
    }
    setActioning(rejectTarget.id);
    try {
      await leaveApi.reject(rejectTarget.id, trimmed);
      toast.success('Leave request rejected.');
      setRejectTarget(null);
      setRejectReason('');
      setDetail((d) => (d?.id === rejectTarget.id ? { ...d, status: 'REJECTED', rejectionReason: trimmed } : d));
      await load();
      refreshPendingBadge();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Could not reject this request.');
    } finally {
      setActioning(null);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: `Pending (${pendingTotal})` },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div className="overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200/90">People · HR</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Leave requests</h1>
            <p className="mt-2 max-w-xl text-sm text-blue-100/90">
              {canReviewLeave
                ? 'Review submissions, approve or reject with a clear audit reason. Interns are notified in-app and by email when their request is decided.'
                : 'Read-only leave requests view.'}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
            <Inbox className="h-9 w-9 shrink-0 text-blue-100" aria-hidden />
            <div>
              <p className="text-xs font-medium text-blue-100/80">Pending (org-wide)</p>
              <p className="text-2xl font-bold tabular-nums">{pendingTotal}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white/90 p-2 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === key
                ? 'bg-[#1a56db] text-white shadow-md shadow-blue-600/25'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-md dark:border-slate-700 dark:bg-slate-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-[#1a56db]" aria-hidden />
            <p className="text-sm font-medium">Loading…</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 text-center text-slate-500">
            <CalendarRange className="h-12 w-12 opacity-40" aria-hidden />
            <p className="text-sm font-medium">No requests for this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/95 dark:border-slate-700 dark:bg-slate-800/80">
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Intern
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Type
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Start
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    End
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Status
                  </th>
                  <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {requests.map((lr) => {
                  const src = profileSrc(lr.user);
                  const initials =
                    lr.user?.firstName?.charAt(0) || lr.user?.lastName?.charAt(0)
                      ? `${lr.user?.firstName?.charAt(0) ?? ''}${lr.user?.lastName?.charAt(0) ?? ''}`.toUpperCase()
                      : '?';
                  const pending = lr.status === 'PENDING';
                  const busy = actioning === lr.id;

                  return (
                    <tr
                      key={lr.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {src ? (
                            <img
                              src={src}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-slate-200 dark:ring-slate-600"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-xs font-bold text-white shadow-inner">
                              {initials}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white">{internLabel(lr)}</p>
                            {lr.user?.universityId ? (
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                ID: {lr.user.universityId}
                              </p>
                            ) : lr.user?.email ? (
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{lr.user.email}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                          <FileText className="h-3.5 w-3.5 opacity-70" aria-hidden />
                          {leaveTypeLabel(lr.leaveType)}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-medium tabular-nums text-slate-800 dark:text-slate-200">
                        {format(parseISO(lr.startDate), 'd MMM yyyy')}
                      </td>
                      <td className="px-5 py-4 font-medium tabular-nums text-slate-800 dark:text-slate-200">
                        {format(parseISO(lr.endDate), 'd MMM yyyy')}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadgeClass(lr.status)}`}
                        >
                          {lr.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {canReviewLeave && (
                            <>
                              <button
                                type="button"
                                title="Approve"
                                disabled={!pending || busy}
                                onClick={() => void handleApprove(lr)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:pointer-events-none disabled:opacity-35 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
                              >
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                              </button>
                              <button
                                type="button"
                                title="Reject"
                                disabled={!pending || busy}
                                onClick={() => openReject(lr)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 shadow-sm transition hover:bg-red-100 disabled:pointer-events-none disabled:opacity-35 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            title="Details"
                            onClick={() => setDetail(lr)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#1a56db] shadow-sm transition hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detail && (
        <MainAreaModalFrame onBackdropClick={() => setDetail(null)} zClass="z-[460]">
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
            <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 px-6 py-5 text-white">
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-white/90 transition hover:bg-white/15"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100/90">Request #{detail.id}</p>
              <h3 className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight">
                <UserRound className="h-6 w-6 shrink-0 opacity-90" aria-hidden />
                {internLabel(detail)}
              </h3>
              <p className="mt-2 flex items-center gap-2 text-sm text-blue-100/95">
                <CalendarRange className="h-4 w-4" aria-hidden />
                {format(parseISO(detail.startDate), 'd MMM yyyy')} — {format(parseISO(detail.endDate), 'd MMM yyyy')}
              </p>
            </div>
            <div className="max-h-[min(70vh,480px)] space-y-4 overflow-y-auto p-6">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadgeClass(detail.status)}`}
                >
                  {detail.status}
                </span>
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {leaveTypeLabel(detail.leaveType)}
                </span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Reason / notes
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {detail.reason?.trim() ? detail.reason : '—'}
                </p>
              </div>
              {detail.status === 'REJECTED' && detail.rejectionReason ? (
                <div className="rounded-xl border border-red-100 bg-red-50/60 p-4 dark:border-red-900/40 dark:bg-red-950/30">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-red-800 dark:text-red-300">
                    Rejection reason
                  </p>
                  <p className="mt-2 text-sm text-red-900 dark:text-red-200">{detail.rejectionReason}</p>
                </div>
              ) : null}
              {(detail.approvedAt || detail.createdAt) && (
                <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                  {detail.createdAt && (
                    <span className="flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden />
                      Submitted {format(parseISO(detail.createdAt), 'd MMM yyyy, HH:mm')}
                    </span>
                  )}
                  {detail.approvedAt && (
                    <span className="flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden />
                      Processed {format(parseISO(detail.approvedAt), 'd MMM yyyy, HH:mm')}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
              {canReviewLeave && detail.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => openReject(detail)}
                    disabled={actioning === detail.id}
                    className="rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 shadow-sm hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:bg-slate-800 dark:text-red-300 dark:hover:bg-red-950/40"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleApprove(detail)}
                    disabled={actioning === detail.id}
                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {actioning === detail.id ? '…' : 'Approve'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </MainAreaModalFrame>
      )}

      {canReviewLeave && rejectTarget && (
        <MainAreaModalFrame onBackdropClick={() => !actioning && setRejectTarget(null)} zClass="z-[470]">
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="bg-gradient-to-br from-red-600 via-red-700 to-rose-900 px-6 py-5 text-white">
              <h3 className="text-lg font-bold tracking-tight">Reject leave request</h3>
              <p className="mt-1 text-sm text-red-100/95">
                {internLabel(rejectTarget)} · {leaveTypeLabel(rejectTarget.leaveType)}
              </p>
            </div>
            <div className="p-6">
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Reason (required)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                placeholder="Explain the rejection (visible to the intern and kept in the audit trail)."
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
              <button
                type="button"
                disabled={!!actioning}
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!!actioning}
                onClick={() => void confirmReject()}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-600/25 hover:bg-red-700 disabled:opacity-50"
              >
                {actioning ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Confirm rejection
              </button>
            </div>
          </div>
        </MainAreaModalFrame>
      )}
    </div>
  );
}
