import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isWeekend,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import toast from 'react-hot-toast';
import { Download, CheckCircle, CheckCircle2, Users, UserCheck, UserX, Clock, FileText, Pencil, Eye, Plus, StickyNote, FileDown, UserCog, CalendarOff, X, CalendarDays, Info, ClipboardPen } from 'lucide-react';
import DataTable, { type Column } from '../../components/admin/shared/DataTable';
import AvatarInitials from '../../components/admin/shared/AvatarInitials';
import AttendanceKpiCard from '../../components/admin/attendance/AttendanceKpiCard';
import MainAreaModalFrame from '../../components/admin/shared/MainAreaModalFrame';
import Pagination from '../../components/admin/shared/Pagination';
import SearchBar from '../../components/admin/shared/SearchBar';
import FilterSelect from '../../components/admin/shared/FilterSelect';
import ConfirmModal from '../../components/admin/shared/ConfirmModal';
import AttendanceWeeklyView from '../../components/admin/attendance/AttendanceWeeklyView';
import AttendanceMonthlyView from '../../components/admin/attendance/AttendanceMonthlyView';
import ActiveInternsManagementModal from '../../components/admin/attendance/ActiveInternsManagementModal';
import PublicHolidaysModal from '../../components/admin/attendance/PublicHolidaysModal';
import AttendanceAnalyticsSection from '../../components/admin/attendance/AttendanceAnalyticsSection';
import * as usersApi from '../../api/usersApi';
import * as adminAttendanceApi from '../../api/adminAttendanceApi';
import type { SupervisorResponseDTO } from '../../types/users';
import * as XLSX from 'xlsx';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { aggregateRangeToStats } from '../../utils/attendancePeriodStats';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function isFutureDateIso(iso: string) {
  return iso > todayIsoDate();
}

function parseTimeToMinutes(t: string) {
  const [hh, mm] = t.split(':').map((x) => Number(x));
  return hh * 60 + mm;
}

function isValidTimeHHmm(t: string) {
  if (!/^\d{2}:\d{2}$/.test(t)) return false;
  const [hh, mm] = t.split(':').map((x) => Number(x));
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

async function loadHolidaySetForRangeInclusive(fromIso: string, toIso: string): Promise<Set<string>> {
  const y1 = Number(fromIso.slice(0, 4));
  const y2 = Number(toIso.slice(0, 4));
  const years: number[] = [];
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) years.push(y);
  const responses = await Promise.all(years.map((y) => adminAttendanceApi.listPublicHolidays(y)));
  const set = new Set<string>();
  for (const r of responses) {
    for (const h of r.data ?? []) set.add(h.date);
  }
  return set;
}

function durationLabel(r: adminAttendanceApi.AdminAttendanceRowDto) {
  if (r.durationMinutes != null && r.durationMinutes >= 0) {
    const h = Math.floor(r.durationMinutes / 60);
    const m = r.durationMinutes % 60;
    return `${h}h${String(m).padStart(2, '0')}`;
  }
  if (!r.checkInAt || !r.checkOutAt) return '—';
  const a = new Date(r.checkInAt).getTime();
  const b = new Date(r.checkOutAt).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return '—';
  const mins = Math.floor((b - a) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h${String(m).padStart(2, '0')}`;
}

function AttendanceBadge({ status }: { status: adminAttendanceApi.AttendanceStatus }) {
  const map: Record<adminAttendanceApi.AttendanceStatus, { cls: string; label: string }> = {
    PRESENT: { cls: 'border border-green-300 bg-green-100 text-green-800 dark:border-green-500 dark:bg-green-800 dark:text-green-100', label: 'PRESENT' },
    ABSENT: { cls: 'border border-red-300 bg-red-100 text-red-800 dark:border-red-500 dark:bg-red-800 dark:text-red-100', label: 'ABSENT' },
    LATE: { cls: 'border border-yellow-300 bg-yellow-100 text-yellow-800 dark:border-yellow-500 dark:bg-yellow-800 dark:text-yellow-100', label: 'LATE' },
    EXCUSED: { cls: 'border border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-500 dark:bg-blue-800 dark:text-blue-100', label: 'EXCUSED' },
    HALF_DAY: { cls: 'border border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-500 dark:bg-sky-900/50 dark:text-sky-100', label: 'HALF DAY' },
    PENDING: { cls: 'border border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-700 dark:bg-orange-900/50 dark:text-orange-300', label: 'PENDING' },
    LEAVE: { cls: 'border border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-500 dark:bg-blue-800 dark:text-blue-100', label: 'LEAVE' },
    REMOTE: { cls: 'border border-cyan-300 bg-cyan-100 text-cyan-800 dark:border-cyan-500 dark:bg-cyan-800 dark:text-cyan-100', label: 'REMOTE' },
    VALIDATED: { cls: 'border border-green-300 bg-green-100 text-green-800 dark:border-green-500 dark:bg-green-800 dark:text-green-100', label: 'VALIDATED' },
  };
  const v = map[status] ?? map.PENDING;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${v.cls}`}>{v.label}</span>;
}

