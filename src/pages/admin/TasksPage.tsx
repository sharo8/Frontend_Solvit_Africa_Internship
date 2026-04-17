import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { format } from 'date-fns';
import { CheckCircle2, ListTodo, CalendarDays, Plus, Trash2, Eye, Pencil, Layers, UsersRound } from 'lucide-react';
import DataTable, { type Column } from '../../components/admin/shared/DataTable';
import StatCard from '../../components/admin/shared/StatCard';
import Pagination from '../../components/admin/shared/Pagination';
import SearchBar from '../../components/admin/shared/SearchBar';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import AvatarInitials from '../../components/admin/shared/AvatarInitials';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import * as usersApi from '../../api/usersApi';
import CreateGroupModal from '../../components/tasks/CreateGroupModal';
import { internProfileApi, tasksApi, projectsApi } from '../../api/endpoints';
import type { Task, User, Project } from '../../types';
import KanbanBoard from '../../components/tasks/KanbanBoard';
import CreateTaskModal from '../../components/tasks/CreateTaskModal';
import CreateProjectModal from '../../components/tasks/CreateProjectModal';
import TaskDetailModal from '../../components/tasks/TaskDetailModal';
import { useAuth } from '../../context/AuthContext';

const pageSize = 10;

/**
 * Task list diagnostics in the browser console.
 * - In dev (`npm run dev`), logs run automatically.
 * - In production builds: open the console and run `localStorage.setItem('DEBUG_TASKS','1')` then refresh.
 */
const tasksApiDebug =
  import.meta.env.DEV || (typeof localStorage !== 'undefined' && localStorage.getItem('DEBUG_TASKS') === '1');

function logTasksDebug(...args: unknown[]) {
  if (tasksApiDebug) console.debug('[TasksPage]', ...args);
}

function tasksResponseMeta(data: unknown): {
  shape: string;
  totalElements?: number;
  contentLength: number;
  topLevelKeys: string[];
} {
  if (data == null) return { shape: 'null', contentLength: 0, topLevelKeys: [] };
  if (Array.isArray(data)) {
    return { shape: 'array', contentLength: data.length, totalElements: data.length, topLevelKeys: [] };
  }
  if (typeof data === 'object') {
    const o = data as Record<string, unknown>;
    const te = o.totalElements;
    return {
      shape: 'page-or-object',
      totalElements: typeof te === 'number' ? te : undefined,
      contentLength: Array.isArray(o.content) ? o.content.length : 0,
      topLevelKeys: Object.keys(o),
    };
  }
  return { shape: 'primitive', contentLength: 0, topLevelKeys: [] };
}

/** Spring Data Page JSON and edge cases */
function parseTasksFromListResponse(data: unknown): Task[] {
  if (data == null) return [];
  if (Array.isArray(data)) return data as Task[];
  if (typeof data === 'object' && data !== null) {
    const o = data as { content?: unknown; totalElements?: number };
    const c = o.content;
    if (Array.isArray(c)) return c as Task[];
    if (c == null && typeof o.totalElements === 'number' && o.totalElements > 0) {
      console.error(
        '[TasksPage] API Page has totalElements > 0 but "content" is missing or not an array — check Spring/Jackson serialization.',
        data,
      );
    }
  }
  return [];
}

function taskDueDateKey(d: string | undefined | null): string {
  if (d == null || d === '') return '';
  return String(d).slice(0, 10);
}

