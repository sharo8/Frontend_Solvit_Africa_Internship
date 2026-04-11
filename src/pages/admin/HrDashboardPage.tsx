import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Briefcase,
  User,
  Calendar,
  ListTodo,
  Sparkles,
  QrCode,
  LogIn,
  ArrowRight,
} from 'lucide-react';
import * as usersApi from '../../api/usersApi';
import type { UserStatsDTO } from '../../types/users';
import HrDashboardAddon from '../../components/hr/HrDashboardAddon';

function getTimeBasedGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Good night';
}

const quickLinks = [
  { to: '/app/users', title: 'User directory', desc: 'View all accounts (read-only).', icon: Users },
  { to: '/app/interns', title: 'Interns', desc: 'Add interns, edit profiles, assign supervisors.', icon: Briefcase },
  { to: '/app/supervisors', title: 'Supervisors', desc: 'View team leads and assign interns.', icon: User },
  { to: '/app/leave-requests', title: 'Leave', desc: 'Review and process requests.', icon: Calendar },
  { to: '/app/hrameleiore', title: 'HR toolkit', desc: 'Checklists and shortcuts.', icon: Sparkles },
  { to: '/app/attendance/scan-qr', title: 'Scan QR', desc: 'Validate intern attendance on site.', icon: QrCode },
  { to: '/app/attendance', title: 'Attendance', desc: 'Review records and exceptions.', icon: LogIn },
  { to: '/app/tasks', title: 'Tasks', desc: 'Read-only workload overview.', icon: ListTodo },
];

export default function HrDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<UserStatsDTO | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadStats = useCallback(() => {
    setStatsLoading(true);
    usersApi
      .getUserStats()
      .then((r) => setStats(r.data))
      .catch(() => setStats(null))
      .finally(() => setStatsLoading(false));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (authLoading) {
    return <div className="py-16 text-center text-slate-500">Loading…</div>;
  }

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div
        className="overflow-hidden rounded-2xl border p-8 text-white shadow-xl"
        style={{
          borderColor: 'rgba(37, 99, 235, 0.35)',
          background: 'linear-gradient(125deg, #0f172a 0%, #1e3a8a 45%, #1d4ed8 100%)',
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200/90">HR home</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {getTimeBasedGreeting()}, {user?.firstName || 'colleague'}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100/95">
          This dashboard is built for HR: people onboarding, intern–supervisor matching, leave, and attendance. Administration,
          audit logs, and full analytics stay on the administrator dashboard.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total users', value: stats?.total ?? '—', loading: statsLoading },
          { label: 'Interns', value: stats?.byRole?.INTERN ?? '—', loading: statsLoading },
          { label: 'Supervisors', value: stats?.byRole?.SUPERVISOR ?? '—', loading: statsLoading },
          { label: 'Active accounts', value: stats?.active ?? '—', loading: statsLoading },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {k.loading ? <span className="text-slate-400">…</span> : k.value}
            </p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Quick access</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Shortcuts to the tools you use most as HR.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map(({ to, title, desc, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-600"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-200">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                  {title}
                  <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <HrDashboardAddon />
    </div>
  );
}
