import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  isWeekend,
  parseISO,
  startOfMonth,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as adminAttendanceApi from '../../../api/adminAttendanceApi';
import { NO_DATA_CELL_CLASS, statusCellClass } from './attendanceGridStyles';

function buildCellTitle(
  internName: string,
  iso: string,
  rec: adminAttendanceApi.AdminAttendanceRowDto | undefined
): string {
  if (!rec) {
    return `${internName} · ${iso} · No record (outside roster or not logged)`;
  }
  const inT = rec.checkInAt ? format(new Date(rec.checkInAt), 'HH:mm') : '—';
  const outT = rec.checkOutAt ? format(new Date(rec.checkOutAt), 'HH:mm') : '—';
  return `${internName} · ${iso} · ${rec.status} · In ${inT} · Out ${outT}`;
}

const LEGEND_ITEMS: { label: string; className: string }[] = [
  { label: 'Present', className: 'border border-green-300 bg-green-100 dark:bg-green-900/50' },
  { label: 'Absent', className: 'border border-red-300 bg-red-100 dark:bg-red-900/50' },
  { label: 'Late', className: 'border border-yellow-300 bg-yellow-100 dark:bg-yellow-900/50' },
  { label: 'Excused', className: 'border border-blue-300 bg-blue-100 dark:bg-blue-900/50' },
  { label: 'Half-day', className: 'border border-sky-300 bg-sky-100 dark:bg-sky-900/50' },
  { label: 'Remote', className: 'border border-cyan-300 bg-cyan-100 dark:bg-cyan-900/50' },
  { label: 'Weekend', className: 'border border-transparent bg-gray-100 dark:bg-gray-800' },
  { label: 'Pending', className: 'border border-orange-300 bg-orange-100 dark:bg-orange-900/50' },
];

