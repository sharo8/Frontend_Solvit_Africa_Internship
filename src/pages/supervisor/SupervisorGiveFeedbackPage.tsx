import { useMemo, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { feedbackApi, internProfileApi, supervisorScopeApi, tasksApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import type { Task, User } from '../../types';
import type { InternProfile } from '../../types';

type FeedbackMode = 'QUICK' | 'FORMAL' | 'TASK' | 'MILESTONE';
type Criterion = { key: string; label: string; score: number | null; comment: string };

const baseCriteria: Criterion[] = [
  { key: 'technicalSkills', label: 'Technical skills', score: null, comment: '' },
  { key: 'communication', label: 'Communication', score: null, comment: '' },
  { key: 'punctualityAttendance', label: 'Punctuality & attendance', score: null, comment: '' },
  { key: 'initiativeProactivity', label: 'Initiative & proactivity', score: null, comment: '' },
  { key: 'problemSolving', label: 'Problem solving', score: null, comment: '' },
  { key: 'teamworkCollaboration', label: 'Teamwork & collaboration', score: null, comment: '' },
  { key: 'learningAdaptability', label: 'Learning & adaptability', score: null, comment: '' },
  { key: 'deliveryQuality', label: 'Delivery & quality', score: null, comment: '' },
];

const templates = [
  { id: 'default-formal', name: 'Default formal review', criteria: baseCriteria },
  { id: 'milestone-review', name: 'Milestone checkpoint', criteria: baseCriteria.slice(0, 6) },
  { id: 'task-review', name: 'Task completion review', criteria: baseCriteria.slice(0, 5) },
];

function Stars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`h-7 w-7 rounded-full text-xs font-bold ${s <= value ? 'bg-amber-400 text-white' : 'bg-slate-200 text-slate-600'}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function SupervisorGiveFeedbackPage() {
  const { user } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [internProfiles, setInternProfiles] = useState<InternProfile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState(templates[0].id);
  const [criteria, setCriteria] = useState<Criterion[]>(templates[0].criteria.map((c) => ({ ...c })));

  const [targetInternId, setTargetInternId] = useState('');
  const [feedbackType, setFeedbackType] = useState<FeedbackMode>('QUICK');
  const [taskId, setTaskId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [intro, setIntro] = useState('');
  const [globalRating, setGlobalRating] = useState(3);
  const [shareWithProfile, setShareWithProfile] = useState(true);
  const [requiresResponse, setRequiresResponse] = useState(false);
  const [deliveryMode, setDeliveryMode] = useState<'SEND' | 'DRAFT' | 'SCHEDULE'>('SEND');
  const [scheduledAt, setScheduledAt] = useState('');
  const [strengths, setStrengths] = useState('');
  const [areasImprovement, setAreasImprovement] = useState('');
  const [objectives, setObjectives] = useState('');
  const [recommendations, setRecommendations] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    supervisorScopeApi
      .interns()
      .then((r) =>
        setInternProfiles(
          (r.data ?? []).map((i) => ({
            id: i.internId,
            user: { id: i.internId, firstName: i.firstName, lastName: i.lastName, email: '', role: 'INTERN' } as User,
          }))
        )
      )
      .catch(() => internProfileApi.getBySupervisor(user.id).then((r) => setInternProfiles(r.data ?? [])).catch(() => setInternProfiles([])));
    tasksApi
      .list({ page: 0, size: 300 })
      .then((r) => {
        const today = new Date().toISOString().slice(0, 10);
        const scoped = (r.data.content ?? []).filter((t) => t.supervisor?.id === user.id && (!t.dueDate || t.dueDate >= today));
        setTasks(scoped);
      })
      .catch(() => setTasks([]));
  }, [user?.id]);

  useEffect(() => {
    const tpl = templates.find((t) => t.id === selectedTemplate) ?? templates[0];
    setCriteria(tpl.criteria.map((c) => ({ ...c })));
  }, [selectedTemplate]);

  const formalAverage = useMemo(() => {
    const values = criteria.map((c) => c.score).filter((v): v is number => typeof v === 'number');
    if (!values.length) return 0;
    return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2));
  }, [criteria]);

  useEffect(() => {
    if (feedbackType === 'FORMAL' || feedbackType === 'MILESTONE') {
      if (formalAverage > 0) setGlobalRating(Math.max(1, Math.min(5, Math.round(formalAverage))));
    }
  }, [feedbackType, formalAverage]);

  const selectedIntern = internProfiles.find((p) => String(p.user?.id ?? p.id) === targetInternId);
  const taskOptions = tasks.filter((t) => String(t.assignee?.id ?? '') === targetInternId);

  const validateStep1 = () => {
    if (!targetInternId) {
      toast.error('Please select an intern.');
      return false;
    }
    if (feedbackType === 'TASK' && !taskId) {
      toast.error('Please select a task for TASK feedback.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!subject.trim()) {
      toast.error('Subject is required.');
      return false;
    }
    if (feedbackType === 'QUICK' || feedbackType === 'TASK') {
      if (message.trim().length < 30) {
        toast.error('Content must be at least 30 characters.');
        return false;
      }
      return true;
    }
    const allScored = criteria.every((c) => c.score != null);
    if (!allScored) {
      toast.error('All criteria must have a score for FORMAL/MILESTONE.');
      return false;
    }
    const longEnough = [intro, strengths, areasImprovement, objectives, recommendations].join(' ').trim().length >= 30;
    if (!longEnough) {
      toast.error('Content must be at least 30 characters.');
      return false;
    }
    if (globalRating < 3) {
      const proceed = window.confirm(
        'This feedback indicates difficulties. Do you want to plan a follow-up meeting?'
      );
      if (!proceed) return false;
    }
    return true;
  };

  const submit = async () => {
    if (!validateStep1() || !validateStep2()) return;
    if (deliveryMode === 'SCHEDULE' && !scheduledAt) {
      toast.error('Please choose a schedule date.');
      return;
    }
    const structured = {
      mode: feedbackType,
      template: selectedTemplate,
      criteria,
      introduction: intro,
      strengths,
      areasImprovement,
      objectives,
      recommendations,
      shareWithProfile,
      requiresResponse,
      deliveryMode,
      scheduledAt: deliveryMode === 'SCHEDULE' ? scheduledAt : null,
      status: deliveryMode === 'DRAFT' ? 'DRAFT' : 'SENT',
    };
    const content =
      feedbackType === 'QUICK' || feedbackType === 'TASK'
        ? message.trim()
        : `Intro: ${intro}\n\nStrengths: ${strengths}\n\nAreas for improvement: ${areasImprovement}\n\nObjectives: ${objectives}\n\nRecommendations: ${recommendations}`;
    setSaving(true);
    try {
      await feedbackApi.create({
        intern: { id: Number(targetInternId) },
        feedbackType: 'SUPERVISOR',
        ratingScore: globalRating,
        comment: `[${subject.trim()}]\n${content}`,
        taskId: taskId ? Number(taskId) : undefined,
        structuredRatings: JSON.stringify(structured),
      });
      toast.success(deliveryMode === 'DRAFT' ? 'Draft saved' : 'Feedback sent');
      setStep(1);
      setTargetInternId('');
      setFeedbackType('QUICK');
      setTaskId('');
      setSubject('');
      setMessage('');
      setIntro('');
      setCriteria(templates[0].criteria.map((c) => ({ ...c })));
      setStrengths('');
      setAreasImprovement('');
      setObjectives('');
      setRecommendations('');
      setGlobalRating(3);
      setRequiresResponse(false);
      setShareWithProfile(true);
      setDeliveryMode('SEND');
      setScheduledAt('');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Failed to save feedback');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1a1a2e] to-[#1a56db] p-6 text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Supervisor Feedback</p>
        <h1 className="mt-2 text-3xl font-bold">Create New Feedback</h1>
        <p className="mt-1 text-sm text-blue-100">
          Structured, actionable feedback with templates, criteria, and preview before send.
        </p>
      </div>

      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
        {[1, 2, 3].map((n) => (
          <div key={n} className={`rounded-full px-3 py-1 ${step === n ? 'bg-[#1a56db] text-white' : 'bg-slate-200 text-slate-700'}`}>
            Step {n}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Recipient intern</label>
              <select value={targetInternId} onChange={(e) => setTargetInternId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Select intern</option>
                {internProfiles.map((p) => (
                  <option key={p.id} value={p.user?.id ?? p.id}>
                    {p.user?.firstName} {p.user?.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Type</label>
              <select value={feedbackType} onChange={(e) => setFeedbackType(e.target.value as FeedbackMode)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="QUICK">QUICK</option>
                <option value="FORMAL">FORMAL</option>
                <option value="TASK">TASK</option>
                <option value="MILESTONE">MILESTONE</option>
              </select>
            </div>
            {feedbackType === 'TASK' && (
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-600">Related task</label>
                <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Select task</option>
                  {taskOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-600">Template</label>
              <select value={selectedTemplate} onChange={(e) => setSelectedTemplate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Subject</label>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            {(feedbackType === 'QUICK' || feedbackType === 'TASK') ? (
              <>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-600">Message</label>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-600">Overall rating</label>
                    <Stars value={globalRating} onChange={setGlobalRating} />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={shareWithProfile} onChange={(e) => setShareWithProfile(e.target.checked)} />
                    Share with intern profile
                  </label>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-600">General introduction</label>
                  <textarea value={intro} onChange={(e) => setIntro(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <p className="text-sm font-semibold text-slate-800">Evaluation criteria</p>
                  {criteria.map((c, idx) => (
                    <div key={c.key} className="rounded border border-slate-200 p-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-700">{idx + 1}. {c.label}</p>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          value={c.score ?? 1}
                          onChange={(e) =>
                            setCriteria((prev) => prev.map((x) => (x.key === c.key ? { ...x, score: Number(e.target.value) } : x)))
                          }
                          className="w-40"
                        />
                      </div>
                      <textarea
                        value={c.comment}
                        onChange={(e) =>
                          setCriteria((prev) => prev.map((x) => (x.key === c.key ? { ...x, comment: e.target.value } : x)))
                        }
                        rows={2}
                        placeholder="Specific comment"
                        className="mt-2 w-full rounded border border-slate-300 px-2 py-1 text-sm"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-600">Global score</label>
                    <input type="number" min={1} max={5} value={globalRating} onChange={(e) => setGlobalRating(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div className="text-sm text-slate-500">Auto average: <strong>{formalAverage || '—'}</strong></div>
                </div>
                <textarea value={strengths} onChange={(e) => setStrengths(e.target.value)} rows={2} placeholder="Strengths" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <textarea value={areasImprovement} onChange={(e) => setAreasImprovement(e.target.value)} rows={2} placeholder="Areas for improvement" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <textarea value={objectives} onChange={(e) => setObjectives(e.target.value)} rows={2} placeholder="Objectives for next period" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <textarea value={recommendations} onChange={(e) => setRecommendations(e.target.value)} rows={2} placeholder="Recommendations" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={requiresResponse} onChange={(e) => setRequiresResponse(e.target.checked)} />
                Requires intern response
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['SEND', 'DRAFT', 'SCHEDULE'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDeliveryMode(m)}
                  className={`rounded-lg px-3 py-1.5 text-sm ${deliveryMode === m ? 'bg-[#1a56db] text-white' : 'bg-slate-200 text-slate-700'}`}
                >
                  {m === 'SEND' ? 'Send now' : m === 'DRAFT' ? 'Save as draft' : 'Schedule for later'}
                </button>
              ))}
            </div>
            {deliveryMode === 'SCHEDULE' && (
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-600">Schedule date</label>
                <input type="date" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            )}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-sm font-semibold text-slate-700">Preview</p>
              <p className="mt-1 text-sm text-slate-600"><strong>Intern:</strong> {selectedIntern?.user?.firstName} {selectedIntern?.user?.lastName}</p>
              <p className="text-sm text-slate-600"><strong>Type:</strong> {feedbackType}</p>
              <p className="text-sm text-slate-600"><strong>Subject:</strong> {subject || '—'}</p>
              <p className="text-sm text-slate-600"><strong>Score:</strong> {globalRating}/5</p>
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s === 1 ? 1 : (s - 1) as 1 | 2 | 3))}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 disabled:opacity-50"
          >
            Back
          </button>
          <div className="flex gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !validateStep1()) return;
                  if (step === 2 && !validateStep2()) return;
                  setStep((s) => (s === 3 ? 3 : (s + 1) as 1 | 2 | 3));
                }}
                className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={submit}
                className="rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : deliveryMode === 'DRAFT' ? 'Save draft' : 'Send feedback'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