export default function TasksPage() {
  const { user } = useAuth();
  const isHr = user?.role === 'HR';
  const isSupervisor = user?.role === 'SUPERVISOR';
  const canMutateTasks = user?.role === 'ADMIN' || isSupervisor;
  const canCreateProjects = user?.role === 'ADMIN';
  /** Supervisors scope tasks via GET /api/tasks; table row actions are view-only (edit is admin-only). */
  const showRowEditButton = user?.role === 'ADMIN';

  const supervisorEditDisabled = (t: Task) => {
    const s = String(t.status || '');
    return s === 'VALIDATED' || s === 'CANCELLED';
  };

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  const [projects, setProjects] = useState<Project[]>([]);
  const [interns, setInterns] = useState<User[]>([]);

  const [stats, setStats] = useState<{
    total: number;
    inProgress: number;
    inReview?: number;
    validated?: number;
    completed: number;
    overdue: number;
    notStarted: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [view, setView] = useState<'table' | 'kanban'>('table');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<number | ''>('');
  const [priority, setPriority] = useState<string>('');
  const [projectId, setProjectId] = useState<number | ''>('');
  const [dueDate, setDueDate] = useState<string>('');

  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  /** SUPERVISOR: eye → view-only modal; pencil → edit metadata + review actions */
  const [supervisorTaskModalMode, setSupervisorTaskModalMode] = useState<'view' | 'edit'>('view');

  const [confirm, setConfirm] = useState<{ open: boolean; title: string; message: string; danger?: boolean; onConfirm: () => void }>({
    open: false,
    title: '',
    message: '',
    danger: false,
    onConfirm: () => {},
  });

  const emptyTasksDiagLogged = useRef(false);

  const fetchInterns = useCallback(async () => {
    if (!user?.id) return;
    try {
      if (user.role === 'ADMIN' || user.role === 'HR') {
        const r = await usersApi.getInterns(undefined, true, undefined, 0, 200);
        setInterns(r.data.content ?? []);
      } else {
        // supervisor: load interns from intern profiles
        const r = await internProfileApi.getBySupervisor(user.id);
        const mapped: User[] = (r.data ?? []).map((p: any) => p.user).filter(Boolean);
        setInterns(mapped);
      }
    } catch {
      setInterns([]);
      if (user?.role === 'SUPERVISOR') {
        toast.error('Could not load your interns. Check the connection or try again.');
      }
    }
  }, [user?.id, user?.role]);

  const fetchProjects = useCallback(async () => {
    try {
      const r = await projectsApi.list();
      setProjects(r.data ?? []);
    } catch {
      setProjects([]);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const r = await tasksApi.stats();
      logTasksDebug('GET /tasks/stats OK', r.data);
      setStats(r.data ?? null);
    } catch (e: unknown) {
      const ax = e as { response?: { status?: number; data?: unknown } };
      console.error('[TasksPage] GET /tasks/stats failed', ax.response?.status, ax.response?.data ?? e);
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const params = {
      status: status || undefined,
      assignedTo: assignedTo === '' ? undefined : assignedTo,
      projectId: projectId === '' ? undefined : projectId,
      page: 0,
      size: 500,
    };
    try {
      const r = await tasksApi.list(params);
      const meta = tasksResponseMeta(r.data);
      const parsed = parseTasksFromListResponse(r.data);
      logTasksDebug('GET /tasks OK', { params, meta, parsedCount: parsed.length });
      if (meta.contentLength === 0 && meta.totalElements != null && meta.totalElements > 0) {
        console.warn(
          '[TasksPage] API reports totalElements > 0 but "content" is missing or empty — response shape may not match Spring Page JSON.',
          meta,
          r.data,
        );
      }
      if (parsed.length === 0 && meta.totalElements === 0 && tasksApiDebug) {
        logTasksDebug('Zero tasks from API (totalElements=0). If you expected rows, check DB, filters, or supervisor scope on the backend log line [tasks] GET /api/tasks.');
      }
      setTasks(parsed);
    } catch (e: unknown) {
      const ax = e as { response?: { status?: number; data?: unknown } };
      console.error('[TasksPage] GET /tasks failed', ax.response?.status, ax.response?.data ?? e);
      setTasks([]);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [status, assignedTo, projectId]);

  useEffect(() => {
    fetchInterns();
    fetchProjects();
    fetchTasks();
    fetchStats();
  }, [fetchInterns, fetchProjects, fetchTasks, fetchStats]);

  useEffect(() => {
    logTasksDebug('Auth context user (compare with backend [tasks] log role)', {
      id: user?.id,
      role: user?.role,
      email: user?.email,
    });
  }, [user?.id, user?.role, user?.email]);

  /** When list + stats are empty for an admin, call DB diagnostics once (explains wrong datasource vs empty table vs inactive rows). */
  useEffect(() => {
    if (emptyTasksDiagLogged.current) return;
    if (user?.role !== 'ADMIN') return;
    if (statsLoading || loading) return;
    if ((stats?.total ?? 0) > 0 || tasks.length > 0) return;
    emptyTasksDiagLogged.current = true;
    tasksApi
      .diagnosticsSummary()
      .then((r) => {
        console.warn('[TasksPage] Empty task list — database diagnostic (admin only):', r.data);
        if (r.data?.hint) console.warn('[TasksPage]', r.data.hint);
      })
      .catch((e: unknown) => {
        const ax = e as { response?: { status?: number } };
        console.warn('[TasksPage] Could not load /tasks/diagnostics/summary (admin only)', ax.response?.status ?? e);
      });
  }, [user?.role, stats?.total, statsLoading, loading, tasks.length]);

  useEffect(() => {
    setPage(0);
  }, [search, status, assignedTo, priority, projectId, dueDate, view]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (!q) return true;
        return `${t.title}`.toLowerCase().includes(q);
      })
      .filter((t) => (priority ? String(t.priority || '').toUpperCase() === priority : true))
      .filter((t) => (dueDate ? taskDueDateKey(t.dueDate) === dueDate : true));
  }, [tasks, search, priority, dueDate]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageTasks = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const supervisorProductivity = useMemo(() => {
    if (!isSupervisor || filtered.length === 0) return null;
    const nonCancelled = filtered.filter((t) => t.status !== 'CANCELLED');
    const validated = nonCancelled.filter((t) => t.status === 'VALIDATED');
    const completionPct = nonCancelled.length ? Math.round((validated.length / nonCancelled.length) * 100) : 0;
    let punctual = 0;
    for (const t of validated) {
      if (!t.dueDate || !t.validatedAt) continue;
      const due = new Date(t.dueDate);
      due.setHours(23, 59, 59, 999);
      if (new Date(t.validatedAt) <= due) punctual++;
    }
    const punctualityPct = validated.length ? Math.round((punctual / validated.length) * 100) : 0;
    const avgProgress = Math.round(filtered.reduce((s, t) => s + (t.progressPercent ?? 0), 0) / filtered.length);
    return { completionPct, punctualityPct, avgProgress };
  }, [isSupervisor, filtered]);

  const supervisorName = (t: Task) => {
    const s = t.supervisor ?? t.assigner;
    return `${s?.firstName ?? ''} ${s?.lastName ?? ''}`.trim() || '—';
  };

  const priorityClasses = (p?: string) => {
    switch ((p || '').toUpperCase()) {
      case 'URGENT':
        return 'bg-red-100 text-red-700';
      case 'HIGH':
        return 'bg-orange-100 text-orange-700';
      case 'MEDIUM':
        return 'bg-amber-100 text-amber-700';
      case 'LOW':
        return 'bg-sky-100 text-sky-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const statusBadge = (s?: string) => {
    const key = String(s || '');
    const map: Record<string, { cls: string; label: string }> = {
      PENDING: { cls: 'bg-slate-100 text-slate-700', label: 'TODO' },
      IN_PROGRESS: { cls: 'bg-sky-100 text-sky-700', label: 'IN_PROGRESS' },
      IN_REVIEW: { cls: 'bg-purple-100 text-purple-700', label: 'Submitted' },
      REJECTED: { cls: 'bg-amber-100 text-amber-900', label: 'REJECTED' },
      VALIDATED: { cls: 'bg-emerald-100 text-emerald-700', label: 'VALIDATED' },
      OVERDUE: { cls: 'bg-red-100 text-red-700', label: 'OVERDUE' },
      CANCELLED: { cls: 'bg-gray-200 text-gray-800', label: 'CANCELLED' },
    };
    const v = map[key] ?? map.PENDING;
    return (
      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${v.cls}`}>{v.label}</span>
    );
  };

  const columns: Column<Task>[] = [
    {
      id: 'intern',
      header: 'Intern',
      render: (t) => (
        <div className="flex items-center gap-3">
          <AvatarInitials firstName={t.assignee?.firstName ?? '—'} lastName={t.assignee?.lastName ?? ''} profilePhotoUrl={t.assignee?.profilePhotoUrl} size="sm" />
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-slate-800">{t.assignee?.firstName ?? ''} {t.assignee?.lastName ?? ''}</div>
          </div>
        </div>
      ),
    },
    { id: 'title', header: 'Task Title', render: (t) => <div className="text-sm font-medium text-slate-900">{t.title}</div> },
    { id: 'project', header: 'Project', render: (t) => <div className="text-sm text-slate-600">{t.projectTitle ?? (t.projectId ? `#${t.projectId}` : '—')}</div> },
    {
      id: 'cohort',
      header: 'Cohort',
      render: (t) => <div className="text-sm text-slate-600">{t.cohortGroupName ?? '—'}</div>,
    },
    {
      id: 'priority',
      header: 'Priority',
      render: (t) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${priorityClasses(t.priority)}`}>{String(t.priority || 'MEDIUM').toUpperCase()}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      render: (t) => statusBadge(t.status),
    },
    {
      id: 'due',
      header: 'Due Date',
      render: (t) => <span className="text-sm text-slate-600">{t.dueDate ? format(new Date(t.dueDate), 'd MMM yyyy') : '—'}</span>,
    },
    {
      id: 'progress',
      header: 'Progress %',
      render: (t) => (
        <div className="min-w-[120px]">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>{t.progressPercent ?? 0}%</span>
            <span className="text-slate-400"> </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded bg-slate-100">
            <div className="h-full rounded bg-[#1a56db]" style={{ width: `${Math.max(0, Math.min(100, t.progressPercent ?? 0))}%` }} />
          </div>
        </div>
      ),
    },
    {
      id: 'supervisor',
      header: 'Supervisor',
      render: (t) => <span className="text-sm text-slate-600">{supervisorName(t)}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      render: (t) => (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (user?.role === 'SUPERVISOR') setSupervisorTaskModalMode('view');
              setDetailTask(t);
            }}
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="View details (read-only)"
          >
            <Eye className="h-4 w-4" />
          </button>
          {user?.role === 'SUPERVISOR' && (
            <button
              type="button"
              disabled={supervisorEditDisabled(t)}
              onClick={() => {
                setSupervisorTaskModalMode('edit');
                setDetailTask(t);
              }}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-800"
              title={
                supervisorEditDisabled(t)
                  ? 'Task is completed or cancelled — use View'
                  : 'Edit title, description, priority, due date, or review submission'
              }
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {showRowEditButton && (
            <button
              type="button"
              onClick={() => setDetailTask(t)}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Edit (admin)"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {user?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() =>
                setConfirm({
                  open: true,
                  title: 'Delete Task',
                  message: 'This will soft-delete the task.',
                  danger: true,
                  onConfirm: async () => {
                    setConfirm((c) => ({ ...c, open: false }));
                    try {
                      await tasksApi.delete(t.id);
                      toast.success('Task deleted');
                      fetchTasks();
                      fetchStats();
                    } catch {
                      toast.error('Delete failed');
                    }
                  },
                })
              }
              className="rounded p-1.5 text-red-500 hover:bg-red-50"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const internOptions = interns.map((i) => ({ value: i.id, label: `${i.firstName} ${i.lastName}` }));
  const projectOptions = projects.map((p) => ({ value: p.id, label: p.title }));

  const moveTask = (taskId: number, newStatus: string) => {
    if (isHr) {
      toast.error('HR has read-only access to tasks. Supervisors and administrators can change status.');
      return;
    }
    const t = tasks.find((x) => x.id === taskId);
    if (!t) return;
    const cur = String(t.status || '');
    if (newStatus === 'OVERDUE') {
      toast.error('OVERDUE is set automatically by the system');
      return;
    }
    if (newStatus === 'IN_REVIEW' && cur === 'IN_PROGRESS') {
      toast.error('Only the intern can submit for review (use 100% progress on My Tasks).');
      return;
    }
    if (newStatus === 'IN_PROGRESS' && cur === 'PENDING') {
      toast.error('Only the intern can start this task.');
      return;
    }
    if (newStatus === 'CANCELLED') {
      if (user?.role !== 'ADMIN' && user?.role !== 'SUPERVISOR') {
        toast.error('Only supervisors or administrators can cancel tasks');
        return;
      }
      setConfirm({
        open: true,
        title: 'Cancel Task',
        message: 'This will cancel the task and notify the assignee. Continue?',
        danger: true,
        onConfirm: async () => {
          setConfirm((c) => ({ ...c, open: false }));
          try {
            await tasksApi.patchStatus(taskId, { status: 'CANCELLED' });
            toast.success('Task canceled');
            fetchTasks();
            fetchStats();
          } catch {
            toast.error('Cancel failed');
          }
        },
      });
      return;
    }
    if (newStatus === 'VALIDATED' && cur === 'IN_REVIEW') {
      tasksApi
        .validate(taskId)
        .then(() => {
          toast.success('Task validated');
          fetchTasks();
          fetchStats();
        })
        .catch(() => toast.error('Validate failed'));
      return;
    }
    if (newStatus === 'IN_PROGRESS' && cur === 'IN_REVIEW') {
      const fb = window.prompt('Supervisor feedback (required to send back for rework):', t.feedbackNote || '');
      if (fb == null) return;
      if (!fb.trim()) {
        toast.error('Feedback is required');
        return;
      }
      tasksApi
        .patchStatus(taskId, { status: 'IN_PROGRESS', feedbackNote: fb.trim() })
        .then(() => {
          toast.success('Sent back for rework');
          fetchTasks();
          fetchStats();
        })
        .catch(() => toast.error('Move failed'));
      return;
    }
    tasksApi
      .patchStatus(taskId, { status: newStatus })
      .then(() => {
        toast.success('Status updated');
        fetchTasks();
        fetchStats();
      })
      .catch(() => toast.error('Move failed'));
  };

  return (
    <div className="space-y-8 pb-8">
      <Toaster position="top-right" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white sm:text-3xl">Tasks &amp; Projects</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {isHr
              ? 'Read-only overview of all tasks for workforce oversight. Creating or changing tasks is done by supervisors and administrators.'
              : isSupervisor
                ? 'Your list only includes tasks for interns you supervise (scoped by the server). Create tasks here or from Assign Tasks; open a task to review submissions (validate or reject). Row actions are view-only — full edit is available to administrators.'
                : 'Create, track, and evaluate tasks with automatic email notifications.'}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {canMutateTasks && (
            <>
              <button
                type="button"
                onClick={() => setCreateTaskOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-[#1a56db] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1a56db]/20 transition-colors hover:bg-[#1648b8]"
              >
                <Plus className="h-4 w-4" /> New Task
              </button>
              {canCreateProjects && (
                <button
                  type="button"
                  onClick={() => setCreateProjectOpen(true)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Layers className="h-4 w-4" /> New Project
                </button>
              )}
            </>
          )}
          {user?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <UsersRound className="h-4 w-4" /> New group (cohort)
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
        <StatCard title="Total Tasks" value={stats?.total ?? '—'} loading={statsLoading} icon={ListTodo} />
        <StatCard title="In Progress" value={stats?.inProgress ?? '—'} loading={statsLoading} icon={CalendarDays} />
        <StatCard title="Completed" value={stats?.completed ?? '—'} loading={statsLoading} icon={CheckCircle2} />
        <StatCard title="Overdue" value={stats?.overdue ?? '—'} loading={statsLoading} icon={ListTodo} />
        <StatCard title="Not Started" value={stats?.notStarted ?? '—'} loading={statsLoading} icon={ListTodo} />
      </div>

      {filtered.length > 0 && (
        <div
          className={`grid gap-6 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-slate-50 to-sky-50/60 p-5 shadow-sm dark:border-slate-700 dark:from-slate-900 dark:to-sky-950/25 sm:p-6 ${
            isSupervisor && supervisorProductivity ? 'sm:grid-cols-2 lg:grid-cols-5' : 'sm:grid-cols-3'
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Avg. progress (filtered)</div>
            <div className="mt-1 text-2xl font-bold text-slate-800 dark:text-white">
              {supervisorProductivity?.avgProgress ?? Math.round(filtered.reduce((s, t) => s + (t.progressPercent ?? 0), 0) / filtered.length)}%
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded bg-slate-200 dark:bg-gray-700">
              <div
                className="h-full rounded bg-[#1a56db]"
                style={{
                  width: `${supervisorProductivity?.avgProgress ?? Math.round(filtered.reduce((s, t) => s + (t.progressPercent ?? 0), 0) / filtered.length)}%`,
                }}
              />
            </div>
          </div>
          {isSupervisor && supervisorProductivity && (
            <>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Completion rate</div>
                <div className="mt-1 text-2xl font-bold text-slate-800 dark:text-white">{supervisorProductivity.completionPct}%</div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Validated / active (excl. cancelled)</p>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Punctuality</div>
                <div className="mt-1 text-2xl font-bold text-cyan-700 dark:text-cyan-400">{supervisorProductivity.punctualityPct}%</div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Validated on or before due date</p>
              </div>
            </>
          )}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Validated (filtered)</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {filtered.filter((t) => t.status === 'VALIDATED').length}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Needs attention</div>
            <div className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-400">
              {filtered.filter((t) => t.status === 'OVERDUE' || t.status === 'IN_REVIEW' || t.status === 'REJECTED').length}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Overdue + submitted + rejected</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/40 sm:p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Filter &amp; view</p>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="w-full min-w-[220px] max-w-xs flex-1 sm:flex-initial">
          <SearchBar value={search} onChange={setSearch} placeholder="Search task title…" />
        </div>
        <FilterSelect
          value={status}
          onChange={(v) => setStatus(v)}
          options={[
            { value: '', label: 'All Status' },
            { value: 'PENDING', label: 'TODO' },
            { value: 'IN_PROGRESS', label: 'In progress' },
            { value: 'IN_REVIEW', label: 'Submitted' },
            { value: 'COMPLETED', label: 'Done (review + validated)' },
            { value: 'VALIDATED', label: 'Validated' },
            { value: 'OVERDUE', label: 'Overdue' },
            { value: 'CANCELLED', label: 'Cancelled' },
          ]}
          placeholder="Status"
        />
        <FilterSelect
          value={assignedTo === '' ? '' : String(assignedTo)}
          onChange={(v) => setAssignedTo(v === '' ? '' : Number(v))}
          options={[{ value: '', label: 'All Assignees' }, ...internOptions.map((o) => ({ value: String(o.value), label: o.label }))]}
          placeholder="Assignee"
        />
        <FilterSelect
          value={priority}
          onChange={setPriority}
          options={[
            { value: '', label: 'All Priority' },
            { value: 'LOW', label: 'LOW' },
            { value: 'MEDIUM', label: 'MEDIUM' },
            { value: 'HIGH', label: 'HIGH' },
            { value: 'URGENT', label: 'URGENT' },
          ]}
          placeholder="Priority"
        />
        <FilterSelect
          value={projectId === '' ? '' : String(projectId)}
          onChange={(v) => setProjectId(v === '' ? '' : Number(v))}
          options={[{ value: '', label: 'All Projects' }, ...projectOptions.map((o) => ({ value: String(o.value), label: o.label }))]}
          placeholder="Project"
        />
        <input
          type="date"
          value={dueDate}
          min={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        />
        <div className="flex w-full shrink-0 gap-2 sm:ml-auto sm:w-auto">
          <button
            type="button"
            onClick={() => setView('table')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${view === 'table' ? 'bg-[#1a56db] text-white shadow-md shadow-[#1a56db]/20' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600'}`}
          >
            Table
          </button>
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${view === 'kanban' ? 'bg-[#1a56db] text-white shadow-md shadow-[#1a56db]/20' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600'}`}
          >
            Kanban
          </button>
        </div>
        </div>
      </div>

      <div className="mt-6 space-y-4">
      {view === 'kanban' ? (
        <KanbanBoard tasks={filtered} onOpen={(t) => setDetailTask(t)} onMove={moveTask} />
      ) : (
        <>
          <DataTable columns={columns} data={pageTasks} keyExtractor={(t) => t.id} loading={loading} />
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} hasNext={page < totalPages - 1} hasPrevious={page > 0} />
          )}
        </>
      )}
      </div>

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        interns={interns}
        projects={projects}
        onCreated={(created) => {
          if (created?.length) {
            setTasks((prev) => {
              const map = new Map<number, Task>();
              for (const t of created) map.set(t.id, t);
              for (const t of prev) {
                if (!map.has(t.id)) map.set(t.id, t);
              }
              return Array.from(map.values());
            });
          }
          void fetchTasks();
          void fetchStats();
        }}
      />

      <CreateProjectModal
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        onCreated={() => {
          fetchProjects();
          fetchTasks();
        }}
      />

      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        onCreated={() => {
          fetchProjects();
        }}
      />

      <TaskDetailModal
        open={detailTask != null}
        onClose={() => {
          setDetailTask(null);
          setSupervisorTaskModalMode('view');
        }}
        task={detailTask}
        supervisorUiMode={user?.role === 'SUPERVISOR' ? supervisorTaskModalMode : undefined}
        onUpdated={() => {
          fetchTasks();
          fetchStats();
        }}
      />

      {confirm.open && (
        <ConfirmModal
          open={confirm.open}
          onClose={() => setConfirm((c) => ({ ...c, open: false }))}
          onConfirm={confirm.onConfirm}
          title={confirm.title}
          message={confirm.message}
          variant={confirm.danger ? 'danger' : 'primary'}
          confirmLabel={confirm.danger ? 'Confirm' : 'Confirm'}
        />
      )}
    </div>
  );
}

