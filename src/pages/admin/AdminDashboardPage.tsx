import { useAuth } from '../../context/AuthContext';
import { useViewMode } from '../../context/ViewModeContext';
import { useNavigate, Link } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  UserCheck,
  Shield,
  AlertTriangle,
  FileDown,
  ShieldCheck,
  Bell,
  ChevronRight,
  QrCode,
} from 'lucide-react';
import { useDashboardData } from '../../hooks/useDashboardData';
import AttendanceTrendChart from '../../components/admin/dashboard/AttendanceTrendChart';
import PerformanceByCohortChart from '../../components/admin/dashboard/PerformanceByCohortChart';
import TaskCompletionChart from '../../components/admin/dashboard/TaskCompletionChart';
import AttendanceHistogram from '../../components/admin/dashboard/AttendanceHistogram';
import SkillDistributionChart from '../../components/admin/dashboard/SkillDistributionChart';
import FeedbackTrendChart from '../../components/admin/dashboard/FeedbackTrendChart';
import MonthlyRegistrationsChart from '../../components/admin/dashboard/MonthlyRegistrationsChart';
import InternStatusChart from '../../components/admin/dashboard/InternStatusChart';
import TopPerformersTable from '../../components/admin/dashboard/TopPerformersTable';

const activityItems = [
  { dot: 'blue', text: 'Admin added a new intern to the system', time: 'Today, 14:32', meta: '14:32' },
  { dot: 'g', text: 'Supervisor validated 1 internship report', time: 'Today, 11:15', meta: '11:15' },
  { dot: 'o', text: 'Security audit scheduled for tomorrow morning', time: 'Yesterday, 17:00', meta: 'Yesterday' },
  { dot: 'p', text: 'Admin published a new announcement', time: 'Yesterday, 09:45', meta: 'Yesterday' },
];

function ripple(e: React.MouseEvent<HTMLButtonElement>) {
  const b = e.currentTarget;
  const rc = b.getBoundingClientRect();
  const s = Math.max(rc.width, rc.height) * 2;
  const r = document.createElement('span');
  r.style.cssText = `position:absolute;border-radius:50%;pointer-events:none;width:${s}px;height:${s}px;left:${e.clientX - rc.left - s / 2}px;top:${e.clientY - rc.top - s / 2}px;background:rgba(255,255,255,.18);animation:rpl .55s ease-out`;
  b.appendChild(r);
  r.addEventListener('animationend', () => r.remove());
}

function getTimeBasedGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Good night';
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { viewMode } = useViewMode();
  const navigate = useNavigate();
  const { data, loading, error, filters, updateFilters, refetch } = useDashboardData();
  const [searchInput, setSearchInput] = useState(filters.topPerformersSearch);

  useEffect(() => {
    const t = setTimeout(() => updateFilters({ topPerformersSearch: searchInput }), 400);
    return () => clearTimeout(t);
  }, [searchInput, updateFilters]);

  useEffect(() => {
    setSearchInput(filters.topPerformersSearch);
  }, [filters.topPerformersSearch]);

  useEffect(() => {
    if (!authLoading && user?.role !== 'ADMIN' && user?.role !== 'HR') {
      navigate('/login', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const kpis = data.kpis;
  const totalUsers = kpis?.totalUsers ?? 0;
  const totalInterns = kpis?.totalInterns ?? 0;
  const atRisk = kpis?.atRiskInterns ?? 0;
  const totalSupervisors = kpis?.totalSupervisors ?? 0;
  const occupation = totalUsers > 0 ? Math.round((totalInterns / totalUsers) * 100) : 0;
  const reportsPct = 75; // sample
  const coveragePct = totalSupervisors > 0 ? 100 : 0;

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
      {/* Page Header */}
      <div className="ph">
        <div>
          <p className="ph-greeting" style={{ marginBottom: 4, fontSize: 14, fontWeight: 500, color: 'var(--text-m)' }}>
            {getTimeBasedGreeting()}, {user?.firstName || 'User'}!
          </p>
          <h1 className="ph-title">{user?.role === 'HR' ? 'HR overview' : 'Dashboard Overview'}</h1>
          <p className="ph-sub">
            {user?.role === 'HR'
              ? 'Workforce and program metrics for your HR responsibilities.'
              : 'Real-time overview of internship programs and system usage.'}
          </p>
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

      {/* Global error */}
      {error && (
        <div
          className="mb-4 rounded-xl border p-3 text-sm"
          style={{ borderColor: 'var(--orange)', background: 'var(--orange-bg)', color: 'var(--orange)' }}
        >
          {error}
        </div>
      )}

      <div className="admin-hover-card mb-4 flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-emerald-500/12 p-2.5 text-emerald-600">
            <QrCode size={22} strokeWidth={2} />
          </div>
          <div>
            <div className="font-semibold text-[var(--text-primary)]">Scan intern attendance QR</div>
            <p className="mt-0.5 max-w-2xl text-sm text-[var(--text-muted)]">
              Use this machine&apos;s camera to scan an intern&apos;s rotating QR (check-in / check-out). Works for admins and HR.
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

      {/* Stats row - 4 cards */}
      <div
        className="stats-row"
        style={{
          gridTemplateColumns:
            viewMode === 'list'
              ? '1fr'
              : viewMode === 'cols'
                ? 'repeat(2, 1fr)'
                : undefined,
        }}
      >
        <div className="stat admin-hover-card c-blue" style={{ animationDelay: '0.05s' }}>
          <div className="stat-top">
            <span className="stat-lbl">Total Users</span>
            <div className="si blue">
              <Users size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{loading ? '—' : totalUsers}</div>
          <div className="stat-foot up">Active in the system</div>
        </div>
        <div className="stat admin-hover-card c-green" style={{ animationDelay: '0.1s' }}>
          <div className="stat-top">
            <span className="stat-lbl">Total Interns</span>
            <div className="si green">
              <UserCheck size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{loading ? '—' : totalInterns}</div>
          <div className="stat-foot up">On internship</div>
        </div>
        <div className="stat admin-hover-card c-orange" style={{ animationDelay: '0.15s' }}>
          <div className="stat-top">
            <span className="stat-lbl">At-Risk Interns</span>
            <div className="si orange">
              <AlertTriangle size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{loading ? '—' : atRisk}</div>
          <div className={`stat-foot ${atRisk > 0 ? 'up' : 'none'}`}>
            {atRisk > 0 ? 'Need attention' : 'No attention needed'}
          </div>
        </div>
        <div className="stat admin-hover-card c-purple" style={{ animationDelay: '0.2s' }}>
          <div className="stat-top">
            <span className="stat-lbl">Supervisors</span>
            <div className="si purple">
              <Shield size={16} strokeWidth={2} />
            </div>
          </div>
          <div className="stat-num">{loading ? '—' : totalSupervisors}</div>
          <div className="stat-foot up">{totalSupervisors} active supervisor{totalSupervisors !== 1 ? 's' : ''}</div>
        </div>
      </div>

      {/* Quick actions + At-risk */}
      <div className="row2">
        <div className="card" style={{ animationDelay: '0.25s' }}>
          <div className="card-h">
            <div>
              <div className="card-ht">Quick actions</div>
              <div className="card-hs">Direct access to main features</div>
            </div>
          </div>
          <div className="card-b">
            <div className="qa-grid">
              <button
                type="button"
                className="qa-btn primary"
                onClick={(e) => {
                  ripple(e);
                  navigate('/app/users');
                }}
              >
                <Users size={15} />
                Manage users
              </button>
              <button
                type="button"
                className="qa-btn"
                onClick={(e) => {
                  ripple(e);
                  navigate('/app/reports');
                }}
              >
                <FileDown size={15} />
                Reports PDF/Excel
              </button>
              <button
                type="button"
                className="qa-btn"
                onClick={(e) => {
                  ripple(e);
                  navigate('/app/audit');
                }}
              >
                <ShieldCheck size={15} />
                Audit log
              </button>
              <button
                type="button"
                className="qa-btn"
                onClick={(e) => {
                  ripple(e);
                  navigate('/app/announcements');
                }}
              >
                <Bell size={15} />
                Announcements
              </button>
            </div>
          </div>
        </div>

        <div className="card" style={{ animationDelay: '0.3s' }}>
          <div className="card-h">
            <div>
              <div className="card-ht">At-risk interns</div>
              <div className="card-hs">Require special attention</div>
            </div>
            <span className={`card-tag ${atRisk === 0 ? 'green' : 'accent'}`}>{atRisk} active</span>
          </div>
          <div className="card-b">
            {atRisk === 0 ? (
              <div className="risk-empty">
                <div className="risk-ico">
                  <svg fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" width="26" height="26">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="risk-ok">All good!</div>
                <div className="risk-desc">No intern requires attention at the moment.</div>
                <Link to="/app/reports" className="risk-lnk">
                  See in reports <ChevronRight size={12} />
                </Link>
              </div>
            ) : (
              <div className="risk-empty">
                <Link to="/app/interns" className="risk-lnk">View at-risk interns</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Activity + mini cards */}
      <div className="row2" style={{ gridTemplateColumns: '1.35fr 1fr', alignItems: 'start' }}>
        <div className="card" style={{ animationDelay: '0.35s' }}>
          <div className="card-h">
            <div>
              <div className="card-ht">Recent activity</div>
              <div className="card-hs">Latest actions recorded in the system</div>
            </div>
            <span className="card-tag accent">{activityItems.length} actions</span>
          </div>
          <div className="card-b" style={{ paddingBottom: 12 }}>
            {activityItems.map((a, i) => (
              <div key={i} className="act-item">
                <div className={`act-dot ${a.dot === 'blue' ? '' : a.dot}`} />
                <div style={{ flex: 1 }}>
                  <div className="act-txt">{a.text}</div>
                  <div className="act-time">{a.time}</div>
                </div>
                <div className="act-meta">{a.meta}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeUp 0.5s ease 0.45s both' }}>
          <div className="mini-card">
            <div className="mini-lbl">Internship occupancy</div>
            <div className="mini-bar-bg">
              <div
                className="mini-bar"
                style={{
                  width: `${occupation}%`,
                  background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
                }}
              />
            </div>
            <div className="mini-num">{occupation}%</div>
            <div className="mini-sub">{totalInterns} intern{totalInterns !== 1 ? 's' : ''} / {totalUsers} users</div>
          </div>
          <div className="mini-card">
            <div className="mini-lbl">Reports completed</div>
            <div className="mini-bar-bg">
              <div
                className="mini-bar"
                style={{
                  width: `${reportsPct}%`,
                  background: 'linear-gradient(90deg, var(--green), #34d399)',
                }}
              />
            </div>
            <div className="mini-num">{reportsPct}%</div>
            <div className="mini-sub">Report data</div>
          </div>
          <div className="mini-card">
            <div className="mini-lbl">Supervisor coverage</div>
            <div className="mini-bar-bg">
              <div
                className="mini-bar"
                style={{
                  width: `${coveragePct}%`,
                  background: 'linear-gradient(90deg, var(--accent), var(--accent-h))',
                }}
              />
            </div>
            <div className="mini-num">{coveragePct}%</div>
            <div className="mini-sub">{totalSupervisors} supervisor{totalSupervisors !== 1 ? 's' : ''} assigned</div>
          </div>
        </div>
      </div>

      {/* Line Chart — Attendance Trend */}
      <div className="mb-6">
        <AttendanceTrendChart
          data={data.attendanceTrend}
          loading={loading}
          onRetry={refetch}
          error={data.attendanceTrend.length === 0 && !loading ? undefined : null}
        />
      </div>

      {/* 2 Bar Charts */}
      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <PerformanceByCohortChart
          data={data.performanceByCohort}
          loading={loading}
          onRetry={refetch}
        />
        <TaskCompletionChart
          data={data.taskCompletionWeekly}
          loading={loading}
          onRetry={refetch}
        />
      </div>

      {/* Histogram */}
      <div className="mb-6">
        <AttendanceHistogram
          data={data.attendanceHistogram}
          month={filters.histogramMonth}
          year={filters.histogramYear}
          loading={loading}
          onRetry={refetch}
        />
      </div>

      {/* Skill + Feedback */}
      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <SkillDistributionChart
          data={data.skillDistribution}
          loading={loading}
          onRetry={refetch}
        />
        <FeedbackTrendChart
          data={data.feedbackScoresTrend}
          loading={loading}
          onRetry={refetch}
        />
      </div>

      {/* Monthly Registrations */}
      <div className="mb-6">
        <MonthlyRegistrationsChart
          data={data.monthlyRegistrations}
          loading={loading}
          onRetry={refetch}
        />
      </div>

      {/* Top Performers (with search/sort) + Intern Status */}
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            placeholder="Search by name..."
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-1 focus:ring-[#1a56db]"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <select
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-1 focus:ring-[#1a56db]"
            value={filters.topPerformersSortBy}
            onChange={(e) => updateFilters({ topPerformersSortBy: e.target.value })}
          >
            <option value="score">Sort by Score</option>
            <option value="attendance">Sort by Attendance</option>
            <option value="tasksCompleted">Sort by Tasks Done</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <TopPerformersTable
          data={data.topPerformers}
          loading={loading}
          onRetry={refetch}
        />
        <InternStatusChart
          data={data.internStatusDistribution}
          loading={loading}
          onRetry={refetch}
        />
      </div>
    </div>
  );
}
