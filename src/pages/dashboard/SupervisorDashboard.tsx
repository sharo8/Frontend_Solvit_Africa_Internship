import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useViewMode } from '../../context/ViewModeContext';
import { dashboardApi, performanceApi } from '../../api/endpoints';
import { Users, ClipboardCheck, AlertTriangle, BarChart3, ListTodo, MessageSquareText, CheckCircle2, QrCode, ChevronRight } from 'lucide-react';
import { tasksApi, feedbackApi } from '../../api/endpoints';

function getTimeBasedGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Good night';
}

export default function SupervisorDashboard() {
  const { user } = useAuth();
  const { viewMode } = useViewMode();
  const [kpis, setKpis] = useState<Record<string, unknown>>({});
  const [atRisk, setAtRisk] = useState<{ id: number; overallScore?: number; intern?: { firstName: string; lastName: string } }[]>([]);
  const [taskStats, setTaskStats] = useState<{ total: number; inProgress: number; overdue: number; completed: number } | null>(null);
  const [feedbackStats, setFeedbackStats] = useState<{ total: number; acknowledged: number } | null>(null);

  useEffect(() => {
    dashboardApi.kpis().then((r) => setKpis(r.data)).catch(() => {});
    performanceApi.atRisk().then((r) => setAtRisk(Array.isArray(r.data) ? r.data : [])).catch(() => []);
    tasksApi.stats().then((r) => setTaskStats({
      total: r.data.total ?? 0,
      inProgress: r.data.inProgress ?? 0,
      overdue: r.data.overdue ?? 0,
      completed: (r.data.validated ?? 0) + (r.data.completed ?? 0),
    })).catch(() => setTaskStats(null));
    feedbackApi.listSent(0).then((r) => {
      const content = r.data.content ?? [];
      setFeedbackStats({
        total: content.length,
        acknowledged: content.filter((f) => f.acknowledged).length,
      });
    }).catch(() => setFeedbackStats(null));
  }, []);

  const totalInterns = Number(kpis.totalInterns ?? 0);
  const pendingLeave = Number(kpis.pendingLeaveRequests ?? 0);
  const atRiskCount = Number(kpis.atRiskInterns ?? 0);

  const formatDate = useCallback(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, []);

  return (
    <div style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div className="ph">
        <div>
          <p className="ph-greeting" style={{ marginBottom: 4, fontSize: 14, fontWeight: 500, color: 'var(--text-m)' }}>
            {getTimeBasedGreeting()}, {user?.firstName || 'User'}!
          </p>
          <h1 className="ph-title">Dashboard Overview</h1>
          <p className="ph-sub">Real-time overview of internship programs and interns.</p>
        </div>
        <div className="ph-date">
          <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="13" height="13">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          {formatDate()}
        </div>
      </div>

      <div
        className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        style={{ animation: 'fadeUp 0.35s ease both' }}
      >
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-emerald-500/12 p-2.5 text-emerald-600">
            <QrCode size={22} strokeWidth={2} />
          </div>
          <div>
            <div className="font-semibold text-[var(--text-primary)]">Scan intern attendance QR</div>
            <p className="mt-0.5 max-w-xl text-sm text-[var(--text-muted)]">
              Open the scanner on <strong>this device</strong> (laptop webcam or phone camera). The intern shows their rotating QR on another screen — you scan it to record check-in or check-out.
            </p>
          </div>
        </div>
        <Link
          to="/app/attendance/scan-qr"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Open scanner
          <ChevronRight size={18} />
        </Link>
      </div>

      <div
        className="stats-row"
        style={{
          gridTemplateColumns:
            viewMode === 'list' ? '1fr' : viewMode === 'cols' ? 'repeat(2, 1fr)' : undefined,
        }}
      >
        <div className="stat c-blue">
          <div className="stat-top">
            <span className="stat-lbl">Total Interns</span>
            <div className="si blue">
              <Users size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{totalInterns}</div>
          <div className="stat-foot up">Active interns</div>
        </div>
        <div className="stat c-orange">
          <div className="stat-top">
            <span className="stat-lbl">Leave requests</span>
            <div className="si orange">
              <ClipboardCheck size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{pendingLeave}</div>
          <div className={`stat-foot ${pendingLeave > 0 ? 'up' : 'none'}`}>
            {pendingLeave > 0 ? 'Pending validation' : 'None pending'}
          </div>
        </div>
        <div className="stat c-orange">
          <div className="stat-top">
            <span className="stat-lbl">At-risk interns</span>
            <div className="si orange">
              <AlertTriangle size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{atRiskCount}</div>
          <div className={`stat-foot ${atRiskCount > 0 ? 'up' : 'none'}`}>
            {atRiskCount > 0 ? 'Need attention' : 'No attention needed'}
          </div>
        </div>
        <div className="stat c-purple">
          <div className="stat-top">
            <span className="stat-lbl">Reports</span>
            <div className="si purple">
              <BarChart3 size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">—</div>
          <Link to="/app/reports" className="stat-foot" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
            View reports →
          </Link>
        </div>
      </div>

      <div className="card" style={{ animationDelay: '0.25s' }}>
        <div className="card-h">
          <div>
            <div className="card-ht">At-risk interns detected</div>
            <div className="card-hs">Review and take action where needed</div>
          </div>
          <span className={`card-tag ${atRiskCount > 0 ? 'orange' : 'green'}`} style={{ background: atRiskCount > 0 ? 'var(--orange-bg)' : 'var(--green-bg)', color: atRiskCount > 0 ? 'var(--orange)' : 'var(--green)' }}>
            {atRiskCount} actif{atRiskCount !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="card-b">
          {atRisk.length ? (
            <ul className="act-item" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {atRisk.slice(0, 5).map((p) => (
                <li
                  key={p.id}
                  className="act-item"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <span className="act-txt" style={{ fontWeight: 600 }}>
                      {p.intern ? `${p.intern.firstName} ${p.intern.lastName}` : 'Intern'}
                    </span>
                    {p.overallScore != null && (
                      <span style={{ fontSize: '11.5px', color: 'var(--text-s)', marginLeft: 8 }}>Score: {p.overallScore}</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 20,
                        background: 'var(--orange-bg)',
                        color: 'var(--orange)',
                      }}
                    >
                      High risk
                    </span>
                    <Link
                      to="/app/my-interns"
                      className="qa-btn"
                      style={{
                        padding: '4px 12px',
                        fontSize: 12,
                        background: 'var(--accent)',
                        color: '#fff',
                        border: 'none',
                        textDecoration: 'none',
                      }}
                    >
                      Review
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="risk-empty">
              <div className="risk-ico">
                <svg fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" width={26} height={26} style={{ color: 'var(--green)' }}>
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="risk-ok">All good!</div>
              <div className="risk-desc">No at-risk interns at the moment.</div>
            </div>
          )}
          <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
            <Link to="/app/my-interns" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>My interns</Link>
            <Link to="/app/attendance/scan-qr" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>Scan intern QR</Link>
            <Link to="/app/validate-attendance" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>Validate attendance</Link>
            <Link to="/app/leave-approvals" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>Leave approvals</Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-slate-500">Task monitoring</p>
            <ListTodo className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {taskStats
              ? `${taskStats.inProgress} in progress • ${taskStats.overdue} overdue • ${taskStats.completed} completed`
              : 'No task metrics yet'}
          </p>
          <Link to="/app/tasks" className="mt-2 inline-block text-sm font-semibold text-[#1a56db]">
            Open task board →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-slate-500">Structured feedback</p>
            <MessageSquareText className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {feedbackStats
              ? `${feedbackStats.total} sent • ${feedbackStats.acknowledged} acknowledged by interns`
              : 'Start sending feedback to interns'}
          </p>
          <Link to="/app/feedback-center" className="mt-2 inline-block text-sm font-semibold text-[#1a56db]">
            Feedback center →
          </Link>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-slate-500">Performance reports</p>
            <CheckCircle2 className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Use evaluation forms and reports to track intern growth over time.
          </p>
          <Link to="/app/evaluations" className="mt-2 inline-block text-sm font-semibold text-[#1a56db]">
            Open evaluations →
          </Link>
        </div>
      </div>
    </div>
  );
}
