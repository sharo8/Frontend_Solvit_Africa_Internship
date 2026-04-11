import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { supervisorScopeApi, type SupervisorInternCard } from '../../api/endpoints';

export default function MyInterns() {
  const [interns, setInterns] = useState<SupervisorInternCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supervisorScopeApi
      .interns()
      .then((r) => setInterns(r.data || []))
      .catch(() => setInterns([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1a1a2e] via-[#1f2a44] to-[#1a56db] p-6 text-white shadow-sm">
        <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Supervision</p>
        <h1 className="mt-2 text-3xl font-bold">My interns</h1>
        <p className="mt-1 max-w-2xl text-sm text-blue-100">
          Interns linked to your account. Open a profile to see contact details and recent tasks.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Intern</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Institution</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Company</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Completeness</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Status</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {!loading && interns.map((p) => (
              <tr key={p.internId}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.avatarUrl ? (
                      <img src={p.avatarUrl} alt={`${p.firstName} ${p.lastName}`} className="h-9 w-9 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {p.initials}
                      </div>
                    )}
                    <p className="font-medium text-slate-800">{p.firstName} {p.lastName}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">{p.institution || '—'}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{p.companyName || '—'}</td>
                <td className="px-4 py-3">
                  <div className="w-36">
                    <div className="h-2 rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-[#1a56db]" style={{ width: `${Math.max(0, Math.min(100, p.profileCompletenessPercent ?? 0))}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{p.profileCompletenessPercent ?? 0}%</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                    {p.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/app/supervisor/intern/${p.internId}`}
                    className="text-sm font-medium text-[#1a56db] hover:underline"
                  >
                    View profile
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && (
          <div className="space-y-3 p-4">
            <div className="h-12 animate-pulse rounded bg-slate-100" />
            <div className="h-12 animate-pulse rounded bg-slate-100" />
            <div className="h-12 animate-pulse rounded bg-slate-100" />
          </div>
        )}
        {!loading && interns.length === 0 && (
          <div className="py-10 text-center text-slate-500">
            <Users className="mx-auto mb-3 h-6 w-6 text-slate-400" />
            <p className="font-medium text-slate-700">No interns assigned to your supervision yet.</p>
            <p className="text-sm text-slate-500">Once an admin links interns to you, they will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
