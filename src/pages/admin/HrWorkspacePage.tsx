import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Users, Briefcase, User, Calendar, ListTodo, HeartHandshake, Sparkles, LayoutDashboard } from 'lucide-react';
import HrWorkspaceAddon from '../../components/hr/HrWorkspaceAddon';
import UsersPage from './UsersPage';

const hrLinks = [
  {
    to: '/app/users',
    title: 'Users',
    desc: 'Directory is read-only for HR: view names, roles, and status only.',
    icon: Users,
  },
  {
    to: '/app/interns',
    title: 'Interns',
    desc: 'Add interns, edit their details, set internship dates, assign supervisors.',
    icon: Briefcase,
  },
  {
    to: '/app/supervisors',
    title: 'Supervisors',
    desc: 'View supervisors and assign interns. You cannot add, edit, or remove supervisor accounts.',
    icon: User,
  },
  {
    to: '/app/leave-requests',
    title: 'Leave requests',
    desc: 'Review and process leave with your workflow.',
    icon: Calendar,
  },
  {
    to: '/app/tasks',
    title: 'Tasks (read-only)',
    desc: 'Monitor workload. Creating or validating tasks stays with supervisors and admins.',
    icon: ListTodo,
  },
  {
    to: '/app/hrameleiore',
    title: 'HR toolkit',
    desc: 'Checklists, permission summary, and shortcuts.',
    icon: Sparkles,
  },
];

const adminLinks = [
  {
    to: '/app/users',
    title: 'Users',
    desc: 'Full account lifecycle: create, edit, reset passwords, activate or deactivate.',
    icon: Users,
  },
  {
    to: '/app/interns',
    title: 'Interns',
    desc: 'Profiles, placements, contract dates, and assignments.',
    icon: Briefcase,
  },
  {
    to: '/app/supervisors',
    title: 'Supervisors',
    desc: 'Manage supervisor accounts and intern load.',
    icon: User,
  },
  {
    to: '/app/leave-requests',
    title: 'Leave requests',
    desc: 'Org-wide leave processing.',
    icon: Calendar,
  },
  {
    to: '/app/tasks',
    title: 'Tasks',
    desc: 'Projects and validation (admin-level access).',
    icon: ListTodo,
  },
  {
    to: '/app/dashboard',
    title: 'Admin dashboard',
    desc: 'KPIs, charts, and system overview.',
    icon: LayoutDashboard,
  },
];

export default function HrWorkspacePage() {
  const { user } = useAuth();
  const isHr = user?.role === 'HR';
  const links = isHr ? hrLinks : adminLinks;

  if (user?.role === 'ADMIN') {
    return <UsersPage lockedRole="HR" />;
  }

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div
        className="overflow-hidden rounded-2xl border p-8 text-white shadow-xl"
        style={{
          borderColor: 'rgba(59, 130, 246, 0.35)',
          background: isHr
            ? 'linear-gradient(125deg, #0f172a 0%, #1e3a8a 48%, #1d4ed8 100%)'
            : 'linear-gradient(125deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        }}
      >
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 shadow-inner">
            <HeartHandshake className="h-8 w-8 text-blue-100" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200/90">
              {isHr ? 'HR workspace' : 'Staff hub (admin)'}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              {isHr ? 'People & internship operations' : 'People & operations overview'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-50/95">
              {isHr ? (
                <>
                  Your role focuses on interns, assignments, leave, and read-only visibility on users and tasks.{' '}
                  <strong className="text-white">Deleting accounts</strong> and full user administration are reserved for{' '}
                  <strong className="text-white">Administrators</strong>. Use the HR toolkit for daily checklists.
                </>
              ) : (
                <>
                  As an administrator you have full access to user lifecycle, supervisors, analytics, and settings. This hub mirrors
                  HR shortcuts; open the <strong className="text-white">dashboard</strong> for deep metrics.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(({ to, title, desc, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition hover:border-blue-300 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:hover:border-blue-600"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-200">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900 group-hover:text-blue-800 dark:text-white dark:group-hover:text-blue-300">
                  {title}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {isHr && <HrWorkspaceAddon />}
    </div>
  );
}
