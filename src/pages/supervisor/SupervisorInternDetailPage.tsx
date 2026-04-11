import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Building2, GraduationCap, ListTodo } from 'lucide-react';
import toast from 'react-hot-toast';
import { supervisorScopeApi, tasksApi, type SupervisorInternCard } from '../../api/endpoints';
import type { Task } from '../../types';

export default function SupervisorInternDetailPage() {
  const { internId } = useParams<{ internId: string }>();
  const navigate = useNavigate();
  const id = internId ? Number(internId) : NaN;
  const [intern, setIntern] = useState<SupervisorInternCard | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!Number.isFinite(id)) {
      toast.error('Invalid intern');
      navigate('/app/my-interns');
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const ir = await supervisorScopeApi.internById(id);
        if (cancelled) return;
        setIntern(ir.data);
        try {
          const tr = await tasksApi.list({ assignedTo: id, page: 0, size: 15 });
          if (!cancelled) setTasks(tr.data.content ?? []);
        } catch {
          if (!cancelled) setTasks([]);
        }
      } catch {
        if (!cancelled) {
          toast.error('Could not load intern profile');
          navigate('/app/my-interns');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  if (loading || !intern) {
    return (
      <div className="space-y-4 p-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  const apiBase = import.meta.env.VITE_API_URL || '';
  const avatarSrc =
    intern.avatarUrl && (intern.avatarUrl.startsWith('http') ? intern.avatarUrl : `${apiBase}${intern.avatarUrl}`);

  return (
    <div className="mx-auto max-w-3xl space-y-6" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <Link to="/app/my-interns" className="text-sm text-[#1a56db] hover:underline">
          My interns
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-[#1a1a2e] via-[#1f2a44] to-[#1a56db] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start gap-4">
          {avatarSrc ? (
            <img src={avatarSrc} alt="" className="h-20 w-20 rounded-full border-2 border-white/30 object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-2xl font-bold">
              {intern.initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wider text-blue-100">Intern</p>
            <h1 className="mt-1 text-2xl font-bold">
              {intern.firstName} {intern.lastName}
            </h1>
            <div className="mt-3 flex flex-wrap gap-3 text-sm text-blue-100">
              {intern.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-4 w-4 shrink-0" />
                  {intern.email}
                </span>
              )}
              {intern.universityId && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-4 w-4 shrink-0" />
                  {intern.universityId}
                </span>
              )}
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              intern.active ? 'bg-emerald-500/30 text-emerald-100' : 'bg-slate-500/40 text-slate-200'
            }`}
          >
            {intern.active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Institution</p>
          <p className="mt-1 flex items-center gap-2 text-slate-800">
            <Building2 className="h-4 w-4 text-slate-400" />
            {intern.institution || '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Company / placement</p>
          <p className="mt-1 text-slate-800">{intern.companyName || '—'}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Profile completeness</p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#1a56db] transition-all"
            style={{ width: `${Math.min(100, Math.max(0, intern.profileCompletenessPercent ?? 0))}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-slate-600">{intern.profileCompletenessPercent ?? 0}%</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <ListTodo className="h-5 w-5 text-[#1a56db]" />
            Recent tasks
          </h2>
          <Link to="/app/tasks" className="text-sm font-medium text-[#1a56db] hover:underline">
            Open task board
          </Link>
        </div>
        {tasks.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">No tasks yet for this intern.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {tasks.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="font-medium text-slate-800">{t.title}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
