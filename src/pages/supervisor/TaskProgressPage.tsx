import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import { Paperclip, CheckCircle2, XCircle } from 'lucide-react';
import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd';
import { tasksApi } from '../../api/endpoints';
import type { Task } from '../../types';
import ProductivityDashboard from '../../components/tasks/ProductivityDashboard';

const COL = {
  todo: { key: 'todo', title: 'TO DO', bg: '#f8fafc' },
  wip: { key: 'wip', title: 'IN PROGRESS', bg: '#eff6ff' },
  submitted: { key: 'submitted', title: 'SUBMITTED', bg: '#fefce8' },
  done: { key: 'done', title: 'COMPLETED', bg: '#f0fdf4' },
} as const;

function columnForTask(t: Task): keyof typeof COL {
  if (t.status === 'VALIDATED') return 'done';
  if (t.status === 'IN_REVIEW') return 'submitted';
  if (t.status === 'PENDING') return 'todo';
  return 'wip';
}

function priorityClass(p?: string | null) {
  const x = (p || 'MEDIUM').toUpperCase();
  if (x === 'URGENT') return 'bg-red-600 text-white animate-pulse';
  if (x === 'HIGH') return 'bg-orange-500 text-white';
  if (x === 'MEDIUM') return 'bg-blue-500 text-white';
  return 'bg-slate-400 text-white';
}

function deadlineClass(t: Task) {
  if (!t.dueDate) return 'text-slate-600';
  const due = parseISO(t.dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  if (d < 0) return 'text-red-600 font-semibold';
  if (d <= 1) return 'text-amber-600 font-semibold';
  return 'text-emerald-700';
}

export default function TaskProgressPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = () => {
    setLoading(true);
    tasksApi
      .list({ page: 0, size: 200 })
      .then((r) => {
        const data = r.data as { content?: Task[] };
        setTasks((data.content || []).filter((t) => t.status !== 'CANCELLED'));
      })
      .catch(() => {
        setTasks([]);
        toast.error('Could not load tasks');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void load();
  }, []);

  const grouped = useMemo(() => {
    const g: Record<string, Task[]> = { todo: [], wip: [], submitted: [], done: [] };
    for (const t of tasks) {
      g[columnForTask(t)].push(t);
    }
    return g;
  }, [tasks]);

  const onDragEnd = (result: DropResult) => {
    const { destination, draggableId } = result;
    if (!destination) return;
    toast('Reordering is visual only — use Validate / Reject or intern workflow to change status.', { icon: 'ℹ️' });
    void draggableId;
    void destination;
  };

  const validate = async (id: number) => {
    try {
      await tasksApi.validate(id);
      toast.success('Task validated');
      load();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Could not validate');
    }
  };

  const reject = async () => {
    if (!rejectId) return;
    const r = rejectReason.trim();
    if (r.length < 3) {
      toast.error('Enter a short reason (at least 3 characters).');
      return;
    }
    try {
      await tasksApi.reject(rejectId, r);
      toast.success('Task rejected');
      setRejectId(null);
      setRejectReason('');
      load();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Could not reject');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Productivity</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Per-intern completion, punctuality, and recent activity.</p>
        <div className="mt-4">
          <ProductivityDashboard tasks={tasks} />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Task board</h2>
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="mt-4 grid gap-3 lg:grid-cols-4">
              {(Object.keys(COL) as (keyof typeof COL)[]).map((colKey) => {
                const meta = COL[colKey];
                const list = grouped[meta.key] ?? [];
                return (
                  <div key={meta.key} className="rounded-xl border border-slate-100 p-2" style={{ backgroundColor: meta.bg }}>
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-700">{meta.title}</span>
                      <span className="text-xs text-slate-500">{list.length}</span>
                    </div>
                    <Droppable droppableId={meta.key}>
                      {(provided) => (
                        <div ref={provided.innerRef} {...provided.droppableProps} className="min-h-[140px] space-y-2">
                          {list.map((t, idx) => (
                            <Draggable key={t.id} draggableId={String(t.id)} index={idx}>
                              {(p) => (
                                <div
                                  ref={p.innerRef}
                                  {...p.draggableProps}
                                  {...p.dragHandleProps}
                                  className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-gray-600 dark:bg-gray-800"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
                                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${priorityClass(t.priority)}`}>
                                      {t.priority || 'MEDIUM'}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                                    {(t.assignedToName ||
                                      (t.assignee ? `${t.assignee.firstName ?? ''} ${t.assignee.lastName ?? ''}`.trim() : '—')) +
                                      (t.assignedToAvatar ? ` (${t.assignedToAvatar})` : '')}
                                  </p>
                                  <p className={`mt-1 text-xs ${deadlineClass(t)}`}>
                                    Due {t.dueDate ? format(parseISO(t.dueDate), 'd MMM') : '—'}
                                  </p>
                                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-gray-700">
                                    <div
                                      className="h-full rounded-full bg-blue-500"
                                      style={{ width: `${Math.max(0, Math.min(100, t.progressPercent ?? 0))}%` }}
                                    />
                                  </div>
                                  <p className="mt-1 text-[10px] text-slate-500">{t.progressPercent ?? 0}%</p>
                                  {(t.completionEvidence || t.evidenceUrl) && (
                                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-600">
                                      <Paperclip className="h-3 w-3" />
                                      Proof attached
                                    </p>
                                  )}
                                  {(t.submissionCount ?? 0) > 1 && (
                                    <p className="mt-1 text-[10px] font-semibold text-orange-600">Re-submitted ×{t.submissionCount}</p>
                                  )}
                                  {meta.key === 'submitted' && (
                                    <div className="mt-2 flex flex-wrap gap-1">
                                      <button
                                        type="button"
                                        onClick={() => void validate(t.id)}
                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                      >
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Validate
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setRejectId(t.id);
                                          setRejectReason('');
                                        }}
                                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                                      >
                                        <XCircle className="h-3.5 w-3.5" />
                                        Reject
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                );
              })}
            </div>
          </DragDropContext>
        )}
      </div>

      {rejectId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setRejectId(null)} aria-hidden />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Reject task</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              placeholder="Reason shown to the intern"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectId(null)} className="rounded-lg border px-3 py-1.5 text-sm">
                Cancel
              </button>
              <button type="button" onClick={() => void reject()} className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white">
                Confirm reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
