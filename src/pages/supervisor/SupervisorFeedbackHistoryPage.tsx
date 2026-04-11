import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { feedbackApi, internProfileApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import type { Feedback, InternProfile } from '../../types';

type Tab = 'SENT' | 'RECEIVED';

function parseStructured(f: Feedback): Record<string, unknown> | null {
  try {
    return f.structuredRatings ? JSON.parse(f.structuredRatings as unknown as string) : null;
  } catch {
    return null;
  }
}

function getMode(f: Feedback): string {
  return String(parseStructured(f)?.mode ?? 'QUICK');
}

function getStatus(f: Feedback): 'DRAFT' | 'SENT' | 'READ' | 'RESPONDED' {
  const s = parseStructured(f)?.status;
  if (s === 'DRAFT') return 'DRAFT';
  if (f.acknowledged) return 'READ';
  return 'SENT';
}

function getSubject(f: Feedback): string {
  if (!f.comment) return 'Untitled feedback';
  const m = f.comment.match(/^\[(.*?)\]/);
  return m?.[1] || 'Feedback';
}

export default function SupervisorFeedbackHistoryPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('SENT');
  const [interns, setInterns] = useState<InternProfile[]>([]);
  const [sent, setSent] = useState<Feedback[]>([]);
  const [received, setReceived] = useState<Feedback[]>([]);
  const [search, setSearch] = useState('');
  const [internFilter, setInternFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [periodFrom, setPeriodFrom] = useState('');
  const [periodTo, setPeriodTo] = useState('');
  const [viewItem, setViewItem] = useState<Feedback | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    internProfileApi.getBySupervisor(user.id).then((r) => setInterns(r.data ?? [])).catch(() => setInterns([]));
  }, [user?.id]);

  useEffect(() => {
    feedbackApi.listSent(0).then((r) => setSent(r.data.content ?? [])).catch(() => setSent([]));
    feedbackApi.listReceivedBySupervisor(0).then((r) => setReceived(r.data.content ?? [])).catch(() => setReceived([]));
  }, []);

  const source = tab === 'SENT' ? sent : received;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return source.filter((f) => {
      const mode = getMode(f);
      const status = getStatus(f);
      const created = new Date(f.createdAt);
      const fromOk = periodFrom ? created >= new Date(periodFrom) : true;
      const toOk = periodTo ? created <= new Date(`${periodTo}T23:59:59`) : true;
      const byIntern = internFilter ? String(f.intern?.id ?? '') === internFilter : true;
      const byType = typeFilter ? mode === typeFilter : true;
      const byStatus = statusFilter ? status === statusFilter : true;
      const bySearch = q
        ? `${getSubject(f)} ${f.comment ?? ''} ${f.intern?.firstName ?? ''} ${f.intern?.lastName ?? ''}`.toLowerCase().includes(q)
        : true;
      return fromOk && toOk && byIntern && byType && byStatus && bySearch;
    });
  }, [source, search, internFilter, typeFilter, statusFilter, periodFrom, periodTo]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1a1a2e] to-[#1a56db] p-6 text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Feedback</p>
        <h1 className="mt-2 text-3xl font-bold">Feedback History</h1>
      </div>

      <div className="flex gap-2">
        {(['SENT', 'RECEIVED'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === t ? 'bg-[#1a56db] text-white' : 'bg-slate-200 text-slate-700'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subject or content..." className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select value={internFilter} onChange={(e) => setInternFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All interns</option>
          {interns.map((p) => (
            <option key={p.id} value={p.user?.id ?? p.id}>{p.user?.firstName} {p.user?.lastName}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All types</option>
          <option value="QUICK">QUICK</option>
          <option value="FORMAL">FORMAL</option>
          <option value="TASK">TASK</option>
          <option value="MILESTONE">MILESTONE</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="SENT">SENT</option>
          <option value="READ">READ</option>
          <option value="RESPONDED">RESPONDED</option>
        </select>
        <input type="date" value={periodFrom} onChange={(e) => setPeriodFrom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input type="date" value={periodTo} onChange={(e) => setPeriodTo(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </div>

      <div className="space-y-3">
        {filtered.map((f) => {
          const mode = getMode(f);
          const status = getStatus(f);
          return (
            <div key={f.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-[#1a56db] text-center text-xs font-bold leading-8 text-white">
                  {(f.intern?.firstName?.[0] ?? 'I') + (f.intern?.lastName?.[0] ?? '')}
                </div>
                <p className="font-semibold text-slate-800">{f.intern?.firstName} {f.intern?.lastName}</p>
                <span className="rounded border border-slate-300 px-2 py-0.5 text-xs">{mode}</span>
                <span className="rounded border border-slate-300 px-2 py-0.5 text-xs">{status}</span>
                <span className="ml-auto text-xs text-slate-500">{format(new Date(f.createdAt), 'd MMM yyyy HH:mm')}</span>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-700">{getSubject(f)}</p>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{f.comment}</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-sm text-amber-600">{'★'.repeat(Math.max(1, Math.min(5, f.ratingScore ?? 0)))}</span>
                <button type="button" onClick={() => setViewItem(f)} className="rounded border border-slate-300 px-3 py-1 text-xs">View</button>
                {status === 'DRAFT' && <button type="button" className="rounded border border-slate-300 px-3 py-1 text-xs">Edit</button>}
                {status === 'DRAFT' && <button type="button" className="rounded border border-red-300 px-3 py-1 text-xs text-red-700">Delete</button>}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <p className="py-8 text-center text-slate-500">No feedback found.</p>}
      </div>

      {viewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setViewItem(null)} aria-hidden />
          <div className="relative w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">{getSubject(viewItem)}</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{viewItem.comment}</p>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => setViewItem(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

