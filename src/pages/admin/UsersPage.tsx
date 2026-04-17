import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useViewMode } from '../../context/ViewModeContext';
import { format } from 'date-fns';
import { Plus, Eye, Edit, Key, Trash2, UserCheck, XCircle } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import * as usersApi from '../../api/usersApi';
import type { UserResponseDTO, CreateUserRequest, UpdateUserRequest, UserStatsDTO, HrApprovalStatus } from '../../types/users';
import type { Role } from '../../types/users';
import type { PageResponse } from '../../types/users';
import DataTable, { type Column } from '../../components/admin/shared/DataTable';
import SearchBar from '../../components/admin/shared/SearchBar';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import StatCard from '../../components/admin/shared/StatCard';
import RoleBadge from '../../components/admin/shared/RoleBadge';
import StatusBadge from '../../components/admin/shared/StatusBadge';
import AvatarInitials from '../../components/admin/shared/AvatarInitials';
import ProfilePhotoInput from '../../components/admin/ProfilePhotoInput';
import Pagination from '../../components/admin/shared/Pagination';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import { getApiErrorMessage } from '../../utils/apiError';
import { Users, Briefcase, UserCog, CheckCircle, AlertTriangle } from 'lucide-react';

const ROLE_OPTIONS: { value: Role | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'INTERN', label: 'Intern' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'HR', label: 'HR' },
  { value: 'ADMIN', label: 'Admin' },
];
const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const APPROVAL_OPTIONS: { value: HrApprovalStatus | ''; label: string }[] = [
  { value: '', label: 'All approvals' },
  { value: 'PENDING', label: 'Pending HR' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const modalBtnPrimary = 'rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50';
const modalBtnSecondary = 'rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors';

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debouncedValue;
}

export type UsersPageProps = {
  /** When set (admin-only routes), the list is restricted to this role and the role filter is hidden. */
  lockedRole?: 'HR' | 'ADMIN';
};

export default function UsersPage({ lockedRole }: UsersPageProps = {}) {
  const { user: currentUser } = useAuth();
  const isHr = currentUser?.role === 'HR';
  const location = useLocation();
  const { viewMode } = useViewMode();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>(() => lockedRole ?? '');
  const [statusFilter, setStatusFilter] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<HrApprovalStatus | ''>('');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const debouncedSearch = useDebounce(search, 300);

  const [stats, setStats] = useState<UserStatsDTO | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [data, setData] = useState<PageResponse<UserResponseDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  const [viewUser, setViewUser] = useState<UserResponseDTO | null>(null);
  const [editUser, setEditUser] = useState<UserResponseDTO | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createInitialRole, setCreateInitialRole] = useState<Role>('INTERN');
  const [resetPasswordUser, setResetPasswordUser] = useState<UserResponseDTO | null>(null);
  const [deleteUser, setDeleteUser] = useState<UserResponseDTO | null>(null);
  const [roleActiveCount, setRoleActiveCount] = useState<number | null>(null);
  const [roleActiveLoading, setRoleActiveLoading] = useState(false);

  const fetchLockedRoleActiveCount = useCallback(() => {
    if (!lockedRole) return;
    setRoleActiveLoading(true);
    usersApi
      .searchUsers(undefined, lockedRole, true, undefined, 0, 1)
      .then((r) => setRoleActiveCount(r.data.totalElements))
      .catch(() => setRoleActiveCount(null))
      .finally(() => setRoleActiveLoading(false));
  }, [lockedRole]);

  const fetchStats = useCallback(() => {
    setStatsLoading(true);
    usersApi.getUserStats()
      .then((r) => setStats(r.data))
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setStatsLoading(false));
  }, []);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    const activeParam = statusFilter === '' ? undefined : statusFilter === 'true';
    usersApi
      .searchUsers(
        debouncedSearch || undefined,
        roleFilter || undefined,
        activeParam,
        approvalFilter || undefined,
        page,
        pageSize
      )
      .then((r) => setData(r.data))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  }, [debouncedSearch, roleFilter, statusFilter, approvalFilter, page, pageSize]);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  useEffect(() => {
    if (lockedRole) {
      setRoleFilter(lockedRole);
      setCreateInitialRole(lockedRole);
    }
  }, [lockedRole]);

  useEffect(() => {
    if (!lockedRole) {
      setRoleActiveCount(null);
      return;
    }
    fetchLockedRoleActiveCount();
  }, [lockedRole, fetchLockedRoleActiveCount]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!isHr && !lockedRole) {
      const newRole = params.get('newRole') as Role | null;
      if (newRole && ['INTERN', 'SUPERVISOR', 'HR', 'ADMIN'].includes(newRole)) {
        setCreateInitialRole(newRole);
        setCreateOpen(true);
      }
    }
    if (!lockedRole) {
      const roleQ = params.get('role') as Role | null;
      if (roleQ && ['INTERN', 'SUPERVISOR', 'HR', 'ADMIN'].includes(roleQ)) {
        setRoleFilter(roleQ);
        setPage(0);
      }
    }
  }, [location.search, isHr, lockedRole]);

  const openView = (u: UserResponseDTO) => setViewUser(u);
  const openEdit = (u: UserResponseDTO) => setEditUser(u);
  const openReset = (u: UserResponseDTO) => setResetPasswordUser(u);
  const openDelete = (u: UserResponseDTO) => setDeleteUser(u);

  const handleCreate = (payload: CreateUserRequest) => {
    usersApi.createUser(payload)
      .then(() => {
        toast.success('User created successfully');
        setCreateOpen(false);
        fetchUsers();
        fetchStats();
        fetchLockedRoleActiveCount();
      })
      .catch((err: unknown) => {
        const fallback =
          (err as { response?: { status?: number } })?.response?.status === 409
            ? 'Email already in use'
            : 'Failed to create user';
        toast.error(getApiErrorMessage(err, fallback));
      });
  };

  const handleUpdate = (id: number, payload: UpdateUserRequest) => {
    usersApi.updateUser(id, payload)
      .then(() => {
        toast.success('User updated successfully');
        setEditUser(null);
        fetchUsers();
        fetchStats();
        fetchLockedRoleActiveCount();
      })
      .catch((err: { response?: { data?: { message?: string }; status?: number } }) => {
        toast.error(err.response?.data?.message ?? 'Failed to update user');
      });
  };

  const handleResetPassword = (id: number, newPassword?: string | null) => {
    usersApi.resetPassword(id, newPassword)
      .then((r) => {
        toast.success(r.data.temporaryPassword ? `Password reset. Temporary: ${r.data.temporaryPassword}` : 'Password reset');
        setResetPasswordUser(null);
      })
      .catch(() => toast.error('Failed to reset password'));
  };

  const handleDelete = (id: number) => {
    usersApi.deleteUser(id)
      .then(() => {
        toast.success('User deleted');
        setDeleteUser(null);
        fetchUsers();
        fetchStats();
        fetchLockedRoleActiveCount();
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        toast.error(err.response?.data?.message ?? 'Failed to delete user');
      });
  };

   const handleApproveIntern = useCallback((u: UserResponseDTO) => {
    usersApi
      .approveIntern(u.id)
      .then(() => {
        toast.success('Intern approved — they can sign in now.');
        fetchUsers();
        fetchStats();
        fetchLockedRoleActiveCount();
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        toast.error(err.response?.data?.message ?? 'Approve failed');
      });
  }, [fetchUsers, fetchStats, fetchLockedRoleActiveCount]);

  const handleRejectIntern = useCallback((u: UserResponseDTO) => {
    if (!window.confirm(`Reject intern registration for ${u.email}?`)) return;
    usersApi
      .rejectIntern(u.id)
      .then(() => {
        toast.success('Registration rejected.');
        fetchUsers();
        fetchStats();
        fetchLockedRoleActiveCount();
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        toast.error(err.response?.data?.message ?? 'Reject failed');
      });
  }, [fetchUsers, fetchStats, fetchLockedRoleActiveCount]);

  const handleBulkDeactivate = () => {
    const ids = Array.from(selectedIds).map(Number).filter((n) => !Number.isNaN(n));
    if (ids.length === 0) return;
    usersApi.bulkDeactivate(ids)
      .then((r) => {
        toast.success(r.data.message);
        setSelectedIds(new Set());
        fetchUsers();
        fetchStats();
        fetchLockedRoleActiveCount();
      })
      .catch(() => toast.error('Bulk deactivate failed'));
  };

  const columns: Column<UserResponseDTO>[] = useMemo(() => {
    const cols: Column<UserResponseDTO>[] = [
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
    ];
    if (!lockedRole) {
      cols.push({ id: 'role', header: 'Role', render: (u) => <RoleBadge role={u.role} /> });
    }
    cols.push(
      { id: 'status', header: 'Status', render: (u) => <StatusBadge active={u.active} /> },
      {
        id: 'approval',
        header: 'HR approval',
        render: (u) => {
          const s = u.hrApprovalStatus ?? 'APPROVED';
          if (s === 'PENDING') return <span className="text-amber-700 font-medium text-sm">Pending</span>;
          if (s === 'REJECTED') return <span className="text-red-600 font-medium text-sm">Rejected</span>;
          return <span className="text-slate-500 text-sm">Approved</span>;
        },
      },
      {
        id: 'verified',
        header: 'Verified',
        render: (u) => (
          <span className={u.emailVerified ? 'text-green-600' : 'text-slate-400'}>
            {u.emailVerified ? 'Yes' : 'No'}
          </span>
        ),
      },
      {
        id: 'created',
        header: 'Created',
        render: (u) => (
          <span className="text-slate-500">
            {u.createdAt ? format(new Date(u.createdAt), 'd MMM yyyy') : '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        render: (u) => (
          <div className="flex gap-2">
            <button type="button" onClick={() => openView(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="View">
              <Eye className="h-4 w-4" />
            </button>
            {!lockedRole &&
              u.role === 'INTERN' &&
              u.hrApprovalStatus === 'PENDING' &&
              (currentUser?.role === 'ADMIN' || currentUser?.role === 'HR') && (
                <>
                  <button
                    type="button"
                    onClick={() => handleApproveIntern(u)}
                    className="rounded p-1.5 text-green-600 hover:bg-green-50"
                    title="Approve intern"
                  >
                    <UserCheck className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectIntern(u)}
                    className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    title="Reject registration"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </>
              )}
            {!isHr && (
              <>
                <button type="button" onClick={() => openEdit(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Edit">
                  <Edit className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => openReset(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Reset password">
                  <Key className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => openDelete(u)} className="rounded p-1.5 text-red-500 hover:bg-red-50" title="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        ),
      }
    );
    return cols;
  }, [lockedRole, isHr, currentUser?.role, handleApproveIntern, handleRejectIntern]);

  const list = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;

  const pageTitle =
    lockedRole === 'HR' ? 'HR staff management' : lockedRole === 'ADMIN' ? 'Administrators' : 'Users Management';
  const pageSubtitle = lockedRole
    ? lockedRole === 'HR'
      ? 'Create, edit, reset passwords, and manage HR accounts.'
      : 'Create, edit, reset passwords, and manage administrator accounts.'
    : isHr
      ? 'Directory (read-only for HR)'
      : 'Manage all system users';
  const addButtonLabel =
    lockedRole === 'HR' ? 'Add HR staff' : lockedRole === 'ADMIN' ? 'Add administrator' : 'Add User';

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{pageTitle}</h1>
          <p className="text-slate-500">{pageSubtitle}</p>
        </div>
        {!isHr && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a56db]/90"
          >
            <Plus className="h-4 w-4" /> {addButtonLabel}
          </button>
        )}
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            viewMode === 'list'
              ? '1fr'
              : viewMode === 'cols'
                ? 'repeat(2, 1fr)'
                : 'repeat(4, 1fr)',
        }}
      >
        {lockedRole ? (
          <>
            <StatCard
              title={lockedRole === 'HR' ? 'Total HR staff' : 'Total administrators'}
              value={stats?.byRole?.[lockedRole] ?? 0}
              icon={Users}
              loading={statsLoading}
            />
            <StatCard
              title="Active"
              value={roleActiveCount ?? '—'}
              icon={UserCheck}
              loading={roleActiveLoading}
            />
            <StatCard title="Profile completed" value="—" icon={CheckCircle} loading={false} />
            <StatCard title="At-risk" value="—" icon={AlertTriangle} loading={false} />
          </>
        ) : (
          <>
            <StatCard title="Total Users" value={stats?.total ?? 0} icon={Users} loading={statsLoading} />
            <StatCard title="Active" value={stats?.active ?? 0} icon={UserCheck} loading={statsLoading} />
            <StatCard title="Interns" value={stats?.byRole?.INTERN ?? 0} icon={Briefcase} loading={statsLoading} />
            <StatCard title="Supervisors" value={stats?.byRole?.SUPERVISOR ?? 0} icon={UserCog} loading={statsLoading} />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full min-w-[200px] max-w-xs">
          <SearchBar value={search} onChange={setSearch} placeholder="Search name, email, ID…" />
        </div>
        {!lockedRole && <FilterSelect value={roleFilter} onChange={setRoleFilter} options={ROLE_OPTIONS} placeholder="All roles" />}
        <FilterSelect value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} placeholder="All status" />
        {!lockedRole && (
          <FilterSelect
            value={approvalFilter}
            onChange={(v) => setApprovalFilter(v as HrApprovalStatus | '')}
            options={APPROVAL_OPTIONS}
            placeholder="All approvals"
          />
        )}
        {!isHr && selectedIds.size > 0 && (
          <button
            type="button"
            onClick={handleBulkDeactivate}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Bulk deactivate ({selectedIds.size})
          </button>
        )}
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
                        <div className="mt-1 flex gap-1">
                          {!lockedRole && <RoleBadge role={u.role} />}
                          <StatusBadge active={u.active} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => openView(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="View"><Eye className="h-4 w-4" /></button>
                      {!lockedRole &&
                        u.role === 'INTERN' &&
                        u.hrApprovalStatus === 'PENDING' &&
                        (currentUser?.role === 'ADMIN' || currentUser?.role === 'HR') && (
                          <>
                            <button type="button" onClick={() => handleApproveIntern(u)} className="rounded p-1.5 text-green-600 hover:bg-green-50" title="Approve intern"><UserCheck className="h-4 w-4" /></button>
                            <button type="button" onClick={() => handleRejectIntern(u)} className="rounded p-1.5 text-red-600 hover:bg-red-50" title="Reject"><XCircle className="h-4 w-4" /></button>
                          </>
                        )}
                      {!isHr && (
                        <>
                          <button type="button" onClick={() => openEdit(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Edit"><Edit className="h-4 w-4" /></button>
                          <button type="button" onClick={() => openReset(u)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Reset"><Key className="h-4 w-4" /></button>
                          <button type="button" onClick={() => openDelete(u)} className="rounded p-1.5 text-red-500 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={list}
              keyExtractor={(u) => u.id}
              loading={loading}
              selectable={!isHr}
              selectedIds={selectedIds}
              onSelectionChange={(ids) => setSelectedIds(ids)}
              getRowId={(u) => u.id}
            />
          )}
        </div>
        {viewMode === 'cols' && viewUser && (
          <div className="w-80 shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-semibold text-slate-800">Selected User</h3>
            <div className="mt-3">
              <AvatarInitials firstName={viewUser.firstName} lastName={viewUser.lastName} profilePhotoUrl={viewUser.profilePhotoUrl} size="lg" />
              <p className="mt-2 font-medium text-slate-800">{viewUser.firstName} {viewUser.lastName}</p>
              <p className="text-sm text-slate-500">{viewUser.email}</p>
              <div className="mt-2 flex gap-1">{!lockedRole && <RoleBadge role={viewUser.role} />}<StatusBadge active={viewUser.active} /></div>
              <button type="button" onClick={() => setViewUser(null)} className="mt-3 text-sm text-slate-500 hover:text-slate-700">Close</button>
            </div>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          hasNext={!data?.last}
          hasPrevious={!data?.first}
        />
      )}

      {viewUser && (
        <ViewUserModal
          user={viewUser}
          readOnly={isHr}
          onClose={() => setViewUser(null)}
          onEdit={() => { setViewUser(null); setEditUser(viewUser); }}
          onResetPassword={() => { setViewUser(null); setResetPasswordUser(viewUser); }}
          onToggleActive={() => {
            const id = viewUser.id;
            const fn = viewUser.active ? usersApi.deactivateUser : usersApi.activateUser;
            fn(id).then(() => { fetchUsers(); fetchStats(); fetchLockedRoleActiveCount(); setViewUser(null); toast.success(viewUser.active ? 'User deactivated' : 'User activated'); }).catch(() => toast.error('Failed'));
          }}
        />
      )}
      {createOpen && (
        <CreateUserModal
          onClose={() => setCreateOpen(false)}
          onSuccess={handleCreate}
          initialRole={createInitialRole}
          lockRole={lockedRole}
        />
      )}
      {editUser && (
        <EditUserModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSave={(payload) => handleUpdate(editUser.id, payload)}
          lockRole={lockedRole}
        />
      )}
      {resetPasswordUser && (
        <ResetPasswordModal
          user={resetPasswordUser}
          onClose={() => setResetPasswordUser(null)}
          onReset={handleResetPassword}
        />
      )}
      {deleteUser && (
        <ConfirmModal
          open
          onClose={() => setDeleteUser(null)}
          onConfirm={() => handleDelete(deleteUser.id)}
          title="Delete User"
          message={`Are you sure you want to delete ${deleteUser.firstName} ${deleteUser.lastName}? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
        />
      )}
    </div>
  );
}

function ViewUserModal({
  user,
  readOnly,
  onClose,
  onEdit,
  onResetPassword,
  onToggleActive,
}: {
  user: UserResponseDTO;
  readOnly?: boolean;
  onClose: () => void;
  onEdit: () => void;
  onResetPassword: () => void;
  onToggleActive: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center py-24 px-4 sm:py-20">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        className="modal-panel relative w-full max-w-xl max-h-[calc(100vh-8rem)] overflow-y-auto rounded-2xl shadow-2xl"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div
          className="px-6 py-5 rounded-t-2xl border-b"
          style={{ background: 'linear-gradient(135deg, var(--accent-bg) 0%, var(--surface2) 100%)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold" style={{ color: 'var(--text-h)' }}>User Details</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg transition-colors hover:bg-black/5"
              style={{ color: 'var(--text-m)' }}
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
        <div className="p-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex flex-col items-center sm:items-start shrink-0">
              <div className="p-1 rounded-2xl" style={{ background: 'var(--accent-bg)' }}>
                <AvatarInitials firstName={user.firstName} lastName={user.lastName} profilePhotoUrl={user.profilePhotoUrl} size="lg" className="!h-20 !w-20 !text-xl" />
              </div>
              <p className="mt-3 text-lg font-bold" style={{ color: 'var(--text-h)' }}>{user.firstName} {user.lastName}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <RoleBadge role={user.role} />
                <StatusBadge active={user.active} />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="space-y-3">
                {[
                  { label: 'Email', value: user.email },
                  { label: 'University ID', value: user.universityId ?? '—' },
                  { label: 'Created At', value: user.createdAt ? format(new Date(user.createdAt), 'd MMM yyyy, HH:mm') : '—' },
                  { label: 'Last Login', value: user.lastLoginAt ? format(new Date(user.lastLoginAt), 'd MMM yyyy, HH:mm') : '—' },
                  { label: 'Email Verified', value: user.emailVerified ? 'Yes' : 'No' },
                  { label: 'Profile Completed', value: user.profileCompleted ? 'Yes' : 'No' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between gap-4 py-2 border-b" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-sm font-medium" style={{ color: 'var(--text-m)' }}>{label}</span>
                    <span className="text-sm font-medium text-right break-all" style={{ color: 'var(--text-b)' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-6 pt-6 flex flex-wrap gap-2 border-t" style={{ borderColor: 'var(--border)' }}>
            {!readOnly && (
              <>
                <button type="button" onClick={onEdit} className={`${modalBtnPrimary}`} style={{ background: 'var(--accent)' }}>Edit User</button>
                <button type="button" onClick={onResetPassword} className={`${modalBtnSecondary}`} style={{ background: 'var(--surface2)', color: 'var(--text-b)' }}>Reset Password</button>
                <button type="button" onClick={onToggleActive} className={`${modalBtnSecondary}`} style={{ background: 'var(--surface2)', color: user.active ? 'var(--red)' : 'var(--green)' }}>{user.active ? 'Deactivate' : 'Activate'}</button>
              </>
            )}
            <button type="button" onClick={onClose} className={`${modalBtnSecondary}`} style={{ background: 'var(--surface2)', color: 'var(--text-m)' }}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateUserModal({
  onClose,
  onSuccess,
  initialRole = 'INTERN',
  lockRole,
}: {
  onClose: () => void;
  onSuccess: (d: CreateUserRequest) => void;
  initialRole?: Role;
  lockRole?: 'HR' | 'ADMIN';
}) {
  const fixedRole = lockRole ?? null;
  const [form, setForm] = useState<CreateUserRequest>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: fixedRole ?? initialRole,
    universityId: '',
    profilePhotoUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const universityIdValid = form.role !== 'INTERN' || !!(form.universityId ?? '').trim();
  const valid =
    form.firstName.trim() &&
    form.lastName.trim() &&
    form.email.trim() &&
    form.password.length >= 10 &&
    form.role &&
    universityIdValid;

  const submit = () => {
    if (!valid) return;
    setSubmitting(true);
    onSuccess({
      ...form,
      universityId: form.universityId?.trim() || undefined,
      profilePhotoUrl: form.profilePhotoUrl?.trim() || undefined,
    });
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center py-24 px-4 sm:py-20 overflow-y-auto">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        className="modal-panel relative w-full max-w-lg max-h-[calc(100vh-6rem)] my-auto flex flex-col rounded-2xl shadow-2xl"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div
          className="flex items-center justify-between px-6 py-5 rounded-t-2xl border-b shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--accent-bg) 0%, var(--surface2) 100%)', borderColor: 'var(--border)' }}
        >
          <h3 className="text-xl font-bold" style={{ color: 'var(--text-h)' }}>
            {lockRole === 'HR' ? 'Add HR staff' : lockRole === 'ADMIN' ? 'Add administrator' : 'Add New User'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl transition-colors hover:bg-black/5"
            style={{ color: 'var(--text-m)' }}
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>First Name *</label>
              <input
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Last Name *</label>
              <input
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Password * (min 10 characters)</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            />
            <p className="mt-1 text-xs" style={{ color: 'var(--text-m)' }}>
              Use at least 10 characters with uppercase, lowercase, a number, and a special character (e.g. !@#$%^*).
            </p>
          </div>
          {!fixedRole && (
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Role *</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role, universityId: e.target.value === 'INTERN' ? f.universityId : '' }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              >
                <option value="INTERN">INTERN</option>
                <option value="SUPERVISOR">SUPERVISOR</option>
                <option value="HR">HR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          )}
          {form.role === 'INTERN' && (
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>University ID *</label>
              <input
                value={form.universityId ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, universityId: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              />
            </div>
          )}
          <ProfilePhotoInput
            value={form.profilePhotoUrl ?? undefined}
            onChange={(url) => setForm((f) => ({ ...f, profilePhotoUrl: url }))}
            label="Profile Photo"
            optional
          />
        </div>
        <div className="flex justify-end gap-3 px-6 py-5 border-t shrink-0" style={{ borderColor: 'var(--border)' }}>
          <button type="button" onClick={onClose} className={`${modalBtnSecondary}`} style={{ background: 'var(--surface2)', color: 'var(--text-m)' }}>Cancel</button>
          <button type="button" onClick={submit} disabled={!valid || submitting} className={`${modalBtnPrimary}`} style={{ background: 'var(--accent)' }}>Save</button>
        </div>
      </div>
    </div>
  );
}

function EditUserModal({
  user,
  onClose,
  onSave,
  lockRole,
}: {
  user: UserResponseDTO;
  onClose: () => void;
  onSave: (d: UpdateUserRequest) => void;
  lockRole?: 'HR' | 'ADMIN';
}) {
  const [form, setForm] = useState<UpdateUserRequest>({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    universityId: user.universityId ?? undefined,
    active: user.active,
    profilePhotoUrl: user.profilePhotoUrl ?? undefined,
  });
  const valid = form.firstName?.trim() && form.lastName?.trim() && form.email?.trim() && form.role;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center py-24 px-4 sm:py-20 overflow-y-auto">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        className="modal-panel relative w-full max-w-lg max-h-[calc(100vh-6rem)] my-auto flex flex-col rounded-2xl shadow-2xl"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div
          className="flex items-center justify-between px-6 py-5 rounded-t-2xl border-b shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--accent-bg) 0%, var(--surface2) 100%)', borderColor: 'var(--border)' }}
        >
          <h3 className="text-xl font-bold" style={{ color: 'var(--text-h)' }}>
            {lockRole === 'HR' ? 'Edit HR staff' : lockRole === 'ADMIN' ? 'Edit administrator' : 'Edit User'}
          </h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl transition-colors hover:bg-black/5" style={{ color: 'var(--text-m)' }} aria-label="Close">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>First Name *</label>
              <input value={form.firstName ?? ''} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Last Name *</label>
              <input value={form.lastName ?? ''} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Email *</label>
            <input type="email" value={form.email ?? ''} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }} />
          </div>
          {!lockRole && (
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Role *</label>
              <select value={form.role ?? 'INTERN'} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))} className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <option value="INTERN">INTERN</option>
                <option value="SUPERVISOR">SUPERVISOR</option>
                <option value="HR">HR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>University ID</label>
            <input value={form.universityId ?? ''} onChange={(e) => setForm((f) => ({ ...f, universityId: e.target.value || undefined }))} className="w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }} />
          </div>
          <ProfilePhotoInput
            value={form.profilePhotoUrl ?? undefined}
            onChange={(url) => setForm((f) => ({ ...f, profilePhotoUrl: url }))}
            label="Profile Photo"
            optional
          />
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.active ?? true} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="h-4 w-4 rounded accent-[var(--accent)]" />
            <span className="text-sm font-medium" style={{ color: 'var(--text-b)' }}>Active</span>
          </label>
        </div>
        <div className="flex justify-end gap-3 px-6 py-5 border-t shrink-0" style={{ borderColor: 'var(--border)' }}>
          <button type="button" onClick={onClose} className={`${modalBtnSecondary}`} style={{ background: 'var(--surface2)', color: 'var(--text-m)' }}>Cancel</button>
          <button type="button" onClick={() => onSave(form)} disabled={!valid} className={`${modalBtnPrimary}`} style={{ background: 'var(--accent)' }}>Save</button>
        </div>
      </div>
    </div>
  );
}

function ResetPasswordModal({ user, onClose, onReset }: { user: UserResponseDTO; onClose: () => void; onReset: (id: number, newPassword?: string | null) => void }) {
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');
  const [customPassword, setCustomPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleReset = () => {
    if (mode === 'custom') {
      if (customPassword.length < 8 || customPassword !== confirmPassword) return;
      onReset(user.id, customPassword);
    } else {
      onReset(user.id);
    }
    onClose();
  };

  const validCustom = mode !== 'custom' || (customPassword.length >= 8 && customPassword === confirmPassword);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center py-24 px-4 sm:py-20 overflow-y-auto">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="modal-panel relative w-full max-w-md my-auto rounded-2xl shadow-2xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between px-6 py-5 rounded-t-2xl border-b" style={{ background: 'linear-gradient(135deg, var(--accent-bg) 0%, var(--surface2) 100%)', borderColor: 'var(--border)' }}>
          <h3 className="text-xl font-bold" style={{ color: 'var(--text-h)' }}>Reset Password</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl transition-colors hover:bg-black/5" style={{ color: 'var(--text-m)' }} aria-label="Close">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm" style={{ color: 'var(--text-m)' }}>Reset password for {user.firstName} {user.lastName}?</p>
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" checked={mode === 'auto'} onChange={() => setMode('auto')} name="mode" className="accent-[var(--accent)]" />
              <span className="text-sm" style={{ color: 'var(--text-b)' }}>Generate random password automatically</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" checked={mode === 'custom'} onChange={() => setMode('custom')} name="mode" className="accent-[var(--accent)]" />
              <span className="text-sm" style={{ color: 'var(--text-b)' }}>Set custom password</span>
            </label>
          </div>
          {mode === 'custom' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>New Password (min 8)</label>
                <input type="password" value={customPassword} onChange={(e) => setCustomPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }} />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>Confirm Password</label>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }} />
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 px-6 py-5 border-t" style={{ borderColor: 'var(--border)' }}>
          <button type="button" onClick={onClose} className={`${modalBtnSecondary}`} style={{ background: 'var(--surface2)', color: 'var(--text-m)' }}>Cancel</button>
          <button type="button" onClick={handleReset} disabled={mode === 'custom' && !validCustom} className={`${modalBtnPrimary}`} style={{ background: 'var(--accent)' }}>Reset Password</button>
        </div>
      </div>
    </div>
  );
}
