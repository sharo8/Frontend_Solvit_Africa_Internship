import { useCallback, useEffect, useState } from 'react';
import { useViewMode } from '../../context/ViewModeContext';
import { useAuth } from '../../context/AuthContext';
import { format, parseISO } from 'date-fns';
import toast, { Toaster } from 'react-hot-toast';
import { Plus, Eye, Edit, BarChart3, Trash2, Calendar } from 'lucide-react';
import * as usersApi from '../../api/usersApi';
import type { InternResponseDTO, InternDetailDTO, SupervisorResponseDTO, UserResponseDTO, CreateUserRequest } from '../../types/users';
import ProfilePhotoInput from '../../components/admin/ProfilePhotoInput';
import type { PageResponse } from '../../types/users';
import DataTable, { type Column } from '../../components/admin/shared/DataTable';
import SearchBar from '../../components/admin/shared/SearchBar';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import StatCard from '../../components/admin/shared/StatCard';
import StatusBadge from '../../components/admin/shared/StatusBadge';
import AvatarInitials from '../../components/admin/shared/AvatarInitials';
import Pagination from '../../components/admin/shared/Pagination';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import { getApiErrorMessage } from '../../utils/apiError';
import { Briefcase, UserCheck, CheckCircle, AlertTriangle } from 'lucide-react';

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debouncedValue;
}

