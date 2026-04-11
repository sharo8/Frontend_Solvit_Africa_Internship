import { useEffect, useState } from 'react';
import { feedbackApi } from '../../api/endpoints';
import type { Feedback } from '../../types';
import { format } from 'date-fns';
import { Sparkles, Star } from 'lucide-react';
import { parseFeedbackComment } from '../../utils/parseFeedbackComment';

const ACCENT = '#2563eb';
const ACCENT_SOFT = 'rgba(37, 99, 235, 0.08)';

function RatingBar({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, (score / 10) * 100));
  return (
    <div className="mt-1">
      <div className="h-2 rounded-full bg-slate-200">
        <div
          className="h-2 rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: ACCENT }}
        />
      </div>
    </div>
  );
}

function FeedbackBody({ text }: { text?: string }) {
  const { preamble, sections } = parseFeedbackComment(text);
  if (!sections.length) {
    return (
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
        {text?.trim() || '—'}
      </p>
    );
  }
  return (
    <div className="mt-1 space-y-3">
      {preamble ? (
        <p className="text-sm leading-relaxed text-slate-600">{preamble}</p>
      ) : null}
      {sections.map((s, i) => (
        <div
          key={`${s.title}-${i}`}
          className="rounded-xl border border-slate-100 px-4 py-3"
          style={{ backgroundColor: ACCENT_SOFT }}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{s.title}</p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{s.body || '—'}</p>
        </div>
      ))}
    </div>
  );
}

export default function MyFeedback() {
  const [list, setList] = useState<Feedback[]>([]);

  useEffect(() => {
    feedbackApi
      .listMe(0)
      .then((r) => {
        const data = r.data as { content?: Feedback[] };
        setList(data.content || []);
      })
      .catch(() => setList([]));
  }, []);

  const acknowledge = async (id: number) => {
    await feedbackApi.acknowledge(id);
    setList((prev) => prev.map((f) => (f.id === id ? { ...f, acknowledged: true } : f)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My feedback</h1>
          <p className="mt-1 text-sm text-slate-600">
            Structured notes from your supervisor, with ratings and next steps.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {list.length ? (
          list.map((f) => (
            <article
              key={f.id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm ring-1 ring-slate-100"
            >
              <div
                className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4"
                style={{ borderColor: 'rgba(226, 232, 240, 0.9)', background: `linear-gradient(135deg, ${ACCENT_SOFT} 0%, #fff 55%)` }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-sm"
                    style={{ backgroundColor: ACCENT }}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    {f.feedbackType ?? 'Feedback'}
                  </span>
                </div>
                <time className="text-sm text-slate-500" dateTime={f.createdAt}>
                  {format(new Date(f.createdAt), 'd MMM yyyy')}
                </time>
              </div>

              <div className="px-5 pb-5 pt-4">
                {f.ratingScore != null && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                        <Star className="h-4 w-4" style={{ color: ACCENT }} aria-hidden />
                        Rating
                      </span>
                      <span className="text-lg font-bold tabular-nums text-slate-900">
                        {f.ratingScore}
                        <span className="text-sm font-medium text-slate-500">/10</span>
                      </span>
                    </div>
                    <RatingBar score={f.ratingScore} />
                  </div>
                )}

                <FeedbackBody text={f.comment} />

                {!f.acknowledged && (
                  <button
                    type="button"
                    onClick={() => acknowledge(f.id)}
                    className="mt-5 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                    style={{ backgroundColor: ACCENT }}
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 py-16 text-center text-slate-500">
            No feedback yet.
          </p>
        )}
      </div>
    </div>
  );
}
