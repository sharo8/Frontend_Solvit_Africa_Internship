import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import toast, { Toaster } from 'react-hot-toast';
import { Plus, Eye, Edit, Users, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import * as usersApi from '../../api/usersApi';
import type { SupervisorResponseDTO, InternResponseDTO } from '../../types/users';
import type { PageResponse } from '../../types/users';
import DataTable, { type Column } from '../../components/admin/shared/DataTable';
import SearchBar from '../../components/admin/shared/SearchBar';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import StatCard from '../../components/admin/shared/StatCard';
import StatusBadge from '../../components/admin/shared/StatusBadge';
import AvatarInitials from '../../components/admin/shared/AvatarInitials';
import Pagination from '../../components/admin/shared/Pagination';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import { UserCog, UserCheck, UsersIcon, UserPlus } from 'lucide-react';

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debouncedValue;
}

export default function SupervisorsPage() {
  const { user: currentUser } = useAuth();
  const isHr = currentUser?.role === 'HR';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const debouncedSearch = useDebounce(search, 300);

  const [stats, setStats] = useState<{ total: number; active: number; totalInterns: number }>({ total: 0, active: 0, totalInterns: 0 });
  const [statsLoading, setStatsLoading] = useState(true);
  const [data, setData] = useState<PageResponse<SupervisorResponseDTO> | null>(null);
  const [loading, setLoading] = useState(true);

  const [viewSupervisor, setViewSupervisor] = useState<SupervisorResponseDTO | null>(null);
  const [viewSupervisorInterns, setViewSupervisorInterns] = useState<InternResponseDTO[] | null>(null);
  const [viewInterns, setViewInterns] = useState<{ supervisor: SupervisorResponseDTO; interns: InternResponseDTO[] } | null>(null);
  const [editUser, setEditUser] = useState<SupervisorResponseDTO | null>(null);
  const [deleteUser, setDeleteUser] = useState<SupervisorResponseDTO | null>(null);
  const [assignSupervisor, setAssignSupervisor] = useState<SupervisorResponseDTO | null>(null);
  const [internsForAssign, setInternsForAssign] = useState<InternResponseDTO[]>([]);
  const [selectedInternId, setSelectedInternId] = useState<number | ''>('');

  const activeParam = statusFilter === '' ? undefined : statusFilter === 'true';

  const fetchStats = useCallback(() => {
    setStatsLoading(true);
    Promise.all([
      usersApi.getUserStats(),
      usersApi.getSupervisors(undefined, true, 0, 1),
    ])
      .then(([statsRes, supRes]) => {
        const total = statsRes.data.byRole?.SUPERVISOR ?? 0;
        const active = supRes.data.totalElements ?? 0;
        const totalInterns = statsRes.data.byRole?.INTERN ?? 0;
        setStats({ total, active, totalInterns });
      })
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setStatsLoading(false));
  }, []);

  const fetchSupervisors = useCallback(() => {
    setLoading(true);
    usersApi
      .getSupervisors(debouncedSearch || undefined, activeParam, page, pageSize)
      .then((r) => setData(r.data))
      .catch(() => toast.error('Failed to load supervisors'))
      .finally(() => setLoading(false));
  }, [debouncedSearch, activeParam, page, pageSize]);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchSupervisors(); }, [fetchSupervisors]);

  useEffect(() => {
    if (viewSupervisor == null) { setViewSupervisorInterns(null); return; }
    usersApi.getSupervisorInterns(viewSupervisor.id).then((r) => setViewSupervisorInterns(r.data ?? [])).catch(() => setViewSupervisorInterns([]));
  }, [viewSupervisor]);

  const handleDelete = (id: number) => {
    usersApi.deleteUser(id)
      .then(() => { toast.success('Supervisor deleted'); setDeleteUser(null); fetchSupervisors(); fetchStats(); })
      .catch((err: { response?: { data?: { message?: string } } }) => toast.error(err.response?.data?.message ?? 'Failed to delete'));
  };

  const handleAssignIntern = () => {
    if (assignSupervisor == null || selectedInternId === '') return;
    usersApi.assignInternToSupervisor(assignSupervisor.id, selectedInternId)
      .then(() => { toast.success('Intern assigned'); setAssignSupervisor(null); setSelectedInternId(''); fetchSupervisors(); fetchStats(); })
      .catch(() => toast.error('Failed to assign'));
  };

  const openAssignModal = (supervisor: SupervisorResponseDTO) => {
    setAssignSupervisor(supervisor);
    setSelectedInternId('');
    usersApi
      .getInterns(undefined, true, undefined, 0, 200)
      .then((r) => setInternsForAssign(r.data.content ?? []))
      .catch(() => setInternsForAssign([]));
  };

  const openInternList = (s: SupervisorResponseDTO) => {
    usersApi.getSupervisorInterns(s.id).then((r) => setViewInterns({ supervisor: s, interns: r.data ?? [] })).catch(() => toast.error('Failed to load interns'));
  };

  const columns: Column<SupervisorResponseDTO>[] = [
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
    { id: 'active', header: 'Active', render: (u) => <StatusBadge active={u.active} /> },
    { id: 'assigned', header: 'Assigned Interns', render: (u) => <span className="text-slate-600">{u.assignedInternsCount}</span> },
    { id: 'created', header: 'Created', render: (u) => <span className="text-slate-500">{u.createdAt ? format(new Date(u.createdAt), 'd MMM yyyy') : '—'}</span> },
    {
      id: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => setViewSupervisor(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="View"><Eye className="h-4 w-4" /></button>
          {!isHr && (
            <button type="button" onClick={() => setEditUser(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Edit"><Edit className="h-4 w-4" /></button>
          )}
          <button type="button" onClick={() => openInternList(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Interns"><Users className="h-4 w-4" /></button>
          <button type="button" onClick={() => openAssignModal(u)} className="rounded p-1.5 text-[#1a56db] hover:bg-blue-50" title="Assign intern"><UserPlus className="h-4 w-4" /></button>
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
          <h1 className="text-2xl font-bold text-slate-800">Supervisors Management</h1>
          {isHr && <p className="text-sm text-slate-500">View supervisors and assign interns only (no add, edit, or delete).</p>}
        </div>
        {!isHr && (
          <button
            type="button"
            onClick={() => { window.location.href = '/app/users?newRole=SUPERVISOR'; }}
            className="flex items-center gap-2 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90"
          >
            <Plus className="h-4 w-4" /> Add Supervisor
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total Supervisors" value={stats.total} icon={UserCog} loading={statsLoading} />
        <StatCard title="Active" value={stats.active} icon={UserCheck} loading={statsLoading} />
        <StatCard title="Total Interns Managed" value={stats.totalInterns} icon={UsersIcon} loading={statsLoading} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full min-w-[200px] max-w-xs">
          <SearchBar value={search} onChange={setSearch} placeholder="Search…" />
        </div>
        <FilterSelect value={statusFilter} onChange={setStatusFilter} options={[{ value: '', label: 'All' }, { value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]} placeholder="Status" />
      </div>

      <DataTable columns={columns} data={list} keyExtractor={(u) => u.id} loading={loading} />

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} hasNext={!data?.last} hasPrevious={!data?.first} />
      )}

      {viewSupervisor && (
        <SupervisorDetailModal
          supervisor={viewSupervisor}
          interns={viewSupervisorInterns ?? undefined}
          readOnly={isHr}
          onClose={() => setViewSupervisor(null)}
          onEdit={() => { setViewSupervisor(null); setEditUser(viewSupervisor); }}
          onAssignNew={() => { setViewSupervisor(null); openAssignModal(viewSupervisor); }}
        />
      )}

      {viewInterns && (
        <InternListModal
          supervisor={viewInterns.supervisor}
          interns={viewInterns.interns}
          onClose={() => setViewInterns(null)}
        />
      )}

      {editUser && !isHr && (
        <EditSupervisorModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSave={() => { setEditUser(null); fetchSupervisors(); toast.success('Updated'); }}
        />
      )}

      {assignSupervisor != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => { setAssignSupervisor(null); setSelectedInternId(''); }} aria-hidden />
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Assign Intern to {assignSupervisor.firstName} {assignSupervisor.lastName}</h3>
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700">Select intern</label>
              <select value={selectedInternId} onChange={(e) => setSelectedInternId(e.target.value === '' ? '' : Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">—</option>
                {internsForAssign.map((i) => (
                  <option key={i.id} value={i.id}>{i.firstName} {i.lastName} ({i.email})</option>
                ))}
              </select>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => { setAssignSupervisor(null); setSelectedInternId(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={handleAssignIntern} disabled={selectedInternId === ''} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90 disabled:opacity-50">Assign</button>
            </div>
          </div>
        </div>
      )}

      {deleteUser && !isHr && (
        <ConfirmModal
          open
          onClose={() => setDeleteUser(null)}
          onConfirm={() => handleDelete(deleteUser.id)}
          title="Delete Supervisor"
          message={`Are you sure you want to delete ${deleteUser.firstName} ${deleteUser.lastName}?`}
          confirmLabel="Delete"
          variant="danger"
        />
      )}
    </div>
  );
}

function SupervisorDetailModal({
  supervisor,
  interns,
  readOnly,
  onClose,
  onEdit,
  onAssignNew,
}: {
  supervisor: SupervisorResponseDTO;
  interns?: InternResponseDTO[] | null;
  readOnly?: boolean;
  onClose: () => void;
  onEdit: () => void;
  onAssignNew: () => void;
}) {
  const list = interns ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">Supervisor Details</h3>
        <div className="mt-4 flex gap-4">
          <AvatarInitials firstName={supervisor.firstName} lastName={supervisor.lastName} profilePhotoUrl={supervisor.profilePhotoUrl} size="lg" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-slate-800">{supervisor.firstName} {supervisor.lastName}</p>
            <p className="text-slate-600">{supervisor.email}</p>
            <StatusBadge active={supervisor.active} />
            <p className="text-slate-600">{supervisor.assignedInternsCount} intern(s) assigned</p>
          </div>
        </div>
        <div className="mt-4">
          <h4 className="text-sm font-medium text-slate-700">Assigned interns</h4>
          {interns === undefined || interns === null ? <p className="text-slate-500">Loading…</p> : list.length === 0 ? <p className="text-slate-500">No interns assigned.</p> : null}
          <ul className="mt-2 space-y-1">
            {list.map((i) => (
              <li key={i.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-700">{i.firstName} {i.lastName}</span>
                <StatusBadge active={i.active} />
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={onAssignNew} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90">Assign New Intern</button>
          {!readOnly && (
            <button type="button" onClick={onEdit} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Edit</button>
          )}
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Close</button>
        </div>
      </div>
    </div>
  );
}

function InternListModal({ supervisor, interns, onClose }: { supervisor: SupervisorResponseDTO; interns: InternResponseDTO[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">Interns – {supervisor.firstName} {supervisor.lastName}</h3>
        <ul className="mt-4 space-y-2">
          {interns.map((i) => (
            <li key={i.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2">
              <AvatarInitials firstName={i.firstName} lastName={i.lastName} profilePhotoUrl={i.profilePhotoUrl} size="sm" />
              <span className="font-medium text-slate-800">{i.firstName} {i.lastName}</span>
              <StatusBadge active={i.active} />
            </li>
          ))}
        </ul>
        {interns.length === 0 && <p className="py-4 text-center text-slate-500">No interns assigned.</p>}
        <div className="mt-4 flex justify-end"><button type="button" onClick={onClose} className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300">Close</button></div>
      </div>
    </div>
  );
}

function EditSupervisorModal({ user, onClose, onSave }: { user: SupervisorResponseDTO; onClose: () => void; onSave: () => void }) {
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [active, setActive] = useState(user.active);

  const save = () => {
    usersApi.updateUser(user.id, { firstName, lastName, email, active })
      .then(() => { onSave(); onClose(); })
      .catch(() => toast.error('Update failed'));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">Edit Supervisor</h3>
        <div className="mt-4 space-y-3">
          <div><label className="block text-sm font-medium text-slate-700">First Name</label><input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label className="block text-sm font-medium text-slate-700">Last Name</label><input value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label className="block text-sm font-medium text-slate-700">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-[#1a56db]" /><span className="text-sm text-slate-700">Active</span></label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" onClick={save} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90">Save</button>
        </div>
      </div>
    </div>
  );
}