export default function InternsPage() {
  const { user: currentUser } = useAuth();
  const isHr = currentUser?.role === 'HR';
  const { viewMode } = useViewMode();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [supervisorId, setSupervisorId] = useState<number | ''>('');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const debouncedSearch = useDebounce(search, 300);

  const [stats, setStats] = useState<{ total: number; active: number }>({ total: 0, active: 0 });
  const [statsLoading, setStatsLoading] = useState(true);
  const [data, setData] = useState<PageResponse<InternResponseDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [supervisors, setSupervisors] = useState<SupervisorResponseDTO[]>([]);

  const [detailIntern, setDetailIntern] = useState<InternDetailDTO | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [editUser, setEditUser] = useState<UserResponseDTO | null>(null);
  const [deleteUser, setDeleteUser] = useState<InternResponseDTO | null>(null);
  const [performanceUserId, setPerformanceUserId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const activeParam = statusFilter === '' ? undefined : statusFilter === 'true';

  const fetchStats = useCallback(() => {
    setStatsLoading(true);
    Promise.all([
      usersApi.getUserStats(),
      usersApi.getInterns(undefined, true, undefined, 0, 1),
    ])
      .then(([statsRes, internsRes]) => {
        setStats({
          total: statsRes.data.byRole?.INTERN ?? 0,
          active: internsRes.data.totalElements ?? 0,
        });
      })
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setStatsLoading(false));
  }, []);

  const fetchInterns = useCallback(() => {
    setLoading(true);
    usersApi
      .getInterns(debouncedSearch || undefined, activeParam, supervisorId || undefined, page, pageSize)
      .then((r) => setData(r.data))
      .catch(() => toast.error('Failed to load interns'))
      .finally(() => setLoading(false));
  }, [debouncedSearch, activeParam, supervisorId, page, pageSize]);

  const fetchSupervisors = useCallback(() => {
    usersApi.getSupervisors(undefined, true, 0, 100).then((r) => setSupervisors(r.data.content ?? [])).catch(() => {});
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchInterns(); }, [fetchInterns]);
  useEffect(() => { fetchSupervisors(); }, [fetchSupervisors]);

  useEffect(() => {
    if (detailId == null) return;
    usersApi.getInternDetails(detailId).then((r) => setDetailIntern(r.data)).catch(() => toast.error('Failed to load details'));
  }, [detailId]);

  const openDetail = (id: number) => setDetailId(id);
  const closeDetail = () => { setDetailId(null); setDetailIntern(null); };

  const handleDelete = (id: number) => {
    usersApi.deleteUser(id)
      .then(() => { toast.success('Intern deleted'); setDeleteUser(null); fetchInterns(); fetchStats(); })
      .catch((err: { response?: { data?: { message?: string } } }) => toast.error(err.response?.data?.message ?? 'Failed to delete'));
  };

  const handleAssignSupervisor = (internId: number, newSupervisorId: number) => {
    usersApi.assignInternToSupervisor(newSupervisorId, internId)
      .then(() => { toast.success('Intern assigned'); closeDetail(); fetchInterns(); fetchSupervisors(); })
      .catch(() => toast.error('Failed to assign'));
  };

  const handleCreateIntern = (payload: CreateUserRequest) => {
    usersApi.createUser({ ...payload, role: 'INTERN' })
      .then(() => {
        toast.success('Intern created');
        setCreateOpen(false);
        fetchInterns();
        fetchStats();
      })
      .catch((err: unknown) => {
        const fallback =
          (err as { response?: { status?: number } })?.response?.status === 409
            ? 'Email already in use'
            : 'Failed to create intern';
        toast.error(getApiErrorMessage(err, fallback));
      });
  };

  const supervisorOptions = supervisors.map((s) => ({ value: String(s.id), label: `${s.firstName} ${s.lastName}` }));

  const columns: Column<InternResponseDTO>[] = [
    {
      id: 'name',
      header: 'Name',
      render: (u) => (
        <div className="flex items-center gap-3">
          <AvatarInitials firstName={u.firstName} lastName={u.lastName} profilePhotoUrl={u.profilePhotoUrl} size="md" />
          <span className="font-medium text-slate-800">{u.firstName} {u.lastName}</span>
        </div>
      ),
    },
    { id: 'email', header: 'Email', render: (u) => <span className="text-slate-600">{u.email}</span> },
    { id: 'universityId', header: 'University ID', render: (u) => <span className="text-slate-600">{u.universityId ?? '—'}</span> },
    { id: 'supervisor', header: 'Supervisor', render: (u) => <span className="text-slate-600">{u.supervisorName ?? '—'}</span> },
    {
      id: 'internship',
      header: 'Internship period',
      render: (u) => (
        <div className="text-slate-600">
          {u.internshipStartDate && u.internshipEndDate ? (
            <span className="whitespace-nowrap text-sm">
              {format(parseISO(u.internshipStartDate), 'd MMM yy')} → {format(parseISO(u.internshipEndDate), 'd MMM yy')}
            </span>
          ) : (
            <span className="text-amber-600 text-sm">Set dates</span>
          )}
        </div>
      ),
    },
    {
      id: 'contract',
      header: 'Contract',
      render: (u) => <InternshipStatusPill status={u.internshipStatus} />,
    },
    { id: 'attendance', header: 'Attendance %', render: (u) => <span className="text-slate-600">{u.attendanceRate != null ? `${Math.round(u.attendanceRate)}%` : '—'}</span> },
    { id: 'score', header: 'Score', render: (u) => <span className="text-slate-600">{u.performanceScore != null ? String(u.performanceScore) : '—'}</span> },
    { id: 'status', header: 'Status', render: (u) => <StatusBadge active={u.active} /> },
    {
      id: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => openDetail(u.id)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="View"><Eye className="h-4 w-4" /></button>
          <button type="button" onClick={() => setEditUser(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Edit"><Edit className="h-4 w-4" /></button>
          <button type="button" onClick={() => setPerformanceUserId(u.id)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Performance"><BarChart3 className="h-4 w-4" /></button>
          {!isHr && (
            <button type="button" onClick={() => setDeleteUser(u)} className="rounded p-1.5 text-red-500 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
          )}
        </div>
      ),
    },
  ];

  const list = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Interns Management</h1>
          {isHr && <p className="text-sm text-slate-500">Add and edit interns, assign supervisors (no delete).</p>}
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90"
        >
          <Plus className="h-4 w-4" /> Add Intern
        </button>
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            viewMode === 'list' ? '1fr' : viewMode === 'cols' ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
        }}
      >
        <StatCard title="Total Interns" value={stats.total} icon={Briefcase} loading={statsLoading} />
        <StatCard title="Active" value={stats.active} icon={UserCheck} loading={statsLoading} />
        <StatCard title="Profile Completed" value="—" icon={CheckCircle} loading={false} />
        <StatCard title="At-Risk" value="—" icon={AlertTriangle} loading={false} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full min-w-[200px] max-w-xs">
          <SearchBar value={search} onChange={setSearch} placeholder="Search…" />
        </div>
        <FilterSelect
          value={supervisorId === '' ? '' : String(supervisorId)}
          onChange={(v) => setSupervisorId(v === '' ? '' : Number(v))}
          options={[{ value: '', label: 'All Supervisors' }, ...supervisorOptions]}
          placeholder="Supervisor"
        />
        <FilterSelect
          value={statusFilter}
          onChange={setStatusFilter}
          options={[{ value: '', label: 'All' }, { value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]}
          placeholder="Status"
        />
      </div>

      <div
        className={viewMode === 'cols' ? 'flex gap-4' : ''}
        style={viewMode === 'cols' ? { minHeight: 400 } : undefined}
      >
        <div className={viewMode === 'cols' ? 'flex-1 min-w-0' : ''}>
          {viewMode === 'grid' ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-200" />
                ))
              ) : (
                list.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex items-center gap-3">
                      <AvatarInitials firstName={u.firstName} lastName={u.lastName} profilePhotoUrl={u.profilePhotoUrl} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-800 truncate">{u.firstName} {u.lastName}</p>
                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                        <p className="mt-1 text-xs text-slate-500">{u.supervisorName ?? 'No supervisor'}</p>
                        <div className="mt-1"><StatusBadge active={u.active} /></div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => openDetail(u.id)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="View"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={() => setEditUser(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Edit"><Edit className="h-4 w-4" /></button>
                      <button type="button" onClick={() => setPerformanceUserId(u.id)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Performance"><BarChart3 className="h-4 w-4" /></button>
                      {!isHr && (
                        <button type="button" onClick={() => setDeleteUser(u)} className="rounded p-1.5 text-red-500 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <DataTable columns={columns} data={list} keyExtractor={(u) => u.id} loading={loading} />
          )}
        </div>
        {viewMode === 'cols' && detailIntern?.user && (
          <div className="w-80 shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm overflow-y-auto">
            <h3 className="font-semibold text-slate-800">Intern Details</h3>
            <div className="mt-3">
              <AvatarInitials firstName={detailIntern.user.firstName} lastName={detailIntern.user.lastName} profilePhotoUrl={detailIntern.user.profilePhotoUrl} size="lg" />
              <p className="mt-2 font-medium text-slate-800">{detailIntern.user.firstName} {detailIntern.user.lastName}</p>
              <p className="text-sm text-slate-500">{detailIntern.user.email}</p>
              <p className="mt-1 text-sm text-slate-600">Attendance: {detailIntern.attendanceRate != null ? `${Math.round(detailIntern.attendanceRate)}%` : '—'}</p>
              <div className="mt-2"><StatusBadge active={detailIntern.user.active} /></div>
              <button type="button" onClick={closeDetail} className="mt-3 text-sm text-slate-500 hover:text-slate-700">Close</button>
            </div>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} hasNext={!data?.last} hasPrevious={!data?.first} />
      )}

      {detailId != null && (
        <InternDetailModal
          detail={detailIntern}
          loading={!detailIntern}
          supervisors={supervisors}
          onClose={closeDetail}
          onAssign={handleAssignSupervisor}
          onEdit={() => { closeDetail(); if (detailIntern?.user) setEditUser(detailIntern.user); }}
          onRefresh={() => {
            if (detailId == null) return;
            usersApi.getInternDetails(detailId).then((r) => setDetailIntern(r.data)).catch(() => toast.error('Failed to refresh'));
            fetchInterns();
          }}
        />
      )}

      {createOpen && (
        <CreateInternModal onClose={() => setCreateOpen(false)} onSuccess={handleCreateIntern} />
      )}

      {editUser && (
        <EditInternModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSave={() => { setEditUser(null); fetchInterns(); toast.success('Updated'); }}
        />
      )}

      {performanceUserId != null && (
        <PerformanceModal userId={performanceUserId} onClose={() => setPerformanceUserId(null)} />
      )}

      {deleteUser && !isHr && (
        <ConfirmModal
          open
          onClose={() => setDeleteUser(null)}
          onConfirm={() => handleDelete(deleteUser.id)}
          title="Delete Intern"
          message={`Are you sure you want to delete ${deleteUser.firstName} ${deleteUser.lastName}?`}
          confirmLabel="Delete"
          variant="danger"
        />
      )}
    </div>
  );
}

function InternshipStatusPill({ status }: { status?: string | null }) {
  const s = status ?? 'NO_DATES';
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-800',
    UPCOMING: 'bg-sky-100 text-sky-800',
    COMPLETED: 'bg-slate-200 text-slate-700',
    NO_DATES: 'bg-amber-100 text-amber-900',
  };
  const label: Record<string, string> = {
    ACTIVE: 'Active',
    UPCOMING: 'Upcoming',
    COMPLETED: 'Ended',
    NO_DATES: 'No dates',
  };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${map[s] ?? map.NO_DATES}`}>
      {label[s] ?? s}
    </span>
  );
}

function InternDetailModal({
  detail,
  loading,
  supervisors,
  onClose,
  onAssign,
  onEdit,
  onRefresh,
}: {
  detail: InternDetailDTO | null;
  loading: boolean;
  supervisors: SupervisorResponseDTO[];
  onClose: () => void;
  onAssign: (internId: number, supervisorId: number) => void;
  onEdit: () => void;
  onRefresh: () => void;
}) {
  const [tab, setTab] = useState<'profile' | 'stats' | 'assign' | 'internship'>('profile');
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<number | ''>('');
  const [extendEnd, setExtendEnd] = useState('');
  const [completeEnd, setCompleteEnd] = useState('');
  const [setupStart, setSetupStart] = useState('');
  const [setupEnd, setSetupEnd] = useState('');
  const [saving, setSaving] = useState(false);

  if (!detail && !loading) return null;
  const u = detail?.user;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="border-b border-slate-200 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Intern Details</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {(['profile', 'stats', 'assign', 'internship'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded px-3 py-1.5 text-sm font-medium ${tab === t ? 'bg-[#1a56db] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                {t === 'profile' ? 'Profile' : t === 'stats' ? 'Stats' : t === 'assign' ? 'Supervisor' : 'Internship'}
              </button>
            ))}
          </div>
        </div>
        <div className="p-4">
          {loading && <div className="py-8 text-center text-slate-500">Loading…</div>}
          {!loading && u && tab === 'profile' && (
            <div className="flex gap-6">
              <AvatarInitials firstName={u.firstName} lastName={u.lastName} profilePhotoUrl={u.profilePhotoUrl} size="lg" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-slate-800">{u.firstName} {u.lastName}</p>
                <p className="text-slate-600">{u.email}</p>
                <p className="text-slate-600">University ID: {u.universityId ?? '—'}</p>
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${u.profileCompleted ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>Profile {u.profileCompleted ? 'Completed' : 'Incomplete'}</span>
                <span className={`ml-2 inline-block rounded-full px-2 py-0.5 text-xs ${u.emailVerified ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>Email {u.emailVerified ? 'Verified' : 'Unverified'}</span>
                <p className="text-slate-500">Created: {u.createdAt ? format(new Date(u.createdAt), 'd MMM yyyy') : '—'}</p>
                <p className="text-slate-500">Last login: {detail?.lastLoginAt ? format(new Date(detail.lastLoginAt), 'd MMM yyyy') : '—'}</p>
              </div>
            </div>
          )}
          {!loading && detail && tab === 'stats' && (
            <div className="grid grid-cols-2 gap-4">
              <StatCard title="Attendance Rate %" value={`${Math.round(detail.attendanceRate ?? 0)}%`} />
              <StatCard title="Tasks Completed" value={detail.tasksCompleted} />
              <StatCard title="Tasks Pending" value={detail.tasksPending} />
              <StatCard title="Performance Score" value={detail.performanceScore ?? '—'} />
            </div>
          )}
          {!loading && detail && tab === 'internship' && u && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Calendar className="h-5 w-5 text-[#1a56db]" />
                  <span className="font-semibold text-slate-800">Contract</span>
                  <InternshipStatusPill status={detail.internshipStatus} />
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {detail.internshipStartDate && detail.internshipEndDate
                    ? `${format(parseISO(detail.internshipStartDate), 'd MMMM yyyy')} → ${format(parseISO(detail.internshipEndDate), 'd MMMM yyyy')}`
                    : 'Start and end dates are not set. Use the form below so attendance can run Mon–Fri within this window.'}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Attendance counts only on weekdays between these dates. After the end date, the intern is excluded from attendance lists.
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-[#1a56db]/40 bg-sky-50/50 p-4">
                <p className="text-sm font-semibold text-slate-800">Initial / update period</p>
                <p className="mt-1 text-xs text-slate-600">Set or adjust both boundaries (renewal can also use “Extend” below).</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600">Start date</label>
                    <input
                      type="date"
                      value={setupStart || (detail.internshipStartDate ? detail.internshipStartDate.slice(0, 10) : '')}
                      onChange={(e) => setSetupStart(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">End date</label>
                    <input
                      type="date"
                      value={setupEnd || (detail.internshipEndDate ? detail.internshipEndDate.slice(0, 10) : '')}
                      onChange={(e) => setSetupEnd(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const s = setupStart || detail.internshipStartDate?.slice(0, 10);
                    const e = setupEnd || detail.internshipEndDate?.slice(0, 10);
                    if (!s || !e) {
                      toast.error('Choose start and end dates');
                      return;
                    }
                    setSaving(true);
                    usersApi
                      .updateInternProfileAsAdmin(u.id, {
                        internshipStartDate: s,
                        internshipEndDate: e,
                      })
                      .then(() => {
                        toast.success('Internship period saved');
                        setSetupStart('');
                        setSetupEnd('');
                        onRefresh();
                      })
                      .catch((err: { response?: { data?: { message?: string } } }) =>
                        toast.error(err.response?.data?.message ?? 'Save failed')
                      )
                      .finally(() => setSaving(false));
                  }}
                  className="mt-3 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:brightness-105 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save period'}
                </button>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <p className="text-sm font-semibold text-emerald-900">Extend (renew) internship</p>
                <p className="mt-1 text-xs text-emerald-800/90">Sets a new end date after the current one. HR/Admin receive renewal context via audit.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={extendEnd}
                    onChange={(e) => setExtendEnd(e.target.value)}
                    className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={saving || !extendEnd}
                    onClick={() => {
                      setSaving(true);
                      usersApi
                        .extendInternship(u.id, extendEnd)
                        .then(() => {
                          toast.success('Internship extended');
                          setExtendEnd('');
                          onRefresh();
                        })
                        .catch((err: { response?: { data?: { message?: string } } }) =>
                          toast.error(err.response?.data?.message ?? 'Failed')
                        )
                        .finally(() => setSaving(false));
                    }}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Extend
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
                <p className="text-sm font-semibold text-amber-950">End internship early</p>
                <p className="mt-1 text-xs text-amber-900/90">Sets the contract end date to today or a chosen day before the scheduled end.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={completeEnd}
                    onChange={(e) => setCompleteEnd(e.target.value)}
                    className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm"
                    placeholder="Leave empty for today"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setSaving(true);
                      usersApi
                        .completeInternshipEarly(u.id, completeEnd || null)
                        .then(() => {
                          toast.success('Internship end date updated');
                          setCompleteEnd('');
                          onRefresh();
                        })
                        .catch((err: { response?: { data?: { message?: string } } }) =>
                          toast.error(err.response?.data?.message ?? 'Failed')
                        )
                        .finally(() => setSaving(false));
                    }}
                    className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    End contract
                  </button>
                </div>
              </div>
            </div>
          )}
          {!loading && u && tab === 'assign' && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">Assign to supervisor</label>
              <select
                value={selectedSupervisorId}
                onChange={(e) => setSelectedSupervisorId(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1a56db] focus:ring-1 focus:ring-[#1a56db]"
              >
                <option value="">Select supervisor</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => selectedSupervisorId !== '' && onAssign(u.id, selectedSupervisorId)}
                disabled={selectedSupervisorId === ''}
                className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90 disabled:opacity-50"
              >
                Assign
              </button>
            </div>
          )}
        </div>
        <div className="border-t border-slate-200 p-4 flex justify-end gap-2">
          <button type="button" onClick={onEdit} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Edit</button>
          <button type="button" onClick={onClose} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90">Close</button>
        </div>
      </div>
    </div>
  );
}

