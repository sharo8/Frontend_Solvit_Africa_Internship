import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { aiV1Api, type AiPerformanceScoreRecordV1, type InternRecordV1 } from '../../api/endpoints';
import { RefreshCw, Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AiEvaluationV1Page() {
  const [interns, setInterns] = useState<InternRecordV1[]>([]);
  const [selectedInternId, setSelectedInternId] = useState<number | null>(null);
  const [latest, setLatest] = useState<AiPerformanceScoreRecordV1 | null>(null);
  const [history, setHistory] = useState<AiPerformanceScoreRecordV1[]>([]);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [loadingInterns, setLoadingInterns] = useState(false);

  const loadInterns = () => {
    setLoadingInterns(true);
    aiV1Api
      .interns()
      .then((r) => {
        const rows = r.data ?? [];
        setInterns(rows);
        if (rows.length > 0) {
          setSelectedInternId((prev) => (prev && rows.some((x) => x.id === prev) ? prev : rows[0].id));
        }
      })
      .catch(() => toast.error('Failed to load intern records'))
      .finally(() => setLoadingInterns(false));
  };

  useEffect(() => {
    loadInterns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedInternId) return;
    setLoading(true);
    Promise.all([aiV1Api.scoreLatest(selectedInternId), aiV1Api.scoreHistory(selectedInternId, 12)])
      .then(([latestRes, historyRes]) => {
        setLatest(latestRes.data);
        setHistory(historyRes.data ?? []);
      })
      .catch(() => toast.error('Failed to load AI score data'))
      .finally(() => setLoading(false));
  }, [selectedInternId]);

  const selectedName = useMemo(() => {
    const i = interns.find((x) => x.id === selectedInternId);
    return i ? `${i.firstName} ${i.lastName}` : '—';
  }, [interns, selectedInternId]);

  const highRisk = useMemo(() => history.filter((h) => h.prediction === 'CRITICAL' || h.prediction === 'AT_RISK').length, [history]);
  const avgScore = useMemo(() => {
    if (!history.length) return null;
    const total = history.reduce((acc, x) => acc + (x.finalScore ?? 0), 0);
    return total / history.length;
  }, [history]);

  const onCompute = () => {
    if (!selectedInternId) return;
    setComputing(true);
    aiV1Api
      .computeScore(selectedInternId)
      .then(() => Promise.all([aiV1Api.scoreLatest(selectedInternId), aiV1Api.scoreHistory(selectedInternId, 12)]))
      .then(([latestRes, historyRes]) => {
        setLatest(latestRes.data);
        setHistory(historyRes.data ?? []);
        toast.success('AI score computed');
      })
      .catch(() => toast.error('Compute failed'))
      .finally(() => setComputing(false));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#0ea5e9] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">AI Evaluation v1</h1>
            <p className="mt-1 text-sm text-sky-100">
              Intern records and AI scoring history.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-sm">
            <Sparkles className="h-4 w-4" />
            Performance Intelligence
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <label className="block text-xs font-medium text-slate-500">Intern</label>
          <button
            type="button"
            onClick={loadInterns}
            disabled={loadingInterns}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingInterns ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <select
            className="min-w-[280px] rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={selectedInternId ?? ''}
            onChange={(e) => setSelectedInternId(e.target.value ? Number(e.target.value) : null)}
          >
            {interns.map((i) => (
              <option key={i.id} value={i.id}>
                {i.firstName} {i.lastName} ({i.status})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onCompute}
            disabled={!selectedInternId || computing}
            className="rounded-xl bg-[#1a56db] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {computing ? 'Computing…' : 'Compute score now'}
          </button>
        </div>
        {interns.length === 0 && (
          <p className="mt-2 text-xs text-amber-700">
            No intern records available yet. Open the page as ADMIN once to auto-initialize intern records from existing users.
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Selected intern</p>
          <p className="mt-2 text-base font-semibold text-slate-800">{selectedName}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Latest final score</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{latest?.finalScore != null ? `${latest.finalScore}/100` : '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Prediction</p>
          <p className="mt-2 inline-flex items-center gap-1 text-base font-semibold text-slate-800">
            {(latest?.prediction === 'CRITICAL' || latest?.prediction === 'AT_RISK') && <AlertTriangle className="h-4 w-4 text-amber-500" />}
            {latest?.prediction ?? '—'}
          </p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Average score (history)</p>
          <p className="mt-2 inline-flex items-center gap-2 text-xl font-bold text-slate-900">
            <TrendingUp className="h-5 w-5 text-[#1a56db]" />
            {avgScore == null ? '—' : `${avgScore.toFixed(1)}/100`}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Risk entries in history</p>
          <p className="mt-2 text-xl font-bold text-slate-900">{highRisk}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-800">Score history (last 12)</h2>
        </div>
        {loading ? (
          <div className="h-32 animate-pulse bg-slate-50" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-left">Week</th>
                  <th className="px-4 py-2 text-left">Final</th>
                  <th className="px-4 py-2 text-left">Grade</th>
                  <th className="px-4 py-2 text-left">Prediction</th>
                  <th className="px-4 py-2 text-left">Trend</th>
                  <th className="px-4 py-2 text-left">Computed at</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                      No score history yet. Click <span className="font-semibold">Compute score now</span> to generate first record.
                    </td>
                  </tr>
                ) : (
                  history.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-2">{h.weekNumber}</td>
                      <td className="px-4 py-2 font-semibold">{h.finalScore}</td>
                      <td className="px-4 py-2">{h.grade}</td>
                      <td className="px-4 py-2">{h.prediction}</td>
                      <td className="px-4 py-2">{h.scoreTrend ?? '—'}</td>
                      <td className="px-4 py-2">{h.computedAt ? new Date(h.computedAt).toLocaleString() : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
