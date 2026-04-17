import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, X, LayoutGrid, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { tasksApi, supervisorScopeApi, projectsApi, groupsApi } from '../../api/endpoints';
import { internProfileApi } from '../../api/endpoints';
import type { InternProfile, Project, ProjectGroup, User } from '../../types';
import TaskProgressPage from './TaskProgressPage';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function AssignTasks() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'assign' | 'board'>('assign');
  const [openModal, setOpenModal] = useState(false);
  const [interns, setInterns] = useState<InternProfile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [groups, setGroups] = useState<ProjectGroup[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    assigneeId: '',
    groupId: '',
    projectId: '',
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM',
  });

  const selectedAssigneeId = form.assigneeId ? Number(form.assigneeId) : null;
  const selectedGroupId = form.groupId ? Number(form.groupId) : null;
  const selectableProjects = useMemo(() => {
    // Group mode: allow standalone projects and projects linked to the same group only.
    if (selectedGroupId) {
      return projects.filter((p) => p.groupId == null || p.groupId === selectedGroupId);
    }
    // Individual mode: if assignee selected, exclude group projects where intern is not assigned.
    if (selectedAssigneeId) {
      return projects.filter((p) => {
        if (p.groupId == null) return true;
        if (!Array.isArray(p.assignedInterns) || p.assignedInterns.length === 0) return false;
        return p.assignedInterns.some((u) => u.id === selectedAssigneeId);
      });
    }
    return projects;
  }, [projects, selectedAssigneeId, selectedGroupId]);

  useEffect(() => {
    if (!user?.id) return;
    supervisorScopeApi
      .interns()
      .then((r) =>
        setInterns((r.data || []).map((i) => ({
          id: i.internId,
          user: { id: i.internId, firstName: i.firstName, lastName: i.lastName, email: '', role: 'INTERN' } as User,
        })))
      )
      .catch(() => internProfileApi.getBySupervisor(user.id).then((r) => setInterns(r.data || [])).catch(() => setInterns([])));
  }, [user?.id]);

  useEffect(() => {
    if (!form.projectId) return;
    const current = Number(form.projectId);
    if (!selectableProjects.some((p) => p.id === current)) {
      setForm((f) => ({ ...f, projectId: '' }));
    }
  }, [form.projectId, selectableProjects]);

  useEffect(() => {
    if (!user?.id) return;
    groupsApi
      .list(0, 200)
      .then((r) => setGroups(r.data?.content ?? []))
      .catch(() => setGroups([]));
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await supervisorScopeApi.activeProjects();
        let rows = r.data ?? [];
        if (rows.length === 0) {
          const r2 = await projectsApi.list();
          rows = r2.data ?? [];
        }
        if (!cancelled) setProjects(rows);
      } catch {
        try {
          const r2 = await projectsApi.list();
          if (!cancelled) setProjects(r2.data ?? []);
        } catch {
          if (!cancelled) setProjects([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const assigneeId = Number(form.assigneeId);
    const groupId = Number(form.groupId);
    if (!form.title.trim()) {
      toast.error('Enter a title');
      return;
    }
    if (!assigneeId && !groupId) {
      toast.error('Select an intern or a group');
      return;
    }
    if (assigneeId && groupId) {
      toast.error('Choose either an intern or a group');
      return;
    }
    if (!form.projectId) {
      toast.error('Select a project');
      return;
    }
    if (!form.dueDate) {
      toast.error('Due date is required');
      return;
    }
    if (form.dueDate < todayIso()) {
      toast.error('Due date cannot be in the past');
      return;
    }
    if (form.description.length > 2000) {
      toast.error('Description must be at most 2000 characters');
      return;
    }
    setSaving(true);
    try {
      await tasksApi.create({
        title: form.title.trim().slice(0, 500),
        description: form.description.trim() || undefined,
        dueDate: form.dueDate,
        priority: form.priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
        assigneeId: assigneeId || undefined,
        projectId: Number(form.projectId),
        supervisorId: user!.id,
        assignmentMode: groupId ? 'GROUP_COHORT' : 'INDIVIDUAL',
        groupId: groupId || undefined,
      });
      toast.success(groupId ? 'Tasks assigned to the selected group' : 'Task assigned; intern was notified by email');
      setForm({ assigneeId: '', groupId: '', projectId: '', title: '', description: '', dueDate: '', priority: 'MEDIUM' });
      setOpenModal(false);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { message?: string; errors?: Record<string, string> } } })?.response?.data;
      if (data?.errors) {
        toast.error(Object.values(data.errors).join(' · ') || data.message || 'Validation failed');
      } else {
        toast.error(data?.message ?? 'Could not create task');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1a1a2e] to-[#1a56db] p-6 text-white">
        <h1 className="text-3xl font-bold">Assign tasks</h1>
        <p className="mt-1 text-sm text-blue-100">Assign tasks only to interns you manage and projects still active.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('assign')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'assign' ? 'bg-white text-[#1a56db]' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            New assignment
          </button>
          <button
            type="button"
            onClick={() => setTab('board')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'board' ? 'bg-white text-[#1a56db]' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            Progress board
          </button>
        </div>
      </div>

      {tab === 'board' && <TaskProgressPage />}

      {tab === 'assign' && (
        <>
      <div className="flex flex-wrap gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          Interns managed: <span className="font-semibold text-slate-900">{interns.length}</span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          Available projects: <span className="font-semibold text-slate-900">{projects.length}</span>
        </div>
        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1a56db] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a56db]/90"
        >
          <Plus className="h-4 w-4" />
          New task assignment
        </button>
      </div>

      {openModal && (
        <div className="fixed inset-0 z-[500]" role="dialog" aria-modal="true" aria-labelledby="assign-task-modal-title">
          <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] transition-opacity dark:bg-black/60" onClick={() => setOpenModal(false)} aria-hidden />
          <div
            className="relative flex min-h-full flex-col overflow-y-auto overscroll-y-contain px-4 pb-8 pt-[calc(var(--topbar-h)+0.75rem)] sm:px-6 sm:pb-10 sm:pt-[calc(var(--topbar-h)+1.25rem)]"
            onClick={() => setOpenModal(false)}
          >
            <form
              onSubmit={handleSubmit}
              className="solvit-modal-pop relative mx-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-900/5 dark:border-slate-600 dark:bg-slate-900 dark:ring-white/10"
              style={{ maxHeight: 'min(calc(100dvh - var(--topbar-h) - 2rem), 44rem)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 shrink-0 bg-gradient-to-r from-[#1a56db] via-sky-500 to-blue-400" aria-hidden />
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain p-6 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 id="assign-task-modal-title" className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      New task assignment
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Only interns, groups, and projects linked to your supervision are listed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenModal(false)}
                    className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Assign to intern (optional)</label>
                  <select
                    value={form.assigneeId}
                    onChange={(e) => setForm((f) => ({ ...f, assigneeId: e.target.value, groupId: e.target.value ? '' : f.groupId }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm transition focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Select intern</option>
                    {interns.map((p) => (
                      <option key={p.id} value={p.user?.id ?? p.id}>
                        {p.user ? `${p.user.firstName} ${p.user.lastName}` : p.institution || `Profile #${p.id}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Assign task to group (optional)</label>
                  <select
                    value={form.groupId}
                    onChange={(e) => setForm((f) => ({ ...f, groupId: e.target.value, assigneeId: e.target.value ? '' : f.assigneeId }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm transition focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Select group</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Project *</label>
                  <select
                    value={form.projectId}
                    onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm transition focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    required
                  >
                    <option value="">Select a project</option>
                    {selectableProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}{p.groupName ? ` (${p.groupName})` : ''}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Choose either intern or group. Project list is filtered to compatible options.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Task title *</label>
                  <input
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm transition focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Description (optional)</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm transition focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Due date *</label>
                    <input
                      type="date"
                      lang="en"
                      value={form.dueDate}
                      min={todayIso()}
                      onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm transition focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Priority</label>
                    <select
                      value={form.priority}
                      onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="URGENT">URGENT</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
                <button
                  type="button"
                  onClick={() => setOpenModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1a56db]/25 transition hover:bg-[#1648b8] disabled:opacity-50"
                >
                  {saving ? 'Assigning…' : 'Assign task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}

    </div>
  );
}
