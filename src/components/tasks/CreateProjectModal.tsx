import { useEffect, useMemo, useState } from 'react';
import { X, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Project } from '../../types';
import { projectsApi } from '../../api/endpoints';
import {
  animatedControlClassName,
  FloatingInput,
  FloatingTextarea,
  SelectField,
} from '../ui/AnimatedFormFields';
import { NAME_REGEX } from '../../utils/validation';

export default function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const minDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [form, setForm] = useState<{
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    status: Project['status'];
  }>({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    status: 'ACTIVE',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const endDateMin = useMemo(() => {
    if (form.startDate) return form.startDate >= minDate ? form.startDate : minDate;
    return minDate;
  }, [minDate, form.startDate]);

  if (!open) return null;

  const scheduleError = (): string | null => {
    if (!form.endDate) return 'End date is required.';
    if (form.endDate < minDate) return 'Project end date cannot be in the past.';
    if (form.startDate && form.endDate < form.startDate) {
      return 'Project end date cannot be before the project start date.';
    }
    return null;
  };

  const submit = async () => {
    if (!NAME_REGEX.test(form.title.trim())) return toast.error('Project title must contain at least 2 letters.');

    const sched = scheduleError();
    if (sched) return toast.error(sched);

    setSaving(true);
    try {
      await projectsApi.create({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate,
        status: form.status,
      });
      toast.success('Project created');
      onCreated();
      onClose();
    } catch (e: unknown) {
      const data = (e as { response?: { data?: { message?: string; errors?: Record<string, string> } } })?.response?.data;
      if (data?.errors && typeof data.errors === 'object') {
        const msg = Object.values(data.errors).filter(Boolean).join(' · ');
        toast.error(msg || data.message || 'Validation failed');
      } else {
        toast.error(data?.message ?? 'Failed to create project');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[500]" role="dialog" aria-modal="true" aria-labelledby="create-project-modal-title">
      <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] dark:bg-black/60" aria-hidden />
      <div
        className="relative flex h-full min-h-0 flex-col overflow-y-auto overscroll-y-contain px-4 pb-10 pt-[calc(var(--topbar-h)+1.75rem)] sm:px-6 sm:pb-12 sm:pt-[calc(var(--topbar-h)+2.25rem)]"
        onClick={onClose}
        role="presentation"
      >
        <div
          className="solvit-modal-pop relative mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-900/5 dark:border-slate-600 dark:bg-slate-900 dark:ring-white/10"
          style={{ maxHeight: 'min(calc(100dvh - var(--topbar-h) - 3.5rem), 46rem)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1 shrink-0 bg-gradient-to-r from-[#1a56db] via-sky-500 to-blue-400" aria-hidden />

          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 pb-4 pt-5 dark:border-slate-700/80 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1a56db]/10 text-[#1a56db] dark:bg-[#1a56db]/20">
                <Plus className="h-5 w-5" strokeWidth={2.25} />
              </div>
              <div className="min-w-0">
                <h3 id="create-project-modal-title" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  New project
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  A standalone project (title, dates, status). Link it when you create tasks.
                </p>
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
            <div className="grid gap-5">
              <FloatingInput
                id="create-project-title"
                label="Project title"
                hideLabelWhenFilled
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                autoComplete="off"
              />

              <FloatingTextarea
                id="create-project-desc"
                label="Description"
                hideLabelWhenFilled
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 transition-colors duration-200 dark:text-slate-400">
                    Start date
                  </label>
                  <input
                    type="date"
                    min={minDate}
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className={`${animatedControlClassName} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 transition-colors duration-200 dark:text-slate-400">
                    End date
                  </label>
                  <input
                    type="date"
                    min={endDateMin}
                    value={form.endDate}
                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    className={`${animatedControlClassName} mt-1.5`}
                  />
                </div>
              </div>

              <SelectField
                label="Status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Project['status'] }))}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="ON_HOLD">ON_HOLD</option>
                <option value="CANCELLED">CANCELLED</option>
              </SelectField>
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
              {saving ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
