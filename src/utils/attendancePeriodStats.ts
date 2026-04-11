import { isWeekend, parseISO } from 'date-fns';
import type { AdminAttendanceRowDto, AttendanceStatsDto } from '../api/adminAttendanceApi';

/**
 * Aggregates admin range rows (Mon–Fri only) into KPIs similar to daily stats.
 */
export function aggregateRangeToStats(rows: AdminAttendanceRowDto[]): AttendanceStatsDto {
  const weekdayRows = rows.filter((r) => !isWeekend(parseISO(r.date)));
  const totalInterns = new Set(weekdayRows.map((r) => r.internId)).size;

  let present = 0;
  let absent = 0;
  let late = 0;
  let excused = 0;
  let halfDay = 0;

  for (const r of weekdayRows) {
    switch (r.status) {
      case 'PRESENT':
      case 'VALIDATED':
      case 'REMOTE':
        present += 1;
        break;
      case 'HALF_DAY':
        halfDay += 1;
        present += 1;
        break;
      case 'LATE':
        late += 1;
        break;
      case 'ABSENT':
        absent += 1;
        break;
      case 'EXCUSED':
      case 'LEAVE':
        excused += 1;
        break;
      default:
        break;
    }
  }

  const attendedSlots = present + late;
  const denom = weekdayRows.length;
  const attendanceRatePercent =
    denom > 0 ? Math.round((1000 * attendedSlots) / denom) / 10 : 0;

  return {
    date: '',
    totalInterns,
    present,
    absent,
    late,
    excused,
    halfDay,
    attendanceRatePercent,
  };
}
