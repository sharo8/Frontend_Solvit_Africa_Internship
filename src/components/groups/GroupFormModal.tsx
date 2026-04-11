import { useEffect, useMemo, useState } from 'react';
import { UsersRound, Search, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { groupsApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import type { InternResponseDTO, SupervisorResponseDTO } from '../../types/users';
import type { ProjectGroup } from '../../types';
import { useAuth } from '../../context/AuthContext';
import ModalFrame from './ModalFrame';
import { NAME_REGEX, validateDateRange } from '../../utils/validation';

type Mode = 'create' | 'edit';

export type GroupFormModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mode: Mode;
  initialGroup?: ProjectGroup | null;
};

const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';
const inputClass =
  'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20';

export default function GroupFormModal({ open, onClose, onSuccess, mode, initialGroup }: GroupFormModalProps) {
  const { user } = useAuth();
  const minDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const canEditSupervisor = user?.role === 'ADMIN' || user?.role === 'HR';

  const [supervisors, setSupervisors] = useState<SupervisorResponseDTO[]>([]);
  const [interns, setInterns] = useState<InternResponseDTO[]>([]);
  const [loadingSup, setLoadingSup] = useState(false);
  const [loadingInterns, setLoadingInterns] = useState(false);
  const [internSearch, setInternSearch] = useState('');
  const [selectedInternIds, setSelectedInternIds] = useState<number[]>([]);

  const [form, setForm] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    supervisorId: '' as number | '',
    status: 'ACTIVE' as ProjectGroup['status'],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoadingSup(true);
    usersApi
      .getSupervisors(undefined, true, 0, 200)
      .then((r) => setSupervisors(r.data.content ?? []))
      .catch(() => setSupervisors([]))
      .finally(() => setLoadingSup(false));
  }, [open]);

  useEffect(() => {
    if (!open || mode !== 'create') return;
    setLoadingInterns(true);
    usersApi
      .getInterns(undefined, true, undefined, 0, 500)
      .then((r) => setInterns(r.data.content ?? []))
      .catch(() => setInterns([]))
      .finally(() => setLoadingInterns(false));
  }, [open, mode]);

  useEffect(() => {
    if (!open) {
      setSelectedInternIds([]);
      setInternSearch('');
      return;
    }
    if (mode === 'edit' && initialGroup) {
      setForm({
        name: initialGroup.name ?? '',
        description: initialGroup.description ?? '',
        startDate: initialGroup.startDate?.slice(0, 10) ?? '',
        endDate: initialGroup.endDate?.slice(0, 10) ?? '',
        supervisorId: initialGroup.supervisorId ?? '',
        status: initialGroup.status ?? 'ACTIVE',
      });
    }
    if (mode === 'create') {
      setForm({
        name: '',
        description: '',
        startDate: '',
        endDate: '',
        supervisorId: '',
        status: 'ACTIVE',
      });
    }
  }, [open, mode, initialGroup]);

  const resetCreate = () => {
    setForm({ name: '', description: '', startDate: '', endDate: '', supervisorId: '', status: 'ACTIVE' });
    setSelectedInternIds([]);
    setInternSearch('');
  };

  const q = internSearch.trim().toLowerCase();
  const filteredInterns = interns.filter((i) => {
    if (!q) return true;
    const name = `${i.firstName ?? ''} ${i.lastName ?? ''}`.toLowerCase();
    const email = (i.email ?? '').toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  const toggleIntern = (id: number) => {
    setSelectedInternIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAllVisible = () => {
    const visibleIds = filteredInterns.map((i) => i.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedInternIds.includes(id));
    if (allSelected) {
      setSelectedInternIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedInternIds((prev) => [...new Set([...prev, ...visibleIds])]);
    }
  };

  const handleSubmit = async () => {
    if (!NAME_REGEX.test(form.name.trim())) return toast.error('Group name must contain at least 2 letters and no digits only');
    if (mode === 'create' && form.supervisorId === '') return toast.error('Select a supervisor');
    if (!validateDateRange(form.startDate || undefined, form.endDate || undefined)) {
      return toast.error('End date must be after start date');
    }

    setSaving(true);
    try {
      if (mode === 'create') {
        const res = await groupsApi.create({
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          supervisorId: Number(form.supervisorId),
        });
        const groupId = res.data?.id;
        let added = 0;
        let failed = 0;
        if (groupId != null && selectedInternIds.length > 0) {
          for (const internId of selectedInternIds) {
            try {
              await groupsApi.addIntern(groupId, internId);
              added++;
            } catch {
              failed++;
            }
          }
        }
        if (added > 0 && failed === 0) {
          toast.success(`Cohort created — ${added} intern(s) added`);
        } else if (added > 0) {
          toast.success(`Cohort created — ${added} added, ${failed} failed`);
        } else {
          toast.success('Cohort created');
        }
        resetCreate();
      } else {
        if (!initialGroup?.id) return;
        await groupsApi.update(initialGroup.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          status: form.status,
        });
        if (canEditSupervisor && form.supervisorId !== '' && form.supervisorId !== initialGroup.supervisorId) {
          await groupsApi.assignSupervisor(initialGroup.id, Number(form.supervisorId));
        }
        toast.success('Cohort updated');
      }
      onSuccess();
      onClose();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Request failed');
    } finally {
      setSaving(false);
    }
  };

  const visibleIds = filteredInterns.map((i) => i.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedInternIds.includes(id));

  const title = mode === 'create' ? 'New cohort' : 'Edit cohort';
  const subtitle =
    mode === 'create'
      ? 'Define the cohort, assign a supervisor, and optionally enroll interns in one step.'
      : 'Update cohort details and status. Manage members from the cohort detail view.';

  return (
    <ModalFrame
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size={mode === 'create' ? 'xl' : 'lg'}
      icon={<UsersRound className="h-5 w-5 text-white" />}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1a56db] to-[#1547b8] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/25 transition hover:brightness-105 disabled:opacity-50"
          >
            {mode === 'create' ? (
              <>
                <UsersRound className="h-4 w-4" />
                {saving ? 'Creating…' : 'Create cohort'}
              </>
            ) : (
              <>
                <Pencil className="h-4 w-4" />
                {saving ? 'Saving…' : 'Save changes'}
              </>
            )}
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Cohort name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className={inputClass}
              placeholder="e.g. Dev Web Kigali Q1 2026"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              className={`${inputClass} resize-y min-h-[88px]`}
              placeholder="Objectives, location, specialty…"
            />
          </div>

          {mode === 'create' && (
            <div className="sm:col-span-2">
              <label className={labelClass}>Supervisor *</label>
              <select
                value={form.supervisorId === '' ? '' : String(form.supervisorId)}
                onChange={(e) => setForm((f) => ({ ...f, supervisorId: e.target.value ? Number(e.target.value) : '' }))}
                className={inputClass}
                disabled={loadingSup}
              >
                <option value="">{loadingSup ? 'Loading…' : 'Select supervisor'}</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'edit' && canEditSupervisor && (
            <div className="sm:col-span-2">
              <label className={labelClass}>Supervisor</label>
              <select
                value={form.supervisorId === '' ? '' : String(form.supervisorId)}
                onChange={(e) => setForm((f) => ({ ...f, supervisorId: e.target.value ? Number(e.target.value) : '' }))}
                className={inputClass}
                disabled={loadingSup}
              >
                <option value="">{loadingSup ? 'Loading…' : 'Select supervisor'}</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">Changing supervisor updates cohort ownership for this group.</p>
            </div>
          )}

          {mode === 'edit' && !canEditSupervisor && initialGroup?.supervisorName && (
            <div className="sm:col-span-2 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-700">
              <span className="font-medium text-slate-600">Supervisor: </span>
              {initialGroup.supervisorName}
            </div>
          )}

          <div>
            <label className={labelClass}>Start date</label>
            <input
              type="date"
              min={minDate}
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>End date</label>
            <input
              type="date"
              min={minDate}
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              className={inputClass}
            />
          </div>

          {mode === 'edit' && (
            <div className="sm:col-span-2">
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectGroup['status'] }))}
                className={inputClass}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="ON_HOLD">ON_HOLD</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
          )}
        </div>

        {mode === 'create' && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ring-1 ring-slate-100/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-800">Assign interns (optional)</p>
                <p className="text-xs text-slate-500">Selected interns receive a confirmation e-mail.</p>
              </div>
              {selectedInternIds.length > 0 && (
                <span className="rounded-full bg-[#1a56db]/10 px-3 py-1 text-xs font-semibold text-[#1a56db]">
                  {selectedInternIds.length} selected
                </span>
              )}
            </div>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={internSearch}
                onChange={(e) => setInternSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20"
              />
            </div>
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="w-11 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                        disabled={loadingInterns || filteredInterns.length === 0}
                        className="rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
                      />
                    </th>
                    <th className="px-3 py-2.5">Intern</th>
                    <th className="hidden px-3 py-2.5 sm:table-cell">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {loadingInterns ? (
                    <tr>
                      <td colSpan={3} className="px-3 py-8 text-center text-slate-500">
                        Loading interns…
                      </td>
                    </tr>
                  ) : filteredInterns.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-3 py-8 text-center text-slate-500">
                        {interns.length === 0 ? 'No active interns.' : 'No matches.'}
                      </td>
                    </tr>
                  ) : (
                    filteredInterns.map((i) => (
                      <tr key={i.id} className="transition hover:bg-slate-50/90">
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={selectedInternIds.includes(i.id)}
                            onChange={() => toggleIntern(i.id)}
                            className="rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-medium text-slate-800">
                          {i.firstName} {i.lastName}
                        </td>
                        <td className="hidden max-w-[220px] truncate px-3 py-2.5 text-slate-600 sm:table-cell">{i.email}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