const internModalBtnPrimary = 'rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50';
const internModalBtnSecondary = 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50';

function CreateInternModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: (d: CreateUserRequest) => void;
}) {
  const [form, setForm] = useState<CreateUserRequest>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'INTERN',
    universityId: '',
    profilePhotoUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const valid =
    form.firstName.trim() &&
    form.lastName.trim() &&
    form.email.trim() &&
    form.password.length >= 10 &&
    !!(form.universityId ?? '').trim();

  const submit = () => {
    if (!valid) return;
    setSubmitting(true);
    onSuccess({
      ...form,
      role: 'INTERN',
      universityId: form.universityId?.trim() || undefined,
      profilePhotoUrl: form.profilePhotoUrl?.trim() || undefined,
    });
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative my-auto w-full max-w-lg max-h-[calc(100vh-4rem)] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">Add Intern</h3>
        <p className="mt-1 text-sm text-slate-500">Creates an intern account (same as admin, role fixed to INTERN).</p>
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">First name *</label>
              <input value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Last name *</label>
              <input value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Email *</label>
            <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Password * (min 10 characters)</label>
            <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <p className="mt-1 text-xs text-slate-500">
              Use at least 10 characters with uppercase, lowercase, a number, and a special character (e.g. !@#$%^*).
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">University ID *</label>
            <input value={form.universityId ?? ''} onChange={(e) => setForm((f) => ({ ...f, universityId: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <ProfilePhotoInput
            value={form.profilePhotoUrl ?? undefined}
            onChange={(url) => setForm((f) => ({ ...f, profilePhotoUrl: url }))}
            label="Profile photo"
            optional
          />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={internModalBtnSecondary}>Cancel</button>
          <button type="button" onClick={submit} disabled={!valid || submitting} className={internModalBtnPrimary}>Save</button>
        </div>
      </div>
    </div>
  );
}

function EditInternModal({ user, onClose, onSave }: { user: UserResponseDTO; onClose: () => void; onSave: () => void }) {
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [universityId, setUniversityId] = useState(user.universityId ?? '');

  const save = () => {
    usersApi.updateUser(user.id, { firstName, lastName, email, universityId: universityId || undefined })
      .then(() => { onSave(); onClose(); })
      .catch(() => toast.error('Update failed'));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">Edit Intern</h3>
        <div className="mt-4 space-y-3">
          <div><label className="block text-sm font-medium text-slate-700">First Name</label><input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label className="block text-sm font-medium text-slate-700">Last Name</label><input value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label className="block text-sm font-medium text-slate-700">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label className="block text-sm font-medium text-slate-700">University ID</label><input value={universityId} onChange={(e) => setUniversityId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" onClick={save} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90">Save</button>
        </div>
      </div>
    </div>
  );
}

function PerformanceModal({ userId, onClose }: { userId: number; onClose: () => void }) {
  const [detail, setDetail] = useState<InternDetailDTO | null>(null);
  useEffect(() => {
    usersApi.getInternDetails(userId).then((r) => setDetail(r.data)).catch(() => {});
  }, [userId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">Performance</h3>
        {detail ? (
          <div className="mt-4 grid grid-cols-2 gap-4">
            <StatCard title="Attendance %" value={`${Math.round(detail.attendanceRate ?? 0)}%`} />
            <StatCard title="Tasks Completed" value={detail.tasksCompleted} />
            <StatCard title="Tasks Pending" value={detail.tasksPending} />
            <StatCard title="Score" value={detail.performanceScore ?? '—'} />
          </div>
        ) : (
          <div className="py-8 text-center text-slate-500">Loading…</div>
        )}
        <div className="mt-4 flex justify-end"><button type="button" onClick={onClose} className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300">Close</button></div>
      </div>
    </div>
  );
}