export default function AttendanceMonthlyView({
  supervisorId,
  anchorDateIso,
  monthOffset: monthOffsetControlled,
  onMonthOffsetChange,
  dataRevision = 0,
}: {
  supervisorId: number | '';
  anchorDateIso: string;
  monthOffset?: number;
  onMonthOffsetChange?: Dispatch<SetStateAction<number>>;
  dataRevision?: number;
}) {
  const [monthOffsetInternal, setMonthOffsetInternal] = useState(0);
  const monthOffset = monthOffsetControlled ?? monthOffsetInternal;
  const setMonthOffset = onMonthOffsetChange ?? setMonthOffsetInternal;
  const [rows, setRows] = useState<adminAttendanceApi.AdminAttendanceRowDto[]>([]);
  const [loading, setLoading] = useState(true);

  const anchor = useMemo(() => parseISO(anchorDateIso), [anchorDateIso]);
  const monthStart = useMemo(() => {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() + monthOffset, 1);
    return startOfMonth(d);
  }, [anchor, monthOffset]);
  const monthEnd = useMemo(() => endOfMonth(monthStart), [monthStart]);
  const days = useMemo(
    () => eachDayOfInterval({ start: monthStart, end: monthEnd }),
    [monthStart, monthEnd]
  );

  const fetchRange = useCallback(() => {
    setLoading(true);
    const from = format(monthStart, 'yyyy-MM-dd');
    const to = format(monthEnd, 'yyyy-MM-dd');
    adminAttendanceApi
      .range(from, to, supervisorId === '' ? undefined : supervisorId)
      .then((r) => setRows(r.data ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [monthStart, monthEnd, supervisorId]);

  useEffect(() => {
    fetchRange();
  }, [fetchRange, dataRevision]);

  const byInternDay = useMemo(() => {
    const m = new Map<string, adminAttendanceApi.AdminAttendanceRowDto>();
    for (const r of rows) {
      m.set(`${r.internId}|${r.date}`, r);
    }
    return m;
  }, [rows]);

  const internIds = useMemo(() => {
    const s = new Set<number>();
    for (const r of rows) {
      s.add(r.internId);
    }
    return Array.from(s);
  }, [rows]);

  const dayTotals = useMemo(() => {
    const t = new Map<string, number>();
    for (const d of days) {
      const iso = format(d, 'yyyy-MM-dd');
      if (isWeekend(d)) continue;
      let c = 0;
      for (const id of internIds) {
        const rec = byInternDay.get(`${id}|${iso}`);
        const st = rec?.status;
        if (st === 'PRESENT' || st === 'LATE' || st === 'HALF_DAY' || st === 'VALIDATED') {
          c += 1;
        }
      }
      t.set(iso, c);
    }
    return t;
  }, [days, internIds, byInternDay]);

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">
          {format(monthStart, 'MMMM yyyy')}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m - 1)}
            className="inline-flex items-center rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset(0)}
            className="rounded-lg border border-gray-200 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            This month
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m + 1)}
            className="inline-flex items-center rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!loading && internIds.length > 0 && (
        <div className="mb-0 flex flex-wrap items-center gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          {LEGEND_ITEMS.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 shrink-0 rounded-[3px] ${item.className}`} aria-hidden />
              <span className="text-xs text-gray-600 dark:text-gray-400">{item.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5">
            <span
              className="h-3 w-3 shrink-0 rounded-[3px] border border-dashed border-gray-300 dark:border-gray-700"
              aria-hidden
            />
            <span className="text-xs text-gray-600 dark:text-gray-400">No data</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">Loading…</div>
      ) : (
        <table className="min-w-full border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <th className="sticky left-0 z-10 border-b border-gray-200 bg-gray-50 px-2 py-2 dark:border-gray-700 dark:bg-gray-800">
                Intern
              </th>
              {days.map((d) => (
                <th
                  key={format(d, 'yyyy-MM-dd')}
                  className={`border-b border-gray-200 px-0.5 py-1 text-center dark:border-gray-700 ${
                    isWeekend(d) ? 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600' : ''
                  }`}
                >
                  {format(d, 'd')}
                </th>
              ))}
              <th className="border-b border-gray-200 px-2 py-2 text-center dark:border-gray-700">Σ</th>
            </tr>
          </thead>
          <tbody>
            {internIds.map((internId) => {
              const sample = rows.find((r) => r.internId === internId);
              const internName = sample ? `${sample.firstName} ${sample.lastName}` : String(internId);
              let biz = 0;
              let ok = 0;
              return (
                <tr key={internId} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="sticky left-0 z-10 border-r border-gray-100 bg-white px-2 py-1 text-sm font-medium text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
                    {internName}
                  </td>
                  {days.map((d) => {
                    const iso = format(d, 'yyyy-MM-dd');
                    if (isWeekend(d)) {
                      return (
                        <td key={iso} className="bg-gray-100 dark:bg-gray-800" title="Weekend" />
                      );
                    }
                    biz += 1;
                    const rec = byInternDay.get(`${internId}|${iso}`);
                    const st = rec?.status;
                    const good = st === 'PRESENT' || st === 'LATE' || st === 'HALF_DAY' || st === 'VALIDATED';
                    if (good) ok += 1;

                    if (!rec) {
                      return (
                        <td key={iso} className="px-0.5 py-1 text-center align-middle">
                          <div className={NO_DATA_CELL_CLASS} title={buildCellTitle(internName, iso, undefined)} />
                        </td>
                      );
                    }

                    return (
                      <td key={iso} className="px-0.5 py-1 text-center align-middle">
                        <div className={statusCellClass(st ?? 'PENDING')} title={buildCellTitle(internName, iso, rec)} />
                      </td>
                    );
                  })}
                  <td className="text-center text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ok}/{biz}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-blue-50 font-semibold text-sm text-gray-700 dark:bg-blue-900/20 dark:text-gray-300">
              <td className="sticky left-0 z-10 border-t border-gray-200 bg-blue-50 px-2 py-2 dark:border-gray-700 dark:bg-blue-900/20">
                Present / day
              </td>
              {days.map((d) => {
                const iso = format(d, 'yyyy-MM-dd');
                if (isWeekend(d)) {
                  return <td key={iso} className="border-t border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800" />;
                }
                const n = dayTotals.get(iso) ?? 0;
                return (
                  <td
                    key={iso}
                    className={`border-t border-gray-200 px-1 py-2 text-center dark:border-gray-700 ${
                      n > 0 ? 'text-sm font-bold text-gray-900 dark:text-white' : 'text-sm text-gray-400 dark:text-gray-500'
                    }`}
                  >
                    {n}
                  </td>
                );
              })}
              <td className="border-t border-gray-200 dark:border-gray-700" />
            </tr>
          </tbody>
        </table>
      )}
      {!loading && internIds.length === 0 && (
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">No attendance data for this month.</div>
      )}
    </div>
  );
}
