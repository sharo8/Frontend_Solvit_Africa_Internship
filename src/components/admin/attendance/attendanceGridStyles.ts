import * as adminAttendanceApi from '../../../api/adminAttendanceApi';

const CELL_BASE =
  'mx-auto box-border flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border text-xs font-semibold transition-transform hover:z-[1] hover:scale-110 md:h-7 md:w-7';

export function statusCellClass(status: adminAttendanceApi.AttendanceStatus): string {
  switch (status) {
    case 'PRESENT':
    case 'VALIDATED':
      return `${CELL_BASE} border-green-300 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/50 dark:text-green-300`;
    case 'ABSENT':
      return `${CELL_BASE} border-red-300 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/50 dark:text-red-300`;
    case 'LATE':
      return `${CELL_BASE} border-yellow-300 bg-yellow-100 text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300`;
    case 'EXCUSED':
    case 'LEAVE':
      return `${CELL_BASE} border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-700 dark:bg-blue-900/50 dark:text-blue-300`;
    case 'HALF_DAY':
      return `${CELL_BASE} border-sky-300 bg-sky-100 text-sky-800 dark:border-sky-700 dark:bg-sky-900/50 dark:text-sky-300`;
    case 'REMOTE':
      return `${CELL_BASE} border-cyan-300 bg-cyan-100 text-cyan-800 dark:border-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300`;
    case 'PENDING':
      return `${CELL_BASE} border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-700 dark:bg-orange-900/50 dark:text-orange-300`;
    default:
      return `${CELL_BASE} border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200`;
  }
}

export const NO_DATA_CELL_CLASS =
  'mx-auto box-border h-7 w-7 cursor-pointer rounded-md border border-dashed border-gray-300 bg-transparent dark:border-gray-700';