export default function AttendancePage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === 'dark';
  const isHrReadonly = user?.role === 'HR';
  const canManageAttendance = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR';
  const canManageHolidays = user?.role === 'ADMIN';
  const showSupervisorFilter = user?.role === 'ADMIN' || user?.role === 'HR';

  const [view, setView] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const [date, setDate] = useState(todayIsoDate());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<adminAttendanceApi.AttendanceStatus | ''>('');
  const [supervisorId, setSupervisorId] = useState<number | ''>('');

  const [supervisors, setSupervisors] = useState<SupervisorResponseDTO[]>([]);
  const [stats, setStats] = useState<adminAttendanceApi.AttendanceStatsDto | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [rows, setRows] = useState<adminAttendanceApi.AdminAttendanceRowDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);

  const [page, setPage] = useState(0);
  const pageSize = 20;

  const debouncedSearch = useDebouncedValue(search, 300);

  const [confirm, setConfirm] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void; danger?: boolean }>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
    danger: false,
  });

  const [detail, setDetail] = useState<adminAttendanceApi.AdminAttendanceRowDto | null>(null);
  const [edit, setEdit] = useState<adminAttendanceApi.AdminAttendanceRowDto | null>(null);
  const [manual, setManual] = useState<adminAttendanceApi.AdminAttendanceRowDto | null>(null);
  const [note, setNote] = useState<adminAttendanceApi.AdminAttendanceRowDto | null>(null);
  const [activeInternsOpen, setActiveInternsOpen] = useState(false);
  const [holidaysModalOpen, setHolidaysModalOpen] = useState(false);
  const [publicHolidaysList, setPublicHolidaysList] = useState<adminAttendanceApi.PublicHolidayDto[]>([]);
  const [holidayListRevision, setHolidayListRevision] = useState(0);
  const [markAllPlan, setMarkAllPlan] = useState<{
    days: { date: string; internIds: number[] }[];
    summary: string;
  } | null>(null);
  const [markAllReason, setMarkAllReason] = useState('');

  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [periodStats, setPeriodStats] = useState<adminAttendanceApi.AttendanceStatsDto | null>(null);
  const [periodStatsLoading, setPeriodStatsLoading] = useState(false);
  const [periodRefresh, setPeriodRefresh] = useState(0);
  const [dataRevision, setDataRevision] = useState(0);

  const fetchSupervisors = useCallback(() => {
    usersApi
      .getSupervisors(undefined, true, 0, 200)
      .then((r) => setSupervisors(r.data.content ?? []))
      .catch(() => {});
  }, []);

  const fetchData = useCallback(() => {
    setLoading(true);
    setStatsLoading(true);
    adminAttendanceApi
      .listCombined({
        date,
        supervisorId: supervisorId === '' ? undefined : supervisorId,
        status: status === '' ? undefined : status,
        search: debouncedSearch.trim() || undefined,
        page,
        limit: pageSize,
      })
      .then((r) => {
        setRows(r.data.records ?? []);
        setStats(r.data.stats);
        setTotalRecords(r.data.pagination?.total ?? 0);
      })
      .catch(() => {
        setRows([]);
        setStats(null);
        setTotalRecords(0);
        toast.error('Failed to load attendance');
      })
      .finally(() => {
        setLoading(false);
        setStatsLoading(false);
      });
  }, [date, supervisorId, status, debouncedSearch, page, pageSize]);

  useEffect(() => {
    fetchSupervisors();
  }, [fetchSupervisors]);

  useEffect(() => {
    const y = parseInt(date.slice(0, 4), 10);
    if (Number.isNaN(y)) return;
    adminAttendanceApi
      .listPublicHolidays(y)
      .then((r) => setPublicHolidaysList(r.data ?? []))
      .catch(() => setPublicHolidaysList([]));
  }, [date, holidayListRevision]);

  const publicHolidaySet = useMemo(() => new Set(publicHolidaysList.map((h) => h.date)), [publicHolidaysList]);
  const holidayForSelectedDay = publicHolidaysList.find((h) => h.date === date);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  useEffect(() => {
    setWeekOffset(0);
    setMonthOffset(0);
  }, [date, view]);

  const anchorDateObj = useMemo(() => parseISO(date), [date]);
  const weekStart = useMemo(
    () => startOfWeek(addWeeks(anchorDateObj, weekOffset), { weekStartsOn: 1 }),
    [anchorDateObj, weekOffset]
  );
  const weekEnd = useMemo(() => endOfWeek(weekStart, { weekStartsOn: 1 }), [weekStart]);
  const monthStart = useMemo(() => {
    const d = new Date(anchorDateObj.getFullYear(), anchorDateObj.getMonth() + monthOffset, 1);
    return startOfMonth(d);
  }, [anchorDateObj, monthOffset]);
  const monthEnd = useMemo(() => endOfMonth(monthStart), [monthStart]);

  useEffect(() => {
    if (view === 'daily') {
      setPeriodStats(null);
      setPeriodStatsLoading(false);
      return;
    }
    setPeriodStatsLoading(true);
    const from = view === 'weekly' ? format(weekStart, 'yyyy-MM-dd') : format(monthStart, 'yyyy-MM-dd');
    const to = view === 'weekly' ? format(weekEnd, 'yyyy-MM-dd') : format(monthEnd, 'yyyy-MM-dd');
    adminAttendanceApi
      .range(from, to, supervisorId === '' ? undefined : supervisorId)
      .then((r) => setPeriodStats(aggregateRangeToStats(r.data ?? [])))
      .catch(() => setPeriodStats(null))
      .finally(() => setPeriodStatsLoading(false));
  }, [view, weekStart, weekEnd, monthStart, monthEnd, supervisorId, periodRefresh]);

  useEffect(() => {
    if (isFutureDateIso(date)) {
      toast.error('Date cannot be in the future');
      setDate(todayIsoDate());
      return;
    }
    if (view !== 'daily') {
      setLoading(false);
      setStatsLoading(false);
      return;
    }
    fetchData();
  }, [date, status, supervisorId, debouncedSearch, page, fetchData, view]);

  const displayStats = view === 'daily' ? stats : periodStats;
  const displayStatsLoading = view === 'daily' ? statsLoading : periodStatsLoading;

  const kpiTitles = useMemo(() => {
    if (view === 'daily') {
      return {
        total: 'Total interns today',
        present: 'Present',
        absent: 'Absent',
        late: 'Late',
        excused: 'Excused',
        rate: 'Attendance rate %',
      };
    }
    if (view === 'weekly') {
      return {
        total: 'Total interns this week',
        present: 'Present',
        absent: 'Absent',
        late: 'Late',
        excused: 'Excused',
        rate: 'Attendance rate % (week)',
      };
    }
    return {
      total: 'Total interns this month',
      present: 'Present',
      absent: 'Absent',
      late: 'Late',
      excused: 'Excused',
      rate: 'Attendance rate % (month)',
    };
  }, [view]);

  const refreshAfterAttendanceEdit = useCallback(() => {
    if (view === 'daily') void fetchData();
    else {
      setPeriodRefresh((x) => x + 1);
      setDataRevision((x) => x + 1);
    }
  }, [view, fetchData]);

  const exportRange = useMemo(() => {
    if (view === 'daily') return { from: date, to: date, fileTag: 'day' as const };
    if (view === 'weekly') {
      return {
        from: format(weekStart, 'yyyy-MM-dd'),
        to: format(weekEnd, 'yyyy-MM-dd'),
        fileTag: 'week' as const,
      };
    }
    return {
      from: format(monthStart, 'yyyy-MM-dd'),
      to: format(monthEnd, 'yyyy-MM-dd'),
      fileTag: 'month' as const,
    };
  }, [view, date, weekStart, weekEnd, monthStart, monthEnd]);

  const exportAutoClampHint = useMemo(() => {
    const today = todayIsoDate();
    const { from, to } = exportRange;
    if (from > today) return null;
    if (to > today) {
      return `Exports automatically include only completed days through ${today} (the end of your selected range is trimmed).`;
    }
    return null;
  }, [exportRange]);

  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const pageRows = rows;

  const supervisorOptions = useMemo(
    () => supervisors.map((s) => ({ value: String(s.id), label: `${s.firstName} ${s.lastName}` })),
    [supervisors]
  );

  const markAllPresent = async () => {
    const today = todayIsoDate();
    const sup = supervisorId === '' ? undefined : supervisorId;
    const st = status === '' ? undefined : status;

    const collectDay = async (dayIso: string) => {
      try {
        const r = await adminAttendanceApi.list(dayIso, sup, st);
        const rows = r.data ?? [];
        const pending = rows.filter((row) => (row.id == null && row.status === 'PENDING') || row.status === 'ABSENT');
        const internIds = [...new Set(pending.map((p) => p.internId))];
        return internIds.length ? { date: dayIso, internIds } : null;
      } catch {
        toast.error(`Could not load roster for ${dayIso}`);
        return null;
      }
    };

    if (view === 'daily') {
      if (date > today) {
        toast.error('Cannot mark attendance for a future date.');
        return;
      }
      if (isWeekend(parseISO(date))) {
        toast.error('Weekends are not eligible. Choose a weekday.');
        return;
      }
      if (publicHolidaySet.has(date)) {
        toast.error('Public holiday — bulk marking is disabled for this day.');
        return;
      }
      const day = await collectDay(date);
      if (!day) {
        toast('No interns to mark present for this day');
        return;
      }
      setMarkAllReason('');
      setMarkAllPlan({ days: [day], summary: `Single day ${date}` });
      return;
    }

    if (view === 'weekly') {
      const fromIso = format(weekStart, 'yyyy-MM-dd');
      const toIso = format(weekEnd, 'yyyy-MM-dd');
      let holidaySet: Set<string>;
      try {
        holidaySet = await loadHolidaySetForRangeInclusive(fromIso, toIso);
      } catch {
        toast.error('Could not load public holidays for this week.');
        return;
      }
      const days = eachDayOfInterval({ start: weekStart, end: weekEnd }).filter(
        (d) =>
          !isWeekend(d) &&
          format(d, 'yyyy-MM-dd') <= today &&
          !holidaySet.has(format(d, 'yyyy-MM-dd'))
      );
      if (!days.length) {
        toast.error('No eligible weekdays in this week.');
        return;
      }
      const plan: { date: string; internIds: number[] }[] = [];
      for (const d of days) {
        const iso = format(d, 'yyyy-MM-dd');
        const part = await collectDay(iso);
        if (part) plan.push(part);
      }
      if (!plan.length) {
        toast('No interns to mark present for this week');
        return;
      }
      setMarkAllReason('');
      setMarkAllPlan({
        days: plan,
        summary: `Week of ${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM yyyy')}`,
      });
      return;
    }

    const mFrom = format(monthStart, 'yyyy-MM-dd');
    const mTo = format(monthEnd, 'yyyy-MM-dd');
    let monthHolidaySet: Set<string>;
    try {
      monthHolidaySet = await loadHolidaySetForRangeInclusive(mFrom, mTo);
    } catch {
      toast.error('Could not load public holidays for this month.');
      return;
    }
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd }).filter(
      (d) =>
        !isWeekend(d) &&
        format(d, 'yyyy-MM-dd') <= today &&
        !monthHolidaySet.has(format(d, 'yyyy-MM-dd'))
    );
    if (!days.length) {
      toast.error('No eligible weekdays in this month.');
      return;
    }
    const plan: { date: string; internIds: number[] }[] = [];
    for (const d of days) {
      const iso = format(d, 'yyyy-MM-dd');
      const part = await collectDay(iso);
      if (part) plan.push(part);
    }
    if (!plan.length) {
      toast('No interns to mark present for this month');
      return;
    }
    setMarkAllReason('');
    setMarkAllPlan({
      days: plan,
      summary: format(monthStart, 'MMMM yyyy'),
    });
  };

  const confirmMarkAllPresent = async () => {
    if (!markAllPlan) return;
    const reason = markAllReason.trim();
    if (reason.length < 3) {
      toast.error('Please enter a meaningful reason (at least 3 characters).');
      return;
    }
    try {
      let batches = 0;
      for (const { date: d, internIds } of markAllPlan.days) {
        if (!internIds.length) continue;
        await adminAttendanceApi.bulk({
          date: d,
          internIds,
          status: 'PRESENT',
          notes: `Admin bulk: Mark All Present (${d})`,
          modificationReason: reason,
        });
        batches += 1;
      }
      toast.success(batches ? `Marked present for ${batches} day(s)` : 'Nothing to update');
      setMarkAllPlan(null);
      setMarkAllReason('');
      if (view === 'daily') void fetchData();
      else {
        setPeriodRefresh((x) => x + 1);
        setDataRevision((x) => x + 1);
      }
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Bulk update failed');
    }
  };

  /** Weekly/monthly ranges often end after “today”; clamp end date so PDF/CSV/Excel always work. */
  const resolveClampedExportWindow = (): { from: string; to: string; fileTag: string } | null => {
    const { from, to, fileTag } = exportRange;
    const today = todayIsoDate();
    if (from > today) {
      toast.error('This range starts in the future. Pick today or an earlier anchor date.');
      return null;
    }
    const exportTo = to > today ? today : to;
    if (from > exportTo) {
      toast.error('Nothing to export in this range.');
      return null;
    }
    return { from, to: exportTo, fileTag };
  };

  const exportCsv = async () => {
    const win = resolveClampedExportWindow();
    if (!win) return;
    const { from, to: exportTo, fileTag } = win;
    try {
      const res = await adminAttendanceApi.exportCsv({
        from,
        to: exportTo,
        supervisorId: supervisorId === '' ? undefined : supervisorId,
        status: status === '' ? undefined : status,
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${from}_to_${exportTo}_${fileTag}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    }
  };

  const exportPdf = async () => {
    const win = resolveClampedExportWindow();
    if (!win) return;
    const { from, to: exportTo, fileTag } = win;
    try {
      const res = await adminAttendanceApi.exportPdf({
        from,
        to: exportTo,
        supervisorId: supervisorId === '' ? undefined : supervisorId,
        status: status === '' ? undefined : status,
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${from}_to_${exportTo}_${fileTag}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('PDF export failed');
    }
  };

  const exportExcel = async () => {
    const win = resolveClampedExportWindow();
    if (!win) return;
    const { from, to: exportTo, fileTag } = win;
    try {
      const r = await adminAttendanceApi.range(from, exportTo, supervisorId === '' ? undefined : supervisorId);
      let list = r.data ?? [];
      if (status) list = list.filter((x) => x.status === status);
      const data = list.map((x) => ({
        Name: `${x.firstName} ${x.lastName}`,
        'University ID': x.universityId ?? '',
        Date: x.date,
        'Check-In': x.checkInAt ? format(new Date(x.checkInAt), 'HH:mm') : '',
        'Check-Out': x.checkOutAt ? format(new Date(x.checkOutAt), 'HH:mm') : '',
        Status: x.status,
        Duration: durationLabel(x) === '—' ? '' : durationLabel(x),
        Supervisor: x.supervisorName ?? '',
        Notes: x.notes ?? '',
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
      XLSX.writeFile(wb, `attendance_${from}_to_${exportTo}_${fileTag}.xlsx`);
    } catch {
      toast.error('Excel export failed');
    }
  };

  const columns: Column<adminAttendanceApi.AdminAttendanceRowDto>[] = [
    {
      id: 'intern',
      header: 'Intern',
      render: (r) => (
        <div className="flex items-center gap-3">
          <AvatarInitials firstName={r.firstName} lastName={r.lastName} profilePhotoUrl={r.profilePhotoUrl} size="sm" />
          <div className="leading-tight">
            <div className="font-medium text-gray-800 dark:text-gray-200">{r.firstName} {r.lastName}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{r.universityId ?? '—'}</div>
          </div>
        </div>
      ),
    },
    { id: 'supervisor', header: 'Supervisor', render: (r) => <span className="text-gray-600 dark:text-gray-400">{r.supervisorName ?? '—'}</span> },
    {
      id: 'checkIn',
      header: 'Check-In',
      render: (r) => <span className="text-gray-600 dark:text-gray-400">{r.checkInAt ? format(new Date(r.checkInAt), 'HH:mm') : '—'}</span>,
      className: 'whitespace-nowrap',
    },
    {
      id: 'checkOut',
      header: 'Check-Out',
      render: (r) => <span className="text-gray-600 dark:text-gray-400">{r.checkOutAt ? format(new Date(r.checkOutAt), 'HH:mm') : '—'}</span>,
      className: 'whitespace-nowrap',
    },
    { id: 'status', header: 'Status', render: (r) => <AttendanceBadge status={r.status} /> },
    { id: 'duration', header: 'Duration', render: (r) => <span className="text-gray-600 dark:text-gray-400">{durationLabel(r)}</span> },
    {
      id: 'notes',
      header: 'Notes',
      render: (r) => {
        const n = r.notes?.trim();
        if (!n) return <span className="text-gray-600 dark:text-gray-400">—</span>;
        const short = n.length > 40 ? `${n.slice(0, 40)}…` : n;
        return (
          <span className="max-w-[260px] truncate text-gray-600 dark:text-gray-400" title={n}>
            {short}
          </span>
        );
      },
      className: 'max-w-[260px]',
    },
    {
      id: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => setDetail(r)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800" title="View">
            <Eye className="h-4 w-4" />
          </button>
          {canManageAttendance && (
            <>
              <button
                type="button"
                onClick={() => setEdit(r)}
                className="rounded p-1.5 text-gray-400 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setManual(r)}
                className="rounded p-1.5 text-gray-400 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800"
                title="Add Manual Entry"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setNote(r)}
                className="rounded p-1.5 text-gray-400 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800"
                title="Add Note"
              >
                <StickyNote className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div
      className={`min-h-full w-full space-y-6 pb-8 ${isDark ? 'bg-gray-950' : 'bg-white'}`}
    >
      <div
        className={`flex flex-col gap-6 rounded-2xl p-7 sm:flex-row sm:items-start sm:justify-between ${
          isDark
            ? 'text-white shadow-xl'
            : 'border border-gray-200 bg-gradient-to-br from-white via-sky-50/60 to-blue-50/80 text-gray-900 shadow-md'
        }`}
        style={
          isDark ? { background: 'linear-gradient(135deg, #1E3A5F 0%, #0F172A 100%)' } : undefined
        }
      >
        <div>
          <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Attendance Management
          </h1>
          <p className={`mt-1 text-sm ${isDark ? 'text-blue-200' : 'text-gray-600'}`}>
            {isHrReadonly
              ? 'Read-only attendance view.'
              : 'Monitor daily attendance, validations, and export.'}
          </p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:items-end">
          <div className="flex flex-col items-stretch gap-2 sm:items-end">
            <div className="flex flex-wrap gap-2">
              {canManageAttendance && (
                <>
                  <button
                    type="button"
                    onClick={markAllPresent}
                    className="flex items-center justify-center gap-2 rounded-[10px] bg-green-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-400"
                  >
                    <CheckCircle className="h-4 w-4 shrink-0" /> Mark All Present
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveInternsOpen(true)}
                    className={`flex items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 text-sm font-medium transition ${
                      isDark
                        ? 'border border-white/30 bg-transparent text-white hover:bg-white/10'
                        : 'border border-blue-200 bg-white text-blue-700 shadow-sm hover:bg-blue-50'
                    }`}
                  >
                    <UserCog className="h-4 w-4 shrink-0" /> Active interns
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setHolidaysModalOpen(true)}
                className={`flex items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 text-sm font-medium transition ${
                  isDark
                    ? 'border border-amber-400/40 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20'
                    : 'border border-amber-200 bg-amber-50 text-amber-900 shadow-sm hover:bg-amber-100'
                }`}
              >
                <CalendarOff className="h-4 w-4 shrink-0" /> {canManageHolidays ? 'Manage holidays' : 'View holidays'}
              </button>
            </div>
            {canManageAttendance && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportCsv}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                    isDark
                      ? 'border border-white/[0.15] bg-white/[0.08] text-white hover:bg-white/[0.15]'
                      : 'border border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50'
                  }`}
                >
                  <Download className="h-4 w-4" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={exportExcel}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                    isDark
                      ? 'border border-white/[0.15] bg-white/[0.08] text-white hover:bg-white/[0.15]'
                      : 'border border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50'
                  }`}
                >
                  <Download className="h-4 w-4" /> Export Excel
                </button>
                <button
                  type="button"
                  onClick={exportPdf}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                    isDark
                      ? 'border border-white/[0.15] bg-white/[0.08] text-white hover:bg-white/[0.15]'
                      : 'border border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50'
                  }`}
                >
                  <FileDown className="h-4 w-4" /> Export PDF
                </button>
              </div>
            )}
          </div>
          {exportAutoClampHint && (
            <p
              className={`max-w-xl text-right text-xs leading-snug ${isDark ? 'text-blue-200/80' : 'text-gray-500'}`}
            >
              {exportAutoClampHint}
            </p>
          )}
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-800">
        {(['daily', 'weekly', 'monthly'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`rounded-lg px-5 py-2 text-sm transition ${
              view === v
                ? 'bg-white font-semibold text-blue-700 shadow-sm dark:bg-gray-700 dark:text-blue-300'
                : 'font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            {v === 'daily' ? 'Daily' : v === 'weekly' ? 'Weekly' : 'Monthly'}
          </button>
        ))}
      </div>

      {view === 'daily' && isWeekend(parseISO(date)) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800 dark:border-amber-700/50 dark:bg-amber-900/20 dark:text-amber-300">
          <span className="font-semibold">Weekend</span>
          {' — '}
          Attendance is counted on weekdays (Mon–Fri) only, within each intern&apos;s contract dates. No roster is shown for Saturday or Sunday.
        </div>
      )}

      {view === 'daily' && !isWeekend(parseISO(date)) && holidayForSelectedDay && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm text-amber-900 dark:border-amber-600/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="font-semibold">Public holiday</span>
          {holidayForSelectedDay.name ? ` — ${holidayForSelectedDay.name}` : ''}
          {' — '}
          Automatic absent marking and intern check-in are disabled. Admins can still add manual attendance if needed.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <AttendanceKpiCard
          title={kpiTitles.total}
          value={displayStats?.totalInterns ?? '—'}
          icon={Users}
          accent="total"
          loading={displayStatsLoading}
        />
        <AttendanceKpiCard
          title={kpiTitles.present}
          value={displayStats?.present ?? '—'}
          icon={UserCheck}
          accent="present"
          loading={displayStatsLoading}
        />
        <AttendanceKpiCard
          title={kpiTitles.absent}
          value={displayStats?.absent ?? '—'}
          icon={UserX}
          accent="absent"
          loading={displayStatsLoading}
        />
        <AttendanceKpiCard
          title={kpiTitles.late}
          value={displayStats?.late ?? '—'}
          icon={Clock}
          accent="late"
          loading={displayStatsLoading}
        />
        <AttendanceKpiCard
          title={kpiTitles.excused}
          value={displayStats?.excused ?? '—'}
          icon={FileText}
          accent="excused"
          loading={displayStatsLoading}
        />
        <AttendanceKpiCard
          title={kpiTitles.rate}
          value={displayStats ? `${displayStats.attendanceRatePercent.toFixed(1)}%` : '—'}
          icon={CheckCircle2}
          accent="rate"
          loading={displayStatsLoading}
          ratePercent={displayStats?.attendanceRatePercent ?? null}
        />
      </div>

      <AttendanceAnalyticsSection anchorDateIso={date} supervisorId={supervisorId} />

      <div
        className={`flex flex-wrap items-center gap-3 rounded-xl p-2 transition-colors ${
          status === 'ABSENT'
            ? 'bg-red-50/90 ring-2 ring-red-200/90 dark:bg-red-950/20 dark:ring-red-800/50'
            : ''
        }`}
      >
        <div className="min-w-[220px] max-w-sm flex-1">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by intern name…" />
        </div>
        <input
          type="date"
          value={date}
          max={todayIsoDate()}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(0);
          }}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#1a56db] focus:outline-none focus:ring-1 focus:ring-[#1a56db] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        />
        {showSupervisorFilter && (
          <FilterSelect
            value={supervisorId === '' ? '' : String(supervisorId)}
            onChange={(v) => {
              setSupervisorId(v === '' ? '' : Number(v));
              setPage(0);
            }}
            options={[{ value: '', label: 'All Supervisors' }, ...supervisorOptions]}
            placeholder="Supervisor"
          />
        )}
        <FilterSelect
          value={status}
          onChange={(v) => {
            setStatus((v || '') as adminAttendanceApi.AttendanceStatus | '');
            setPage(0);
          }}
          options={[
            { value: '', label: 'All Status' },
            { value: 'PRESENT', label: 'Present' },
            { value: 'ABSENT', label: 'Absent' },
            { value: 'LATE', label: 'Late' },
            { value: 'EXCUSED', label: 'Excused' },
            { value: 'HALF_DAY', label: 'Half Day' },
          ]}
          placeholder="Status"
        />
        <button
          type="button"
          onClick={() => {
            setSearch('');
            setDate(todayIsoDate());
            setSupervisorId('');
            setStatus('');
            setPage(0);
          }}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          Reset filters
        </button>
      </div>

      {view === 'weekly' ? (
        <AttendanceWeeklyView
          supervisorId={supervisorId}
          anchorDateIso={date}
          weekOffset={weekOffset}
          onWeekOffsetChange={setWeekOffset}
          dataRevision={dataRevision}
        />
      ) : view === 'monthly' ? (
        <AttendanceMonthlyView
          supervisorId={supervisorId}
          anchorDateIso={date}
          monthOffset={monthOffset}
          onMonthOffsetChange={setMonthOffset}
          dataRevision={dataRevision}
        />
      ) : (
        <>
          <DataTable columns={columns} data={pageRows} keyExtractor={(r) => `${r.internId}-${r.date}-${r.id ?? 'new'}`} loading={loading} />
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} hasNext={page < totalPages - 1} hasPrevious={page > 0} />
          )}
        </>
      )}

      {confirm.open && (
        <ConfirmModal
          open
          onClose={() => setConfirm((c) => ({ ...c, open: false }))}
          onConfirm={confirm.onConfirm}
          title={confirm.title}
          message={confirm.message}
          confirmLabel="Confirm"
          variant={confirm.danger ? 'danger' : 'primary'}
        />
      )}

      {detail && <AttendanceDetailModal row={detail} onClose={() => setDetail(null)} />}
      {canManageAttendance && edit && (
        <AttendanceEditModal
          mode="edit"
          row={edit}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            refreshAfterAttendanceEdit();
          }}
        />
      )}
      {canManageAttendance && manual && (
        <AttendanceEditModal
          mode="manual"
          row={manual}
          onClose={() => setManual(null)}
          onSaved={() => {
            setManual(null);
            refreshAfterAttendanceEdit();
          }}
        />
      )}
      {canManageAttendance && note && (
        <AttendanceNoteModal
          row={note}
          onClose={() => setNote(null)}
          onSaved={() => {
            setNote(null);
            refreshAfterAttendanceEdit();
          }}
        />
      )}

      {canManageAttendance && activeInternsOpen && (
        <ActiveInternsManagementModal
          variant="dialog"
          open
          onClose={() => setActiveInternsOpen(false)}
          supervisorId={supervisorId === '' ? undefined : supervisorId}
          attendanceAnchorDate={date}
          onAttendanceSaved={refreshAfterAttendanceEdit}
        />
      )}

      {holidaysModalOpen && (
        <PublicHolidaysModal
          open
          onClose={() => setHolidaysModalOpen(false)}
          anchorDateIso={date}
          canEdit={canManageHolidays}
          onChanged={() => setHolidayListRevision((x) => x + 1)}
        />
      )}

      {canManageAttendance && markAllPlan && (
        <MainAreaModalFrame onBackdropClick={() => setMarkAllPlan(null)} zClass="z-[440]">
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
            <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 px-6 py-5 text-white">
              <h3 className="text-xl font-bold tracking-tight">Mark all present</h3>
              <p className="mt-1 text-sm text-emerald-100/95">Bulk update with mandatory audit reason.</p>
            </div>
            <div className="p-6">
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">{markAllPlan.summary}</span>
                <br />
                <span className="mt-2 inline-block text-slate-500 dark:text-slate-400">
                  {markAllPlan.days.length} day(s),{' '}
                  {markAllPlan.days.reduce((s, d) => s + d.internIds.length, 0)} intern slot(s).
                </span>
              </p>
              <label className="mt-5 block text-sm font-semibold text-slate-800 dark:text-slate-200">Reason for this change</label>
              <textarea
                value={markAllReason}
                onChange={(e) => setMarkAllReason(e.target.value)}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                placeholder="e.g. Bulk presence confirmed by supervisor"
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
              <button
                type="button"
                onClick={() => {
                  setMarkAllPlan(null);
                  setMarkAllReason('');
                }}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmMarkAllPresent()}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700"
              >
                Confirm
              </button>
            </div>
          </div>
        </MainAreaModalFrame>
      )}
    </div>
  );
}

