import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { dashboardApi, supervisorDashboardApi } from '../../api/dashboardApi';
import {
  adminReportsApi,
  groupsApi,
  internProfileApi,
  supervisorReportsApi,
  supervisorScopeApi,
  type ReportExportFormat,
  type ReportExportRequest,
  type ReportHistoryItem,
} from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';
import KpiCard from '../../components/admin/dashboard/KpiCard';
import AttendanceTrendChart from '../../components/admin/dashboard/AttendanceTrendChart';
import PerformanceByCohortChart from '../../components/admin/dashboard/PerformanceByCohortChart';
import TaskCompletionChart from '../../components/admin/dashboard/TaskCompletionChart';
import AttendanceHistogram from '../../components/admin/dashboard/AttendanceHistogram';
import SkillDistributionChart from '../../components/admin/dashboard/SkillDistributionChart';
import FeedbackTrendChart from '../../components/admin/dashboard/FeedbackTrendChart';
import MonthlyRegistrationsChart from '../../components/admin/dashboard/MonthlyRegistrationsChart';
import {
  Users,
  UserCheck,
  AlertTriangle,
  Shield,
  Calendar,
  Download,
  Trash2,
  FileText,
  Loader2,
  BarChart3,
  Sparkles,
  History,
} from 'lucide-react';
import type { AxiosResponse } from 'axios';

