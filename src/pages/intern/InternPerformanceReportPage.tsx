import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { feedbackApi, performanceApi, tasksApi, attendanceApi } from '../../api/endpoints';
import type { Feedback, Task } from '../../types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import toast from 'react-hot-toast';
import { MessageSquareQuote, Star } from 'lucide-react';
import { parseFeedbackComment } from '../../utils/parseFeedbackComment';
import { formatCriterionLabel } from '../../utils/formatCriterionLabel';

const ACCENT = '#2563eb';

type Summary = {
  internId: number;
  internName: string;
  feedbackCount: number;
  overallAverage: number;
  progressionPercent: number;
  criteriaAverages: Record<string, number>;
  criteriaTrend: Array<{ date: string; criteria: Record<string, number>; overallScore: number }>;
  topStrengths: string[];
  topImprovements: string[];
  consolidatedRecommendations: string[];
};

function getLast12WeeksRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 7 * 12);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export default function InternPerformanceReportPage() {
  const range = getLast12WeeksRange();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [scores, setScores] = useState<{ overallScore?: number; createdAt: string }[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [attendanceRate, setAttendanceRate] = useState(0);

  useEffect(() => {
    feedbackApi.summaryMe(range.start, range.end).then((r) => setSummary(r.data as Summary)).catch(() => setSummary(null));
    feedbackApi.listMe(0).then((r) => setFeedbacks(r.data.content ?? [])).catch(() => setFeedbacks([]));
    performanceApi.listMe(20).then((r) => setScores(Array.isArray(r.data) ? r.data : [])).catch(() => setScores([]));
    tasksApi.listMe(0, 200).then((r) => setTasks(r.data.content ?? [])).catch(() => setTasks([]));
    attendanceApi.getMe(range.start, range.end).then((r) => {
      const list = (r.data as Array<{ status?: string }>) ?? [];
      if (!list.length) return setAttendanceRate(0);
      const present = list.filter((x) => ['PRESENT', 'VALIDATED', 'REMOTE', 'EXCUSED'].includes(String(x.status))).length;
      setAttendanceRate(Math.round((present / list.length) * 100));
    }).catch(() => setAttendanceRate(0));
  }, [range.start, range.end]);

  const radarData = useMemo(
    () =>
      summary
        ? Object.entries(summary.criteriaAverages).map(([criterion, score]) => ({
            criterion,
            label: formatCriterionLabel(criterion),
            score,
          }))
        : [],
    [summary]
  );

  const scoreLine = useMemo(
    () =>
      (scores ?? [])
        .filter((s) => typeof s.overallScore === 'number')
        .map((s) => ({ date: s.createdAt?.slice(0, 10), score: s.overallScore ?? 0 }))
        .reverse(),
    [scores]
  );

  const completedTasks = tasks.filter((t) => t.status === 'VALIDATED' || t.status === 'IN_REVIEW').length;
  const onTimeRate = useMemo(() => {
    const completed = tasks.filter((t) => (t.status === 'VALIDATED' || t.status === 'IN_REVIEW') && t.dueDate);
    if (!completed.length) return 0;
    const onTime = completed.filter((t) => {
      if (!t.completedAt || !t.dueDate) return false;
      return new Date(t.completedAt) <= new Date(`${t.dueDate}T23:59:59`);
    }).length;
    return Math.round((onTime / completed.length) * 100);
  }, [tasks]);

  const downloadReport = async () => {
    try {
      const { data } = await feedbackApi.exportMySummaryPdf(range.start, range.end);
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `my-performance-report-${Date.now()}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to export report');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1a1a2e] to-[#1a56db] p-6 text-white">
        <h1 className="text-3xl font-bold">My Performance Report</h1>
        <p className="mt-2 text-sm text-blue-100">
          Composite progress, feedback trends, task punctuality, and attendance insights.
        </p>
        <button onClick={downloadReport} className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#1a56db]">
          Download my report
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card title="Composite score" value={summary ? `${summary.overallAverage}/5` : '—'} />
        <Card title="Progression" value={summary ? `${summary.progressionPercent}%` : '—'} />
        <Card title="Tasks completed" value={String(completedTasks)} />
        <Card title="Attendance" value={`${attendanceRate}%`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Scores over time (12 weeks)">
          <div className="h-64 min-h-0 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreLine}>
                <XAxis dataKey="date" />
                <YAxis domain={[0, 100]} width={36} />
                <Tooltip formatter={(v) => [`${v} / 100`, 'Score']} />
                <Line type="monotone" dataKey="score" stroke={ACCENT} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Criteria radar">
          <div className="h-64 min-h-0 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="label" tick={{ fontSize: 11 }} />
                <Radar dataKey="score" stroke={ACCENT} fill={ACCENT} fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`Feedback received (${feedbacks.length})`}>
          <div className="space-y-3">
            {feedbacks.slice(0, 10).map((f) => {
              const parsed = parseFeedbackComment(f.comment);
              return (
                <div
                  key={f.id}
                  className="overflow-hidden rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50/90 to-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100/80 px-4 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                        style={{ backgroundColor: ACCENT }}
                      >
                        <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden />
                        {f.feedbackType}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-sm font-semibold text-slate-800">
                      <Star className="h-3.5 w-3.5" style={{ color: ACCENT }} aria-hidden />
                      {f.ratingScore ?? '—'}
                      <span className="text-xs font-normal text-slate-500">/10</span>
                    </span>
                  </div>
                  <div className="px-4 py-3 text-sm text-slate-700">
                    {parsed.sections.length ? (
                      <ul className="space-y-2">
                        {parsed.sections.slice(0, 4).map((s, i) => (
                          <li key={i}>
                            <span className="text-xs font-semibold text-slate-500">{s.title}</span>
                            <p className="line-clamp-3 text-slate-700">{s.body || '—'}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="line-clamp-4 text-slate-600">{f.comment || '—'}</p>
                    )}
                  </div>
                  <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
                    {new Date(f.createdAt).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel title="Productivity and attendance">
          <ul className="space-y-2 text-sm text-slate-700">
            <li>On-time completion rate: <strong>{onTimeRate}%</strong></li>
            <li>Completed tasks: <strong>{completedTasks}</strong></li>
            <li>Attendance rate (12 weeks): <strong>{attendanceRate}%</strong></li>
            <li>Top strengths: <strong>{summary?.topStrengths?.join(', ') || '—'}</strong></li>
            <li>Top improvements: <strong>{summary?.topImprovements?.join(', ') || '—'}</strong></li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-lg font-semibold text-slate-800">{title}</h3>
      {children}
    </div>
  );
}

