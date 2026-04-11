import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Task } from '../../types';
import AvatarInitials from '../admin/shared/AvatarInitials';
import ConfirmModal from '../admin/shared/ConfirmModal';
import { tasksApi } from '../../api/endpoints';
import { auditApi } from '../../api/endpoints';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';

const statusOptions: { value: string; label: string }[] = [
  { value: 'PENDING', label: 'TODO' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'IN_REVIEW', label: 'Submitted' },
  { value: 'VALIDATED', label: 'Validated' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function statusLabel(s?: string) {
  const key = String(s || '');
  const map: Record<string, string> = {
    PENDING: 'TODO',
    IN_PROGRESS: 'In progress',
    IN_REVIEW: 'Submitted',
    REJECTED: 'Rejected',
    VALIDATED: 'Validated',
    OVERDUE: 'Overdue',
    CANCELLED: 'Cancelled',
  };
  return map[key] ?? (key || '—');
}

function statusBadgeClass(s?: string) {
  const key = String(s || '');
  const map: Record<string, string> = {
    PENDING: 'bg-slate-100 text-slate-700',
    IN_PROGRESS: 'bg-sky-100 text-sky-700',
    IN_REVIEW: 'bg-purple-100 text-purple-700',
    REJECTED: 'bg-amber-100 text-amber-900',
    VALIDATED: 'bg-emerald-100 text-emerald-700',
    OVERDUE: 'bg-red-100 text-red-700',
    CANCELLED: 'bg-gray-200 text-gray-800',
  };
  return map[key] ?? 'bg-slate-100 text-slate-700';
}

export default function TaskDetailModal({
  open,
  onClose,
  task,
  onUpdated,
  /** SUPERVISOR only: `view` = read-only; `edit` = metadata + review actions when applicable. */
  supervisorUiMode = 'view',
}: {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  onUpdated: () => void;
  supervisorUiMode?: 'view' | 'edit';
}) {
  const [status, setStatus] = useState<string>('PENDING');
  const [progress, setProgress] = useState<number>(0);
  const [feedbackNote, setFeedbackNote] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const [rejectReason, setRejectReason] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reworkNote, setReworkNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaPriority, setMetaPriority] = useState<string>('MEDIUM');
  const [metaDueDate, setMetaDueDate] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  const { user } = useAuth();
  const role = user?.role;
  const isAdmin = role === 'ADMIN';
  const isSupervisor = role === 'SUPERVISOR';
  const isHr = role === 'HR';

  const canSave = useMemo(() => {
    if (!task || !isAdmin) return false;
    if (status === 'IN_REVIEW' && progress !== 100) return false;
    if (status === 'OVERDUE') return false;
    return true;
  }, [status, progress, task, isAdmin]);

  const canSupervisorEditMeta = useMemo(() => {
    if (!task || !isSupervisor) return false;
    const s = String(task.status || '');
    return s !== 'VALIDATED' && s !== 'CANCELLED';
  }, [task, isSupervisor]);

  const inReview = useMemo(() => !!(task && String(task.status) === 'IN_REVIEW'), [task]);

  const supervisorMode = isSupervisor ? supervisorUiMode : 'view';
  const supervisorIsEdit = isSupervisor && supervisorMode === 'edit';
  const showSupervisorEditForm = supervisorIsEdit && canSupervisorEditMeta;
  const showSupervisorReviewPanel = supervisorIsEdit && inReview;

  useEffect(() => {
    if (!open || !task) return;
    setStatus(String(task.status || 'PENDING'));
    setProgress(task.progressPercent ?? 0);
    setFeedbackNote(task.feedbackNote ?? '');
    setMetaTitle(task.title ?? '');
    setMetaDescription(task.description ?? '');
    setMetaPriority(String(task.priority || 'MEDIUM').toUpperCase());
    setMetaDueDate(task.dueDate ? String(task.dueDate).slice(0, 10) : '');
    setRejectReason('');
    setRejectOpen(false);
    setReworkNote('');
  }, [open, task]);

  useEffect(() => {
    if (!open || !task) return;
    setHistoryLoading(true);
    auditApi
      .byEntity('Task', task.id, 0, 20)
      .then((r) => setHistory(r.data?.content ?? r.data ?? []))
      .catch(() => setHistory([]))
      .finally(() => setHistoryLoading(false));
  }, [open, task]);

  const submit = async () => {
    if (!task || !isAdmin) return;
    if (status === 'IN_REVIEW' && progress !== 100) {
      toast.error('Submitted status requires progressPercent = 100');
      return;
    }
    if (status === 'OVERDUE') {
      toast.error('OVERDUE is set only by the scheduler');
      return;
    }
    if (status === 'CANCELLED') {
      setConfirmCancel(true);
      return;
    }
    await doSave();
  };

  const doSave = async () => {
    if (!task || !isAdmin) return;
    setSaving(true);
    try {
      const prev = String(task.status || '');
      const internOnlyTransition =
        (prev === 'PENDING' && status === 'IN_PROGRESS') || (prev === 'IN_PROGRESS' && status === 'IN_REVIEW');
      if (internOnlyTransition && user?.role !== 'INTERN') {
        toast.error('Only the intern can start work or submit for review.');
        setSaving(false);
        return;
      }
      await tasksApi.update(task.id, {
        progressPercent: progress,
        feedbackNote: feedbackNote.trim() || undefined,
        projectId: task.projectId ?? null,
      });
      if (status !== prev) {
        if (status === 'VALIDATED' && prev === 'IN_REVIEW') {
          await tasksApi.validate(task.id);
        } else if (status === 'IN_PROGRESS' && prev === 'IN_REVIEW') {
          const fb = feedbackNote.trim() || 'Please revise.';
          await tasksApi.patchStatus(task.id, { status: 'IN_PROGRESS', feedbackNote: fb });
        } else if (status === 'CANCELLED') {
          await tasksApi.patchStatus(task.id, { status: 'CANCELLED' });
        } else if (status !== 'OVERDUE') {
          await tasksApi.patchStatus(task.id, { status });
        }
      }
      toast.success('Task updated');
      onUpdated();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to update task');
    } finally {
      setSaving(false);
      setConfirmCancel(false);
    }
  };

  const saveSupervisorMeta = async () => {
    if (!task || !canSupervisorEditMeta) return;
    if (!metaTitle.trim()) {
      toast.error('Title is required');
      return;
    }
    setSavingMeta(true);
    try {
      await tasksApi.update(task.id, {
        title: metaTitle.trim(),
        description: metaDescription.trim() || undefined,
        priority: metaPriority,
        dueDate: metaDueDate || undefined,
      });
      toast.success('Task updated');
      onUpdated();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to update task');
    } finally {
      setSavingMeta(false);
    }
  };

  const runValidate = async () => {
    if (!task) return;
    setActionLoading(true);
    try {
      await tasksApi.validate(task.id);
      toast.success('Task validated');
      onUpdated();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Could not validate');
    } finally {
      setActionLoading(false);
    }
  };

  const runReject = async () => {
    if (!task) return;
    const r = rejectReason.trim();
    if (r.length < 3) {
      toast.error('Please enter a rejection reason (at least a few characters).');
      return;
    }
    setActionLoading(true);
    try {
      await tasksApi.reject(task.id, r);
      toast.success('Submission rejected — intern can resubmit');
      onUpdated();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Could not reject');
    } finally {
      setActionLoading(false);
    }
  };

  const runSendBack = async () => {
    if (!task) return;
    const fb = reworkNote.trim();
    if (!fb) {
      toast.error('Feedback is required to send back for rework.');
      return;
    }
    setActionLoading(true);
    try {
      await tasksApi.patchStatus(task.id, { status: 'IN_PROGRESS', feedbackNote: fb });
      toast.success('Sent back for rework');
      onUpdated();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Could not update task');
    } finally {
      setActionLoading(false);
    }
  };

  if (!open || !task) return null;

  const readOnlyView = isSupervisor || isHr;

  return (
    <>
      <div className="fixed inset-0 z-[500]" role="dialog" aria-modal="true" aria-labelledby="task-detail-title">
        <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] dark:bg-black/60" onClick={onClose} aria-hidden />
        <div
          className="relative flex min-h-full flex-col items-center justify-start overflow-y-auto overscroll-y-contain px-4 py-8 pb-10 pt-[calc(var(--topbar-h)+1.25rem)] sm:px-6 sm:py-10 sm:pb-12 sm:pt-[calc(var(--topbar-h)+1.75rem)]"
          onClick={onClose}
        >
          <div
            className="solvit-modal-pop relative mx-auto my-auto flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-900/5 dark:border-slate-600 dark:bg-slate-900 dark:ring-white/10"
            style={{ maxHeight: 'min(calc(100dvh - var(--topbar-h) - 3rem), 46rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 shrink-0 bg-gradient-to-r from-[#1a56db] via-sky-500 to-blue-400" aria-hidden />
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-700 sm:px-5">
            <div className="flex items-center gap-4">
              <AvatarInitials
                firstName={task.assignee?.firstName ?? '—'}
                lastName={task.assignee?.lastName ?? ''}
                profilePhotoUrl={task.assignee?.profilePhotoUrl}
                size="lg"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 id="task-detail-title" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                    {task.title}
                  </h3>
                  {isSupervisor && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        supervisorIsEdit
                          ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {supervisorIsEdit ? 'Edit mode' : 'View only'}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Intern: {task.assignee?.firstName} {task.assignee?.lastName} · Due:{' '}
                  {task.dueDate ? format(new Date(task.dueDate), 'd MMM yyyy') : '—'}
                </div>
                {isSupervisor && !supervisorIsEdit && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Read-only. Use the pencil on the task row to edit allowed fields or review a submission.
                  </p>
                )}
              </div>
            </div>
            <button type="button" onClick={onClose} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto overscroll-y-contain p-4 md:grid-cols-2 sm:p-5">
            <div className="space-y-3">
              {readOnlyView ? (
                <>
                  <div>
                    <div className="text-sm font-medium text-slate-700 dark:text-slate-300">Status</div>
                    <div className="mt-1">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(task.status)}`}>
                        {statusLabel(task.status)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-700 dark:text-slate-300">Progress</div>
                    <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">{task.progressPercent ?? 0}%</div>
                    <div className="mt-1 h-2 overflow-hidden rounded bg-slate-200 dark:bg-gray-700">
                      <div className="h-full rounded bg-[#1a56db]" style={{ width: `${Math.max(0, Math.min(100, task.progressPercent ?? 0))}%` }} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  >
                    {statusOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>

                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Progress: {progress}%</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="text-xs text-slate-500">
                    {status === 'IN_REVIEW' && progress !== 100 ? 'Set progress to 100% for a submitted task.' : ' '}
                  </div>

                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Feedback note</label>
                  <textarea
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    rows={4}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    placeholder="Supervisor feedback…"
                  />
                </>
              )}

              {task.description && !showSupervisorEditForm && (
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                  <div className="text-xs font-semibold uppercase text-slate-500">Description</div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{task.description}</p>
                </div>
              )}
              {task.instructions && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-900 dark:bg-indigo-950/20">
                  <div className="text-xs font-semibold uppercase text-indigo-800 dark:text-indigo-300">Instructions</div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{task.instructions}</p>
                </div>
              )}

              {task.completionEvidence && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
                  <div className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">Completion evidence (intern)</div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{task.completionEvidence}</p>
                </div>
              )}
              {task.rejectionReason && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
                  <div className="text-xs font-semibold uppercase text-amber-900 dark:text-amber-200">Last rejection reason</div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{task.rejectionReason}</p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {showSupervisorEditForm && (
                <div className="rounded-lg border border-sky-200 bg-sky-50/40 p-3 dark:border-sky-900 dark:bg-sky-950/20">
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">Edit task (before completion)</div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Adjust title, description, priority, or due date. Use actions below when the intern has submitted proof.</p>
                  <label className="mt-3 block text-xs font-medium text-slate-600 dark:text-slate-400">Title</label>
                  <input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  />
                  <label className="mt-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Description</label>
                  <textarea
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Priority</label>
                      <select
                        value={metaPriority}
                        onChange={(e) => setMetaPriority(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      >
                        {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Due date</label>
                      <input
                        type="date"
                        value={metaDueDate}
                        onChange={(e) => setMetaDueDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingMeta}
                    onClick={() => void saveSupervisorMeta()}
                    className="mt-3 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90 disabled:opacity-50"
                  >
                    {savingMeta ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              )}

              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Assigned By</div>
                <div className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                  {task.assigner?.firstName} {task.assigner?.lastName}
                </div>
                <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Priority</div>
                <div className="mt-1 text-sm text-slate-700 dark:text-slate-200">{(task.priority || 'MEDIUM').toUpperCase()}</div>
                <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Project</div>
                <div className="mt-1 text-sm text-slate-700 dark:text-slate-200">{task.projectTitle ?? (task.projectId ? `#${task.projectId}` : '—')}</div>
                {task.supervisor && (
                  <>
                    <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Accountable supervisor</div>
                    <div className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                      {task.supervisor.firstName} {task.supervisor.lastName}
                    </div>
                  </>
                )}
              </div>

              {showSupervisorReviewPanel && (
                <div className="space-y-3 rounded-lg border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-900 dark:bg-violet-950/20">
                  <div className="text-sm font-semibold text-violet-900 dark:text-violet-200">Review submission</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Validate to mark complete, reject to require a new submission, or send back for rework with feedback.</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => void runValidate()}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Validate
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setRejectOpen((v) => !v)}
                      className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                  {rejectOpen && (
                    <div className="space-y-2 border-t border-violet-200 pt-3 dark:border-violet-800">
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Rejection reason (shown to intern)</label>
                      <textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        rows={3}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                        placeholder="Explain what needs to be fixed…"
                      />
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => void runReject()}
                        className="rounded-lg bg-rose-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                      >
                        Confirm reject
                      </button>
                    </div>
                  )}
                  <div className="border-t border-violet-200 pt-3 dark:border-violet-800">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Send back for rework (optional alternative to reject)</label>
                    <textarea
                      value={reworkNote}
                      onChange={(e) => setReworkNote(e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      placeholder="Feedback for the intern…"
                    />
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => void runSendBack()}
                      className="mt-2 rounded-lg border border-violet-600 bg-white px-3 py-1.5 text-sm font-medium text-violet-800 hover:bg-violet-50 dark:border-violet-500 dark:bg-violet-950 dark:text-violet-200 dark:hover:bg-violet-900/40"
                    >
                      Send back for rework
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">History (Audit)</div>
                {historyLoading ? (
                  <div className="mt-3 h-16 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                ) : (
                  <div className="mt-3 max-h-[220px] space-y-2 overflow-auto pr-1">
                    {history.length ? (
                      history.map((h) => (
                        <div key={h.id} className="rounded border border-slate-100 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/80">
                          <div className="text-xs text-slate-500">{h.action}</div>
                          <div className="mt-1 text-xs text-slate-700 dark:text-slate-300">{h.createdAt ? format(new Date(h.createdAt), 'd MMM yyyy HH:mm') : '—'}</div>
                          <div className="mt-1 break-words text-xs text-slate-600 dark:text-slate-400">{h.newValue ?? h.oldValue ?? ''}</div>
                        </div>
                      ))
                    ) : (
                      <div className="py-4 text-center text-xs text-slate-500">No history yet.</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50/90 px-4 py-4 dark:border-slate-700 dark:bg-slate-800/50 sm:px-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Close
            </button>
            {isAdmin && (
              <button
                type="button"
                disabled={!canSave || saving}
                onClick={submit}
                className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            )}
          </div>
        </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={doSave}
        title="Cancel Task"
        message="Are you sure you want to cancel this task? This action will send cancellation email."
        confirmLabel="Cancel Task"
        variant="danger"
      />
    </>
  );
}
