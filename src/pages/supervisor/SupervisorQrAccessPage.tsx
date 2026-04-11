import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import { attendanceApi, type QrExtraAccessRequestItemDto } from '../../api/endpoints';

export default function SupervisorQrAccessPage() {
  const [rows, setRows] = useState<QrExtraAccessRequestItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState<number | null>(null);
  const [bonusById, setBonusById] = useState<Record<number, 1 | 2>>({});

  const load = useCallback(() => {
    attendanceApi.dynamicQr
      .pendingExtraAccess()
      .then((r) => setRows(r.data))
      .catch(() => {
        setRows([]);
        toast.error('Could not load pending requests');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setBonus = (id: number, v: 1 | 2) => {
    setBonusById((m) => ({ ...m, [id]: v }));
  };

  const approve = async (id: number) => {
    const bonus = bonusById[id] ?? 2;
    setResolving(id);
    try {
      await attendanceApi.dynamicQr.resolveExtraAccess(id, { approve: true, bonusGenerations: bonus });
      toast.success(`Approved — intern may generate ${bonus} more QR code(s) today.`);
      load();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Could not resolve request');
    } finally {
      setResolving(null);
    }
  };

  const reject = async (id: number) => {
    setResolving(id);
    try {
      await attendanceApi.dynamicQr.resolveExtraAccess(id, { approve: false });
      toast.success('Request rejected');
      load();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Could not resolve request');
    } finally {
      setResolving(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600">
          <KeyRound className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Extra QR access</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Interns who used their daily QR quota can ask for a few more generations.             Approve with 1 or 2 extra codes (max 2 per approval), or reject.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-10 w-10 animate-spin text-violet-500" />
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center text-[var(--text-muted)]">
          No pending QR access requests.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li
              key={r.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">{r.internName}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Requested {new Date(r.createdAt).toLocaleString()} · {r.requestDate}
                  </p>
                  {r.message && (
                    <p className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface2)] px-3 py-2 text-sm text-[var(--text-secondary)]">
                      {r.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
                    Extra QR
                    <select
                      value={bonusById[r.id] ?? 2}
                      onChange={(e) => setBonus(r.id, Number(e.target.value) as 1 | 2)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface2)] px-2 py-1 text-sm text-[var(--text-primary)]"
                    >
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={resolving === r.id}
                    onClick={() => void approve(r.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {resolving === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={resolving === r.id}
                    onClick={() => void reject(r.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-bold text-red-800 transition hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
