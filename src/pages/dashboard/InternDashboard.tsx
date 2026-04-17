import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useViewMode } from '../../context/ViewModeContext';
import { dashboardApi, tasksApi, performanceApi } from '../../api/endpoints';
import { formatAiCompositeScore } from '../../utils/formatAiCompositeScore';
import { CheckCircle, Clock, AlertTriangle, TrendingUp, Zap, QrCode, ChevronRight } from 'lucide-react';

function getTimeBasedGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Good night';
}

export default function InternDashboard() {
  const { user } = useAuth();
  const { viewMode } = useViewMode();
  const [kpis, setKpis] = useState<Record<string, unknown>>({});
  const [tasks, setTasks] = useState<{ content: { id: number; title: string; status: string; progressPercent?: number }[] }>({ content: [] });
  const [scores, setScores] = useState<{ overallScore?: number; atRisk?: boolean }[]>([]);

  useEffect(() => {
    dashboardApi.kpis().then((r) => setKpis(r.data)).catch(() => {});
    tasksApi.listMe(0, 5).then((r) => setTasks(r.data as { content: { id: number; title: string; status: string; progressPercent?: number }[] })).catch(() => {});
    performanceApi.listMe(3).then((r) => setScores(Array.isArray(r.data) ? r.data : [])).catch(() => []);
  }, []);

  const atRisk = scores.some((s) => s.atRisk);
  const attendance7 = Number(kpis.attendanceCountLast7Days ?? 0);
  const tasksCompleted = Number(kpis.tasksCompleted ?? 0);
  const perfScore = scores[0]?.overallScore;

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
          <p className="ph-sub">Real-time overview of your internship and performance.</p>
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

      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-slate-500/10 p-2.5 text-slate-700 dark:text-slate-300">
            <QrCode size={22} strokeWidth={2} />
          </div>
          <div>
            <div className="font-semibold text-[var(--text-primary)]">Your attendance QR</div>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">
              Show your rotating QR to your supervisor for check-in or check-out. You can also download it as an image.
            </p>
          </div>
        </div>
        <Link
          to="/app/intern/my-qr"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
        >
          Open my QR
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
        <div className="stat c-green">
          <div className="stat-top">
            <span className="stat-lbl">Attendance (7 days)</span>
            <div className="si green">
              <CheckCircle size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{attendance7}</div>
          <div className="stat-foot up">Days present</div>
        </div>
        <div className="stat c-blue">
          <div className="stat-top">
            <span className="stat-lbl">Tasks completed</span>
            <div className="si blue">
              <Clock size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{tasksCompleted}</div>
          <div className="stat-foot up">Completed</div>
        </div>
        <div className="stat c-purple">
          <div className="stat-top">
            <span className="stat-lbl">Score AI</span>
            <div className="si purple">
              <TrendingUp size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{formatAiCompositeScore(perfScore)}</div>
          <div className="stat-foot none">Composite 0–100</div>
        </div>
        <div className={`stat ${atRisk ? 'c-orange' : 'c-green'}`}>
          <div className="stat-top">
            <span className="stat-lbl">Statut</span>
            <div className={`si ${atRisk ? 'orange' : 'green'}`}>
              <AlertTriangle size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num" style={{ fontSize: 20 }}>
            {atRisk ? 'Review needed' : 'On track'}
          </div>
          <div className={`stat-foot ${atRisk ? 'none' : 'up'}`} style={atRisk ? { color: 'var(--orange)' } : undefined}>
            {atRisk ? 'Review recommended' : 'On the right track'}
          </div>
        </div>
      </div>

      <div className="row2" style={{ gridTemplateColumns: '1.35fr 1fr' }}>
        <div className="card">
          <div className="card-h">
            <div>
              <div className="card-ht">Recent tasks</div>
              <div className="card-hs">Latest assigned tasks</div>
            </div>
            <Link to="/app/tasks" style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>View all</Link>
          </div>
          <div className="card-b" style={{ paddingBottom: 12 }}>
            {tasks.content?.length ? (
              tasks.content.map((t) => (
                <div key={t.id} className="act-item">
                  <div className="act-dot" style={{ background: t.status === 'VALIDATED' || t.status === 'IN_REVIEW' ? 'var(--green)' : 'var(--accent)' }} />
                  <div style={{ flex: 1 }}>
                    <div className="act-txt">{t.title}</div>
                    <div className="act-time">
                      {t.status.replace('_', ' ')} {t.progressPercent != null ? `(${t.progressPercent}%)` : ''}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="np-empty">No tasks at the moment</div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <div>
              <div className="card-ht">Quick actions</div>
              <div className="card-hs">Direct access to main functions</div>
            </div>
          </div>
          <div className="card-b">
            <div className="qa-grid">
              <Link to="/app/attendance" className="qa-btn primary">
                <Zap size={15} />
                Check in / Out
              </Link>
              <Link to="/app/tasks" className="qa-btn">
                <Clock size={15} />
                My tasks
              </Link>
              <Link to="/app/leave" className="qa-btn">
                <CheckCircle size={15} />
                Leave request
              </Link>
              <Link to="/app/profile" className="qa-btn">
                <TrendingUp size={15} />
                My profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
