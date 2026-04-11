import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Settings,
  Brain,
  Shield,
  Megaphone,
  FileBarChart,
  Users,
  Sparkles,
  Save,
  Info,
  Palette,
  BarChart3,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const STORAGE_KEY = 'solvit_admin_ui_settings';

type AdminUiSettings = {
  showDashboardTips: boolean;
  preferredExportFormat: 'PDF' | 'CSV' | 'XLSX';
  aiInsightsEmailDigest: boolean;
};

const defaultSettings: AdminUiSettings = {
  showDashboardTips: true,
  preferredExportFormat: 'PDF',
  aiInsightsEmailDigest: false,
};

function loadSettings(): AdminUiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultSettings };
    const parsed = JSON.parse(raw) as Partial<AdminUiSettings>;
    return { ...defaultSettings, ...parsed };
  } catch {
    return { ...defaultSettings };
  }
}

export default function SystemSettingsPage() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<AdminUiSettings>(loadSettings);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setPrefs(loadSettings());
  }, []);

  const update = useCallback((patch: Partial<AdminUiSettings>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    setDirty(true);
  }, []);

  const save = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      setDirty(false);
      toast.success('Preferences saved on this browser.');
    } catch {
      toast.error('Could not save preferences.');
    }
  }, [prefs]);

  return (
    <div className="space-y-8 pb-10" style={{ animation: 'fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both' }}>
      <header
        className="relative overflow-hidden rounded-2xl p-8 text-white"
        style={{ background: '#1a1a2e' }}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <Settings className="h-7 w-7 text-sky-300" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Administration</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">System settings</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Configure workspace preferences for this browser, review how AI scoring works, and open core administration tools. Server-side
                policy changes are managed separately by your engineering team.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={!dirty}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[#1a56db] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-black/20 transition hover:bg-[#1a56db]/90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-4 w-4" />
            Save preferences
          </button>
        </div>
      </header>

      <div className="admin-stagger grid gap-6 lg:grid-cols-2">
        <section className="admin-hover-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
            <Palette className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Workspace preferences</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Stored locally in this browser only — not synced to the server.
          </p>
          <ul className="mt-5 space-y-4">
            <li className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">Dashboard tips</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Show contextual hints on the admin dashboard (local only).</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showDashboardTips}
                onClick={() => update({ showDashboardTips: !prefs.showDashboardTips })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${prefs.showDashboardTips ? 'bg-[#1a56db]' : 'bg-slate-300 dark:bg-slate-600'}`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${prefs.showDashboardTips ? 'left-5' : 'left-0.5'}`}
                />
              </button>
            </li>
            <li className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-100">Preferred export format</label>
              <p className="text-xs text-slate-500 dark:text-slate-400">Used as a reminder when you open reports (default choice).</p>
              <select
                value={prefs.preferredExportFormat}
                onChange={(e) => update({ preferredExportFormat: e.target.value as AdminUiSettings['preferredExportFormat'] })}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              >
                <option value="PDF">PDF</option>
                <option value="CSV">CSV</option>
                <option value="XLSX">Excel (XLSX)</option>
              </select>
            </li>
            <li className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">AI digest reminder</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Opt in to highlight AI insights in your workflow (local flag).</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.aiInsightsEmailDigest}
                onClick={() => update({ aiInsightsEmailDigest: !prefs.aiInsightsEmailDigest })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${prefs.aiInsightsEmailDigest ? 'bg-[#1a56db]' : 'bg-slate-300 dark:bg-slate-600'}`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${prefs.aiInsightsEmailDigest ? 'left-5' : 'left-0.5'}`}
                />
              </button>
            </li>
          </ul>
        </section>

        <section className="admin-hover-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
            <Brain className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">AI performance model</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Objective composite score uses fixed weights on the server. Cohort benchmarks and early warnings are computed from attendance,
            tasks, learning paths, evaluations, and engagement signals.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Attendance', pct: '30%', color: 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200' },
              { label: 'Tasks', pct: '30%', color: 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' },
              { label: 'Skills', pct: '25%', color: 'bg-violet-100 text-violet-900 dark:bg-violet-950/40 dark:text-violet-200' },
              { label: 'Engagement', pct: '15%', color: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' },
            ].map((w) => (
              <div key={w.label} className={`rounded-xl px-3 py-3 text-center text-xs font-semibold ${w.color}`}>
                <div className="text-lg font-bold tabular-nums">{w.pct}</div>
                <div className="mt-1 opacity-90">{w.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/app/ai-insights"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1a56db] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a56db]/90"
            >
              <Sparkles className="h-4 w-4" />
              Open AI insights
            </Link>
            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 dark:border-slate-600 dark:text-slate-400">
              <Info className="h-3.5 w-3.5" />
              Recompute scores from the AI insights page (admin).
            </span>
          </div>
        </section>
      </div>

      <section className="admin-hover-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
          <Shield className="h-5 w-5 text-[var(--accent)]" />
          <h2 className="text-lg font-semibold">Administration shortcuts</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Jump to frequently used areas of the system.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { to: '/app/users', label: 'Users', desc: 'Accounts and roles', icon: Users },
            { to: '/app/announcements', label: 'Announcements', desc: 'Broadcast messages', icon: Megaphone },
            { to: '/app/audit', label: 'Audit log', desc: 'Security & activity', icon: Shield },
            { to: '/app/reports', label: 'Reports', desc: 'Exports and analytics', icon: FileBarChart },
            { to: '/app/analytics', label: 'Unified analytics', desc: 'Program KPIs', icon: BarChart3 },
            { to: '/app/profile', label: 'My profile', desc: 'Your account', icon: UserCircle },
          ].map(({ to, label, desc, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="admin-hover-card flex gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition dark:border-slate-700 dark:bg-slate-800/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1a56db] shadow-sm dark:bg-slate-900">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold text-slate-800 dark:text-slate-100">{label}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="admin-hover-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Session</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Signed in as <strong className="text-slate-700 dark:text-slate-200">{user?.firstName} {user?.lastName}</strong> ({user?.email}) — role{' '}
          <strong className="text-slate-700 dark:text-slate-200">{user?.role}</strong>.
        </p>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Password and MFA changes are handled from your profile and authentication flows.
        </p>
      </section>

      <footer className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
        SOLVIT Africa Management System · Frontend v1.0.0 · Settings UI preferences are stored under <code className="rounded bg-slate-200 px-1 dark:bg-slate-800">{STORAGE_KEY}</code>
      </footer>
    </div>
  );
}
