import { useCallback, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { X, Pencil, CalendarPlus, UserMinus, ExternalLink, ClipboardCheck, Search } from 'lucide-react';
import * as usersApi from '../../../api/usersApi';
import * as adminAttendanceApi from '../../../api/adminAttendanceApi';
import type { InternResponseDTO } from '../../../types/users';
import AvatarInitials from '../shared/AvatarInitials';
import MainAreaModalFrame from '../shared/MainAreaModalFrame';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Dialog overlay vs full-width embedded page layout */
  variant?: 'dialog' | 'page';
  /** Optional filter aligned with attendance page supervisor filter */
  supervisorId?: number | null;
  /** Current date from the attendance page (YYYY-MM-DD) */
  attendanceAnchorDate: string;
  /** Refresh parent list after an attendance save */
  onAttendanceSaved?: () => void;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function isFutureDateIso(iso: string) {
  return iso > todayIso();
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

function phasePill(phase?: string | null) {
  const p = phase ?? 'NO_DATES';
  const styles: Record<string, string> = {
    ACTIVE: 'border border-green-200 bg-green-100 text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300',
    UPCOMING: 'border border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300',
    COMPLETED: 'border border-red-200 bg-red-100 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300',
    NO_DATES: 'border border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  };
  const labels: Record<string, string> = {
    ACTIVE: 'Active',
    UPCOMING: 'Upcoming',
    COMPLETED: 'Ended',
    NO_DATES: 'No dates',
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[p] ?? styles.NO_DATES}`}>
      {labels[p] ?? p}
    </span>
  );
}

function syntheticRowForIntern(u: InternResponseDTO, date: string): adminAttendanceApi.AdminAttendanceRowDto {
  return {
    id: null,
    internId: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    profilePhotoUrl: u.profilePhotoUrl,
    universityId: u.universityId,
    supervisorName: u.supervisorName,
    date,
    status: 'PENDING',
    manualEntry: false,
  };
}

export default function ActiveInternsManagementModal({
  open,
  onClose,
  variant = 'dialog',
  supervisorId,
  attendanceAnchorDate,
  onAttendanceSaved,
}: Props) {
  const [rows, setRows] = useState<InternResponseDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [edit, setEdit] = useState<InternResponseDTO | null>(null);
  const [startD, setStartD] = useState('');
  const [endD, setEndD] = useState('');
  const [extendD, setExtendD] = useState('');
  const [endEarlyD, setEndEarlyD] = useState('');
  const [saving, setSaving] = useState(false);

  const [attIntern, setAttIntern] = useState<InternResponseDTO | null>(null);
  const [attDate, setAttDate] = useState(attendanceAnchorDate.slice(0, 10));
  const [attRow, setAttRow] = useState<adminAttendanceApi.AdminAttendanceRowDto | null>(null);
  const [attLoading, setAttLoading] = useState(false);
  const [attStatus, setAttStatus] = useState<adminAttendanceApi.AttendanceStatus>('PRESENT');
  const [attCheckIn, setAttCheckIn] = useState('');
  const [attCheckOut, setAttCheckOut] = useState('');
  const [attNotes, setAttNotes] = useState('');
  const [attReason, setAttReason] = useState('');
  const [attSaving, setAttSaving] = useState(false);

  const load = useCallback(() => {
    if (variant !== 'page' && !open) return;
    setLoading(true);
    usersApi
      .getInternsOpenContract(supervisorId ?? undefined)
      .then((r) => setRows(r.data ?? []))
      .catch(() => {
        setRows([]);
        toast.error('Failed to load interns');
      })
      .finally(() => setLoading(false));
  }, [open, variant, supervisorId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (open || variant === 'page') setAttDate(attendanceAnchorDate.slice(0, 10));
  }, [open, variant, attendanceAnchorDate]);

  const filtered = search.trim()
    ? rows.filter(
        (u) =>
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(search.trim().toLowerCase()) ||
          (u.email ?? '').toLowerCase().includes(search.trim().toLowerCase())
      )
    : rows;

  const openEdit = (u: InternResponseDTO) => {
    setEdit(u);
    setStartD(u.internshipStartDate?.slice(0, 10) ?? '');
    setEndD(u.internshipEndDate?.slice(0, 10) ?? '');
    setExtendD('');
    setEndEarlyD('');
  };

  const closeEdit = () => {
    setEdit(null);
    setStartD('');
    setEndD('');
    setExtendD('');
    setEndEarlyD('');
  };

  const openAttendance = (u: InternResponseDTO) => {
    setAttIntern(u);
    setAttDate(attendanceAnchorDate.slice(0, 10));
    setAttNotes('');
    setAttReason('');
  };

  const closeAttendance = () => {
    setAttIntern(null);
    setAttRow(null);
    setAttNotes('');
    setAttReason('');
  };

  useEffect(() => {
    if (!attIntern || (!open && variant !== 'page')) {
      setAttRow(null);
      return;
    }
    setAttLoading(true);
    adminAttendanceApi
      .list(attDate, supervisorId === undefined || supervisorId === null ? undefined : supervisorId)
      .then((list) => {
        const found = (list.data ?? []).find((r) => r.internId === attIntern.id);
        const base = found ?? syntheticRowForIntern(attIntern, attDate);
        setAttRow(base);
        setAttStatus(base.status === 'PENDING' ? 'PRESENT' : base.status);
        setAttCheckIn(base.checkInAt ? format(new Date(base.checkInAt), 'HH:mm') : '');
        setAttCheckOut(base.checkOutAt ? format(new Date(base.checkOutAt), 'HH:mm') : '');
      })
      .catch(() => {
        toast.error('Could not load attendance for that date');
        const base = syntheticRowForIntern(attIntern, attDate);
        setAttRow(base);
        setAttStatus('PRESENT');
        setAttCheckIn('');
        setAttCheckOut('');
      })
      .finally(() => setAttLoading(false));
  }, [attIntern, attDate, supervisorId, open, variant]);

  const saveAttendance = async () => {
    if (!attRow || !attIntern) return;
    if (isFutureDateIso(attDate)) {
      toast.error('Date cannot be in the future');
      return;
    }
    if (!attReason.trim()) {
      toast.error('A modification reason is required');
      return;
    }
    if (attCheckIn && !isValidTimeHHmm(attCheckIn)) {
      toast.error('Check-in must be HH:mm');
      return;
    }
    if (attCheckOut && !isValidTimeHHmm(attCheckOut)) {
      toast.error('Check-out must be HH:mm');
      return;
    }
    if (attCheckIn && attCheckOut && parseTimeToMinutes(attCheckOut) <= parseTimeToMinutes(attCheckIn)) {
      toast.error('Check-out must be after check-in');
      return;
    }

    const origIn = attRow.checkInAt ? format(new Date(attRow.checkInAt), 'HH:mm') : '';
    const origOut = attRow.checkOutAt ? format(new Date(attRow.checkOutAt), 'HH:mm') : '';
    const changed =
      attStatus !== attRow.status || (attCheckIn || '') !== origIn || (attCheckOut || '') !== origOut;

    if (changed && !attNotes.trim()) {
      toast.error('Additional notes are required when status or times change');
      return;
    }

    setAttSaving(true);
    try {
      await adminAttendanceApi.upsert({
        internId: attIntern.id,
        date: attDate,
        status: attStatus,
        excused: attStatus === 'EXCUSED',
        checkInTime: attCheckIn || null,
        checkOutTime: attCheckOut || null,
        notes: attNotes.trim() || null,
        manualEntry: true,
        modificationReason: attReason.trim(),
      });
      toast.success('Attendance saved');
      closeAttendance();
      onAttendanceSaved?.();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Failed to save attendance');
    } finally {
      setAttSaving(false);
    }
  };

  if (variant !== 'page' && !open) return null;

  const shell = (
    <div
      className={
        variant === 'page'
          ? 'relative z-10 flex w-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-900'
          : 'relative z-10 flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900'
      }
    >
      <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5 dark:border-gray-800">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Active internship roster</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Interns whose contract has not ended yet. Manage dates, extend, or end early; use the clipboard to set attendance
            for the reference date on the attendance page.
          </p>
        </div>
        {variant === 'dialog' && (
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-800 dark:hover:text-gray-200"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="border-b border-gray-100 bg-white px-6 py-3 dark:border-gray-800 dark:bg-gray-900">
        <div className="relative w-full max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-transparent focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-gray-50/80 px-4 pb-4 pt-3 dark:bg-gray-950/40">
        {loading ? (
          <div className="flex min-h-[200px] items-center justify-center text-sm font-medium text-gray-500 dark:text-gray-400">
            Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white px-4 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            No interns with an open contract match this view.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Intern
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Email
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Period
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Contract
                  </th>
                  <th className="px-4 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-gray-100 transition-colors hover:bg-blue-50 dark:border-gray-800 dark:hover:bg-gray-800"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <AvatarInitials
                          firstName={u.firstName}
                          lastName={u.lastName}
                          profilePhotoUrl={u.profilePhotoUrl}
                          size="sm"
                        />
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {u.firstName} {u.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">{u.email}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-gray-600 dark:text-gray-300">
                      {u.internshipStartDate && u.internshipEndDate
                        ? `${format(parseISO(u.internshipStartDate), 'd MMM yyyy')} – ${format(parseISO(u.internshipEndDate), 'd MMM yyyy')}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">{phasePill(u.internshipStatus)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex justify-end gap-1">
                        <button
                          type="button"
                          title="Edit contract dates"
                          onClick={() => openEdit(u)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-blue-400"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Set attendance status"
                          onClick={() => openAttendance(u)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-blue-400"
                        >
                          <ClipboardCheck className="h-4 w-4" />
                        </button>
                        <a
                          href="/app/interns"
                          title="Open interns page"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-blue-400"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {variant === 'dialog' ? <MainAreaModalFrame onBackdropClick={onClose}>{shell}</MainAreaModalFrame> : shell}
      {edit && (
        <MainAreaModalFrame onBackdropClick={closeEdit} zClass="z-[460]">
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100">
              {edit.firstName} {edit.lastName}
            </h3>
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Update internship period</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600">Start</label>
                    <input
                      type="date"
                      value={startD}
                      onChange={(e) => setStartD(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-1 focus:ring-[#1a56db]/30"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">End</label>
                    <input
                      type="date"
                      value={endD}
                      onChange={(e) => setEndD(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-1 focus:ring-[#1a56db]/30"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving || !startD || !endD}
                  onClick={() => {
                    setSaving(true);
                    usersApi
                      .updateInternProfileAsAdmin(edit.id, {
                        internshipStartDate: startD,
                        internshipEndDate: endD,
                      })
                      .then(() => {
                        toast.success('Dates saved');
                        closeEdit();
                        load();
                      })
                      .catch((err: { response?: { data?: { message?: string } } }) =>
                        toast.error(err.response?.data?.message ?? 'Request failed')
                      )
                      .finally(() => setSaving(false));
                  }}
                  className="mt-3 rounded-lg bg-[#1a56db] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#1648b8] disabled:opacity-50"
                >
                  Save dates
                </button>
              </div>
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <CalendarPlus className="h-4 w-4" /> Extend
                </p>
                <input
                  type="date"
                  value={extendD}
                  onChange={(e) => setExtendD(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-emerald-200 bg-white px-2 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={saving || !extendD}
                  onClick={() => {
                    setSaving(true);
                    usersApi
                      .extendInternship(edit.id, extendD)
                      .then(() => {
                        toast.success('Extension saved');
                        closeEdit();
                        load();
                      })
                      .catch((err: { response?: { data?: { message?: string } } }) =>
                        toast.error(err.response?.data?.message ?? 'Request failed')
                      )
                      .finally(() => setSaving(false));
                  }}
                  className="mt-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  Apply extension
                </button>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                  <UserMinus className="h-4 w-4" /> End internship early
                </p>
                <input
                  type="date"
                  value={endEarlyD}
                  onChange={(e) => setEndEarlyD(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-amber-200 bg-white px-2 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-amber-900/70">Leave empty to use today’s date.</p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSaving(true);
                    usersApi
                      .completeInternshipEarly(edit.id, endEarlyD || null)
                      .then(() => {
                        toast.success('Internship end date updated');
                        closeEdit();
                        load();
                      })
                      .catch((err: { response?: { data?: { message?: string } } }) =>
                        toast.error(err.response?.data?.message ?? 'Request failed')
                      )
                      .finally(() => setSaving(false));
                  }}
                  className="mt-2 rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-amber-800 disabled:opacity-50"
                >
                  Close at this date
                </button>
              </div>
            </div>
            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeEdit}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </MainAreaModalFrame>
      )}

      {attIntern && (
        <MainAreaModalFrame onBackdropClick={closeAttendance} zClass="z-[460]">
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100">Set attendance</h3>
            <p className="mt-1 text-sm text-slate-600">
              {attIntern.firstName} {attIntern.lastName}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Date</label>
                <input
                  type="date"
                  max={todayIso()}
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Defaults to the date selected on the attendance page ({attendanceAnchorDate}).
                </p>
              </div>
              {attLoading || !attRow ? (
                <div className="py-8 text-center text-sm text-slate-500">Loading attendance…</div>
              ) : (
                <>
                  <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
                    Current record: <span className="font-semibold text-slate-800">{attRow.status}</span>
                    {attRow.id == null && ' (no row yet — will be created)'}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Status</label>
                    <select
                      value={attStatus}
                      onChange={(e) => setAttStatus(e.target.value as adminAttendanceApi.AttendanceStatus)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20"
                    >
                      {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'HALF_DAY'] as const).map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Check-in (HH:mm)</label>
                      <input
                        value={attCheckIn}
                        onChange={(e) => setAttCheckIn(e.target.value)}
                        placeholder="08:45"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Check-out (HH:mm)</label>
                      <input
                        value={attCheckOut}
                        onChange={(e) => setAttCheckOut(e.target.value)}
                        placeholder="17:10"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Reason for change (required)</label>
                    <textarea
                      value={attReason}
                      onChange={(e) => setAttReason(e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-amber-200/80 bg-amber-50/20 px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-2 focus:ring-[#1a56db]/15"
                      placeholder="Recorded for audit — who requested this and why"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Notes (required if status or times change)</label>
                    <textarea
                      value={attNotes}
                      onChange={(e) => setAttNotes(e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Optional if unchanged; required when overriding status or times"
                    />
                  </div>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeAttendance}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={attSaving || attLoading || !attRow}
                onClick={() => void saveAttendance()}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                {attSaving ? 'Saving…' : 'Save attendance'}
              </button>
            </div>
          </div>
        </MainAreaModalFrame>
      )}
    </>
  );
}
