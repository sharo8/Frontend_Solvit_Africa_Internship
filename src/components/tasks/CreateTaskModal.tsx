import { useEffect, useMemo, useState } from 'react';
import { X, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Project, ProjectGroup, User } from '../../types';
import type { Task } from '../../types';
import { groupsApi, tasksApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import type { SupervisorResponseDTO } from '../../types/users';
import {
  animatedControlClassName,
  animatedLabelClassName,
  FloatingInput,
  FloatingTextarea,
  SelectField,
} from '../ui/AnimatedFormFields';
import { useAuth } from '../../context/AuthContext';

type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
type Mode = 'INDIVIDUAL' | 'GROUP_COHORT';

export default function CreateTaskModal({
  open,
  onClose,
  interns,
  projects,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  interns: User[];
  projects: Project[];
  /** Newly created tasks (for immediate UI merge); list is still refetched. */
  onCreated?: (created?: Task[]) => void;
}) {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'SUPERVISOR';

  const minDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [supervisors, setSupervisors] = useState<SupervisorResponseDTO[]>([]);
  const [groups, setGroups] = useState<ProjectGroup[]>([]);
  const [prereqOptions, setPrereqOptions] = useState<Task[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);

  const [form, setForm] = useState<{
    title: string;
    description: string;
    dueDate: string;
    priority: Priority;
    assignmentMode: Mode;
    assigneeId: number | '';
    groupId: number | '';
    projectId: number | '';
    supervisorId: number | '';
    dependsOnTaskId: number | '';
    instructions: string;
    estimatedHours: number | '';
    evidenceType: string;
  }>({
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM',
    assignmentMode: 'INDIVIDUAL',
    assigneeId: '',
    groupId: '',
    projectId: '',
    supervisorId: '',
    dependsOnTaskId: '',
    instructions: '',
    estimatedHours: '',
    evidenceType: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoadingMeta(true);
    if (isSupervisor) {
      groupsApi
        .list(0, 200)
        .then((r) => setGroups(r.data?.content ?? []))
        .catch(() => {
          toast.error('Could not load your cohorts');
          setGroups([]);
        })
        .finally(() => setLoadingMeta(false));
      return;
    }
    Promise.all([
      usersApi.getSupervisors(undefined, true, 0, 200).then((r) => r.data.content ?? []),
      groupsApi.list(0, 200).then((r) => r.data?.content ?? []),
    ])
      .then(([sup, gr]) => {
        setSupervisors(sup);
        setGroups(gr);
      })
      .catch(() => {
        toast.error('Could not load supervisors or groups');
      })
      .finally(() => setLoadingMeta(false));
  }, [open, isSupervisor]);

  useEffect(() => {
    if (!open || !isSupervisor || !user?.id) return;
    setForm((f) => (f.supervisorId === '' ? { ...f, supervisorId: user.id } : f));
  }, [open, isSupervisor, user?.id]);

  useEffect(() => {
    if (!open || form.assignmentMode !== 'INDIVIDUAL' || form.assigneeId === '') {
      setPrereqOptions([]);
      return;
    }
    tasksApi
      .list({ assignedTo: Number(form.assigneeId), size: 200, page: 0 })
      .then((r) => {
        const rows = (r.data as { content?: Task[] })?.content ?? [];
        setPrereqOptions(rows.filter((t) => t.status !== 'CANCELLED'));
      })
      .catch(() => setPrereqOptions([]));
  }, [open, form.assignmentMode, form.assigneeId]);

  /** Cohorts with no end date, or end date on or after today (yyyy-mm-dd). */
  const cohortsStillActive = useMemo(() => {
    return groups.filter((g) => {
      const end = g.endDate?.slice(0, 10);
      if (end == null || end === '') return true;
      return end >= minDate;
    });
  }, [groups, minDate]);

  /** All projects returned for the user (server already scopes & filters by end date). Sorted for quick scanning. */
  const projectsForSelect = useMemo(() => {
    return [...projects].sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }));
  }, [projects]);

  useEffect(() => {
    if (!open || form.assignmentMode !== 'GROUP_COHORT' || form.groupId === '') return;
    if (!cohortsStillActive.some((g) => g.id === form.groupId)) {
      setForm((f) => ({ ...f, groupId: '', supervisorId: '' }));
    }
  }, [open, form.assignmentMode, form.groupId, cohortsStillActive]);

  useEffect(() => {
    if (!open || form.projectId === '') return;
    if (!projectsForSelect.some((p) => p.id === form.projectId)) {
      setForm((f) => ({ ...f, projectId: '' }));
    }
  }, [open, form.projectId, projectsForSelect]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const groupSupervisorReadonlyLabel = useMemo(() => {
    if (form.assignmentMode !== 'GROUP_COHORT' || form.groupId === '') {
      return '';
    }
    const g = groups.find((x) => x.id === form.groupId);
    if (!g) return '';
    if (g.supervisorName?.trim()) return g.supervisorName.trim();
    if (form.supervisorId !== '') {
      const s = supervisors.find((u) => u.id === form.supervisorId);
      if (s) return `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim();
    }
    return '';
  }, [form.assignmentMode, form.groupId, form.supervisorId, groups, supervisors]);

  if (!open) return null;

  const reset = () =>
    setForm({
      title: '',
      description: '',
      dueDate: '',
      priority: 'MEDIUM',
      assignmentMode: 'INDIVIDUAL',
      assigneeId: '',
      groupId: '',
      projectId: '',
      supervisorId: isSupervisor && user?.id ? user.id : '',
      dependsOnTaskId: '',
      instructions: '',
      estimatedHours: '',
      evidenceType: '',
    });

  const onProjectChange = (projectIdStr: string) => {
    const v = projectIdStr === '' ? '' : Number(projectIdStr);
    setForm((f) => {
      let supervisorId = f.supervisorId;
      if (isSupervisor && user?.id) {
        supervisorId = user.id;
      } else if (f.assignmentMode === 'INDIVIDUAL' && v !== '') {
        const p = projects.find((x) => x.id === v);
        if (p?.supervisorId) {
          supervisorId = p.supervisorId;
        }
      }
      return {
        ...f,
        projectId: v === '' ? '' : v,
        supervisorId,
      };
    });
  };

  const submit = async () => {
    if (!form.title.trim()) return toast.error('Title is required');
    if (!form.dueDate) return toast.error('Due date is required');
    if (form.dueDate < minDate) return toast.error('Due date cannot be in the past');
    if (form.projectId === '') return toast.error('Select a project');

    if (form.assignmentMode === 'INDIVIDUAL') {
      if (!form.assigneeId) return toast.error('Select an intern');
      if (form.supervisorId === '') return toast.error('Supervisor is required');
      if (isSupervisor && form.supervisorId !== user?.id) return toast.error('You can only create tasks under your own supervisor account');
    } else {
      if (cohortsStillActive.length === 0) {
        return toast.error('No cohorts available — every cohort’s end date has already passed.');
      }
      if (form.groupId === '') return toast.error('Select a cohort');
      if (form.supervisorId === '') {
        return toast.error('This cohort has no supervisor; assign one to the group before creating tasks.');
      }
    }
    if (form.title.trim().length > 500) return toast.error('Title must be at most 500 characters');
    if (form.description.trim().length > 2000) return toast.error('Description must be at most 2000 characters');
    if (form.instructions.trim().length > 5000) return toast.error('Instructions must be at most 5000 characters');
    let estimatedHours: number | undefined;
    if (form.estimatedHours !== '') {
      const n = Number(form.estimatedHours);
      if (!Number.isFinite(n) || n < 0) return toast.error('Estimated hours must be a non-negative number');
      estimatedHours = Math.min(1000, Math.floor(n));
    }

    setSaving(true);
    try {
      const res = await tasksApi.create({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        instructions: form.instructions.trim() || undefined,
        estimatedHours,
        evidenceType: form.evidenceType.trim() || undefined,
        dueDate: form.dueDate,
        priority: form.priority,
        supervisorId: Number(form.supervisorId),
        assignmentMode: form.assignmentMode,
        projectId: Number(form.projectId),
        assigneeId: form.assignmentMode === 'INDIVIDUAL' ? Number(form.assigneeId) : undefined,
        groupId: form.assignmentMode === 'GROUP_COHORT' ? Number(form.groupId) : undefined,
        dependsOnTaskId: form.dependsOnTaskId === '' ? undefined : Number(form.dependsOnTaskId),
      });
      const n = res.data?.tasks?.length ?? 0;
      toast.success(n > 1 ? `${n} tasks created and interns notified` : 'Task created and email sent');
      reset();
      onCreated?.(res.data?.tasks);
      onClose();
    } catch (e: unknown) {
      const data = (e as { response?: { data?: { message?: string; errors?: Record<string, string> } } })?.response?.data;
      if (data?.errors && typeof data.errors === 'object') {
        const msg = Object.values(data.errors).filter(Boolean).join(' · ');
        toast.error(msg || data.message || 'Validation failed');
      } else {
        toast.error(data?.message ?? 'Failed to create task');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[500]" role="dialog" aria-modal="true" aria-labelledby="create-task-modal-title">
      <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] dark:bg-black/60" aria-hidden />
      <div
        className="relative flex min-h-full flex-col overflow-y-auto overscroll-y-contain px-4 pb-10 pt-[calc(var(--topbar-h)+1.75rem)] sm:px-6 sm:pb-12 sm:pt-[calc(var(--topbar-h)+2.25rem)]"
        onClick={onClose}
        role="presentation"
      >
        <div
          className="solvit-modal-pop relative mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-900/5 dark:border-slate-600 dark:bg-slate-900 dark:ring-white/10"
          style={{ maxHeight: 'min(calc(100dvh - var(--topbar-h) - 3.5rem), 44rem)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1 shrink-0 bg-gradient-to-r from-[#1a56db] via-sky-500 to-blue-400" aria-hidden />

          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 pb-4 pt-5 dark:border-slate-700/80 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1a56db]/10 text-[#1a56db] dark:bg-[#1a56db]/20">
                <Plus className="h-5 w-5" strokeWidth={2.25} />
              </div>
              <div className="min-w-0">
                <h3 id="create-task-modal-title" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  New task
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Assign work with a clear deadline and priority.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="solvit-modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
            <p className="rounded-xl border border-sky-100/80 bg-sky-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 transition-colors dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-slate-300">
              Every task must be linked to a project. Cohort mode creates one task per intern; the cohort supervisor is fixed.
              Submission for review requires a check-in that day and any prerequisite task to be validated.
            </p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <SelectField
                  label="Assignment"
                  value={form.assignmentMode}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      assignmentMode: e.target.value as Mode,
                      assigneeId: '',
                      groupId: '',
                      dependsOnTaskId: '',
                      projectId: '',
                      supervisorId: isSupervisor && user?.id ? user.id : '',
                    }))
                  }
                >
                  <option value="INDIVIDUAL">Individual intern</option>
                  <option value="GROUP_COHORT">Whole cohort (one task per intern)</option>
                </SelectField>
              </div>

              <div className="sm:col-span-2">
                <FloatingInput
                  id="create-task-title"
                  label="Title (e.g. internship report)"
                  hideLabelWhenFilled
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  autoComplete="off"
                />
              </div>
              <div className="sm:col-span-2">
                <FloatingTextarea
                  id="create-task-desc"
                  label="Description"
                  hideLabelWhenFilled
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={3}
                />
              </div>
              <div className="sm:col-span-2">
                <FloatingTextarea
                  id="create-task-instructions"
                  label="Instructions for the intern (optional)"
                  hideLabelWhenFilled
                  value={form.instructions}
                  onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                  rows={3}
                />
              </div>
              <div>
                <FloatingInput
                  id="create-task-est-hours"
                  label="Estimated hours (optional)"
                  hideLabelWhenFilled
                  type="number"
                  min={0}
                  step={1}
                  value={form.estimatedHours === '' ? '' : String(form.estimatedHours)}
                  onChange={(e) => {
                    const v = e.target.value;
                    setForm((f) => ({ ...f, estimatedHours: v === '' ? '' : Number(v) }));
                  }}
                  autoComplete="off"
                />
              </div>
              <div>
                <SelectField
                  label="Expected proof type (optional)"
                  value={form.evidenceType}
                  onChange={(e) => setForm((f) => ({ ...f, evidenceType: e.target.value }))}
                >
                  <option value="">Any</option>
                  <option value="FILE">FILE</option>
                  <option value="URL">URL</option>
                  <option value="TEXT">TEXT</option>
                </SelectField>
              </div>
              <div>
                <SelectField
                  label="Priority"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as Priority }))}
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </SelectField>
              </div>
              <div>
                <label className={animatedLabelClassName}>Due date</label>
                <input
                  type="date"
                  min={minDate}
                  value={form.dueDate}
                  onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                  className={`${animatedControlClassName} mt-1.5`}
                />
              </div>

              {form.assignmentMode === 'INDIVIDUAL' ? (
                <div className="sm:col-span-2">
                  <SelectField
                    label="Assigned to"
                    value={form.assigneeId === '' ? '' : String(form.assigneeId)}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, assigneeId: e.target.value ? Number(e.target.value) : '', dependsOnTaskId: '' }))
                    }
                  >
                    <option value="">Select intern</option>
                    {interns.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.firstName} {i.lastName}
                      </option>
                    ))}
                  </SelectField>
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <SelectField
                    label="Cohort"
                    hint="Only cohorts whose end date is today or in the future are listed."
                    value={form.groupId === '' ? '' : String(form.groupId)}
                    onChange={(e) => {
                      const id = e.target.value ? Number(e.target.value) : '';
                      const g = id === '' ? undefined : cohortsStillActive.find((x) => x.id === id);
                      setForm((f) => ({
                        ...f,
                        groupId: id === '' ? '' : id,
                        supervisorId: g?.supervisorId != null ? g.supervisorId : '',
                      }));
                    }}
                    disabled={loadingMeta}
                  >
                    <option value="">{loadingMeta ? 'Loading…' : 'Select cohort'}</option>
                    {cohortsStillActive.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                        {g.supervisorName ? ` — ${g.supervisorName}` : ''}
                      </option>
                    ))}
                  </SelectField>
                  {!loadingMeta && groups.length > 0 && cohortsStillActive.length === 0 && (
                    <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">
                      All cohorts have an end date in the past. Create a new group or extend an end date to assign
                      cohort tasks.
                    </p>
                  )}
                </div>
              )}

              <div className="sm:col-span-2">
                <SelectField
                  label={
                    <>
                      Project <span className="text-red-500">*</span>
                    </>
                  }
                  hint="Ongoing and upcoming projects in your scope (the server applies the schedule rules)."
                  value={form.projectId === '' ? '' : String(form.projectId)}
                  onChange={(e) => onProjectChange(e.target.value)}
                >
                  <option value="">Select a project</option>
                  {projectsForSelect.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </SelectField>
              </div>

              {form.assignmentMode === 'GROUP_COHORT' ? (
                <div className="sm:col-span-2">
                  <label className={animatedLabelClassName}>
                    Supervisor <span className="text-red-500">*</span>
                  </label>
                  <div
                    className={`${animatedControlClassName} mt-1.5 cursor-default bg-slate-50 text-slate-800 dark:bg-slate-800/80 dark:text-slate-100`}
                    aria-readonly="true"
                  >
                    {form.groupId === ''
                      ? 'Select a cohort first'
                      : groupSupervisorReadonlyLabel || 'No supervisor on this cohort'}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    For whole-cohort tasks, the supervisor is the cohort supervisor and cannot be changed here.
                  </p>
                </div>
              ) : isSupervisor ? (
                <div className="sm:col-span-2">
                  <label className={animatedLabelClassName}>
                    Supervisor <span className="text-red-500">*</span>
                  </label>
                  <div
                    className={`${animatedControlClassName} mt-1.5 cursor-default bg-slate-50 text-slate-800 dark:bg-slate-800/80 dark:text-slate-100`}
                    aria-readonly="true"
                  >
                    {user?.firstName} {user?.lastName}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Tasks are created under your supervisor account.</p>
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <SelectField
                    label={
                      <>
                        Supervisor <span className="text-red-500">*</span>
                      </>
                    }
                    hint="Must match the project supervisor when the selected project has one. Standalone projects allow any supervisor."
                    value={form.supervisorId === '' ? '' : String(form.supervisorId)}
                    onChange={(e) => setForm((f) => ({ ...f, supervisorId: e.target.value ? Number(e.target.value) : '' }))}
                    disabled={loadingMeta}
                  >
                    <option value="">{loadingMeta ? 'Loading…' : 'Select supervisor'}</option>
                    {supervisors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.firstName} {s.lastName}
                      </option>
                    ))}
                  </SelectField>
                </div>
              )}

              {form.assignmentMode === 'INDIVIDUAL' && (
                <div className="sm:col-span-2">
                  <SelectField
                    label="Prerequisite task (optional)"
                    hint="That task must be validated before this one can be submitted."
                    value={form.dependsOnTaskId === '' ? '' : String(form.dependsOnTaskId)}
                    onChange={(e) => setForm((f) => ({ ...f, dependsOnTaskId: e.target.value ? Number(e.target.value) : '' }))}
                  >
                    <option value="">None</option>
                    {prereqOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.id} — {t.title} ({t.status})
                      </option>
                    ))}
                  </SelectField>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-5 py-4 dark:border-slate-700/80 dark:bg-slate-800/50 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className="rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1a56db]/25 transition-colors hover:bg-[#1648b8] disabled:opacity-50 dark:shadow-none"
            >
              {saving ? 'Creating…' : 'Create task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
