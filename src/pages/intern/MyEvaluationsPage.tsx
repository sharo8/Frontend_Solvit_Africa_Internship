import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { evaluationsMeApi, evaluationsApi } from '../../api/endpoints';
import type { EvaluationDTO } from '../../types/evaluations';

export default function MyEvaluationsPage() {
  const [rows, setRows] = useState<EvaluationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [ackOpen, setAckOpen] = useState<EvaluationDTO | null>(null);
  const [responseText, setResponseText] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    evaluationsMeApi
      .listMe(page, 15)
      .then((r) => {
        setRows(r.data.content ?? []);
        setTotalPages(r.data.totalPages ?? 0);
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [page]);

  const acknowledge = () => {
    if (!ackOpen) return;
    const t = responseText.trim();
    if (!t) {
      toast.error('Please enter a response');
      return;
    }
    setSaving(true);
    evaluationsApi
      .acknowledge(ackOpen.id, t)
      .then(() => {
        toast.success('Acknowledged');
        setAckOpen(null);
        setResponseText('');
        load();
      })
      .catch((e: { response?: { data?: { message?: string } } }) =>
        toast.error(e.response?.data?.message ?? 'Failed')
      )
      .finally(() => setSaving(false));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My evaluations</h1>
        <p className="text-slate-500">Submitted reviews from your supervisor. Acknowledge when you have read the feedback.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="h-32 animate-pulse bg-slate-50" />
        ) : (
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Overall</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Evaluator</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-700"> </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium text-slate-800">{row.type}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {row.evaluationDate ? format(new Date(row.evaluationDate), 'd MMM yyyy') : '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.overallScore != null ? `${row.overallScore}%` : '—'}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium">{row.status}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.evaluatorName ?? '—'}</td>
                  <td className="px-4 py-3 text-right">
                    {row.status === 'SUBMITTED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAckOpen(row);
                          setResponseText('');
                        }}
                        className="rounded-lg bg-[#1a56db] px-3 py-1 text-xs font-medium text-white hover:bg-[#1a56db]/90"
                      >
                        Acknowledge
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && rows.length === 0 && (
          <p className="py-10 text-center text-slate-500">No evaluations published for you yet.</p>
        )}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 border-t border-slate-100 px-4 py-3">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-lg border px-3 py-1 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border px-3 py-1 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {ackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setAckOpen(null)} aria-hidden />
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Acknowledge evaluation</h3>
            <p className="mt-2 text-sm text-slate-600">Add a short response to confirm you have read this feedback.</p>
            <textarea
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              rows={4}
              className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Your response…"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setAckOpen(null)} className="rounded-lg border px-4 py-2 text-sm">
                Cancel
              </button>
              <button type="button" disabled={saving} onClick={acknowledge} className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm text-white disabled:opacity-50">
                {saving ? 'Saving…' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
