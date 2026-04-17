import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { announcementsApi } from '../api/endpoints';
import type { Announcement } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function Announcements() {
  const { user } = useAuth();
  const [list, setList] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);
  const isAdmin = user?.role === 'ADMIN';
  const [search, setSearch] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [roleTab, setRoleTab] = useState<'ALL' | 'INTERN' | 'SUPERVISOR' | 'HR'>('ALL');
  type RoleTab = 'ALL' | 'INTERN' | 'SUPERVISOR' | 'HR';
  const availableRoleTabs = useMemo(() => {
    if (user?.role === 'ADMIN') return ['ALL', 'SUPERVISOR', 'INTERN', 'HR'] as RoleTab[];
    if (user?.role === 'HR') return ['ALL', 'HR'] as RoleTab[];
    if (user?.role === 'SUPERVISOR') return ['ALL', 'SUPERVISOR'] as RoleTab[];
    if (user?.role === 'INTERN') return ['ALL', 'INTERN'] as RoleTab[];
    return ['ALL'] as RoleTab[];
  }, [user?.role]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<{
    title: string;
    content: string;
    targetRole: 'INTERN' | 'SUPERVISOR' | 'HR' | 'ALL';
    pinned: boolean;
  }>({
    title: '',
    content: '',
    targetRole: 'ALL',
    pinned: false,
  });

  const canSubmit = useMemo(() => form.title.trim().length > 0, [form.title]);
  const byRoleCount = useMemo(
    () => ({
      ALL: list.length,
      INTERN: list.filter((x) => x.targetRole === 'INTERN').length,
      SUPERVISOR: list.filter((x) => x.targetRole === 'SUPERVISOR').length,
      HR: list.filter((x) => x.targetRole === 'HR').length,
    }),
    [list]
  );
  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list
      .filter((a) => (showPinnedOnly ? a.pinned : true))
      .filter((a) => (roleTab === 'ALL' ? true : a.targetRole === roleTab))
      .filter((a) =>
        q
          ? `${a.title} ${a.content ?? ''} ${a.authorName ?? ''}`.toLowerCase().includes(q)
          : true
      );
  }, [list, search, showPinnedOnly, roleTab]);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = isAdmin ? await announcementsApi.listAdmin(0) : await announcementsApi.listVisible(0);
      setList(data.content || []);
    } catch {
      setList([]);
      toast.error('Failed to load announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  useEffect(() => {
    if (!availableRoleTabs.includes(roleTab)) {
      setRoleTab('ALL');
    }
  }, [availableRoleTabs, roleTab]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      content: '',
      targetRole: 'ALL',
      pinned: false,
    });
  };

  const onSubmit = async () => {
    if (!canSubmit) {
      toast.error('Title is required');
      return;
    }
    const payload = {
      title: form.title.trim(),
      content: form.content.trim() || undefined,
      targetRole: form.targetRole === 'ALL' ? null : form.targetRole,
      pinned: form.pinned,
    };
    try {
      if (editingId) {
        await announcementsApi.update(editingId, payload);
        toast.success('Announcement updated');
      } else {
        await announcementsApi.create(payload);
        toast.success('Announcement created');
      }
      resetForm();
      await load();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Save failed';
      toast.error(message);
    }
  };

  const onDelete = async (id: number) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await announcementsApi.remove(id);
      toast.success('Announcement deleted');
      await load();
    } catch {
      toast.error('Delete failed');
    }
  };

  const onEdit = (a: Announcement) => {
    setEditingId(a.id);
    setForm({
      title: a.title || '',
      content: a.content || '',
      targetRole: (a.targetRole ?? 'ALL') as 'INTERN' | 'SUPERVISOR' | 'HR' | 'ALL',
      pinned: !!a.pinned,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both' }}>
      <div className="rounded-2xl border border-slate-200/60 bg-gradient-to-r from-[#1a1a2e] via-[#1f2a44] to-[#1a56db] p-6 text-white shadow-lg shadow-slate-900/10">
        <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Communication Center</p>
        <h1 className="mt-2 text-3xl font-bold">Announcements</h1>
        <p className="mt-2 max-w-2xl text-sm text-blue-100">
          Broadcast important updates by role, pin critical notices, and keep everyone aligned.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {availableRoleTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setRoleTab(tab)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                roleTab === tab
                  ? 'bg-white text-[#1a1a2e]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {tab === 'ALL' ? 'All roles' : tab} ({byRoleCount[tab]})
            </button>
          ))}
        </div>
      </div>

      {isAdmin && (
        <div className="admin-hover-card rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <h2 className="mb-3 text-lg font-semibold text-slate-800 dark:text-slate-100">
            {editingId ? 'Edit announcement' : 'Create announcement'}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-600">Title</label>
              <input
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                placeholder="Announcement title"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-600">Content</label>
              <textarea
                value={form.content}
                onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                className="min-h-[120px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                placeholder="Write announcement details..."
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Target role</label>
              <select
                value={form.targetRole}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    targetRole: e.target.value as 'INTERN' | 'SUPERVISOR' | 'HR' | 'ALL',
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              >
                <option value="ALL">All roles</option>
                <option value="SUPERVISOR">Supervisors</option>
                <option value="INTERN">Interns</option>
                <option value="HR">HR</option>
              </select>
            </div>
            <div className="flex items-center gap-2 pt-7">
              <input
                id="pin-ann"
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm((prev) => ({ ...prev, pinned: e.target.checked }))}
              />
              <label htmlFor="pin-ann" className="text-sm text-slate-700">
                Pin this announcement
              </label>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit}
              className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {editingId ? 'Update' : 'Create'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      <div className="admin-hover-card rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Search</label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, content, or author..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex items-end">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={showPinnedOnly}
                onChange={(e) => setShowPinnedOnly(e.target.checked)}
              />
              Pinned only
            </label>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {loading && <p className="py-4 text-center text-slate-500">Loading...</p>}
        {!loading && filteredList.length ? filteredList.map((a) => (
          <div
            key={a.id}
            className={`admin-hover-card rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md dark:bg-slate-900/80 ${
              a.pinned ? 'border-[#1a56db] bg-blue-50/30 dark:border-blue-600 dark:bg-blue-950/25' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-800 dark:text-slate-100">{a.title}</h2>
              <div className="flex items-center gap-2">
                <span className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-600 dark:border-slate-600 dark:text-slate-300">
                  {a.targetRole ?? 'ALL'}
                </span>
                {a.pinned && (
                  <span className="rounded bg-[#1a56db] px-2 py-0.5 text-xs text-white">Pinned</span>
                )}
              </div>
            </div>
            {a.content && <p className="mt-2 whitespace-pre-wrap text-slate-600 dark:text-slate-300">{a.content}</p>}
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {format(new Date(a.createdAt), 'd MMM yyyy HH:mm')}
              {a.authorName ? ` • by ${a.authorName}` : ''}
            </p>
            {isAdmin && (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(a)}
                  className="rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(a.id)}
                  className="rounded border border-red-300 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        )) : (
          !loading && <p className="py-8 text-center text-slate-500">No announcements.</p>
        )}
      </div>
    </div>
  );
}
