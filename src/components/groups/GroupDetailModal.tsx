import { useCallback, useEffect, useRef, useState } from 'react';
import { UsersRound, Search, UserPlus, Trash2, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { groupsApi, internProfileApi, supervisorScopeApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import type { ProjectGroup, User } from '../../types';
import type { InternResponseDTO } from '../../types/users';
import { useAuth } from '../../context/AuthContext';
import ModalFrame from './ModalFrame';

type Props = {
  open: boolean;
  groupId: number | null;
  onClose: () => void;
  onChanged: () => void;
  /** When true, scroll the “add intern” section into view after load */
  focusAddMembers?: boolean;
};

export default function GroupDetailModal({ open, groupId, onClose, onChanged, focusAddMembers }: Props) {
  const { user } = useAuth();
  const [group, setGroup] = useState<ProjectGroup | null>(null);
  const [interns, setInterns] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [pool, setPool] = useState<Pick<InternResponseDTO, 'id' | 'firstName' | 'lastName' | 'email'>[]>([]);
  const [loadingPool, setLoadingPool] = useState(false);
  const [addId, setAddId] = useState<number | ''>('');
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const addSectionRef = useRef<HTMLDivElement>(null);

  const canManageMembers = user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'SUPERVISOR';

  const load = useCallback(async () => {
    if (groupId == null) return;
    setLoading(true);
    try {
      const [gRes, listRes] = await Promise.all([groupsApi.getById(groupId), groupsApi.interns(groupId)]);
      setGroup(gRes.data);
      setInterns(listRes.data ?? []);
    } catch {
      toast.error('Failed to load cohort');
      setGroup(null);
      setInterns([]);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    if (!open || groupId == null) {
      setGroup(null);
      setInterns([]);
      setSearch('');
      setAddId('');
      return;
    }
    void load();
  }, [open, groupId, load]);

  useEffect(() => {
    if (!open || !focusAddMembers || loading || !group || !canManageMembers) return;
    requestAnimationFrame(() => {
      addSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, [open, focusAddMembers, loading, group, canManageMembers]);

  useEffect(() => {
    if (!open || !canManageMembers || !user?.id) {
      setPool([]);
      return;
    }
    setLoadingPool(true);
    const mapUser = (u: { id: number; firstName?: string; lastName?: string; email?: string }) => ({
      id: u.id,
      firstName: u.firstName ?? '',
      lastName: u.lastName ?? '',
      email: u.email ?? '',
    });

    if (user.role === 'ADMIN' || user.role === 'HR') {
      usersApi
        .getInterns(undefined, true, undefined, 0, 500)
        .then((r) => setPool((r.data.content ?? []).map(mapUser)))
        .catch(() => setPool([]))
        .finally(() => setLoadingPool(false));
      return;
    }

    supervisorScopeApi
      .interns()
      .then((r) => {
        const cards = r.data ?? [];
        if (cards.length > 0) {
          setPool(
            cards.map((i) => ({
              id: i.internId,
              firstName: i.firstName ?? '',
              lastName: i.lastName ?? '',
              email: i.email ?? '',
            })),
          );
          return;
        }
        return internProfileApi.getBySupervisor(user.id).then((ir) =>
          setPool(
            (ir.data ?? [])
              .map((prof) => prof.user)
              .filter(Boolean)
              .map((u) => mapUser(u as User)),
          ),
        );
      })
      .catch(() =>
        internProfileApi
          .getBySupervisor(user.id)
          .then((ir) =>
            setPool(
              (ir.data ?? [])
                .map((prof) => prof.user)
                .filter(Boolean)
                .map((u) => mapUser(u as User)),
            ),
          )
          .catch(() => setPool([])),
      )
      .finally(() => setLoadingPool(false));
  }, [open, canManageMembers, user?.id, user?.role]);

  const q = search.trim().toLowerCase();
  const filtered = interns.filter((i) => {
    if (!q) return true;
    const n = `${i.firstName ?? ''} ${i.lastName ?? ''}`.toLowerCase();
    return n.includes(q) || (i.email ?? '').toLowerCase().includes(q);
  });

  const availableToAdd = pool.filter((p) => !interns.some((i) => i.id === p.id));

  const handleAdd = async () => {
    if (groupId == null || addId === '') return;
    setAdding(true);
    try {
      await groupsApi.addIntern(groupId, Number(addId));
      toast.success('Intern added — confirmation e-mails sent');
      setAddId('');
      await load();
      onChanged();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Failed to add intern');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (internId: number) => {
    if (groupId == null) return;
    setRemovingId(internId);
    try {
      await groupsApi.removeIntern(groupId, internId);
      toast.success('Removed from cohort');
      await load();
      onChanged();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Failed to remove');
    } finally {
      setRemovingId(null);
    }
  };

  const subtitle = group
    ? [group.supervisorName ? `Supervisor: ${group.supervisorName}` : null, group.status ? `Status: ${group.status}` : null]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return (
    <ModalFrame
      open={open && groupId != null}
      onClose={onClose}
      title={group?.name ?? 'Cohort'}
      subtitle={subtitle}
      size="xl"
      icon={<UsersRound className="h-5 w-5 text-white" />}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Close
        </button>
      }
    >
      {loading || !group ? (
        <div className="py-16 text-center text-slate-500">Loading…</div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:grid-cols-2">
            {group.description && (
              <div className="sm:col-span-2 text-sm text-slate-600">
                <span className="font-medium text-slate-700">Description: </span>
                {group.description}
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <Calendar className="h-4 w-4 text-[#1a56db]" />
              {group.startDate ? format(new Date(group.startDate), 'd MMM yyyy') : '—'} →{' '}
              {group.endDate ? format(new Date(group.endDate), 'd MMM yyyy') : '—'}
            </div>
            <div className="text-sm text-slate-700">
              <span className="font-medium">Interns: </span>
              {group.internCount ?? interns.length}
            </div>
          </div>

          {canManageMembers && (
            <div
              ref={addSectionRef}
              className="rounded-2xl border border-dashed border-[#1a56db]/30 bg-gradient-to-br from-sky-50/80 to-white p-4"
            >
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                <UserPlus className="h-4 w-4 text-[#1a56db]" />
                Add intern to this cohort
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <select
                  value={addId === '' ? '' : String(addId)}
                  onChange={(e) => setAddId(e.target.value ? Number(e.target.value) : '')}
                  className="min-w-[200px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20"
                  disabled={loadingPool || adding}
                >
                  <option value="">{loadingPool ? 'Loading…' : 'Select intern…'}</option>
                  {availableToAdd.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={addId === '' || adding || availableToAdd.length === 0}
                  onClick={() => void handleAdd()}
                  className="rounded-xl bg-[#1a56db] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-500/20 hover:brightness-105 disabled:opacity-50"
                >
                  {adding ? 'Adding…' : 'Add'}
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">Members</p>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search members…"
                  className="w-full min-w-[180px] rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-sm sm:w-64"
                />
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3">Name</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Email</th>
                    {canManageMembers && <th className="w-24 px-4 py-3 text-right"> </th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-10 text-center text-slate-500">
                        {interns.length === 0 ? 'No interns in this cohort yet.' : 'No matches.'}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((i) => (
                      <tr key={i.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {i.firstName} {i.lastName}
                        </td>
                        <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{i.email ?? '—'}</td>
                        {canManageMembers && (
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={removingId === i.id}
                              onClick={() => void handleRemove(i.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}