/** Parse filename from Content-Disposition (RFC 5987 / quoted). */
function filenameFromContentDisposition(cd: string | undefined): string | null {
  if (!cd) return null;
  const star = /filename\*=UTF-8''([^;\s]+)/i.exec(cd);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].replace(/["']/g, ''));
    } catch {
      return star[1].replace(/["']/g, '');
    }
  }
  const quoted = /filename="([^"]+)"/i.exec(cd);
  if (quoted?.[1]) return quoted[1].trim();
  const plain = /filename=([^;\s]+)/i.exec(cd);
  if (plain?.[1]) return plain[1].replace(/^["']|["']$/g, '').trim();
  return null;
}

function getResponseHeader(headers: AxiosResponse['headers'], name: string): string | undefined {
  if (headers && typeof (headers as { get?: (k: string) => string }).get === 'function') {
    const v = (headers as { get: (k: string) => string }).get(name);
    if (v) return v;
  }
  const h = headers as Record<string, string>;
  return h?.[name] ?? h?.[name.toLowerCase()];
}

/** Save blob with server filename when present; ensures PDF/CSV open correctly. */
function downloadBlobResponse(res: AxiosResponse<Blob>, fallbackFilename: string) {
  const cd = getResponseHeader(res.headers, 'content-disposition');
  const filename = filenameFromContentDisposition(cd) ?? fallbackFilename;
  const mime =
    getResponseHeader(res.headers, 'content-type') || 'application/octet-stream';
  const blob = new Blob([res.data], { type: mime });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

function reportFormatBadgeClass(format: string | undefined): string {
  switch ((format || 'PDF').toUpperCase()) {
    case 'PDF':
      return 'bg-red-50 text-red-800 ring-red-200/90 dark:bg-red-950/45 dark:text-red-200 dark:ring-red-900/50';
    case 'CSV':
      return 'bg-sky-50 text-sky-900 ring-sky-200/90 dark:bg-sky-950/45 dark:text-sky-200 dark:ring-sky-900/50';
    case 'EXCEL':
      return 'bg-emerald-50 text-emerald-900 ring-emerald-200/90 dark:bg-emerald-950/45 dark:text-emerald-200 dark:ring-emerald-900/50';
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300';
  }
}

const REPORT_CATALOG: { value: string; label: string; hint?: string }[] = [
  { value: 'ATTENDANCE_SUMMARY', label: '1. Attendance summary', hint: 'Filters: intern, supervisor, group, period' },
  { value: 'INTERN_INDIVIDUAL', label: '2. Intern individual', hint: 'Requires intern + period' },
  { value: 'SUPERVISOR', label: '3. Supervisor', hint: 'Requires supervisor + period' },
  { value: 'GROUP', label: '4. Group', hint: 'Requires group + period' },
  { value: 'PROJECT', label: '5. Projects', hint: 'Period filters project window' },
  { value: 'TASK', label: '6. Tasks', hint: 'Optional intern; period' },
  { value: 'EVALUATION', label: '7. Evaluations', hint: 'Optional intern / group' },
  { value: 'FEEDBACK', label: '8. Feedbacks', hint: 'Period' },
  { value: 'LEARNING_PATH', label: '9. Learning paths & skills', hint: 'All modules snapshot' },
  { value: 'AI_PERFORMANCE', label: '10. AI performance', hint: 'All interns ranked' },
  { value: 'WEEKLY', label: '11. Weekly executive', hint: 'Uses current / selected week' },
  { value: 'MONTHLY', label: '12. Monthly summary', hint: 'Set month & year' },
  { value: 'QUARTERLY', label: '13. Quarterly trends', hint: 'Quarter + year' },
  { value: 'ANNUAL', label: '14. Annual report', hint: 'Year' },
  { value: 'GROUP_COMPARISON', label: '15. Group comparison', hint: 'Pick two groups or auto first two' },
];

const PERIODS = [
  { value: 'MONTHLY', label: 'Month' },
  { value: 'WEEKLY', label: 'Week (ISO)' },
  { value: 'QUARTERLY', label: 'Quarter' },
  { value: 'ANNUAL', label: 'Year' },
  { value: 'CUSTOM', label: 'Custom range' },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'SUPERVISOR';
  const dash = isSupervisor ? supervisorDashboardApi : dashboardApi;
  const reportsApi = isSupervisor ? supervisorReportsApi : adminReportsApi;

  const [kpis, setKpis] = useState<Record<string, number | string>>({});
  const [attendanceTrend, setAttendanceTrend] = useState<{ date: string; rate: number }[]>([]);
  const [performanceByCohort, setPerformanceByCohort] = useState<{ cohort: string; averageScore: number }[]>([]);
  const [taskCompletion, setTaskCompletion] = useState<
    { week: string; completed: number; pending: number; overdue: number }[]
  >([]);
  const [histogram, setHistogram] = useState<{ range: string; count: number }[]>([]);
  const [skillDist, setSkillDist] = useState<{ skill: string; averageScore: number }[]>([]);
  const [feedbackTrend, setFeedbackTrend] = useState<
    { week: string; supervisorScore: number; selfScore: number; peerScore: number }[]
  >([]);
  const [monthlyReg, setMonthlyReg] = useState<{ month: string; interns: number; supervisors: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const [reportType, setReportType] = useState('ATTENDANCE_SUMMARY');
  const [periodMode, setPeriodMode] = useState('MONTHLY');
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [reportWeek, setReportWeek] = useState(1);
  const [reportQuarter, setReportQuarter] = useState(1);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [internId, setInternId] = useState('');
  const [supervisorId, setSupervisorId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [compareGroupA, setCompareGroupA] = useState('');
  const [compareGroupB, setCompareGroupB] = useState('');
  const [reportFormat, setReportFormat] = useState<ReportExportFormat>('PDF');
  const [generating, setGenerating] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, unknown> | null>(null);
  const [history, setHistory] = useState<ReportHistoryItem[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const [internOptions, setInternOptions] = useState<{ id: number; label: string }[]>([]);
  const [supervisorOptions, setSupervisorOptions] = useState<{ id: number; label: string }[]>([]);
  const [groupOptions, setGroupOptions] = useState<{ id: number; label: string }[]>([]);

  const histMonth = new Date().getMonth() + 1;
  const histYear = new Date().getFullYear();

  const selectedHint = useMemo(
    () => REPORT_CATALOG.find((r) => r.value === reportType)?.hint ?? '',
    [reportType]
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [k, at, pc, tc, hi, sk, fb, mr] = await Promise.all([
          dash.fetchKpis().then((r) => r.data),
          dash.fetchAttendanceTrend(30).then((r) => r.data),
          dash.fetchPerformanceByCohort().then((r) => r.data),
          dash.fetchTaskCompletionWeekly().then((r) => r.data),
          dash.fetchAttendanceHistogram(histMonth, histYear).then((r) => r.data),
          dash.fetchSkillDistribution().then((r) => r.data),
          dash.fetchFeedbackScoresTrend(8).then((r) => r.data),
          dash.fetchMonthlyRegistrations(histYear).then((r) => r.data),
        ]);
        setKpis(k as unknown as Record<string, number | string>);
        setAttendanceTrend(at);
        setPerformanceByCohort(pc);
        setTaskCompletion(tc);
        setHistogram(hi);
        setSkillDist(sk);
        setFeedbackTrend(fb);
        setMonthlyReg(mr);
      } catch {
        setKpis({});
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [histMonth, histYear, dash]);

  useEffect(() => {
    if (isSupervisor && user?.id) {
      setSupervisorId(String(user.id));
    }
  }, [isSupervisor, user?.id]);

  const mapUser = (x: Pick<User, 'id' | 'firstName' | 'lastName'>) => ({
    id: x.id,
    label: `${x.firstName ?? ''} ${x.lastName ?? ''} (#${x.id})`,
  });

  useEffect(() => {
    if (isSupervisor) {
      if (!user?.id) return;
      supervisorScopeApi
        .interns()
        .then((r) => {
          const cards = r.data ?? [];
          if (cards.length > 0) {
            setInternOptions(cards.map((c) => ({ id: c.internId, label: `${c.firstName} ${c.lastName} (#${c.internId})` })));
            return;
          }
          return internProfileApi.getBySupervisor(user.id).then((ir) =>
            setInternOptions(
              (ir.data ?? [])
                .map((p) => p.user)
                .filter(Boolean)
                .map((u) => mapUser(u as User))
            )
          );
        })
        .catch(() =>
          internProfileApi
            .getBySupervisor(user.id)
            .then((ir) =>
              setInternOptions(
                (ir.data ?? [])
                  .map((p) => p.user)
                  .filter(Boolean)
                  .map((u) => mapUser(u as User))
              )
            )
            .catch(() => setInternOptions([]))
        );
      setSupervisorOptions(
        user ? [{ id: user.id, label: `${user.firstName ?? ''} ${user.lastName ?? ''} (you)` }] : []
      );
      groupsApi
        .list(0, 300)
        .then((r) => {
          const all = r.data.content ?? [];
          setGroupOptions(
            all.filter((g) => g.supervisorId === user.id).map((g) => ({ id: g.id, label: `${g.name} (#${g.id})` }))
          );
        })
        .catch(() => setGroupOptions([]));
      return;
    }

    usersApi
      .getInterns(undefined, true, undefined, 0, 500)
      .then((r) => {
        setInternOptions((r.data.content ?? []).map((x) => mapUser(x)));
      })
      .catch(() => setInternOptions([]));
    usersApi
      .searchUsers(undefined, 'SUPERVISOR', true, undefined, 0, 300)
      .then((r) => {
        setSupervisorOptions((r.data.content ?? []).map((x) => mapUser(x)));
      })
      .catch(() => setSupervisorOptions([]));
    groupsApi
      .list(0, 300)
      .then((r) => {
        setGroupOptions((r.data.content ?? []).map((g) => ({ id: g.id, label: `${g.name} (#${g.id})` })));
      })
      .catch(() => setGroupOptions([]));
  }, [isSupervisor, user]);

  useEffect(() => {
    reportsApi
      .history(historyPage, 10)
      .then((r) => {
        const data = r.data as { content?: ReportHistoryItem[]; totalElements?: number };
        setHistory(data.content ?? []);
        setHistoryTotal(data.totalElements ?? 0);
      })
      .catch(() => setHistory([]));
  }, [historyPage, reportsApi]);

  const buildExportBody = useCallback((): ReportExportRequest => {
    const body: ReportExportRequest = {
      reportType,
      format: reportFormat,
      period: periodMode,
      year: reportYear,
    };
    if (periodMode === 'MONTHLY') body.month = reportMonth;
    if (periodMode === 'WEEKLY') {
      body.week = reportWeek;
      body.year = reportYear;
    }
    if (periodMode === 'QUARTERLY') {
      body.quarter = reportQuarter;
      body.year = reportYear;
    }
    if (periodMode === 'ANNUAL') body.year = reportYear;
    if (periodMode === 'CUSTOM' && dateFrom && dateTo) {
      body.dateFrom = dateFrom;
      body.dateTo = dateTo;
    }
    const iid = Number(internId);
    if (internId && !Number.isNaN(iid)) body.internId = iid;
    const sid = Number(supervisorId);
    if (supervisorId && !Number.isNaN(sid)) body.supervisorId = sid;
    const gid = Number(groupId);
    if (groupId && !Number.isNaN(gid)) body.groupId = gid;
    if (reportType === 'GROUP_COMPARISON') {
      const a = Number(compareGroupA);
      const b = Number(compareGroupB);
      const ids: number[] = [];
      if (!Number.isNaN(a)) ids.push(a);
      if (!Number.isNaN(b)) ids.push(b);
      if (ids.length > 0) body.comparisonGroupIds = ids;
    }
    return body;
  }, [
    reportType,
    reportFormat,
    periodMode,
    reportYear,
    reportMonth,
    reportWeek,
    reportQuarter,
    dateFrom,
    dateTo,
    internId,
    supervisorId,
    groupId,
    compareGroupA,
    compareGroupB,
  ]);

  const validateExportBody = useCallback((body: ReportExportRequest): string | null => {
    if (body.reportType === 'INTERN_INDIVIDUAL' && !body.internId) {
      return 'Please select an Intern for the "Intern individual" report.';
    }
    if (body.reportType === 'SUPERVISOR' && !body.supervisorId) {
      return 'Please select a Supervisor for the "Supervisor" report.';
    }
    if (body.reportType === 'GROUP' && !body.groupId) {
      return 'Please select a Group for the "Group" report.';
    }
    return null;
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const body = buildExportBody();
      const validationMsg = validateExportBody(body);
      if (validationMsg) {
        toast.error(validationMsg);
        return;
      }
      const exportRes = await reportsApi.exportReport(body);
      const ext = reportFormat === 'EXCEL' ? 'xlsx' : reportFormat === 'PDF' ? 'pdf' : 'csv';
      downloadBlobResponse(exportRes, `solvit-report-${reportType.toLowerCase()}-${Date.now()}.${ext}`);
      const historyRes = await reportsApi.history(0, 10);
      const d = historyRes.data as { content?: ReportHistoryItem[]; totalElements?: number };
      setHistory(d.content ?? []);
      setHistoryTotal(d.totalElements ?? 0);
      toast.success('Report downloaded');
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to generate report';
      toast.error(message);
    } finally {
      setGenerating(false);
    }
  };

  const handlePreview = () => {
    const body = buildExportBody();
    const validationMsg = validateExportBody(body);
    if (validationMsg) {
      toast.error(validationMsg);
      return;
    }
    reportsApi
      .previewBody(body)
      .then((r) => setPreviewData(r.data))
      .catch((error: unknown) => {
        setPreviewData(null);
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Preview failed';
        toast.error(message);
      });
  };

  const handleDeleteHistory = (id: number) => {
    if (isSupervisor) return;
    if (!window.confirm('Delete this report record?')) return;
    adminReportsApi.deleteHistory(id).then(() => {
      setHistory((prev) => prev.filter((h) => h.id !== id));
      setHistoryTotal((t) => Math.max(0, t - 1));
    }).catch(() => {});
  };

  const handleDownloadHistory = async (h: ReportHistoryItem) => {
    const fmt = (h.format || 'PDF').toUpperCase();
    const ext = fmt === 'EXCEL' ? 'xlsx' : fmt === 'PDF' ? 'pdf' : 'csv';
    const safeRef =
      h.referenceNumber && h.referenceNumber !== '—' && h.referenceNumber.trim() !== ''
        ? h.referenceNumber.replace(/[^\w.-]+/g, '_')
        : null;
    const fallback = `${safeRef ? safeRef : `report-${h.id}`}.${ext}`;
    setDownloadingId(h.id);
    try {
      const res = await reportsApi.downloadHistory(h.id);
      downloadBlobResponse(res, fallback);
    } catch {
      toast.error('Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-[#1a56db] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
  const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400';

  return (
    <div className="space-y-8" style={{ animation: 'fadeUp 0.4s ease both' }}>
      <div className="overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
            <BarChart3 className="h-7 w-7 text-blue-100" aria-hidden />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200/90">Reports &amp; analytics</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Reports</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100/90">
              {isSupervisor
                ? 'Charts and exports are limited to interns and cohorts you supervise.'
                : 'Review KPIs below, build exports in PDF, Excel, or CSV, and re-download any past run from history with the correct file type.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <KpiCard title="Total Users" value={kpis.totalUsers ?? 0} icon={Users} color="#1a56db" loading={loading} />
        <KpiCard title="Total Interns" value={kpis.totalInterns ?? 0} icon={UserCheck} color="#10b981" loading={loading} />
        <KpiCard title="At-Risk" value={kpis.atRiskInterns ?? 0} icon={AlertTriangle} color="#ef4444" loading={loading} />
        <KpiCard title="Supervisors" value={kpis.totalSupervisors ?? 0} icon={Shield} color="#1a56db" loading={loading} />
        <KpiCard title="Pending Leaves" value={kpis.pendingLeaveRequests ?? 0} icon={Calendar} color="#f59e0b" loading={loading} />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <AttendanceTrendChart data={attendanceTrend} loading={loading} />
        <PerformanceByCohortChart data={performanceByCohort} loading={loading} />
      </div>
      <div>
        <TaskCompletionChart data={taskCompletion} loading={loading} />
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <AttendanceHistogram data={histogram} month={histMonth} year={histYear} loading={loading} />
        <SkillDistributionChart data={skillDist} loading={loading} />
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <FeedbackTrendChart data={feedbackTrend} loading={loading} />
        <MonthlyRegistrationsChart data={monthlyReg} loading={loading} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg ring-1 ring-slate-900/[0.04] dark:border-slate-700 dark:bg-slate-900 dark:ring-white/[0.06]">
        <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900/90 md:px-8 md:py-6">
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1a56db]/10 text-[#1a56db] dark:bg-blue-950/50 dark:text-blue-300">
              <FileText className="h-6 w-6" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Generate report (15 types)
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                  <Sparkles className="h-3 w-3" aria-hidden /> Export
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{selectedHint}</p>
            </div>
          </div>
        </div>

        <div className="space-y-8 p-6 md:p-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <label className={labelCls}>Report type</label>
              <select value={reportType} onChange={(e) => setReportType(e.target.value)} className={inputCls}>
                {REPORT_CATALOG.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Output format</label>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {(['PDF', 'CSV', 'EXCEL'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReportFormat(f)}
                    className={`rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wide transition ${
                      reportFormat === f
                        ? 'border-[#1a56db] bg-[#1a56db] text-white shadow-md shadow-blue-600/20'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                PDF is best for sharing; CSV/Excel for analysis in spreadsheets.
              </p>
            </div>

            <div>
              <label className={labelCls}>Period mode</label>
              <select value={periodMode} onChange={(e) => setPeriodMode(e.target.value)} className={inputCls}>
                {PERIODS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/35 md:p-5">
            <p className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Time range
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {periodMode === 'MONTHLY' && (
                <>
                  <div>
                    <label className={labelCls}>Month</label>
                    <select
                      value={reportMonth}
                      onChange={(e) => setReportMonth(Number(e.target.value))}
                      className={inputCls}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                        <option key={m} value={m}>
                          {new Date(2000, m - 1).toLocaleString('en-US', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Year</label>
                    <input
                      type="number"
                      value={reportYear}
                      onChange={(e) => setReportYear(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </>
              )}
              {periodMode === 'WEEKLY' && (
                <>
                  <div>
                    <label className={labelCls}>ISO week</label>
                    <input
                      type="number"
                      min={1}
                      max={53}
                      value={reportWeek}
                      onChange={(e) => setReportWeek(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Week year</label>
                    <input
                      type="number"
                      value={reportYear}
                      onChange={(e) => setReportYear(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </>
              )}
              {periodMode === 'QUARTERLY' && (
                <>
                  <div>
                    <label className={labelCls}>Quarter</label>
                    <select
                      value={reportQuarter}
                      onChange={(e) => setReportQuarter(Number(e.target.value))}
                      className={inputCls}
                    >
                      {[1, 2, 3, 4].map((q) => (
                        <option key={q} value={q}>
                          Q{q}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Year</label>
                    <input
                      type="number"
                      value={reportYear}
                      onChange={(e) => setReportYear(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </>
              )}
              {periodMode === 'ANNUAL' && (
                <div>
                  <label className={labelCls}>Year</label>
                  <input
                    type="number"
                    value={reportYear}
                    onChange={(e) => setReportYear(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              )}
              {periodMode === 'CUSTOM' && (
                <>
                  <div>
                    <label className={labelCls}>From</label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>To</label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/35 md:p-5">
            <p className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Scope (optional filters)
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelCls}>Intern (optional)</label>
                <select value={internId} onChange={(e) => setInternId(e.target.value)} className={inputCls}>
                  <option value="">—</option>
                  {internOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  Supervisor (optional){isSupervisor ? ' — fixed to you' : ''}
                </label>
                <select
                  value={supervisorId}
                  onChange={(e) => setSupervisorId(e.target.value)}
                  disabled={isSupervisor}
                  className={`${inputCls} disabled:cursor-not-allowed disabled:opacity-70`}
                >
                  <option value="">—</option>
                  {supervisorOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Group (optional)</label>
                <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className={inputCls}>
                  <option value="">—</option>
                  {groupOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              {reportType === 'GROUP_COMPARISON' && (
                <>
                  <div>
                    <label className={labelCls}>Compare group A</label>
                    <select
                      value={compareGroupA}
                      onChange={(e) => setCompareGroupA(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">—</option>
                      {groupOptions.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Compare group B</label>
                    <select
                      value={compareGroupB}
                      onChange={(e) => setCompareGroupB(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">—</option>
                      {groupOptions.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6 dark:border-slate-800">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1a56db] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {generating ? 'Generating…' : 'Generate & download'}
            </button>
            <button
              type="button"
              onClick={handlePreview}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              Preview (summary)
            </button>
          </div>
          {previewData && (
            <pre className="max-h-64 overflow-auto rounded-xl border border-slate-200 bg-slate-900/5 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-300">
              {JSON.stringify(previewData, null, 2)}
            </pre>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg ring-1 ring-slate-900/[0.04] dark:border-slate-700 dark:bg-slate-900 dark:ring-white/[0.06]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900/90 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1a56db]/10 text-[#1a56db] dark:bg-blue-950/50">
              <History className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Report history</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Re-download past exports with the original format (PDF, CSV, or Excel).
              </p>
            </div>
          </div>
          {historyTotal > 0 && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {historyTotal} total
            </span>
          )}
        </div>

        <div className="overflow-x-auto px-2 pb-2 md:px-4 md:pb-4">
          <table className="w-full min-w-[800px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr>
                <th className="px-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  #
                </th>
                <th className="px-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Type
                </th>
                <th className="px-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Reference
                </th>
                <th className="px-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Period
                </th>
                <th className="px-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Format
                </th>
                <th className="px-4 pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Generated
                </th>
                <th className="px-4 pb-1 text-right text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={h.id}>
                  <td colSpan={7} className="p-0">
                    <div className="flex min-h-[4.25rem] items-center overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm transition hover:border-blue-200 hover:shadow-md dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-blue-500/40">
                      <div className="hidden w-1 shrink-0 self-stretch bg-gradient-to-b from-[#1a56db] to-sky-500 sm:block" />
                      <div className="grid w-full grid-cols-2 gap-3 p-4 sm:grid-cols-[auto_1fr_1fr_auto_auto_auto_auto] sm:items-center sm:gap-4 md:px-5">
                        <span className="font-mono text-xs font-bold text-slate-400 tabular-nums dark:text-slate-500">
                          {historyPage * 10 + i + 1}
                        </span>
                        <span className="col-span-2 font-semibold text-slate-900 sm:col-span-1 dark:text-white">
                          {h.reportType.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                          {h.referenceNumber?.trim() ? h.referenceNumber : '—'}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">{h.period ?? '—'}</span>
                        <span
                          className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${reportFormatBadgeClass(h.format)}`}
                        >
                          {h.format || 'PDF'}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {h.generatedAt
                            ? new Date(h.generatedAt).toLocaleString('en-US', {
                                dateStyle: 'short',
                                timeStyle: 'medium',
                              })
                            : '—'}
                        </span>
                        <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => void handleDownloadHistory(h)}
                            disabled={downloadingId === h.id}
                            title={`Download ${(h.format || 'PDF').toUpperCase()}`}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-[#1a56db] transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
                          >
                            {downloadingId === h.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                            Download
                          </button>
                          {!isSupervisor && (
                            <button
                              type="button"
                              onClick={() => handleDeleteHistory(h.id)}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                              title="Delete record"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {history.length === 0 && (
          <p className="px-6 pb-10 pt-2 text-center text-sm text-slate-500 dark:text-slate-400">
            No reports yet. Generate one above to see it listed here.
          </p>
        )}

        {historyTotal > 10 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
            <p className="text-sm text-slate-500 dark:text-slate-400">Page {historyPage + 1}</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={historyPage === 0}
                onClick={() => setHistoryPage((p) => p - 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={(historyPage + 1) * 10 >= historyTotal}
                onClick={() => setHistoryPage((p) => p + 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
