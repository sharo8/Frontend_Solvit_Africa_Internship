import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarCheck2, Check, X, List, CalendarDays } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import * as adminAttendanceApi from '../../api/adminAttendanceApi';
import { supervisorScopeApi } from '../../api/endpoints';

interface AttRecord {
  id: number;
  attendanceDate: string;
  checkInAt?: string;
  checkOutAt?: string;
  status?: string;
  user?: { id: number; firstName: string; lastName: string };
}

export default function ValidateAttendance() {
  const { user } = useAuth();
  const [list, setList] = useState<AttRecord[]>([]);
  const [interns, setInterns] = useState<Array<{ id: number; name: string }>>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedInternId, setSelectedInternId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'PENDING' | 'VALIDATED' | 'REJECTED'>('PENDING');
  const [viewMode, setViewMode] = useState<'LIST' | 'CALENDAR'>('LIST');
  const [validating, setValidating] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectComment, setRejectComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminAttendanceApi
      .listCombined({ date: selectedDate, supervisorId: user?.id, page: 0, limit: 200 })
      .then((r) => {
        const records = (r.data.records ?? []).filter((x) => x.id != null);
        setList(records.map((x) => ({
          id: x.id as number,
          attendanceDate: x.date,
          checkInAt: x.checkInAt ?? undefined,
          checkOutAt: x.checkOutAt ?? undefined,
          status: x.status,
          user: { id: x.internId, firstName: x.firstName, lastName: x.lastName },
        })));
      }).finally(() => setLoading(false))
      .catch(() => setList([]));
  }, [selectedDate, user?.id]);

  useEffect(() => {
    supervisorScopeApi
      .interns()
      .then((r) => setInterns((r.data ?? []).map((i) => ({ id: i.internId, name: `${i.firstName} ${i.lastName}` }))))
      .catch(() => setInterns([]));
  }, []);

  const validate = async (id: number) => {
    setValidating(id);
    try {
      await adminAttendanceApi.patch(id, {
        internId: list.find((x) => x.id === id)?.user?.id ?? 0,
        date: list.find((x) => x.id === id)?.attendanceDate ?? selectedDate,
        status: 'VALIDATED',
        modificationReason: 'Validated by supervisor',
      });
      setList((prev) => prev.filter((a) => a.id !== id));
      toast.success('Attendance validated');
    } finally {
      setValidating(null);
    }
  };

  const reject = async (id: number) => {
    const row = list.find((x) => x.id === id);
    if (!row) return;
    if (!rejectComment.trim()) {
      toast.error('Rejection comment is required');
      return;
    }
    setValidating(id);
    try {
      await adminAttendanceApi.patch(id, {
        internId: row.user?.id ?? 0,
        date: row.attendanceDate,
        status: 'ABSENT',
        notes: `Rejected by supervisor: ${rejectComment.trim()}`,
        modificationReason: 'Rejected by supervisor',
      });
      toast.success('Attendance rejected');
      setRejectingId(null);
      setRejectComment('');
      setList((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'ABSENT' } : x)));
    } finally {
      setValidating(null);
    }
  };

  const filtered = useMemo(() => {
    return list.filter((x) => {
      const byIntern = selectedInternId ? String(x.user?.id) === selectedInternId : true;
      const normalized = x.status === 'VALIDATED' ? 'VALIDATED' : x.status === 'ABSENT' ? 'REJECTED' : 'PENDING';
      const byStatus = selectedStatus === 'ALL' ? true : normalized === selectedStatus;
      return byIntern && byStatus;
    });
  }, [list, selectedInternId, selectedStatus]);

  const pendingCount = useMemo(() => filtered.filter((x) => x.status !== 'VALIDATED' && x.status !== 'ABSENT').length, [filtered]);

  const validateAllPending = async () => {
    const targets = filtered.filter((x) => x.status !== 'VALIDATED' && x.status !== 'ABSENT');
    if (!targets.length) return;
    await Promise.all(targets.map((x) => validate(x.id)));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1a1a2e] to-[#1a56db] p-6 text-white">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Supervisor Attendance</p>
            <h1 className="mt-2 text-3xl font-bold">Validate attendance</h1>
            <p className="mt-1 text-sm text-blue-100">Review and confirm intern attendance records for your team.</p>
          </div>
          <div className="rounded-xl bg-white/15 px-4 py-3 text-right">
            <p className="text-xs text-blue-100">Pending validations</p>
            <p className="text-2xl font-bold">{pendingCount}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <CalendarCheck2 className="h-4 w-4 text-slate-500" />
        <label className="text-sm text-slate-600">Date</label>
        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select value={selectedInternId} onChange={(e) => setSelectedInternId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All interns</option>
          {interns.map((i) => <option key={i.id} value={String(i.id)}>{i.name}</option>)}
        </select>
        <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value as typeof selectedStatus)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="ALL">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="VALIDATED">Validated</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setViewMode('LIST')} className={`rounded-lg px-2 py-1 text-xs ${viewMode === 'LIST' ? 'bg-[#1a56db] text-white' : 'bg-slate-100 text-slate-700'}`}><List className="h-3.5 w-3.5" /></button>
          <button onClick={() => setViewMode('CALENDAR')} className={`rounded-lg px-2 py-1 text-xs ${viewMode === 'CALENDAR' ? 'bg-[#1a56db] text-white' : 'bg-slate-100 text-slate-700'}`}><CalendarDays className="h-3.5 w-3.5" /></button>
          <button onClick={validateAllPending} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Validate all pending</button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-4">
            <div className="h-10 animate-pulse rounded bg-slate-100" />
            <div className="h-10 animate-pulse rounded bg-slate-100" />
          </div>
        ) : viewMode === 'CALENDAR' ? (
          <div className="p-6 text-sm text-slate-600">Calendar view is enabled for planning; switch to list to validate/reject entries.</div>
        ) : (
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Intern</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Check in / out</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase text-slate-600">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {filtered.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 text-sm text-slate-800">{a.attendanceDate}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{a.user ? `${a.user.firstName} ${a.user.lastName}` : '—'}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{a.checkInAt ? new Date(a.checkInAt).toLocaleTimeString() : '—'} / {a.checkOutAt ? new Date(a.checkOutAt).toLocaleTimeString() : '—'}</td>
                <td className="px-4 py-3 text-right">
                  {a.status === 'VALIDATED' || a.status === 'ABSENT' ? (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${a.status === 'VALIDATED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {a.status === 'VALIDATED' ? 'Validated' : 'Rejected'}
                    </span>
                  ) : (
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => validate(a.id)} disabled={validating === a.id} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" />Validate</button>
                      <button type="button" onClick={() => setRejectingId(a.id)} disabled={validating === a.id} className="inline-flex items-center gap-1 rounded bg-rose-600 px-3 py-1 text-sm text-white hover:bg-rose-700 disabled:opacity-50"><X className="h-3.5 w-3.5" />Reject</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
        {!loading && filtered.length === 0 && <p className="py-8 text-center text-slate-500">No attendance entries match the selected filters.</p>}
      </div>

      {rejectingId != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setRejectingId(null)} />
          <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Reject attendance</h3>
            <p className="mt-1 text-sm text-slate-500">Add a mandatory comment for rejection.</p>
            <textarea value={rejectComment} onChange={(e) => setRejectComment(e.target.value)} rows={4} className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectingId(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
              <button type="button" onClick={() => reject(rejectingId)} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
