import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle2,
  Users,
  Briefcase,
  UserPlus,
  ShieldAlert,
  ClipboardList,
  Ban,
} from 'lucide-react';
import HrToolkitAddon from '../../components/hr/HrToolkitAddon';

const checklist = [
  { done: 'Onboard new interns with email and university ID', href: '/app/interns' },
  { done: 'Match each intern to a supervisor', href: '/app/interns' },
  { done: 'Reassign from Supervisors view when teams shift', href: '/app/supervisors' },
  { done: 'Process leave requests on time', href: '/app/leave-requests' },
  { done: 'Spot-check attendance and QR scans', href: '/app/attendance' },
];

export default function HrToolkitPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div
        className="rounded-2xl border p-8 text-white shadow-xl"
        style={{
          borderColor: 'rgba(59, 130, 246, 0.4)',
          background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 50%, #0ea5e9 100%)',
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100/90">HR toolkit</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Operational workspace</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-50/95">
          Hello {user?.firstName || 'HR'} — this page is only for the HR role: daily checklists, boundaries (no user administration
          beyond interns), and fast links. Administrators use separate tools for system-wide control.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <ClipboardList className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold">Weekly checklist</h2>
          </div>
          <ul className="mt-4 space-y-3">
            {checklist.map((item) => (
              <li key={item.done}>
                <Link
                  to={item.href}
                  className="flex items-start gap-3 rounded-xl border border-transparent px-2 py-2 transition hover:border-blue-200 hover:bg-blue-50/80 dark:hover:border-blue-900 dark:hover:bg-blue-950/30"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{item.done}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-semibold">Your permissions</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex gap-2">
                <Users className="h-4 w-4 shrink-0 text-blue-600" />
                Users: view only — no edit, reset password, deactivate, or delete.
              </li>
              <li className="flex gap-2">
                <Briefcase className="h-4 w-4 shrink-0 text-blue-600" />
                Interns: add, edit profile, assign supervisor, manage internship dates.
              </li>
              <li className="flex gap-2">
                <UserPlus className="h-4 w-4 shrink-0 text-blue-600" />
                Supervisors: view and assign interns only — no create, edit, or delete.
              </li>
              <li className="flex gap-2">
                <Ban className="h-4 w-4 shrink-0 text-red-500" />
                Deleting records is reserved for administrators.
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/app/hr"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-700"
            >
              HR workspace hub
            </Link>
            <Link
              to="/app/interns"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
            >
              Open interns
            </Link>
          </div>
        </div>
      </div>

      <HrToolkitAddon />
    </div>
  );
}
