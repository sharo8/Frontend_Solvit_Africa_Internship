import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Lightbulb } from 'lucide-react';
import type { AiPerfRow } from './types';
import RiskBadge from './RiskBadge';
import ScorePillarBar from './ScorePillarBar';

function avatarBg(level: AiPerfRow['riskLevel']) {
  if (level === 'HIGH') return 'bg-red-500/20 text-red-700 dark:bg-red-900/40 dark:text-red-300';
  if (level === 'MEDIUM') return 'bg-amber-500/20 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200';
  return 'bg-emerald-500/20 text-emerald-800 dark:bg-emerald-300/30 dark:text-emerald-200';
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase() ?? '')
    .join('');
}

export default function InternPerformanceCard({
  row,
  rank,
  totalRanked,
  cohortComposite,
  supervisorName,
  universityId,
  footerDate,
}: {
  row: AiPerfRow;
  rank: number;
  totalRanked: number;
  cohortComposite: number;
  supervisorName?: string | null;
  universityId?: string | null;
  footerDate?: string;
}) {
  const [showAllSignals, setShowAllSignals] = useState(false);
  const signals = row.earlyWarnings ?? [];
  const visibleSignals = showAllSignals ? signals : signals.slice(0, 3);
  const cohortAtt = row.cohortAvgAttendance ?? 0;
  const cohortTask = row.cohortAvgTasks ?? 0;
  const cohortSkill = row.cohortAvgSkills ?? 0;
  const cohortEng = row.cohortAvgEngagement ?? 0;

  const deltaComposite = row.compositeScore - cohortComposite;
  const DeltaIcon = deltaComposite >= 0 ? ArrowUpRight : ArrowDownRight;
  const deltaCls = deltaComposite >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';

  const groupLine = [universityId ? `Group: ${universityId}` : null, supervisorName ? `Supervisor: ${supervisorName}` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <article className="w-full rounded-xl border-[0.5px] border-slate-200 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-900/80">
      {/* Row 1 header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarBg(row.riskLevel)}`}
          >
            {initials(row.internName)}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{row.internName}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{groupLine || '—'}</p>
          </div>
        </div>

        <div className="flex flex-col items-center sm:mx-4">
          <span className="text-5xl font-bold tabular-nums leading-none text-slate-900 dark:text-white">{row.compositeScore.toFixed(1)}</span>
          <span className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">Composite score</span>
          <div className={`mt-1 flex items-center gap-1 text-sm font-semibold ${deltaCls}`}>
            <DeltaIcon className="h-4 w-4" />
            {deltaComposite >= 0 ? '+' : ''}
            {deltaComposite.toFixed(1)} vs cohort
          </div>
        </div>

        <div className="flex justify-end sm:shrink-0">
          <RiskBadge level={row.riskLevel} rankText={`#${rank} of ${totalRanked}`} />
        </div>
      </div>

      {/* Row 2 pillars */}
      <div className="grid grid-cols-2 gap-4 border-b border-slate-100 p-4 md:grid-cols-4 dark:border-slate-800">
        <ScorePillarBar label="Attendance" value={row.attendanceScore} cohortAvg={cohortAtt} />
        <ScorePillarBar label="Tasks" value={row.taskCompletionScore} cohortAvg={cohortTask} />
        <ScorePillarBar label="Skills" value={row.skillDevelopmentScore} cohortAvg={cohortSkill} />
        <ScorePillarBar label="Engagement" value={row.engagementScore} cohortAvg={cohortEng} />
      </div>

      {/* Row 3 early signals */}
      <div className="border-b border-slate-100 p-4 dark:border-slate-800">
        <div className="mb-2 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Early signals</h4>
        </div>
        {signals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No early signals for this intern.</p>
        ) : (
          <ul className="space-y-2">
            {visibleSignals.map((s, i) => {
              const critical = /multiple overdue|dropped|no supervisor feedback/i.test(s);
              return (
                <li
                  key={i}
                  className={`flex gap-2 rounded-lg border px-3 py-2 text-sm ${
                    critical
                      ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200'
                      : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/40 dark:bg-amber-950/25 dark:text-amber-100'
                  }`}
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
                  <span>{s}</span>
                </li>
              );
            })}
          </ul>
        )}
        {signals.length > 3 ? (
          <button
            type="button"
            onClick={() => setShowAllSignals((v) => !v)}
            className="mt-2 text-xs font-semibold text-[#1a56db] hover:underline dark:text-blue-400"
          >
            {showAllSignals ? 'Show less' : 'Show more'}
          </button>
        ) : null}
      </div>

      {/* Row 4 recommendations */}
      <div className="rounded-b-xl bg-[#f0f9ff] p-4 dark:bg-sky-950/25">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Personalized recommendations</h4>
          </div>
          <Link
            to="/app/reports"
            className="text-xs font-semibold text-[#1a56db] hover:underline dark:text-blue-400"
          >
            Generate detailed report →
          </Link>
        </div>
        <ol className="space-y-2">
          {row.recommendations.map((rec, i) => (
            <li key={i} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1a56db] text-xs font-bold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5">{rec}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Footer */}
      <footer className="flex flex-col items-stretch gap-2 border-t border-slate-100 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <Link to="/app/interns" className="font-medium text-[#1a56db] hover:underline dark:text-blue-400">
          View full profile →
        </Link>
        <span className="text-center text-xs text-slate-400 dark:text-slate-500">{footerDate ?? 'Latest evaluation snapshot'}</span>
        <Link
          to="/app/supervisor/feedback/new"
          state={{ preselectInternId: row.internId }}
          className="text-center font-medium text-slate-700 hover:text-[#1a56db] dark:text-slate-300 dark:hover:text-blue-400 sm:text-right"
        >
          Send feedback
        </Link>
      </footer>
    </article>
  );
}
