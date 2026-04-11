import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { aiApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import type { InternResponseDTO } from '../../types/users';
import { Brain, Sparkles } from 'lucide-react';

import type { AiPerfRow, AtRiskBrief } from '../../components/ai/types';
import '../../components/ai/aiInsights.css';
import ScoreFormulaCard from '../../components/ai/ScoreFormulaCard';
import InternPerformanceCard from '../../components/ai/InternPerformanceCard';
import AtRiskSection from '../../components/ai/AtRiskSection';
import ScoreHistoryChart from '../../components/ai/ScoreHistoryChart';
import SentimentTrendSvg from '../../components/ai/SentimentTrendSvg';
import RadarChartSvg from '../../components/ai/RadarChartSvg';
import RiskBadge from '../../components/ai/RiskBadge';

type InternOption = { id: number; name: string; role: string; department: string };

type SortKey = 'composite' | 'risk' | 'name' | 'attendance' | 'tasks';

function riskSortOrder(level: AiPerfRow['riskLevel']) {
  if (level === 'HIGH') return 0;
  if (level === 'MEDIUM') return 1;
  return 2;
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase() ?? '')
    .join('');
}

export default function AiInsightsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [summary, setSummary] = useState<{
    feedbackAnalyzed: number;
    positiveCount: number;
    negativeCount: number;
    neutralCount: number;
    averageSentimentScore: number;
  } | null>(null);
  const [trend, setTrend] = useState<{ period: string; averageSentiment: number; count: number }[]>([]);
  const [atRisk, setAtRisk] = useState<AtRiskBrief[]>([]);
  const [peerInternId, setPeerInternId] = useState('');
  const [internOptions, setInternOptions] = useState<InternOption[]>([]);
  const [internsLoading, setInternsLoading] = useState(true);
  const [internById, setInternById] = useState<Record<number, InternResponseDTO>>({});
  const [comboOpen, setComboOpen] = useState(false);
  const [comboQuery, setComboQuery] = useState('');
  const [selectedIntern, setSelectedIntern] = useState<InternOption | null>(null);
  const [peerResult, setPeerResult] = useState<{
    internName: string;
    attendanceScore?: number;
    taskCompletionScore?: number;
    skillDevelopmentScore?: number;
    engagementScore?: number;
    riskLevel?: AiPerfRow['riskLevel'];
    compositeScore: number;
    cohortAverage: number;
    peerPercentile: number;
    identifiedGaps: string[];
    recommendations?: string[];
    earlyWarnings?: string[];
    modelSummary?: string;
    cohortAvgAttendance?: number;
    cohortAvgTasks?: number;
    cohortAvgSkills?: number;
    cohortAvgEngagement?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [performanceRows, setPerformanceRows] = useState<AiPerfRow[]>([]);

  const [sortBy, setSortBy] = useState<SortKey>('composite');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [highOnly, setHighOnly] = useState(false);
  const [cardSearch, setCardSearch] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setInternsLoading(true);
    Promise.all([aiApi.summary(), aiApi.feedbackTrend(6), aiApi.atRisk(), aiApi.performanceEvaluations(), usersApi.getInterns(undefined, true, undefined, 0, 500)])
      .then(([s, tr, ar, perf, interns]) => {
        setSummary(s.data);
        setTrend(tr.data);
        setAtRisk(ar.data as AtRiskBrief[]);
        const rows = perf.data as AiPerfRow[];
        setPerformanceRows(rows);
        const map: Record<number, InternResponseDTO> = {};
        for (const u of interns.data.content ?? []) {
          map[u.id] = u;
        }
        setInternById(map);
        const opts = rows.map((r) => {
          const u = map[r.internId];
          return {
            id: r.internId,
            name: r.internName,
            role: u?.role ?? 'INTERN',
            department: u?.universityId ? `University ${u.universityId}` : 'Internship',
          };
        });
        setInternOptions(opts);
      })
      .catch(() => toast.error('Failed to load AI insights'))
      .finally(() => {
        setLoading(false);
        setInternsLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runRecompute = () => {
    aiApi
      .recomputeScores()
      .then((r) => {
        toast.success(`Scores updated for ${r.data.internsUpdated} interns`);
        load();
      })
      .catch(() => toast.error('Recompute failed (admin only)'));
  };

  const loadPeer = () => {
    const id = Number(peerInternId || selectedIntern?.id);
    if (!id) {
      toast.error('Select a valid intern');
      return;
    }
    Promise.all([aiApi.peerComparison(id), aiApi.performanceEvaluation(id)])
      .then(([peer, detail]) => {
        const d = detail.data;
        const p = peer.data;
        const merged = [...(d.earlyWarnings ?? []), ...(p.earlyWarnings ?? [])];
        const earlyWarnings = merged.filter((w, i) => merged.indexOf(w) === i);
        setPeerResult({
          internName: p.internName,
          compositeScore: p.compositeScore,
          cohortAverage: p.cohortAverage,
          peerPercentile: p.peerPercentile,
          identifiedGaps: p.identifiedGaps,
          attendanceScore: d.attendanceScore,
          taskCompletionScore: d.taskCompletionScore,
          skillDevelopmentScore: d.skillDevelopmentScore,
          engagementScore: d.engagementScore,
          riskLevel: d.riskLevel,
          recommendations: d.recommendations,
          earlyWarnings,
          modelSummary: d.modelSummary,
          cohortAvgAttendance: d.cohortAvgAttendance,
          cohortAvgTasks: d.cohortAvgTasks,
          cohortAvgSkills: d.cohortAvgSkills,
          cohortAvgEngagement: d.cohortAvgEngagement,
        });
      })
      .catch(() => toast.error('Peer comparison failed'));
  };

  const cohortAvg = useMemo(() => {
    const n = performanceRows.length;
    if (!n) {
      return { attendance: 0, tasks: 0, skills: 0, engagement: 0, composite: 0 };
    }
    return {
      attendance: performanceRows.reduce((a, b) => a + b.attendanceScore, 0) / n,
      tasks: performanceRows.reduce((a, b) => a + b.taskCompletionScore, 0) / n,
      skills: performanceRows.reduce((a, b) => a + b.skillDevelopmentScore, 0) / n,
      engagement: performanceRows.reduce((a, b) => a + b.engagementScore, 0) / n,
      composite: performanceRows.reduce((a, b) => a + b.compositeScore, 0) / n,
    };
  }, [performanceRows]);

  const rankByInternId = useMemo(() => {
    const sorted = [...performanceRows].sort((a, b) => b.compositeScore - a.compositeScore);
    const m = new Map<number, number>();
    sorted.forEach((r, i) => m.set(r.internId, i + 1));
    return m;
  }, [performanceRows]);

  const highRiskCount = useMemo(() => performanceRows.filter((r) => r.riskLevel === 'HIGH').length, [performanceRows]);
  const avgComposite = cohortAvg.composite;

  const filteredSortedCards = useMemo(() => {
    let rows = [...performanceRows];
    if (highOnly) rows = rows.filter((r) => r.riskLevel === 'HIGH');
    else if (riskFilter !== 'ALL') rows = rows.filter((r) => r.riskLevel === riskFilter);
    const q = cardSearch.trim().toLowerCase();
    if (q) rows = rows.filter((r) => r.internName.toLowerCase().includes(q));
    rows.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.internName.localeCompare(b.internName);
        case 'risk':
          return riskSortOrder(a.riskLevel) - riskSortOrder(b.riskLevel) || b.compositeScore - a.compositeScore;
        case 'attendance':
          return b.attendanceScore - a.attendanceScore;
        case 'tasks':
          return b.taskCompletionScore - a.taskCompletionScore;
        case 'composite':
        default:
          return b.compositeScore - a.compositeScore;
      }
    });
    return rows;
  }, [performanceRows, highOnly, riskFilter, cardSearch, sortBy]);

  const filteredOptions = internOptions.filter((o) => {
    const q = comboQuery.trim().toLowerCase();
    if (!q) return true;
    return o.name.toLowerCase().includes(q) || String(o.id).includes(q);
  });

  const peerCompareId = Number(peerInternId || selectedIntern?.id) || null;
  const peerRank =
    peerResult && peerCompareId
      ? (() => {
          const sorted = [...performanceRows].sort((a, b) => b.compositeScore - a.compositeScore);
          const idx = sorted.findIndex((r) => r.internId === peerCompareId);
          if (idx < 0) return null;
          return { rank: idx + 1, total: sorted.length };
        })()
      : null;

  const radarIntern = peerResult
    ? ([
        peerResult.attendanceScore ?? 0,
        peerResult.taskCompletionScore ?? 0,
        peerResult.skillDevelopmentScore ?? 0,
        peerResult.engagementScore ?? 0,
        peerResult.compositeScore,
      ] as [number, number, number, number, number])
    : null;

  const radarCohort = peerResult
    ? ([
        peerResult.cohortAvgAttendance ?? cohortAvg.attendance,
        peerResult.cohortAvgTasks ?? cohortAvg.tasks,
        peerResult.cohortAvgSkills ?? cohortAvg.skills,
        peerResult.cohortAvgEngagement ?? cohortAvg.engagement,
        cohortAvg.composite,
      ] as [number, number, number, number, number])
    : null;

  const deltaVsCohort = peerResult ? peerResult.compositeScore - peerResult.cohortAverage : 0;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <header
        className="flex flex-col gap-6 rounded-2xl p-8 text-white lg:flex-row lg:items-center lg:justify-between"
        style={{ background: '#1a1a2e' }}
      >
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
            <Brain className="h-8 w-8 text-sky-300" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">SOLVIT Intelligence</p>
            <h1 className="mt-1 text-[32px] font-semibold leading-tight text-white">AI performance insights</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
              Multi-source evaluation: attendance, tasks, learning paths, evaluations, and engagement — with cohort benchmarks and early
              warnings.
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={runRecompute}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a56db]/90"
          >
            <Sparkles className="h-4 w-4" />
            Recompute all scores
          </button>
        )}
      </header>

      {/* Metric chips */}
      {loading ? (
        <div className="h-16 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Feedback analyzed (90d)', value: summary?.feedbackAnalyzed ?? 0, className: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100' },
            { label: 'Avg sentiment', value: (summary?.averageSentimentScore ?? 0).toFixed(2), className: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100' },
            { label: 'Positive', value: summary?.positiveCount ?? 0, className: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200' },
            { label: 'Negative', value: summary?.negativeCount ?? 0, className: 'bg-rose-100 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200' },
            {
              label: 'High risk interns',
              value: highRiskCount,
              className: 'bg-red-100 text-red-900 dark:bg-red-950/50 dark:text-red-200',
            },
            {
              label: 'Avg composite score',
              value: performanceRows.length ? avgComposite.toFixed(1) : '—',
              className: 'bg-sky-100 text-sky-900 dark:bg-sky-950/50 dark:text-sky-200',
            },
          ].map((chip) => (
            <div
              key={chip.label}
              className={`rounded-full border border-black/5 px-4 py-2 text-xs font-semibold uppercase tracking-wide dark:border-white/10 ${chip.className}`}
            >
              <span className="opacity-80">{chip.label}</span>
              <span className="ml-2 text-sm font-bold tabular-nums">{chip.value}</span>
            </div>
          ))}
        </div>
      )}

      <ScoreFormulaCard />

      {/* Sentiment trend */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Sentiment trend by month</h2>
        <SentimentTrendSvg data={trend} />
      </section>

      {/* AI-driven evaluation — cards */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">AI-driven performance evaluation</h2>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-900/50 md:flex-row md:flex-wrap md:items-end">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
            Sort by
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="composite">Composite score</option>
              <option value="risk">Risk level</option>
              <option value="name">Name</option>
              <option value="attendance">Attendance</option>
              <option value="tasks">Tasks</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
            Filter risk
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as typeof riskFilter)}
              disabled={highOnly}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="ALL">All</option>
              <option value="HIGH">HIGH only</option>
              <option value="MEDIUM">MEDIUM only</option>
              <option value="LOW">LOW only</option>
            </select>
          </label>
          <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
            Search intern
            <input
              value={cardSearch}
              onChange={(e) => setCardSearch(e.target.value)}
              placeholder="Search intern…"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={highOnly} onChange={(e) => setHighOnly(e.target.checked)} className="rounded border-slate-300" />
            Show only HIGH risk
          </label>
        </div>

        <div className="flex flex-col gap-6">
          {filteredSortedCards.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-600 dark:text-slate-400">
              No interns match your filters.
            </p>
          ) : (
            filteredSortedCards.map((row) => (
              <InternPerformanceCard
                key={row.internId}
                row={row}
                rank={rankByInternId.get(row.internId) ?? 0}
                totalRanked={performanceRows.length}
                cohortComposite={cohortAvg.composite}
                supervisorName={internById[row.internId]?.supervisorName}
                universityId={internById[row.internId]?.universityId}
                footerDate={`Updated ${new Date().toLocaleDateString(undefined, { dateStyle: 'medium' })}`}
              />
            ))
          )}
        </div>
      </section>

      <AtRiskSection atRisk={atRisk} />

      {/* Peer comparison */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Peer comparison</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Select an intern to compare against cohort averages.</p>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <button
              type="button"
              onClick={() => setComboOpen((v) => !v)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {selectedIntern ? `${selectedIntern.name} (#${selectedIntern.id})` : 'Select intern by name or ID'}
            </button>
            {comboOpen && (
              <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
                <input
                  value={comboQuery}
                  onChange={(e) => setComboQuery(e.target.value)}
                  placeholder="Search by name or ID…"
                  className="w-full border-b border-slate-200 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <div className="max-h-64 overflow-auto p-1">
                  {internsLoading ? (
                    <p className="px-2 py-3 text-xs text-slate-500">Loading interns…</p>
                  ) : filteredOptions.length === 0 ? (
                    <p className="px-2 py-3 text-xs text-slate-500">No matches.</p>
                  ) : (
                    filteredOptions.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setSelectedIntern(o);
                          setPeerInternId(String(o.id));
                          setComboOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a56db]/10 text-xs font-bold text-[#1a56db]">
                          {initials(o.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{o.name}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            ID #{o.id} • {o.department}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={loadPeer}
            className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-slate-200 dark:text-slate-900 dark:hover:bg-slate-300"
          >
            Compare
          </button>
        </div>

        {peerResult && radarIntern && radarCohort && (
          <div className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-[#f8fafc] p-6 dark:border-slate-700 dark:bg-slate-900/60">
            {peerResult.modelSummary ? (
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{peerResult.modelSummary}</p>
            ) : null}

            <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-700 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1a56db]/15 text-sm font-bold text-[#1a56db]">
                  {initials(peerResult.internName)}
                </div>
                <div>
                  <p className="text-lg font-semibold text-slate-900 dark:text-white">{peerResult.internName}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {peerResult.riskLevel ? <RiskBadge level={peerResult.riskLevel} /> : null}
                    {peerRank ? (
                      <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        #{peerRank.rank} of {peerRank.total}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Composite', value: peerResult.compositeScore.toFixed(1) },
                { label: 'Cohort avg', value: peerResult.cohortAverage.toFixed(1) },
                { label: 'Peer percentile', value: `${peerResult.peerPercentile.toFixed(0)}th` },
                {
                  label: 'Δ vs cohort',
                  value: `${deltaVsCohort >= 0 ? '+' : ''}${deltaVsCohort.toFixed(1)}`,
                },
              ].map((c) => (
                <div
                  key={c.label}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-600 dark:bg-slate-800"
                >
                  <span className="text-slate-500 dark:text-slate-400">{c.label}</span>
                  <span className="ml-2 text-slate-900 dark:text-white">{c.value}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-center">
              <RadarChartSvg internVals={radarIntern} cohortVals={radarCohort} />
            </div>

            {(peerResult.earlyWarnings?.length ?? 0) > 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
                <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-200">Early warning signals</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950/90 dark:text-amber-100/90">
                  {peerResult.earlyWarnings!.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recommendations</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {(peerResult.recommendations ?? []).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end">
              <Link
                to="/app/reports"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                Download comparison PDF →
              </Link>
            </div>
          </div>
        )}
      </section>

      <ScoreHistoryChart internOptions={internOptions.map((o) => ({ id: o.id, name: o.name }))} performanceRows={performanceRows} atRisk={atRisk} />
    </div>
  );
}
