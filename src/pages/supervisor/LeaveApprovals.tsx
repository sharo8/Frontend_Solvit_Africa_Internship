import { useEffect, useState } from 'react';
import { leaveApi } from '../../api/endpoints';
import type { LeaveRequest } from '../../types';
import { format } from 'date-fns';

export default function LeaveApprovals() {
  const [list, setList] = useState<LeaveRequest[]>([]);
  const [actioning, setActioning] = useState<number | null>(null);

  useEffect(() => {
    leaveApi.pending(0).then((r) => {
      const data = r.data as { content?: LeaveRequest[] };
      setList(data.content || []);
    }).catch(() => setList([]));
  }, []);

  const approve = async (id: number) => {
    setActioning(id);
    try {
      await leaveApi.approve(id);
      setList((prev) => prev.filter((l) => l.id !== id));
    } finally {
      setActioning(null);
    }
  };

  const reject = async (id: number) => {
    const reason = window.prompt('Rejection reason (optional):');
    setActioning(id);
    try {
      await leaveApi.reject(id, reason || undefined);
      setList((prev) => prev.filter((l) => l.id !== id));
    } finally {
      setActioning(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Leave approvals</h1>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Period</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Reason</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {list.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 text-sm text-slate-800">{l.leaveType}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{format(new Date(l.startDate), 'd MMM')} – {format(new Date(l.endDate), 'd MMM yyyy')}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{l.reason || '—'}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => approve(l.id)} disabled={actioning === l.id} className="rounded bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-700 disabled:opacity-50">Approve</button>
                  <button type="button" onClick={() => reject(l.id)} disabled={actioning === l.id} className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700 disabled:opacity-50">Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="py-8 text-center text-slate-500">No pending leave requests.</p>}
      </div>
    </div>
  );
}
