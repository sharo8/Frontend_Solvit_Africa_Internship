import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { attendanceApi, internProfileApi } from '../../api/endpoints';
import type { InternProfile } from '../../types';
import { eachDayOfInterval, format, subDays } from 'date-fns';
import { LogIn, LogOut, Calendar, ExternalLink, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { isLikelyJwt } from '../../utils/qrToken';

function isEligibleContractDay(profile: InternProfile | null, isoDate: string): boolean {
  if (!profile?.internshipStartDate || !profile?.internshipEndDate) return false;
  const start = profile.internshipStartDate.slice(0, 10);
  const end = profile.internshipEndDate.slice(0, 10);
  if (isoDate < start || isoDate > end) return false;
  const d = new Date(isoDate + 'T12:00:00');
  const wd = d.getDay();
  if (wd === 0 || wd === 6) return false;
  return true;
}

export default function Attendance() {
  const [today, setToday] = useState<{ checkInAt?: string; checkOutAt?: string; status?: string } | null>(null);
  const [week, setWeek] = useState<{ attendanceDate: string; checkInAt?: string; checkOutAt?: string; status?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [profile, setProfile] = useState<InternProfile | null>(null);

  const start = new Date();
  start.setDate(start.getDate() - 7);
  const end = new Date();
  const startStr = start.toISOString().slice(0, 10);
  const endStr = end.toISOString().slice(0, 10);
  const todayStr = endStr;

  const load = () => {
    setError('');
    attendanceApi.getMe(startStr, endStr).then((r) => {
      const list = Array.isArray(r.data) ? r.data : (r.data as { content?: unknown[] })?.content || [];
      const arr = list as { attendanceDate: string; checkInAt?: string; checkOutAt?: string; checkOutLocation?: string; status?: string }[];
      setWeek(arr);
      const t = arr.find((a) => a.attendanceDate === todayStr) || null;
      setToday(t);
    }).catch(() => { setWeek([]); setToday(null); });
  };

  useEffect(() => {
    load();
    internProfileApi.getMe().then((r) => setProfile(r.data)).catch(() => setProfile(null));
  }, []);

  const handleCheckIn = async () => {
    setLoading(true);
    setError('');
    try {
      await attendanceApi.checkIn({});
      load();
    } catch (e: unknown) {
      setError((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Check-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQrCheckIn = async () => {
    const raw = qrToken.trim();
    if (!raw) {
      setError('Paste your token: open My QR and copy the token, or use the office screen token.');
      return;
    }
    if (raw.length > 12000) {
      setError('Token is too long — make sure you only pasted one token.');
      return;
    }
    if (!isLikelyJwt(raw) && raw.length < 24) {
      setError('This does not look like a full token. Copy the entire text from My QR (long JWT) or the full office token.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await attendanceApi.checkInQr({ token: raw });
      setQrToken('');
      load();
    } catch (e: unknown) {
      setError((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'QR check-in or check-out failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    setError('');
    try {
      await attendanceApi.checkOut({});
      load();
    } catch (e: unknown) {
      setError((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Check-out failed');
    } finally {
      setLoading(false);
    }
  };

  const canCheckIn = !today?.checkInAt;
  const canCheckOut = today?.checkInAt && !today?.checkOutAt;
  const eligibleToday = isEligibleContractDay(profile, todayStr);

  const last7CalendarDays = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date(),
  });

  const weekByIso = useMemo(() => {
    const m = new Map<string, (typeof week)[0]>();
    week.forEach((a) => {
      const key = (a.attendanceDate || '').slice(0, 10);
      if (key) m.set(key, a);
    });
    return m;
  }, [week]);

  function rowStatus(a?: { checkInAt?: string; checkOutAt?: string; status?: string }) {
    if (!a?.checkInAt) return { label: 'No check-in', cls: 'text-slate-500 dark:text-slate-400' };
    if (!a.checkOutAt) return { label: 'In session', cls: 'text-amber-700 dark:text-amber-300' };
    return {
      label: a.status ? a.status.replace(/_/g, ' ') : 'Complete',
      cls: 'text-[var(--accent)] dark:text-blue-300',
    };
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Attendance</h1>

      {profile && (!profile.internshipStartDate || !profile.internshipEndDate) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Your internship start and end dates are not set in your profile yet. Ask HR to configure them so attendance can be tracked.
        </div>
      )}

      {profile?.internshipStartDate && profile?.internshipEndDate && !eligibleToday && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Check-in is only available on <strong>weekdays</strong> between{' '}
          <strong>{format(new Date(profile.internshipStartDate.slice(0, 10) + 'T12:00:00'), 'd MMM yyyy')}</strong> and{' '}
          <strong>{format(new Date(profile.internshipEndDate.slice(0, 10) + 'T12:00:00'), 'd MMM yyyy')}</strong>.
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-slate-600">Today: {format(new Date(), 'EEEE, d MMMM yyyy')}</p>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-4 flex gap-4">
          <button
            type="button"
            onClick={handleCheckIn}
            disabled={loading || !canCheckIn || !eligibleToday}
            className="flex items-center gap-2 rounded-lg px-4 py-2 font-medium text-white hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--accent)' }}
          >
            <LogIn className="h-5 w-5" /> Check in
          </button>
          <button
            type="button"
            onClick={handleCheckOut}
            disabled={loading || !canCheckOut || !eligibleToday}
            className="flex items-center gap-2 rounded-lg bg-slate-600 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <LogOut className="h-5 w-5" /> Check out
          </button>
        </div>
        {today && (
          <p className="mt-4 text-sm text-slate-600">
            {today.checkInAt && <>Checked in at {format(new Date(today.checkInAt), 'HH:mm')}</>}
            {today.checkOutAt && <> · Checked out at {format(new Date(today.checkOutAt), 'HH:mm')}</>}
          </p>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-indigo-50/60 p-6 shadow-md dark:border-blue-900/40 dark:from-slate-900/80 dark:via-[var(--surface)] dark:to-slate-900/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-blue-950 dark:text-blue-100">QR token check-in / check-out</h2>
            <p className="mt-1 max-w-2xl text-sm text-blue-900/85 dark:text-blue-200/80">
              Paste the <strong>office</strong> token from the on-site screen, or copy the <strong>exact token text</strong> from{' '}
              <Link to="/app/intern/my-qr" className="font-semibold underline decoration-blue-400 underline-offset-2">
                My QR
              </Link>{' '}
              (shown in the box under your QR — same value as encoded in the image). Use a <strong>fresh</strong> token for each action: after check-in, open My QR again, refresh, copy the new token, then paste here for check-out.
            </p>
          </div>
          <Link
            to="/app/intern/my-qr"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            Open My QR
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
          <textarea
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            placeholder="Paste the full token from My QR (multi-line JWT) or the office token…"
            rows={4}
            spellCheck={false}
            className="min-h-[100px] min-w-0 flex-1 resize-y rounded-xl border border-blue-200 bg-white/90 px-3 py-2 font-mono text-xs text-slate-900 shadow-inner dark:border-blue-800 dark:bg-slate-950/50 dark:text-slate-100 sm:text-sm"
          />
          <button
            type="button"
            onClick={handleQrCheckIn}
            disabled={loading || !eligibleToday || (!canCheckIn && !canCheckOut)}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50 sm:self-start"
          >
            {canCheckOut ? 'Check out with token' : 'Check in with token'}
          </button>
        </div>
        {qrToken.trim() && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {isLikelyJwt(qrToken.trim()) ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2.5 py-1 font-medium text-blue-800 dark:text-blue-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> Looks like a complete JWT (personal My QR)
              </span>
            ) : qrToken.trim().length >= 30 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 font-medium text-sky-900 dark:text-sky-200">
                Office-style token (length OK)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 font-medium text-amber-900 dark:text-amber-200">
                <AlertCircle className="h-3.5 w-3.5" /> Paste the full token — it should be long
              </span>
            )}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-md dark:border-slate-700 dark:bg-[var(--surface)]">
        <div
          className="border-b border-slate-100 bg-gradient-to-r from-[var(--accent-bg)] to-white px-5 py-4 dark:border-slate-700 dark:from-blue-950/40 dark:to-[var(--surface)]"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Last 7 days</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Weekday attendance window — check-in and check-out times</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr
                className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                style={{ background: 'color-mix(in srgb, var(--accent) 10%, transparent)' }}
              >
                <th scope="col" className="px-4 py-3">
                  Date
                </th>
                <th scope="col" className="px-4 py-3">
                  Check-in
                </th>
                <th scope="col" className="px-4 py-3">
                  Check-out
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {last7CalendarDays.map((day) => {
                const iso = format(day, 'yyyy-MM-dd');
                const a = weekByIso.get(iso);
                const st = rowStatus(a);
                const isTodayRow = iso === todayStr;
                return (
                  <tr
                    key={iso}
                    className={`transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/50 ${isTodayRow ? 'bg-blue-50/60 dark:bg-blue-950/25' : ''}`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        {format(day, 'EEE, d MMM')}
                        {isTodayRow && (
                          <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Today
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                      {a?.checkInAt ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {format(new Date(a.checkInAt), 'HH:mm')}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                      {a?.checkOutAt ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {format(new Date(a.checkOutAt), 'HH:mm')}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${st.cls}`}>{st.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
