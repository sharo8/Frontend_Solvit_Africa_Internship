import { useCallback, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import toast, { Toaster } from 'react-hot-toast';
import { UsersRound, Plus, Eye, Pencil, Trash2, Search, UserPlus } from 'lucide-react';
import { groupsApi } from '../../api/endpoints';
import type { ProjectGroup } from '../../types';
import { useAuth } from '../../context/AuthContext';
import SearchBar from '../../components/admin/shared/SearchBar';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import Pagination from '../../components/admin/shared/Pagination';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import GroupFormModal from '../../components/groups/GroupFormModal';
import GroupDetailModal from '../../components/groups/GroupDetailModal';

const PAGE_SIZE = 10;

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debouncedValue;
}

const statusBadge = (s: string) => {
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-800',
    COMPLETED: 'bg-slate-200 text-slate-800',
    ON_HOLD: 'bg-amber-100 text-amber-900',
    CANCELLED: 'bg-red-100 text-red-800',
  };
  return map[s] ?? 'bg-slate-100 text-slate-700';
};

export default function GroupsManagementPage() {
  const { user } = useAuth();
  const canCreate = user?.role === 'ADMIN' || user?.role === 'HR';
  const canEdit = user?.role === 'ADMIN' || user?.role === 'HR';
  const canDelete = user?.role === 'ADMIN';
  const canManageMembers = user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'SUPERVISOR';

  const [all, setAll] = useState<ProjectGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [editGroup, setEditGroup] = useState<ProjectGroup | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detailFocusAddMembers, setDetailFocusAddMembers] = useState(false);
  const [deleteGroup, setDeleteGroup] = useState<ProjectGroup | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await groupsApi.list(0, 500);
      setAll(r.data?.content ?? []);
    } catch {
      toast.error('Failed to load cohorts');
      setAll([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, statusFilter]);

  const filtered = useMemo(() => {
    let rows = all;
    if (statusFilter) {
      rows = rows.filter((g) => g.status === statusFilter);
    }
    const q = debouncedSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (g) =>
          (g.name ?? '').toLowerCase().includes(q) ||
          (g.supervisorName ?? '').toLowerCase().includes(q) ||
          String(g.id).includes(q)
      );
    }
    return rows;
  }, [all, debouncedSearch, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageClamped = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(pageClamped * PAGE_SIZE, pageClamped * PAGE_SIZE + PAGE_SIZE);

  const stats = useMemo(() => {
    const active = all.filter((g) => g.status === 'ACTIVE').length;
    return { total: all.length, active };
  }, [all]);

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1a56db] via-[#1746b5] to-[#0c348a] p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-sky-400/20 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-white/90">
              <UsersRound className="h-8 w-8" />
              <span className="text-sm font-medium uppercase tracking-widest text-white/70">Internship ops</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Cohorts (groups)</h1>
            <p className="mt-2 max-w-xl text-sm text-white/85">
              Create and manage internship cohorts: supervisors, dates, members, and status — with search and quick actions.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#1a56db] shadow-lg transition hover:bg-white/95"
            >
              <Plus className="h-4 w-4" />
              New cohort
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total cohorts</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Matching filter</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{filtered.length}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="min-w-[220px] flex-1 max-w-md">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by name, supervisor, or ID…" />
        </div>
        <FilterSelect
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'ACTIVE', label: 'ACTIVE' },
            { value: 'COMPLETED', label: 'COMPLETED' },
            { value: 'ON_HOLD', label: 'ON_HOLD' },
            { value: 'CANCELLED', label: 'CANCELLED' },
          ]}
          placeholder="Status"
        />
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Search className="h-4 w-4" />
          {loading ? 'Loading…' : `${filtered.length} result(s)`}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Cohort</th>
                <th className="px-4 py-3">Supervisor</th>
                <th className="px-4 py-3">Supervisor Ref</th>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Interns</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-slate-500">
                    Loading cohorts…
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-slate-500">
                    No cohorts match your filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((g) => (
                  <tr key={g.id} className="transition hover:bg-slate-50/90">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{g.name}</div>
                      {g.description && <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">{g.description}</div>}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{g.supervisorName ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{g.supervisorId ? `#${g.supervisorId}` : 'Unassigned'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {g.startDate ? format(new Date(g.startDate), 'd MMM yyyy') : '—'} →{' '}
                      {g.endDate ? format(new Date(g.endDate), 'd MMM yyyy') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge(g.status)}`}>
                        {g.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{g.internCount ?? 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailFocusAddMembers(false);
                            setDetailId(g.id);
                          }}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#1a56db]"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {canManageMembers && (
                          <button
                            type="button"
                            onClick={() => {
                              setDetailFocusAddMembers(true);
                              setDetailId(g.id);
                            }}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#1a56db]"
                            title="Add interns"
                          >
                            <UserPlus className="h-4 w-4" />
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => setEditGroup(g)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#1a56db]"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteGroup(g)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > PAGE_SIZE && (
          <div className="border-t border-slate-100 px-4 py-3">
            <Pagination
              page={pageClamped}
              totalPages={totalPages}
              onPageChange={setPage}
              hasNext={pageClamped < totalPages - 1}
              hasPrevious={pageClamped > 0}
            />
          </div>
        )}
      </div>

      <GroupFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => void load()}
        mode="create"
      />

      <GroupFormModal
        open={editGroup != null}
        onClose={() => setEditGroup(null)}
        onSuccess={() => void load()}
        mode="edit"
        initialGroup={editGroup ?? undefined}
      />

      <GroupDetailModal
        open={detailId != null}
        groupId={detailId}
        onClose={() => {
          setDetailId(null);
          setDetailFocusAddMembers(false);
        }}
        onChanged={() => void load()}
        focusAddMembers={detailFocusAddMembers}
      />

      {deleteGroup && (
        <ConfirmModal
          open
          onClose={() => setDeleteGroup(null)}
          onConfirm={() => {
            const id = deleteGroup.id;
            void (async () => {
              try {
                await groupsApi.delete(id);
                toast.success('Cohort deleted');
                setDeleteGroup(null);
                void load();
              } catch (e: unknown) {
                const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
                toast.error(msg ?? 'Delete failed');
              }
            })();
          }}
          title="Delete cohort"
          message={`Delete cohort « ${deleteGroup.name} »? This cannot be undone.`}
          variant="danger"
          confirmLabel="Delete"
        />
      )}
    </div>
  );
}
