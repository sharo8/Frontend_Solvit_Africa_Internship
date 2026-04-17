import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'react-qrcode-logo';
import { format, subDays } from 'date-fns';
import {
  AlertCircle,
  BarChart3,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Headphones,
  PieChart as PieChartIcon,
  QrCode,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  attendanceApi,
  usersApi,
  type AttendanceQrRecordDto,
  type InternDynamicQrStatsDto,
  type QrDailyLimitsDto,
  type SupervisorContactDto,
} from '../../api/endpoints';
import type { User } from '../../types';
import { isLikelyJwt } from '../../utils/qrToken';

type QrCodeComponent = InstanceType<typeof QRCode>;

const PIE_COLORS = ['#10b981', '#f43f5e', '#f59e0b'];

export default function MyQrCodePage() {
  const qrRef = useRef<QrCodeComponent | null>(null);
  const tokenRef = useRef<HTMLTextAreaElement>(null);
  const [token, setToken] = useState('');
  const [expiresAtEpoch, setExpiresAtEpoch] = useState(0);
  const [timeLeft, setTimeLeft] = useState(300);
  const [internName, setInternName] = useState('');
  const [user, setUser] = useState<User | null>(null);
  /** First paint: stats, limits, history (no token mint). */
  const [bootstrapping, setBootstrapping] = useState(true);
  /** True while POST /my-qr-token is in flight. */
  const [tokenLoading, setTokenLoading] = useState(false);
  const [maskToken, setMaskToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [limits, setLimits] = useState<QrDailyLimitsDto | null>(null);
  const [stats, setStats] = useState<InternDynamicQrStatsDto | null>(null);
  const [historyRows, setHistoryRows] = useState<AttendanceQrRecordDto[]>([]);
  const [supervisor, setSupervisor] = useState<SupervisorContactDto | null>(null);
  const [todayRow, setTodayRow] = useState<{
    checkInAt?: string;
    checkOutAt?: string;
    durationMinutes?: number;
    status?: string;
  } | null>(null);
  const [validityWindowSec, setValidityWindowSec] = useState(300);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd');

  const tokenValid = useMemo(() => isLikelyJwt(token), [token]);
  const progressPct = useMemo(
    () => Math.min(100, Math.max(0, (timeLeft / Math.max(1, validityWindowSec)) * 100)),
    [timeLeft, validityWindowSec],
  );

  const loadTodayAttendance = useCallback(() => {
    attendanceApi
      .getByDate(todayStr)
      .then((r) => {
        const d = r.data as typeof todayRow | null | undefined;
        setTodayRow(d ?? null);
      })
      .catch(() => setTodayRow(null));
  }, [todayStr]);

  const fetchNewToken = useCallback(async (opts?: { silent?: boolean }) => {
    setTokenLoading(true);
    try {
      const res = await attendanceApi.dynamicQr.getMyQrToken();
      const d = res.data;
      const nowSec = Math.floor(Date.now() / 1000);
      const windowSec = Math.max(1, d.expiresAt - nowSec);
      setValidityWindowSec(windowSec);
      setToken(d.token);
      setInternName(`${d.firstName} ${d.lastName}`.trim());
      setExpiresAtEpoch(d.expiresAt);
      setTimeLeft(Math.max(0, windowSec));
      const lim = await attendanceApi.dynamicQr.dailyLimits();
      setLimits(lim.data);
      if (!opts?.silent) {
        toast.success('New QR generated');
      }
    } catch (e: unknown) {
      const st = (e as { response?: { status?: number } })?.response?.status;
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not load QR';
      toast.error(msg);
      if (st === 429) {
        try {
          const lim = await attendanceApi.dynamicQr.dailyLimits();
          setLimits(lim.data);
        } catch {
          setLimits(null);
        }
      }
    } finally {
      setTokenLoading(false);
    }
  }, []);

  useEffect(() => {
    usersApi.me().then((r) => setUser(r.data)).catch(() => setUser(null));
  }, []);

  useEffect(() => {
    loadTodayAttendance();
    const from14 = format(subDays(new Date(), 13), 'yyyy-MM-dd');
    void (async () => {
      try {
        const [statsRes, histRes, supRes, limRes] = await Promise.all([
          attendanceApi.dynamicQr.myStats({ from: monthStart, to: todayStr }),
          attendanceApi.dynamicQr.myHistory({ from: from14, to: todayStr, page: 0, size: 40 }),
          attendanceApi.dynamicQr.supervisorContact(),
          attendanceApi.dynamicQr.dailyLimits(),
        ]);
               setStats(statsRes.data);
        setHistoryRows(histRes.data.content ?? []);
        setSupervisor(supRes.data);
        setLimits(limRes.data);
        const rem = limRes.data.generationsRemaining ?? 0;
        if (rem <= 0) {
          setToken('');
        }
      } catch {
        /* keep limits null; UI handles below */
      } finally {
        setBootstrapping(false);
      }
    })();
  }, [monthStart, todayStr, loadTodayAttendance]);

  useEffect(() => {
    if (limits?.extraAccessRequestStatus !== 'PENDING') return;
    const id = window.setInterval(() => {
      attendanceApi.dynamicQr
        .dailyLimits()
        .then(async (r) => {
          setLimits(r.data);
          const rem = r.data.generationsRemaining ?? 0;
          if (rem > 0 && !token) {
            await fetchNewToken({ silent: true });
          }
        })
        .catch(() => {});
    }, 18000);
    return () => window.clearInterval(id);
  }, [limits?.extraAccessRequestStatus, token, fetchNewToken]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const urgent = timeLeft < 30;
  const warn = timeLeft >= 30 && timeLeft < 60;
  const timerClass = urgent ? 'animate-pulse text-red-500' : warn ? 'text-amber-500' : 'text-emerald-600';

  const qrValue = token || ' ';

  const barChartData = useMemo(() => {
    const map = new Map<string, number>();
    historyRows.forEach((row) => {
      const d = row.date?.slice(0, 10) ?? '';
      const mins = row.durationMinutes ?? 0;
      if (d) map.set(d, Math.max(map.get(d) ?? 0, mins));
    });
    const days: { day: string; hours: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const mins = map.get(d) ?? 0;
      days.push({
        day: format(subDays(new Date(), i), 'EEE d'),
        hours: Math.round((mins / 60) * 10) / 10,
      });
    }
    return days;
  }, [historyRows]);

  const pieData = useMemo(() => {
    if (!stats) return [];
    const ok = Math.max(0, stats.presentDays - stats.lateDays);
    const rows = [
      { name: 'On time / OK', value: ok },
      { name: 'Late', value: stats.lateDays },
      { name: 'Absent', value: stats.absentDays },
    ].filter((x) => x.value > 0);
    if (rows.length === 0) {
      return [{ name: 'No data', value: 1 }];
    }
    return rows;
  }, [stats]);

  const downloadPng = async () => {
    if (!token) {
      toast.error('No QR loaded yet');
      return;
    }
    if (limits && limits.downloadsRemaining <= 0) {
      toast.error('Daily download limit reached (2 per day). Resets at midnight Kigali.');
      return;
    }
    try {
      await attendanceApi.dynamicQr.trackDownload();
      qrRef.current?.download('png', 'solvit-attendance-qr.png');
      toast.success('PNG download started');
      const lim = await attendanceApi.dynamicQr.dailyLimits();
      setLimits(lim.data);
    } catch (e: unknown) {
      const st = (e as { response?: { status?: number; data?: { message?: string } } })?.response?.status;
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (st === 429) {
        toast.error(msg || 'Daily download limit (2) reached.');
      } else {
        toast.error(msg || 'Could not register download');
      }
    }
  };

  const copyToken = async () => {
    if (!token.trim()) {
      toast.error('Nothing to copy yet');
      return;
    }
    if (!tokenValid) {
      toast.error('Token format invalid — wait for refresh');
      return;
    }
    if (limits && limits.copiesRemaining <= 0) {
      toast.error('Daily copy limit reached (2 per day — check-in & check-out). Resets at midnight Kigali.');
      return;
    }
    try {
      await attendanceApi.dynamicQr.trackTokenCopy();
      await navigator.clipboard.writeText(token.trim());
      setCopied(true);
      toast.success('Token copied — paste on Attendance page');
      const lim = await attendanceApi.dynamicQr.dailyLimits();
      setLimits(lim.data);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (e: unknown) {
      const st = (e as { response?: { status?: number; data?: { message?: string } } })?.response?.status;
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (st === 429) {
        toast.error(msg || 'Daily copy limit (2) reached.');
      } else {
        toast.error(msg || 'Could not copy');
      }
    }
  };

  const requestExtraAccess = async () => {
    try {
      await attendanceApi.dynamicQr.requestExtraAccess({});
      toast.success('Request sent to your supervisor.');
      const lim = await attendanceApi.dynamicQr.dailyLimits();
      setLimits(lim.data);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Could not send request');
    }
  };

  const expiresLabel =
    expiresAtEpoch > 0 ? format(new Date(expiresAtEpoch * 1000), 'HH:mm:ss') : '—';

  const displayToken = maskToken && token ? `${token.slice(0, 12)}…${token.slice(-8)}` : token;

  const dlOk = limits == null || limits.downloadsRemaining > 0;
  const cpyOk = limits == null || limits.copiesRemaining > 0;
  const rem = limits?.generationsRemaining ?? 0;
  const genOk = limits == null || rem > 0;
  const canShowQr = rem > 0 && !!token;
  const tokenExpired = token && timeLeft <= 0;

  return (
    <div className="relative w-full max-w-[min(100%,1600px)] px-4 pb-24 pt-2 sm:px-8 lg:px-12 xl:px-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 min-h-[42vh] rounded-b-[3rem] bg-gradient-to-br from-emerald-300/20 via-teal-200/10 to-transparent dark:from-emerald-900/35 dark:via-slate-900/30 dark:to-transparent"
        aria-hidden
      />

      <header className="relative motion-safe:animate-fade-up text-center sm:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-white/90 px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-800 shadow-md backdrop-blur-sm dark:bg-slate-900/90 dark:text-emerald-300">
          <Sparkles className="h-3.5 w-3.5 motion-safe:animate-pulse" />
          Secure attendance
        </div>
        <h1 className="mt-5 bg-gradient-to-r from-slate-900 via-emerald-800 to-teal-700 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent dark:from-white dark:via-emerald-200 dark:to-teal-200 sm:text-5xl">
          My attendance QR
        </h1>
        <p className="mt-3 max-w-3xl text-lg text-[var(--text-muted)]">
          {internName
            ? `${internName}${user?.universityId ? ` · ${user.universityId}` : ''}`
            : bootstrapping
              ? 'Loading your workspace…'
              : 'Generate a QR only when you need check-in or check-out — opening this page does not use your daily quota.'}
        </p>
      </header>

      {/* Supervisor help */}
      <div className="relative mt-10 overflow-hidden rounded-3xl border border-indigo-200/50 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-6 shadow-xl transition-all duration-300 hover:shadow-2xl motion-safe:animate-fade-up motion-safe:delay-75 dark:border-indigo-900/50 dark:from-indigo-950/50 dark:via-slate-900/30 dark:to-violet-950/40">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
              <Headphones className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-bold text-indigo-950 dark:text-indigo-100">Need help?</h2>
              <p className="mt-1 text-sm text-indigo-900/85 dark:text-indigo-200/80">
                If the QR fails, the app errors, or you cannot check in/out, contact your <strong>supervisor</strong> or HR
                immediately. Do not share your token publicly.
              </p>
              {supervisor?.available && supervisor.supervisorEmail && (
                <a
                  href={`mailto:${supervisor.supervisorEmail}?subject=Attendance%20QR%20assistance`}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-700"
                >
                  Email {supervisor.supervisorName ?? 'supervisor'}
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {supervisor && !supervisor.available && (
                <p className="mt-2 text-xs text-indigo-800/80 dark:text-indigo-300/80">
                  No supervisor assigned in your profile — contact HR through the main office.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Daily limits */}
      {limits && (
        <div className="relative mt-8 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3 motion-safe:animate-fade-up motion-safe:delay-100">
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-4 shadow-md transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg">
            <span className="text-sm font-semibold text-[var(--text-secondary)]">QR generations today</span>
            <span className="font-mono text-2xl font-bold tabular-nums text-violet-600 dark:text-violet-400">
              {limits.generationsUsed ?? 0}/{limits.generationsLimit ?? 2}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-4 shadow-md transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg">
            <span className="text-sm font-semibold text-[var(--text-secondary)]">PNG downloads today</span>
            <span className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {limits.downloadsUsed}/{limits.downloadsLimit}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-4 shadow-md transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:col-span-2 lg:col-span-1">
            <span className="text-sm font-semibold text-[var(--text-secondary)]">Token copies today</span>
            <span className="font-mono text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
              {limits.copiesUsed}/{limits.copiesLimit}
            </span>
          </div>
        </div>
      )}

      {/* Analytics — full width of content area */}
      <section className="relative mt-10 grid w-full gap-6 xl:grid-cols-2 xl:gap-10 motion-safe:animate-fade-up motion-safe:delay-150">
        <div className="min-w-0 rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 p-6 shadow-xl backdrop-blur-sm transition-all duration-300 hover:shadow-2xl xl:min-h-[380px]">
          <div className="mb-4 flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <PieChartIcon className="h-5 w-5 text-emerald-600" />
            This month — mix
          </div>
          {stats && stats.totalDays > 0 ? (
            <div className="h-[min(52vw,320px)] min-h-[220px] min-w-0 sm:h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={52} outerRadius={88} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} day(s)`, '']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-[var(--text-muted)]">Not enough attendance data this month yet.</p>
          )}
          {stats && (
            <ul className="mt-2 space-y-1 text-sm text-[var(--text-secondary)]">
              <li>
                Rate: <strong className="text-[var(--text-primary)]">{stats.attendanceRate.toFixed(1)}%</strong>
              </li>
              <li>
                Avg. duration: <strong className="text-[var(--text-primary)]">{stats.avgDurationMinutes} min</strong>/day
              </li>
            </ul>
          )}
        </div>

        <div className="min-w-0 rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 p-6 shadow-xl backdrop-blur-sm transition-all duration-300 hover:shadow-2xl xl:min-h-[380px]">
          <div className="mb-4 flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <BarChart3 className="h-5 w-5 text-teal-600" />
            Last 7 days — hours on site
          </div>
          <div className="h-[min(52vw,340px)] min-h-[240px] min-w-0 sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit="h" />
                <Tooltip formatter={(v) => [`${v} h`, 'Hours']} />
                <Bar dataKey="hours" fill="url(#barGrad)" radius={[8, 8, 0, 0]} />
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#0d9488" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* QR card — only this block stays narrow; outer card is full width */}
      <div className="relative mt-12 w-full overflow-hidden rounded-[2rem] border border-[var(--border)] bg-gradient-to-b from-[var(--surface)] to-[var(--surface2)] shadow-2xl motion-safe:animate-fade-up motion-safe:delay-200 dark:to-slate-900/80">
        <div className="absolute right-6 top-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 shadow-lg shadow-emerald-500/10 dark:text-emerald-400">
          <QrCode className="h-7 w-7" />
        </div>

        <div className="flex w-full flex-col items-center px-6 pb-12 pt-20 sm:px-10">
          {bootstrapping ? (
            <div className="flex h-[280px] w-[280px] max-w-[90vw] flex-col items-center justify-center gap-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              <span className="text-sm text-[var(--text-muted)]">Loading…</span>
            </div>
          ) : tokenLoading && !token ? (
            <div className="flex h-[280px] w-[280px] max-w-[90vw] flex-col items-center justify-center gap-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              <span className="text-sm text-[var(--text-muted)]">Generating secure QR…</span>
            </div>
          ) : canShowQr ? (
            <>
              <div className="w-full max-w-[320px] motion-safe:animate-float-soft">
                <div className="rounded-3xl bg-white p-4 shadow-2xl ring-4 ring-emerald-500/10 transition-shadow duration-500 hover:ring-emerald-500/25 dark:bg-white">
                  <QRCode
                    ref={qrRef}
                    value={qrValue}
                    size={280}
                    ecLevel="M"
                    quietZone={8}
                    fgColor="#0f172a"
                    bgColor="#ffffff"
                  />
                </div>
              </div>

              <div className="mt-10 w-full max-w-md">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Validity
                  </span>
                  <span className={timerClass}>
                    {minutes}:{seconds.toString().padStart(2, '0')} left
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-700">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                      urgent ? 'bg-red-500' : warn ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
                  Expires ~ <strong className="text-[var(--text-secondary)]">{expiresLabel}</strong> (server)
                </p>
                {tokenExpired && genOk && (
                  <p className="mt-2 text-center text-sm font-medium text-amber-700 dark:text-amber-300">
                    Validity ended — tap Refresh to get a new QR (uses one generation from your daily quota).
                  </p>
                )}
                {tokenExpired && !genOk && (
                  <p className="mt-2 text-center text-sm font-medium text-red-700 dark:text-red-300">
                    QR expired and generation limit reached. Resets at midnight Kigali or ask your supervisor for extra QR
                    access.
                  </p>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void fetchNewToken()}
                  disabled={!genOk || tokenLoading}
                  title={!genOk ? 'No generations remaining today' : undefined}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] px-6 py-3 text-sm font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <RefreshCw className={`h-4 w-4 ${tokenLoading ? 'animate-spin' : ''}`} />
                  {tokenLoading ? 'Refreshing…' : 'Refresh now'}
                </button>
                <button
                  type="button"
                  onClick={downloadPng}
                  disabled={!token || !dlOk}
                  title={!dlOk ? 'Daily download limit reached' : undefined}
                  className="inline-flex items-center gap-2 rounded-2xl border border-emerald-600/40 bg-emerald-500/10 px-6 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40 dark:text-emerald-300"
                >
                  <Download className="h-4 w-4" />
                  Download PNG
                </button>
              </div>
            </>
          ) : rem > 0 && limits ? (
            <div className="max-w-lg px-2 text-center">
              <p className="text-lg font-semibold text-[var(--text-primary)]">Ready when you are</p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                You have <strong className="text-[var(--text-secondary)]">{rem}</strong> QR generation
                {rem === 1 ? '' : 's'} left today. Each tap uses one generation (check-in and check-out usually need two
                fresh QRs over the day).
              </p>
              <button
                type="button"
                onClick={() => void fetchNewToken()}
                disabled={tokenLoading}
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <QrCode className="h-5 w-5" />
                Generate my QR now
              </button>
            </div>
          ) : (
            <div className="max-w-lg px-2 text-center">
              <p className="text-lg font-semibold text-[var(--text-primary)]">QR code is hidden</p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                You have used your full QR generation quota for today (base {limits?.baseGenerationLimit ?? 2} +{' '}
                {limits?.bonusGenerationsTotal ?? 0} supervisor-approved extra). The QR is not shown until you have at
                least one generation left.
              </p>
              {limits?.extraAccessRequestStatus === 'PENDING' && (
                <p className="mt-5 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
                  Your request is pending — your supervisor will approve or reject it. This page refreshes automatically.
                </p>
              )}
              {limits?.extraAccessRequestStatus === 'REJECTED' && (
                <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-red-800 dark:border-slate-700 dark:bg-slate-900/50 dark:text-red-300">
                  Your last request was rejected. You can send a new request after your quota is exhausted again.
                </p>
              )}
              {limits?.canRequestExtraAccess && (
                <button
                  type="button"
                  onClick={() => void requestExtraAccess()}
                  className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-500"
                >
                  <Send className="h-4 w-4" />
                  Request extra access from supervisor
                </button>
              )}
              {limits && !limits.supervisorAssigned && (
                <p className="mt-6 text-sm text-[var(--text-muted)]">No supervisor is assigned in your profile — contact HR.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Token */}
      <section className="relative mt-10 w-full rounded-[2rem] border border-[var(--border)] bg-[var(--surface)]/95 p-6 shadow-2xl backdrop-blur-sm transition-all duration-300 hover:shadow-[0_25px_60px_-15px_rgba(15,23,42,0.15)] motion-safe:animate-fade-up motion-safe:delay-100 dark:bg-[var(--surface)]/90 sm:p-8">
        {canShowQr ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                  <Shield className="h-5 w-5 text-emerald-600" />
                  Your token (paste on Attendance)
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
                  Same value as the QR. Effective daily QR cap:{' '}
                  <strong className="text-[var(--text-secondary)]">{limits?.effectiveGenerationLimit ?? limits?.generationsLimit ?? 2}</strong>{' '}
                  generations (includes supervisor-approved extra). Max {limits?.copiesLimit ?? 2} copies per day — use one for
                  check-in and one for check-out. Copy, then open{' '}
                  <Link to="/app/attendance" className="font-bold text-emerald-600 underline-offset-2 hover:underline">
                    Attendance
                  </Link>
                  .
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMaskToken((m) => !m)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
                >
                  {maskToken ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {maskToken ? 'Show full' : 'Mask'}
                </button>
                <button
                  type="button"
                  onClick={copyToken}
                  disabled={!token || !tokenValid || !cpyOk}
                  title={!cpyOk ? 'Daily copy limit reached' : undefined}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:shadow-none"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy token'}
                </button>
              </div>
            </div>

            <div className="mt-4">
              <textarea
                ref={tokenRef}
                readOnly
                value={displayToken}
                rows={maskToken ? 2 : 6}
                spellCheck={false}
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs leading-relaxed text-slate-800 shadow-inner dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-100 sm:text-sm"
                aria-label="Attendance JWT token"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              {token && (
                <>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      tokenValid
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {tokenValid ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Valid JWT (3 parts)
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3.5 w-3.5" /> Incomplete token…
                      </>
                    )}
                  </span>
                  <span className="text-[var(--text-muted)]">{token.length.toLocaleString()} chars</span>
                </>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-950 dark:border-amber-500/25 dark:bg-amber-500/5 dark:text-amber-100/90">
              <strong>Security:</strong> this text is as sensitive as a password while valid. No screenshots in public channels.
            </div>
          </>
        ) : (
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
              <Shield className="h-5 w-5 text-slate-400" />
              Token hidden
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              The JWT token is not shown while you have no QR generations left. After your supervisor grants extra access, your
              QR and token will appear again.
            </p>
          </div>
        )}
      </section>

      {/* Today */}
      <section className="mt-8 w-full rounded-[2rem] border border-[var(--border)] bg-gradient-to-br from-[var(--surface)] to-[var(--surface2)] p-6 shadow-lg transition hover:shadow-xl motion-safe:animate-fade-up motion-safe:delay-100 sm:p-8">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">Today</h2>
        <div className="mt-3 space-y-1 text-[var(--text-secondary)]">
          {todayRow?.checkInAt ? (
            <p>
              Checked in at <strong className="text-[var(--text-primary)]">{format(new Date(todayRow.checkInAt), 'HH:mm')}</strong>
            </p>
          ) : (
            <p>Not checked in yet</p>
          )}
          {todayRow?.checkOutAt && (
            <p>
              Checked out at <strong className="text-[var(--text-primary)]">{format(new Date(todayRow.checkOutAt), 'HH:mm')}</strong>
            </p>
          )}
          {todayRow?.checkInAt && !todayRow?.checkOutAt && (
            <p className="text-[var(--text-muted)]">Session open — use a <strong>new</strong> token copy for check-out.</p>
          )}
        </div>
        <Link
          to="/app/attendance"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-600 hover:underline dark:text-emerald-400"
        >
          Open Attendance to paste token
          <ExternalLink className="h-4 w-4" />
        </Link>
      </section>

      <p className="mt-10 text-center text-xs text-[var(--text-muted)]">
        QR generation, downloads, and copies reset at midnight <strong>Africa/Kigali</strong>. Supervisor scan does not use your copy quota.
      </p>
    </div>
  );
}