function AttendanceDetailModal({ row, onClose }: { row: adminAttendanceApi.AdminAttendanceRowDto; onClose: () => void }) {
  return (
    <MainAreaModalFrame onBackdropClick={onClose} zClass="z-[430]">
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
        <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-white/90 transition hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-start gap-4 pr-10">
            <div className="rounded-2xl bg-white/15 p-0.5 shadow-inner ring-1 ring-white/20">
              <AvatarInitials firstName={row.firstName} lastName={row.lastName} profilePhotoUrl={row.profilePhotoUrl} size="lg" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100/90">Attendance detail</p>
              <h3 className="mt-1 text-xl font-bold tracking-tight">{row.firstName} {row.lastName}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-blue-100/95">
                <CalendarDays className="h-4 w-4 shrink-0 opacity-90" />
                {row.date}
              </p>
            </div>
          </div>
        </div>
        <div className="max-h-[min(60vh,520px)] overflow-y-auto p-6">
          <div className="mb-4 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="rounded-full bg-slate-100 px-3 py-1 font-medium dark:bg-slate-800">ID: {row.universityId ?? '—'}</span>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-medium dark:bg-slate-800">Supervisor: {row.supervisorName ?? '—'}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Date</div>
              <div className="mt-1.5 font-semibold text-slate-900 dark:text-white">{row.date}</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Status</div>
              <div className="mt-1.5"><AttendanceBadge status={row.status} /></div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Check-in</div>
              <div className="mt-1.5 font-semibold tabular-nums text-slate-900 dark:text-white">{row.checkInAt ? format(new Date(row.checkInAt), 'HH:mm') : '—'}</div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Check-out</div>
              <div className="mt-1.5 font-semibold tabular-nums text-slate-900 dark:text-white">{row.checkOutAt ? format(new Date(row.checkOutAt), 'HH:mm') : '—'}</div>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Notes</div>
              <div className="mt-1.5 leading-relaxed text-slate-800 dark:text-slate-200">{row.notes?.trim() ? row.notes : '—'}</div>
            </div>
            {(row.modifiedByName || row.modifiedByUserId) && (
              <div className="col-span-2 rounded-xl border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-900/40 dark:bg-blue-950/30">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-800 dark:text-blue-300">Last modified by</div>
                <div className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {row.modifiedByName ?? '—'}
                  {row.modifiedByUserId != null ? ` (id ${row.modifiedByUserId})` : ''}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </MainAreaModalFrame>
  );
}

function AttendanceEditModal({
  mode,
  row,
  onClose,
  onSaved,
}: {
  mode: 'edit' | 'manual';
  row: adminAttendanceApi.AdminAttendanceRowDto;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<adminAttendanceApi.AttendanceStatus>(row.status === 'PENDING' ? 'PRESENT' : row.status);
  const [checkInTime, setCheckInTime] = useState<string>(row.checkInAt ? format(new Date(row.checkInAt), 'HH:mm') : '');
  const [checkOutTime, setCheckOutTime] = useState<string>(row.checkOutAt ? format(new Date(row.checkOutAt), 'HH:mm') : '');
  const [notes, setNotes] = useState<string>(mode === 'manual' ? '' : (row.notes ?? ''));
  const [modificationReason, setModificationReason] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (isFutureDateIso(row.date)) {
      toast.error('Date cannot be in the future');
      return;
    }
    if (!modificationReason.trim()) {
      toast.error('A modification reason is required');
      return;
    }
    if (checkInTime && !isValidTimeHHmm(checkInTime)) {
      toast.error('Check-in time must be HH:mm');
      return;
    }
    if (checkOutTime && !isValidTimeHHmm(checkOutTime)) {
      toast.error('Check-out time must be HH:mm');
      return;
    }
    if (checkInTime && checkOutTime) {
      if (parseTimeToMinutes(checkOutTime) <= parseTimeToMinutes(checkInTime)) {
        toast.error('Check-out must be after check-in');
        return;
      }
    }

    const changed =
      status !== row.status ||
      (checkInTime || '') !== (row.checkInAt ? format(new Date(row.checkInAt), 'HH:mm') : '') ||
      (checkOutTime || '') !== (row.checkOutAt ? format(new Date(row.checkOutAt), 'HH:mm') : '');

    if ((mode === 'manual' || changed) && !notes.trim()) {
      toast.error('Additional notes are required when status or times change');
      return;
    }

    setSaving(true);
    const payload: adminAttendanceApi.UpsertAttendanceRequestDto = {
      internId: row.internId,
      date: row.date,
      status,
      excused: status === 'EXCUSED',
      checkInTime: checkInTime ? checkInTime : null,
      checkOutTime: checkOutTime ? checkOutTime : null,
      notes: notes.trim() ? notes.trim() : null,
      manualEntry: true,
      modificationReason: modificationReason.trim(),
    };

    try {
      await adminAttendanceApi.upsert(payload);
      toast.success('Saved');
      onSaved();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const inputBase =
    'mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-400/25';

  return (
    <MainAreaModalFrame onBackdropClick={onClose} zClass="z-[430]">
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
        <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-white/90 transition hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-start gap-3 pr-10">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <ClipboardPen className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100/90">
                {mode === 'manual' ? 'Manual entry' : 'Correction'}
              </p>
              <h3 className="mt-0.5 text-xl font-bold tracking-tight">
                {mode === 'manual' ? 'Add attendance' : 'Edit attendance'}
              </h3>
              <p className="mt-1 text-sm text-blue-100/95">
                {row.firstName} {row.lastName}
                <span className="mx-1.5 text-blue-200/80">·</span>
                {row.date}
              </p>
            </div>
          </div>
        </div>

        <div className="max-h-[min(65vh,560px)] overflow-y-auto px-6 py-5">
          <div className="mb-5 flex gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-950 dark:border-blue-900/50 dark:bg-blue-950/35 dark:text-blue-100">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
            <p className="leading-relaxed">
              Check-in after <strong>09:30</strong> (Africa/Kigali) is stored as <strong>LATE</strong>. From <strong>18:30</strong>, interns without a record are marked <strong>ABSENT</strong> (weekends and public holidays excluded).
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as adminAttendanceApi.AttendanceStatus)}
                className={inputBase}
              >
                {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'HALF_DAY'] as const).map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Check-in
                </label>
                <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">HH:mm</p>
                <input
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  placeholder="08:45"
                  className={`${inputBase} mt-0 tabular-nums`}
                />
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Check-out
                </label>
                <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">HH:mm</p>
                <input
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                  placeholder="17:10"
                  className={`${inputBase} mt-0 tabular-nums`}
                />
              </div>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-orange-50/40 p-4 dark:border-amber-900/40 dark:from-amber-950/40 dark:to-slate-900/60">
              <label className="text-sm font-semibold text-amber-950 dark:text-amber-200">Reason for change (required)</label>
              <textarea
                value={modificationReason}
                onChange={(e) => setModificationReason(e.target.value)}
                rows={2}
                className="mt-1.5 w-full rounded-xl border border-amber-200/90 bg-white/90 px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-500/20 dark:border-amber-800/60 dark:bg-slate-900/80 dark:text-slate-100 dark:focus:ring-amber-400/20"
                placeholder="e.g. HR correction, wrong clock-in"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Detail / notes <span className="font-normal text-slate-500 dark:text-slate-400">(required if status or times change)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className={inputBase}
                placeholder="Context for the audit log…"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </MainAreaModalFrame>
  );
}

function AttendanceNoteModal({
  row,
  onClose,
  onSaved,
}: {
  row: adminAttendanceApi.AdminAttendanceRowDto;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [notes, setNotes] = useState(row.notes ?? '');
  const [modificationReason, setModificationReason] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!notes.trim()) {
      toast.error('Note cannot be empty');
      return;
    }
    if (!modificationReason.trim()) {
      toast.error('A modification reason is required');
      return;
    }
    if (row.id == null) {
      toast.error('Create attendance first (use manual entry)');
      return;
    }
    setSaving(true);
    try {
      await adminAttendanceApi.update(row.id, {
        internId: row.internId,
        date: row.date,
        status: row.status,
        excused: row.excused,
        checkInTime: row.checkInAt ? format(new Date(row.checkInAt), 'HH:mm') : null,
        checkOutTime: row.checkOutAt ? format(new Date(row.checkOutAt), 'HH:mm') : null,
        notes: notes.trim(),
        manualEntry: row.manualEntry,
        modificationReason: modificationReason.trim(),
      });
      toast.success('Note saved');
      onSaved();
    } catch {
      toast.error('Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const noteInput =
    'mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:focus:border-blue-500';

  return (
    <MainAreaModalFrame onBackdropClick={onClose} zClass="z-[430]">
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10">
        <div className="relative bg-gradient-to-br from-slate-700 via-slate-800 to-blue-900 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-white/90 transition hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-start gap-3 pr-10">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <StickyNote className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-200/90">Attendance note</p>
              <h3 className="mt-0.5 text-xl font-bold tracking-tight">Add note</h3>
              <p className="mt-1 text-sm text-slate-200/95">
                {row.firstName} {row.lastName}
                <span className="mx-1.5 text-slate-300/80">·</span>
                {row.date}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-orange-50/40 p-4 dark:border-amber-900/40 dark:from-amber-950/40 dark:to-slate-900/60">
            <label className="text-sm font-semibold text-amber-950 dark:text-amber-200">Reason for change (required)</label>
            <textarea
              value={modificationReason}
              onChange={(e) => setModificationReason(e.target.value)}
              rows={2}
              className="mt-1.5 w-full rounded-xl border border-amber-200/90 bg-white/90 px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-500/20 dark:border-amber-800/60 dark:bg-slate-900/80 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className={noteInput}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/90 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save note'}
          </button>
        </div>
      </div>
    </MainAreaModalFrame>
  );
}
