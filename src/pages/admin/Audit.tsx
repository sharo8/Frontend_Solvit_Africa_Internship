import { useCallback, useEffect, useMemo, useState } from 'react';
import { auditApi } from '../../api/endpoints';
import { format, isWithinInterval, parseISO, startOfDay, endOfDay } from 'date-fns';
import {
  Shield,
  Search,
  LogIn,
  LogOut,
  KeyRound,
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
  Activity,
  FileSearch,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  Database,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface AuditEntry {
  id: number;
  action: string;
  entityType?: string;
  entityId?: number;
  userEmail?: string;
  createdAt: string;
  ipAddress?: string;
}

type ActionVariant = 'success' | 'warning' | 'info' | 'purple' | 'danger' | 'neutral';

function getActionMeta(action: string): { icon: LucideIcon; variant: ActionVariant; label: string } {
  const a = action.toUpperCase();
  if (a.includes('LOGIN_SUCCESS') || (a.includes('LOGIN') && a.includes('SUCCESS'))) {
    return { icon: LogIn, variant: 'success', label: action };
  }
  if (a.includes('LOGOUT')) return { icon: LogOut, variant: 'neutral', label: action };
  if (a.includes('OTP') || a.includes('REQUEST')) return { icon: KeyRound, variant: 'warning', label: action };
  if (a.includes('CREATE') || a.includes('REGISTER')) return { icon: Plus, variant: 'info', label: action };
  if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('PUT')) return { icon: Pencil, variant: 'purple', label: action };
  if (a.includes('DELETE') || a.includes('REMOVE')) return { icon: Trash2, variant: 'danger', label: action };
  if (a.includes('FAIL') || a.includes('ERROR') || a.includes('DENIED')) return { icon: AlertCircle, variant: 'danger', label: action };
  return { icon: Activity, variant: 'neutral', label: action };
}

const variantStyles: Record<ActionVariant, string> = {
  success:
    'bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/50',
  warning:
    'bg-amber-100 text-amber-900 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-800/50',
  info: 'bg-sky-100 text-sky-900 ring-sky-200 dark:bg-sky-950/45 dark:text-sky-200 dark:ring-sky-800/50',
  purple:
    'bg-violet-100 text-violet-900 ring-violet-200 dark:bg-violet-950/45 dark:text-violet-200 dark:ring-violet-800/50',
  danger: 'bg-red-100 text-red-800 ring-red-200 dark:bg-red-950/45 dark:text-red-300 dark:ring-red-900/50',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600',
};

export default function Audit() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchLogs = useCallback(() => {
    setLoading(true);
    auditApi
      .myLogs(page, pageSize)
      .then((r) => {
        const d = r.data as {
          content?: AuditEntry[];
          totalPages?: number;
          totalElements?: number;
        };
        setLogs(d.content ?? []);
        setTotalPages(d.totalPages ?? 0);
        setTotalElements(typeof d.totalElements === 'number' ? d.totalElements : d.content?.length ?? 0);
      })
      .catch(() => {
        setLogs([]);
        setTotalPages(0);
        setTotalElements(0);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const af = actionFilter.trim().toUpperCase();
    let list = logs;
    if (q) {
      list = list.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          (l.userEmail ?? '').toLowerCase().includes(q) ||
          `${l.entityType ?? ''} ${l.entityId ?? ''}`.toLowerCase().includes(q)
      );
    }
    if (af) {
      list = list.filter((l) => l.action.toUpperCase().includes(af));
    }
    if (dateFrom) {
      const from = startOfDay(parseISO(dateFrom));
      const to = dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(parseISO(dateFrom));
      list = list.filter((l) => {
        try {
          const t = parseISO(l.createdAt);
          return isWithinInterval(t, { start: from, end: to });
        } catch {
          return true;
        }
      });
    }
    return list;
  }, [logs, search, actionFilter, dateFrom, dateTo]);

  const uniqueActions = useMemo(() => {
    const s = new Set(logs.map((l) => l.action));
    return Array.from(s).sort();
  }, [logs]);

  const stats = useMemo(() => {
    const success = logs.filter((l) => getActionMeta(l.action).variant === 'success').length;
    const sensitive = logs.filter((l) => ['danger', 'warning'].includes(getActionMeta(l.action).variant)).length;
    return { success, sensitive, shown: filteredLogs.length };
  }, [logs, filteredLogs]);

  return (
    <div className="space-y-8 pb-8" style={{ animation: 'fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both' }}>
      <header
        className="relative overflow-hidden rounded-2xl p-8 text-white"
        style={{ background: '#1a1a2e' }}
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <Shield className="h-7 w-7 text-emerald-300" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200/90">Compliance</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">Audit log</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Activity history for security reviews and compliance. Filter and search entries from your accessible audit trail.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="rounded-xl bg-white/10 px-4 py-2 text-center ring-1 ring-white/15">
              <p className="text-2xl font-bold tabular-nums text-white">{totalElements}</p>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Total records</p>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2 text-center ring-1 ring-white/15">
              <p className="text-2xl font-bold tabular-nums text-emerald-300">{stats.success}</p>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">On this page</p>
            </div>
          </div>
        </div>
      </header>

      <div className="admin-stagger grid gap-4 sm:grid-cols-3">
        <div className="admin-hover-card rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <FileSearch className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">Matching filter</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.shown}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Rows visible after search (current page)</p>
        </div>
        <div className="admin-hover-card rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertCircle className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">Attention</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.sensitive}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Warnings / failures on this page</p>
        </div>
        <div className="admin-hover-card rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Database className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">Page</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {totalPages > 0 ? page + 1 : 0} / {Math.max(1, totalPages)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{pageSize} rows per page</p>
        </div>
      </div>

      <div className="admin-hover-card rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, user, entity…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none ring-[#1a56db]/20 focus:border-[#1a56db] focus:ring-2 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="lg:col-span-3">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Action type
            </label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All actions</option>
              {uniqueActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 lg:col-span-3">
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                From
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                To
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="flex flex-col justify-end lg:col-span-2">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Rows
            </label>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              {[20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
        </div>
        {(search || actionFilter || dateFrom) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setActionFilter('');
              setDateFrom('');
              setDateTo('');
            }}
            className="mt-3 text-xs font-semibold text-[#1a56db] hover:underline dark:text-blue-400"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileSearch className="h-12 w-12 text-slate-300 dark:text-slate-600" />
            <p className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">No audit entries</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {logs.length === 0
                ? 'No activity has been recorded yet for your account, or the log could not be loaded.'
                : 'No entries match your filters. Try clearing search or widening the date range.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 dark:border-slate-700 dark:bg-slate-800/80">
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Time
                      </span>
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Action
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        User
                      </span>
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Database className="h-3.5 w-3.5" />
                        Entity
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLogs.map((l, idx) => {
                    const meta = getActionMeta(l.action);
                    const Icon = meta.icon;
                    return (
                      <tr
                        key={l.id}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                        style={{ animation: `fadeUp 0.35s ease ${Math.min(idx, 12) * 0.02}s both` }}
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-slate-600 dark:text-slate-300">
                          {format(new Date(l.createdAt), 'd MMM yyyy HH:mm')}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ${variantStyles[meta.variant]}`}
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            <span className="font-mono tracking-tight">{meta.label}</span>
                          </span>
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                          {l.userEmail || '—'}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                          {l.entityType && l.entityId != null ? (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs dark:bg-slate-800">
                              {l.entityType} #{l.entityId}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/40">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Page <strong className="text-slate-700 dark:text-slate-200">{page + 1}</strong> of {totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
