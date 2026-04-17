import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { adminLearningPathsApi, type AdminLearningPathRow } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import {
  BookOpen,
  Sparkles,
  Link2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  ExternalLink,
  Wand2,
  ListChecks,
} from 'lucide-react';

function ProgressBar({ value }: { value: number }) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/95 shadow-inner ring-1 ring-slate-900/[0.06] dark:bg-slate-700/90 dark:ring-white/[0.06]">
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#124aa6] via-[#1a56db] to-sky-400 transition-[width] duration-700 ease-out shadow-[0_0_14px_rgba(26,86,219,0.28)]"
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

function internInitials(first?: string, last?: string): string {
  const s = `${first?.charAt(0) ?? ''}${last?.charAt(0) ?? ''}`.toUpperCase();
  return s || '?';
}

export default function LearningPathsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [rows, setRows] = useState<AdminLearningPathRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [targetUserName, setTargetUserName] = useState('');
  const [internOptions, setInternOptions] = useState<{ id: number; label: string }[]>([]);
  const [comboOpen, setComboOpen] = useState(false);
  const [comboQuery, setComboQuery] = useState('');
  const [internsLoading, setInternsLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<
    { skillGap: string; title: string; description: string; externalUrl: string }[]
  >([]);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminLearningPathsApi
      .list(page, 20)
      .then((r) => {
        setRows(r.data.content ?? []);
        setTotalPages(r.data.totalPages ?? 0);
      })
      .catch(() => toast.error('Failed to load learning paths'))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setInternsLoading(true);
    usersApi
      .getInterns(undefined, true, undefined, 0, 500)
      .then((r) => {
        const opts = (r.data.content ?? []).map((x) => ({
          id: x.id,
          label: `${x.firstName} ${x.lastName} (#${x.id})`,
        }));
        setInternOptions(opts);
      })
      .catch(() => setInternOptions([]))
      .finally(() => setInternsLoading(false));
  }, []);

  const filteredInternOptions = internOptions.filter((opt) => {
    const q = comboQuery.trim().toLowerCase();
    if (!q) return true;
    return opt.label.toLowerCase().includes(q) || String(opt.id).includes(q);
  });

  const create = () => {
    const uid = Number(targetUserId);
    if (!uid || !title.trim()) {
      toast.error('Select an intern and enter a title');
      return;
    }
    setSaving(true);
    adminLearningPathsApi
      .create(uid, {
        title: title.trim(),
        description: description.trim() || undefined,
        externalUrl: externalUrl.trim() || undefined,
        recommendedFromSkillGap: true,
      })
      .then(() => {
        toast.success('Learning path created');
        setTitle('');
        setDescription('');
        setExternalUrl('');
        load();
      })
      .catch(() => toast.error('Create failed'))
      .finally(() => setSaving(false));
  };

  const loadRecommendations = () => {
    const uid = Number(targetUserId);
    if (!uid) {
      toast.error('Select an intern first');
      return;
    }
    adminLearningPathsApi
      .recommendations(uid)
      .then((r) => setRecommendations(r.data ?? []))
      .catch(() => toast.error('Could not load AI recommendations'));
  };

  const autoAssign = () => {
    const uid = Number(targetUserId);
    if (!uid) {
      toast.error('Select an intern first');
      return;
    }
    adminLearningPathsApi
      .autoAssign(uid)
      .then((r) => {
        toast.success(`${r.data.assigned} recommended resources assigned`);
        load();
      })
      .catch(() => toast.error('Auto-assign failed'));
  };

  const remove = () => {
    if (deleteId == null) return;
    adminLearningPathsApi
      .delete(deleteId)
      .then(() => {
        toast.success('Deleted');
        setDeleteId(null);
        load();
      })
      .catch(() => toast.error('Delete failed (admin only)'));
  };

  return (
    <div className="space-y-10" style={{ animation: 'fadeUp 0.45s ease both' }}>
      <div className="overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <GraduationCap className="h-7 w-7 text-blue-100" aria-hidden />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200/90">Performance &amp; learning</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Learning paths</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100/90">
                Assign curated resources to interns, track progress at a glance, and use AI-assisted suggestions based on
                skill gaps — all in one clear workspace.
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p className="text-xs font-medium text-blue-100/85">Paths in this view</p>
            <p className="text-2xl font-bold tabular-nums">{loading ? '—' : rows.length}</p>
            <p className="text-[11px] text-blue-100/70">Page {page + 1}{totalPages > 0 ? ` / ${totalPages}` : ''}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {isAdmin ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md dark:border-slate-700 dark:bg-slate-900 md:p-8">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <BookOpen className="h-5 w-5 text-[#1a56db]" aria-hidden />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Assign path to intern</h2>
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Pick an intern, add a title and optional link. Interns see paths in their learning area; progress updates as
            they complete milestones.
          </p>

          <div className="mt-6 space-y-4">
            <div className="relative">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Intern
              </label>
              <button
                type="button"
                onClick={() => setComboOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-left text-sm font-medium text-slate-800 shadow-sm transition hover:border-blue-300 hover:bg-white dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:border-blue-500/40"
              >
                <span className={targetUserName ? '' : 'text-slate-400'}>
                  {targetUserName || 'Search and select intern…'}
                </span>
                <ListChecks className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              </button>
              {comboOpen && (
                <div className="absolute z-30 mt-2 max-h-64 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-slate-900">
                  <div className="border-b border-slate-100 p-2 dark:border-slate-800">
                    <input
                      value={comboQuery}
                      onChange={(e) => setComboQuery(e.target.value)}
                      placeholder="Filter by name or ID…"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1a56db] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div className="max-h-48 overflow-auto p-1">
                    {internsLoading ? (
                      <p className="px-3 py-4 text-center text-xs text-slate-500">Loading interns…</p>
                    ) : filteredInternOptions.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-slate-500">No match.</p>
                    ) : (
                      filteredInternOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-800 hover:bg-blue-50 dark:text-slate-100 dark:hover:bg-slate-800"
                          onClick={() => {
                            setTargetUserId(String(opt.id));
                            setTargetUserName(opt.label);
                            setComboOpen(false);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Title
              </label>
              <input
                type="text"
                placeholder="e.g. Core technical skill development"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-[#1a56db] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Description
              </label>
              <textarea
                placeholder="What should the intern focus on? Expected outcomes…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[100px] w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-[#1a56db] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Link2 className="h-3.5 w-3.5" aria-hidden />
                External URL
              </label>
              <input
                type="url"
                placeholder="https://…"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-[#1a56db] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={create}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1a56db] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookOpen className="h-4 w-4" />}
              Create path
            </button>
            <button
              type="button"
              onClick={loadRecommendations}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Sparkles className="h-4 w-4 text-amber-500" aria-hidden />
              Preview AI recommendations
            </button>
            <button
              type="button"
              onClick={autoAssign}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700"
            >
              <Wand2 className="h-4 w-4" aria-hidden />
              Auto-assign from gaps
            </button>
          </div>

          {recommendations.length > 0 && (
            <div className="mt-8 space-y-3 rounded-2xl border border-amber-200/60 bg-amber-50/40 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200/90">
                Suggested resources
              </p>
              {recommendations.map((r, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-amber-100/80 bg-white/90 p-4 shadow-sm dark:border-amber-900/30 dark:bg-slate-900/80"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300/90">
                    {r.skillGap}
                  </p>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">{r.title}</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{r.description}</p>
                  <a
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1a56db] hover:underline"
                    href={r.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open resource <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md dark:border-slate-700 dark:bg-slate-900 md:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Read-only mode</h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              HR can only view learning paths. Create, AI recommendations, and auto-assignment are restricted to administrators.
            </p>
          </div>
        )}

        <aside className="space-y-4 rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50 to-white p-6 shadow-md dark:border-slate-700 dark:from-slate-900 dark:to-slate-900/90">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <ListChecks className="h-4 w-4 text-[#1a56db]" aria-hidden />
            Quick guide
          </h3>
          <ul className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            <li className="flex gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-[#1a56db] dark:bg-blue-950 dark:text-blue-300">
                1
              </span>
              Select the intern who needs development focus.
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-[#1a56db] dark:bg-blue-950 dark:text-blue-300">
                2
              </span>
              Add a clear title and link to a course, doc, or video.
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-[#1a56db] dark:bg-blue-950 dark:text-blue-300">
                3
              </span>
              Use auto-assign to bulk-create paths from AI skill-gap hints.
            </li>
          </ul>
          <p className="rounded-xl bg-white/80 p-3 text-xs text-slate-500 shadow-sm dark:bg-slate-800/80 dark:text-slate-400">
            {isAdmin
              ? 'As admin, you can remove paths from the table below.'
              : 'HR can create and assign paths; only administrators can delete a path.'}
          </p>
        </aside>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50/80 to-white shadow-lg ring-1 ring-slate-900/[0.04] dark:border-slate-700 dark:from-slate-900 dark:to-slate-900/95 dark:ring-white/[0.06]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 bg-white/70 px-6 py-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/70">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">All paths</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Overview of assigned learning tracks and progress — each row is a resource tied to an intern. Use{' '}
              <strong className="font-semibold text-slate-800 dark:text-slate-200">Open</strong> to launch the external
              material.
            </p>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="px-1 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-12">
            <div className="mx-auto h-40 max-w-md animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800" />
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 text-center text-slate-500">
            <BookOpen className="h-12 w-12 opacity-35" aria-hidden />
            <p className="font-medium">No learning paths yet.</p>
            <p className="max-w-sm text-sm">Create one above or run auto-assign for an intern with skill-gap data.</p>
          </div>
        ) : (
          <div className="overflow-x-auto px-3 pb-5 pt-2 md:px-5">
            <table className="w-full min-w-[720px] border-separate border-spacing-y-3 text-sm">
              <thead>
                <tr>
                  <th className="px-2 pb-1 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                    Learning path
                  </th>
                  <th className="px-2 pb-1 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                    Intern
                  </th>
                  <th className="min-w-[200px] px-2 pb-1 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                    Progress
                  </th>
                  <th className="px-2 pb-1 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const pct = p.progressPercent ?? 0;
                  const internName = p.user
                    ? `${p.user.firstName ?? ''} ${p.user.lastName ?? ''}`.trim() || `User #${p.user.id}`
                    : '—';
                  const ini = p.user
                    ? internInitials(p.user.firstName, p.user.lastName)
                    : '?';
                  return (
                    <tr key={p.id} className="group">
                      <td colSpan={4} className="p-0">
                        <div className="flex min-h-[5.5rem] items-stretch overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03] transition duration-200 hover:border-blue-200/80 hover:shadow-md hover:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800/40 dark:ring-white/[0.04] dark:hover:border-blue-500/30">
                          <div className="w-1 shrink-0 bg-gradient-to-b from-[#1a56db] to-sky-500 opacity-90 group-hover:opacity-100" />
                          <div className="grid flex-1 gap-4 p-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)_minmax(140px,0.75fr)_auto] sm:items-center sm:gap-5">
                            <div className="min-w-0 border-b border-slate-100 pb-4 sm:border-b-0 sm:pb-0 dark:border-slate-700/80">
                              <p className="font-semibold leading-snug text-slate-900 dark:text-white">{p.title}</p>
                              {p.description ? (
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                  {p.description}
                                </p>
                              ) : null}
                              {p.recommendedFromSkillGap ? (
                                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900 shadow-sm dark:bg-amber-950/70 dark:text-amber-100">
                                  <Sparkles className="h-3 w-3" aria-hidden /> From skill gap
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-start gap-3 border-b border-slate-100 pb-4 sm:border-b-0 sm:pb-0 dark:border-slate-700/80">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1a56db] to-blue-700 text-sm font-bold text-white shadow-inner">
                                {ini}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white">{internName}</p>
                                {p.user?.email ? (
                                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                    {p.user.email}
                                  </p>
                                ) : p.user ? (
                                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">ID {p.user.id}</p>
                                ) : null}
                              </div>
                            </div>
                            <div className="min-w-0">
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                  Completion
                                </span>
                                <span
                                  className={`text-sm font-bold tabular-nums ${
                                    pct >= 80
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : pct >= 40
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {pct}%
                                </span>
                              </div>
                              <ProgressBar value={pct} />
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 sm:pt-0">
                              {p.externalUrl ? (
                                <a
                                  href={p.externalUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-gradient-to-b from-blue-50 to-white px-4 text-xs font-bold text-[#1a56db] shadow-sm transition hover:border-blue-300 hover:from-blue-100 dark:border-blue-800/60 dark:from-blue-950/50 dark:to-slate-900 dark:text-blue-300"
                                >
                                  Open <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <span className="text-xs font-medium text-slate-400">No link</span>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteId(p.id)}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                                  title="Delete"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={deleteId != null}
        onClose={() => setDeleteId(null)}
        title="Delete learning path?"
        message="This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={remove}
      />
    </div>
  );
}
