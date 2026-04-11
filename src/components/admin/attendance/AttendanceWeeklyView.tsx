import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import {
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  isWeekend,
  parseISO,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as adminAttendanceApi from '../../../api/adminAttendanceApi';
import AvatarInitials from '../shared/AvatarInitials';
import { NO_DATA_CELL_CLASS, statusCellClass } from './attendanceGridStyles';

export default function AttendanceWeeklyView({
  supervisorId,
  anchorDateIso,
  weekOffset: weekOffsetControlled,
  onWeekOffsetChange,
  dataRevision = 0,
}: {
  supervisorId: number | '';
  anchorDateIso: string;
  /** When set with onWeekOffsetChange, week navigation is controlled by the parent (e.g. for KPI sync). */
  weekOffset?: number;
  onWeekOffsetChange?: Dispatch<SetStateAction<number>>;
  /** Increment to refetch range after bulk edits elsewhere */
  dataRevision?: number;
}) {
  const [weekOffsetInternal, setWeekOffsetInternal] = useState(0);
  const weekOffset = weekOffsetControlled ?? weekOffsetInternal;
  const setWeekOffset = onWeekOffsetChange ?? setWeekOffsetInternal;
  const [rows, setRows] = useState<adminAttendanceApi.AdminAttendanceRowDto[]>([]);
  const [loading, setLoading] = useState(true);

  const anchor = useMemo(() => parseISO(anchorDateIso), [anchorDateIso]);
  const weekStart = useMemo(
    () => startOfWeek(addWeeks(anchor, weekOffset), { weekStartsOn: 1 }),
    [anchor, weekOffset]
  );
  const weekEnd = useMemo(() => endOfWeek(weekStart, { weekStartsOn: 1 }), [weekStart]);
  const days = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd]
  );

  const fetchRange = useCallback(() => {
    setLoading(true);
    const from = format(weekStart, 'yyyy-MM-dd');
    const to = format(weekEnd, 'yyyy-MM-dd');
    adminAttendanceApi
      .range(from, to, supervisorId === '' ? undefined : supervisorId)
      .then((r) => setRows(r.data ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [weekStart, weekEnd, supervisorId]);

  useEffect(() => {
    fetchRange();
  }, [fetchRange, dataRevision]);

  const byIntern = useMemo(() => {
    const m = new Map<number, { row: adminAttendanceApi.AdminAttendanceRowDto; byDate: Map<string, adminAttendanceApi.AdminAttendanceRowDto> }>();
    for (const r of rows) {
      if (!m.has(r.internId)) {
        m.set(r.internId, { row: r, byDate: new Map() });
      }
      m.get(r.internId)!.byDate.set(r.date, r);
    }
    return m;
  }, [rows]);

  const internList = useMemo(() => Array.from(byIntern.values()), [byIntern]);
  const weekdayCount = useMemo(() => days.filter((d) => !isWeekend(d)).length, [days]);

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
          Week of {format(weekStart, 'MMM d')} – {format(weekEnd, 'MMM d, yyyy')}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="inline-flex items-center rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            className="rounded-lg border border-gray-200 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="inline-flex items-center rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      {loading ? (
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">Loading…</div>
      ) : (
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <th className="sticky left-0 z-10 border-b border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                Intern
              </th>
              {days.map((d) => (
                <th
                  key={d.toISOString()}
                  className={`border-b border-gray-200 px-2 py-2 text-center dark:border-gray-700 ${
                    isWeekend(d) ? 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600' : ''
                  }`}
                >
                  {format(d, 'EEE')}
                  <div className="font-normal text-gray-500 dark:text-gray-500">{format(d, 'd')}</div>
                </th>
              ))}
              <th className="border-b border-gray-200 px-2 py-2 text-center dark:border-gray-700">Σ</th>
            </tr>
          </thead>
          <tbody>
            {internList.map(({ row: meta, byDate }) => {
              let presentLike = 0;
              for (const d of days) {
                const iso = format(d, 'yyyy-MM-dd');
                if (isWeekend(d)) continue;
                const cell = byDate.get(iso);
                const st = cell?.status;
                if (st === 'PRESENT' || st === 'LATE' || st === 'HALF_DAY' || st === 'VALIDATED') {
                  presentLike += 1;
                }
              }
              return (
                <tr key={meta.internId} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="sticky left-0 z-10 border-r border-gray-100 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex items-center gap-2">
                      <AvatarInitials firstName={meta.firstName} lastName={meta.lastName} profilePhotoUrl={meta.profilePhotoUrl} size="sm" />
                      <div>
                        <div className="font-medium text-gray-800 dark:text-gray-200">
                          {meta.firstName} {meta.lastName}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{meta.universityId ?? '—'}</div>
                      </div>
                    </div>
                  </td>
                  {days.map((d) => {
                    const iso = format(d, 'yyyy-MM-dd');
                    const cell = byDate.get(iso);
                    const wk = isWeekend(d);
                    if (wk) {
                      return <td key={iso} className="bg-gray-100 text-center dark:bg-gray-800" />;
                    }
                    if (!cell) {
                      return (
                        <td key={iso} className="px-1 py-1 text-center align-middle">
                          <div className={NO_DATA_CELL_CLASS} title={`${meta.firstName} ${meta.lastName} · ${iso} · No record`} />
                        </td>
                      );
                    }
                    const st = cell.status;
                    return (
                      <td key={iso} className="px-1 py-1 text-center align-middle">
                        <div className={statusCellClass(st)} title={st} />
                      </td>
                    );
                  })}
                  <td className="text-center text-xs text-gray-600 dark:text-gray-400">
                    {presentLike}/{weekdayCount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {!loading && internList.length === 0 && (
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">No attendance data for this week.</div>
      )}
    </div>
  );
}
