import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import toast, { Toaster } from 'react-hot-toast';
import { Plus, Eye, Send, Trash2, ClipboardList, TrendingUp, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { evaluationsApi, groupsApi, supervisorScopeApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import type { EvaluationDTO, CreateEvaluationPayload, EvaluationStatus, EvaluationType } from '../../types/evaluations';
import type { InternResponseDTO } from '../../types/users';
import type { ProjectGroup } from '../../types';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import Pagination from '../../components/admin/shared/Pagination';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';

const STATUS_OPTIONS: { value: EvaluationStatus | ''; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
];

const TYPE_OPTIONS: { value: EvaluationType | ''; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'MID_TERM', label: 'Mid-term' },
  { value: 'FINAL', label: 'Final' },
  { value: 'SPOT_CHECK', label: 'Spot check' },
];

const CREATE_EVALUATION_TYPES: { value: EvaluationType; label: string }[] = [
  { value: 'MID_TERM', label: 'Mid-term review' },
  { value: 'FINAL', label: 'Final review' },
  { value: 'SPOT_CHECK', label: 'Spot check' },
];

const SCORE_LABELS: Record<'technicalScore' | 'communicationScore' | 'attendanceScore' | 'initiativeScore', string> = {
  technicalScore: 'Technical score',
  communicationScore: 'Communication score',
  attendanceScore: 'Attendance score',
  initiativeScore: 'Initiative score',
};

const NOTE_LABELS: Record<'strengthsNote' | 'improvementNote' | 'supervisorComment', string> = {
  strengthsNote: 'Strengths',
  improvementNote: 'Areas for improvement',
  supervisorComment: 'Supervisor comment (optional)',
};

export default function EvaluationsPage() {
  const { user } = useAuth();
  const canCreate = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR';
  const isAdmin = user?.role === 'ADMIN';

  const [list, setList] = useState<EvaluationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const pageSize = 15;

  const [statusFilter, setStatusFilter] = useState<EvaluationStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<EvaluationType | ''>('');
  const [internFilter, setInternFilter] = useState<number | ''>('');
  const [groupFilter, setGroupFilter] = useState<number | ''>('');

  const [interns, setInterns] = useState<InternResponseDTO[]>([]);
  const [groups, setGroups] = useState<ProjectGroup[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [viewRow, setViewRow] = useState<EvaluationDTO | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [attendanceAutoLoading, setAttendanceAutoLoading] = useState(false);
  const [attendanceAutoHint, setAttendanceAutoHint] = useState<string>('');

  const [form, setForm] = useState<CreateEvaluationPayload>({
    internId: 0,
    groupId: undefined,
    type: 'MID_TERM',
    technicalScore: null,
    communicationScore: null,
    attendanceScore: null,
    initiativeScore: null,
    strengthsNote: '',
    improvementNote: '',
    supervisorComment: '',
    evaluationDate: new Date().toISOString().slice(0, 10),
  });

  const load = useCallback(() => {
    setLoading(true);
    evaluationsApi
      .list({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        internId: internFilter === '' ? undefined : internFilter,
        groupId: groupFilter === '' ? undefined : groupFilter,
        page,
        size: pageSize,
      })
      .then((r) => {
        setList(r.data.content ?? []);
        setTotalPages(r.data.totalPages ?? 0);
      })
      .catch(() => toast.error('Failed to load evaluations'))
      .finally(() => setLoading(false));
  }, [statusFilter, typeFilter, internFilter, groupFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(0);
  }, [statusFilter, typeFilter, internFilter, groupFilter]);

  useEffect(() => {
    if (user?.role === 'SUPERVISOR') {
      supervisorScopeApi
        .interns()
        .then((r) =>
          setInterns((r.data ?? []).map((i) => ({
            id: i.internId,
            firstName: i.firstName,
            lastName: i.lastName,
            email: '',
            role: 'INTERN',
            active: i.active,
            emailVerified: true,
            profileCompleted: true,
          })))
        )
        .catch(() => setInterns([]));
    } else {
      usersApi.getInterns(undefined, true, undefined, 0, 500).then((r) => setInterns(r.data.content ?? [])).catch(() => {});
    }
    groupsApi
      .list(0, 200)
      .then((r) => {
        const all = r.data?.content ?? [];
        const scoped = user?.role === 'SUPERVISOR' ? all.filter((g) => g.supervisorId === user.id) : all;
        setGroups(scoped);
      })
      .catch(() => {});
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!createOpen || !form.internId) {
      setAttendanceAutoHint('');
      return;
    }
    setAttendanceAutoLoading(true);
    evaluationsApi
      .attendanceScore(form.internId, form.evaluationDate || undefined, 30)
      .then((r) => {
        const score = r.data?.attendanceScore;
        if (score == null) {
          setAttendanceAutoHint('No attendance history found in the selected period.');
          return;
        }
        setForm((f) => ({ ...f, attendanceScore: score }));
        setAttendanceAutoHint(`Auto-filled from attendance history (last 30 days): ${score}/100`);
      })
      .catch(() => setAttendanceAutoHint('Could not auto-calculate attendance score right now.'))
      .finally(() => setAttendanceAutoLoading(false));
  }, [createOpen, form.internId, form.evaluationDate]);

  const submitCreate = () => {
    if (!form.internId) {
      toast.error('Select an intern');
      return;
    }
    setSaving(true);
    evaluationsApi
      .create({
        ...form,
        groupId: form.groupId || undefined,
        strengthsNote: form.strengthsNote?.trim() || undefined,
        improvementNote: form.improvementNote?.trim() || undefined,
        supervisorComment: form.supervisorComment?.trim() || undefined,
        evaluationDate: form.evaluationDate || undefined,
      })
      .then(() => {
        toast.success('Evaluation draft created');
        setCreateOpen(false);
        load();
      })
      .catch((e: { response?: { data?: { message?: string } } }) =>
        toast.error(e.response?.data?.message ?? 'Create failed')
      )
      .finally(() => setSaving(false));
  };

  const submitRow = (id: number) => {
    evaluationsApi
      .submit(id)
      .then(() => {
        toast.success('Evaluation submitted');
        load();
      })
      .catch((e: { response?: { data?: { message?: string } } }) =>
        toast.error(e.response?.data?.message ?? 'Submit failed')
      );
  };

  const internOptions = [{ value: '', label: 'All interns' }, ...interns.map((i) => ({ value: String(i.id), label: `${i.firstName} ${i.lastName}` }))];
  const groupOptions = [{ value: '', label: 'All groups' }, ...groups.map((g) => ({ value: String(g.id), label: g.name }))];

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Evaluations</h1>
          <p className="mt-1 text-sm text-slate-500">
            Performance reviews by type (mid-term, final, spot check). Draft → submit → intern acknowledges.{' '}
            <Link to="/app/interns" className="text-[#1a56db] underline">
              Interns
            </Link>
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setForm({
                internId: 0,
                groupId: undefined,
                type: 'MID_TERM',
                technicalScore: null,
                communicationScore: null,
                attendanceScore: null,
                initiativeScore: null,
                strengthsNote: '',
                improvementNote: '',
                supervisorComment: '',
                evaluationDate: new Date().toISOString().slice(0, 10),
              });
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1a56db] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a56db]/90"
          >
            <Plus className="h-4 w-4" />
            New evaluation
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="w-44">
          <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
          <FilterSelect value={statusFilter} onChange={(v) => setStatusFilter(v as EvaluationStatus | '')} options={STATUS_OPTIONS} placeholder="Status" />
        </div>
        <div className="w-44">
          <label className="mb-1 block text-xs font-medium text-slate-500">Type</label>
          <FilterSelect value={typeFilter} onChange={(v) => setTypeFilter(v as EvaluationType | '')} options={TYPE_OPTIONS} placeholder="Type" />
        </div>
        <div className="w-56">
          <label className="mb-1 block text-xs font-medium text-slate-500">Intern</label>
          <select
            value={internFilter === '' ? '' : String(internFilter)}
            onChange={(e) => setInternFilter(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {internOptions.map((o) => (
              <option key={o.value || 'all'} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="w-56">
          <label className="mb-1 block text-xs font-medium text-slate-500">Group</label>
          <select
            value={groupFilter === '' ? '' : String(groupFilter)}
            onChange={(e) => setGroupFilter(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {groupOptions.map((o) => (
              <option key={o.value || 'all'} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="h-40 animate-pulse bg-slate-50" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Intern</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Type</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Group</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Overall</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-800">{row.internName ?? row.internId}</td>
                    <td className="px-4 py-3 text-slate-600">{row.type}</td>
                    <td className="px-4 py-3 text-slate-600">{row.groupName ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {row.evaluationDate ? format(new Date(row.evaluationDate), 'd MMM yyyy') : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.overallScore != null ? `${row.overallScore}%` : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.status === 'ACKNOWLEDGED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : row.status === 'SUBMITTED'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>{row.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button type="button" title="View" onClick={() => setViewRow(row)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
                          <Eye className="h-4 w-4" />
                        </button>
                        {canCreate && row.status === 'DRAFT' && (
                          <button
                            type="button"
                            title="Submit"
                            onClick={() => submitRow(row.id)}
                            className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => setDeleteId(row.id)}
                            className="rounded p-1.5 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && list.length === 0 && <p className="py-10 text-center text-slate-500">No evaluations match your filters.</p>}
        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-4 py-3">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-[500]" role="dialog" aria-modal="true" aria-labelledby="eval-create-title">
          <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] dark:bg-black/60" onClick={() => setCreateOpen(false)} aria-hidden />
          <div
            className="relative flex min-h-full flex-col overflow-y-auto overscroll-y-contain px-4 pb-8 pt-[calc(var(--topbar-h)+0.75rem)] sm:px-6 sm:pb-10 sm:pt-[calc(var(--topbar-h)+1.25rem)]"
            onClick={() => setCreateOpen(false)}
          >
            <div
              className="solvit-modal-pop relative mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-900/5 dark:border-slate-600 dark:bg-slate-900 dark:ring-white/10"
              style={{ maxHeight: 'min(calc(100dvh - var(--topbar-h) - 2rem), 44rem)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 shrink-0 bg-gradient-to-r from-[#1a56db] via-sky-500 to-blue-400" aria-hidden />
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain p-6 sm:p-7">
                <h3 id="eval-create-title" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  New evaluation (draft)
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Intern *</label>
                    <select
                      value={form.internId || ''}
                      onChange={(e) => setForm((f) => ({ ...f, internId: Number(e.target.value) }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Select intern</option>
                      {interns.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.firstName} {i.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Group (optional)</label>
                    <select
                      value={form.groupId ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, groupId: e.target.value ? Number(e.target.value) : undefined }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">None</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Type *</label>
                    <select
                      value={form.type}
                      onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as EvaluationType }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                      {CREATE_EVALUATION_TYPES.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(['technicalScore', 'communicationScore', 'attendanceScore', 'initiativeScore'] as const).map((k) => (
                      <div key={k}>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">{SCORE_LABELS[k]} (0–100)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={form[k] ?? ''}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, [k]: e.target.value === '' ? null : Number(e.target.value) }))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                        />
                        {k === 'attendanceScore' && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            {attendanceAutoLoading ? 'Calculating from attendance history…' : (attendanceAutoHint || 'Will be auto-calculated after selecting an intern.')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Evaluation date</label>
                    <input
                      type="date"
                      lang="en"
                      value={form.evaluationDate ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, evaluationDate: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  {(['strengthsNote', 'improvementNote', 'supervisorComment'] as const).map((k) => (
                    <div key={k}>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{NOTE_LABELS[k]}</label>
                      <textarea
                        value={form[k] ?? ''}
                        onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
                        rows={2}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={submitCreate}
                  className="rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1a56db]/25 hover:bg-[#1648b8] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Create draft'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewRow && (
        <div className="fixed inset-0 z-[500]" role="dialog" aria-modal="true" aria-labelledby="eval-view-title">
          <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px]" onClick={() => setViewRow(null)} aria-hidden />
          <div className="relative flex min-h-full flex-col items-center overflow-y-auto overscroll-y-contain px-4 py-10 pt-[calc(var(--topbar-h)+1.25rem)] sm:px-6">
            <div
              className="solvit-modal-pop relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.3)] dark:border-slate-600 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative bg-gradient-to-br from-[#1a56db] via-[#1746b5] to-[#0c348a] px-5 py-5 text-white sm:px-6">
                <button
                  type="button"
                  onClick={() => setViewRow(null)}
                  className="absolute right-4 top-4 rounded-lg p-1.5 text-white/90 transition hover:bg-white/15"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
                <div className="flex items-start gap-3 pr-10">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                    <ClipboardList className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 id="eval-view-title" className="text-lg font-semibold tracking-tight sm:text-xl">
                      Evaluation #{viewRow.id}
                    </h3>
                    <p className="mt-1 text-sm text-white/85">
                      {viewRow.type ?? 'Review'} · {viewRow.status ?? '—'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-5 p-5 sm:p-6">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Intern</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{viewRow.internName}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Evaluator</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{viewRow.evaluatorName ?? '—'}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4 dark:border-sky-900/40 dark:bg-sky-950/30">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-sky-900 dark:text-sky-200">Overall score</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-lg font-bold text-[#1a56db] shadow-sm dark:bg-slate-900">
                      <TrendingUp className="h-4 w-4" />
                      {viewRow.overallScore ?? '—'}%
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(
                      [
                        ['Technical', viewRow.technicalScore],
                        ['Communication', viewRow.communicationScore],
                        ['Attendance', viewRow.attendanceScore],
                        ['Initiative', viewRow.initiativeScore],
                      ] as const
                    ).map(([label, val]) => (
                      <div key={label}>
                        <p className="text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">{label}</p>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full rounded-full bg-[#1a56db]"
                            style={{ width: `${Math.min(100, Math.max(0, typeof val === 'number' ? val : 0))}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-100">{val ?? '—'}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Strengths</p>
                    <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-100 bg-white p-3 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200">
                      {viewRow.strengthsNote?.trim() ? viewRow.strengthsNote : '—'}
                    </p>
                  </div>
                  {(viewRow.improvementNote?.trim() || viewRow.supervisorComment?.trim()) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {viewRow.improvementNote?.trim() && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">Areas for improvement</p>
                          <p className="mt-2 whitespace-pre-wrap rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-sm text-slate-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-slate-200">
                            {viewRow.improvementNote}
                          </p>
                        </div>
                      )}
                      {viewRow.supervisorComment?.trim() && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Supervisor comment</p>
                          <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-100 bg-white p-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200">
                            {viewRow.supervisorComment}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setViewRow(null)}
                    className="rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1a56db]/25 transition hover:bg-[#1648b8]"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteId != null}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId == null) return;
          evaluationsApi
            .delete(deleteId)
            .then(() => {
              toast.success('Evaluation removed');
              setDeleteId(null);
              load();
            })
            .catch(() => toast.error('Delete failed'));
        }}
        title="Delete evaluation"
        message="Soft-delete this evaluation?"
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}
