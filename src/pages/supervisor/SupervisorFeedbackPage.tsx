import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { feedbackApi, internProfileApi, supervisorScopeApi } from '../../api/endpoints';
import type { User } from '../../types';
import type { Feedback } from '../../types';
import type { InternResponseDTO } from '../../types/users';
import { format } from 'date-fns';

export default function SupervisorFeedbackPage() {
  const { user } = useAuth();
  const [interns, setInterns] = useState<InternResponseDTO[]>([]);
  const [sent, setSent] = useState<Feedback[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    internId: '',
    feedbackType: 'SUPERVISOR',
    ratingScore: 7,
    comment: '',
  });

  const avgRating = useMemo(() => {
    const vals = sent.map((x) => x.ratingScore).filter((x): x is number => typeof x === 'number');
    if (!vals.length) return '—';
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  }, [sent]);

  const acknowledgedCount = useMemo(() => sent.filter((x) => x.acknowledged).length, [sent]);

  const load = () => {
    feedbackApi
      .listSent(0)
      .then((r) => {
        const data = r.data as { content?: Feedback[] };
        setSent(data.content ?? []);
      })
      .catch(() => setSent([]));
  };

  useEffect(() => {
    if (!user?.id) return;
    supervisorScopeApi
      .interns()
      .then((r) => {
        const cards = r.data ?? [];
        if (cards.length > 0) {
          setInterns(
            cards.map((c) => ({
              id: c.internId,
              firstName: c.firstName,
              lastName: c.lastName,
              email: c.email ?? '',
            })) as InternResponseDTO[]
          );
          return;
        }
        return internProfileApi.getBySupervisor(user.id).then((ir) =>
          setInterns(
            (ir.data ?? [])
              .map((p) => p.user)
              .filter(Boolean)
              .map((u) => {
                const x = u as User;
                return { id: x.id, firstName: x.firstName, lastName: x.lastName, email: x.email ?? '' } as InternResponseDTO;
              })
          )
        );
      })
      .catch(() =>
        internProfileApi
          .getBySupervisor(user.id)
          .then((ir) =>
            setInterns(
              (ir.data ?? [])
                .map((p) => p.user)
                .filter(Boolean)
                .map((u) => {
                  const x = u as User;
                  return { id: x.id, firstName: x.firstName, lastName: x.lastName, email: x.email ?? '' } as InternResponseDTO;
                })
            )
          )
          .catch(() => setInterns([]))
      );
    load();
  }, [user?.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.internId) {
      toast.error('Please select an intern');
      return;
    }
    if (form.comment.trim().length < 12) {
      toast.error('Please write specific feedback (at least 12 characters)');
      return;
    }
    setSaving(true);
    try {
      await feedbackApi.create({
        intern: { id: Number(form.internId) },
        feedbackType: form.feedbackType,
        ratingScore: form.ratingScore,
        comment: form.comment.trim(),
      });
      toast.success('Feedback sent successfully');
      setForm({
        internId: '',
        feedbackType: 'SUPERVISOR',
        ratingScore: 7,
        comment: '',
      });
      load();
    } catch {
      toast.error('Failed to send feedback');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Supervisor Feedback Hub</h1>
        <p className="text-sm text-slate-500">
          Send standardized feedback, track acknowledgements, and monitor intern growth over time.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">Total feedback sent</p>
          <p className="mt-1 text-2xl font-bold text-slate-800">{sent.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">Acknowledged by interns</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{acknowledgedCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">Average rating</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{avgRating}</p>
        </div>
      </div>

      <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">New structured feedback</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-600">Intern</label>
            <select
              value={form.internId}
              onChange={(e) => setForm((f) => ({ ...f, internId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select intern</option>
              {interns.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.firstName} {i.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-600">Feedback type</label>
            <select
              value={form.feedbackType}
              onChange={(e) => setForm((f) => ({ ...f, feedbackType: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="SUPERVISOR">Supervisor feedback</option>
              <option value="PEER">Peer</option>
              <option value="SELF">Self-assessment</option>
              <option value="THREE_SIXTY">360°</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-600">Rating (/10)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={form.ratingScore}
              onChange={(e) => setForm((f) => ({ ...f, ratingScore: Number(e.target.value) }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-600">Specific feedback</label>
            <textarea
              value={form.comment}
              onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              rows={4}
              placeholder="Describe strengths, gaps, and next actions..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? 'Sending...' : 'Send feedback'}
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">Sent feedback history</h2>
        <div className="space-y-3">
          {sent.length === 0 && <p className="py-4 text-center text-slate-500">No feedback sent yet.</p>}
          {sent.map((f) => (
            <div key={f.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{format(new Date(f.createdAt), 'd MMM yyyy HH:mm')}</span>
                <span>•</span>
                <span>{f.feedbackType}</span>
                <span>•</span>
                <span>Rating: {f.ratingScore ?? '—'}/10</span>
                <span
                  className={`ml-auto rounded-full px-2 py-0.5 ${
                    f.acknowledged ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {f.acknowledged ? 'Acknowledged' : 'Pending acknowledgement'}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-700">{f.comment || '—'}</p>
              <p className="mt-1 text-xs text-slate-500">
                Intern: {f.intern?.firstName} {f.intern?.lastName}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
