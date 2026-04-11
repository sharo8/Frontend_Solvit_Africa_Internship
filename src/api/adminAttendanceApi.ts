import { api } from './client';

export type AttendanceStatus =
  | 'PENDING'
  | 'PRESENT'
  | 'ABSENT'
  | 'LATE'
  | 'EXCUSED'
  | 'HALF_DAY'
  | 'LEAVE'
  | 'REMOTE'
  | 'VALIDATED';

export interface AdminAttendanceRowDto {
  id: number | null;
  internId: number;
  firstName: string;
  lastName: string;
  profilePhotoUrl?: string | null;
  universityId?: string | null;
  supervisorId?: number | null;
  supervisorName?: string | null;
  date: string; // YYYY-MM-DD
  checkInAt?: string | null; // ISO instant
  checkOutAt?: string | null; // ISO instant
  status: AttendanceStatus;
  durationMinutes?: number | null;
  excused?: boolean;
  excuseReason?: string | null;
  notes?: string | null;
  manualEntry: boolean;
  modifiedByUserId?: number | null;
  modifiedByName?: string | null;
}

export interface AttendanceStatsDto {
  date: string;
  totalInterns: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  halfDay: number;
  attendanceRatePercent: number;
}

export interface PaginationDto {
  total: number;
  page: number;
  limit: number;
}

export interface AttendanceListResponseDto {
  records: AdminAttendanceRowDto[];
  stats: AttendanceStatsDto;
  pagination: PaginationDto;
}

export interface UpsertAttendanceRequestDto {
  internId: number;
  date: string; // YYYY-MM-DD
  checkInTime?: string | null; // HH:mm
  checkOutTime?: string | null; // HH:mm
  status?: AttendanceStatus;
  excused?: boolean;
  excuseReason?: string | null;
  notes?: string | null;
  manualEntry?: boolean | null;
  /** Required for admin create/update — stored with user id in notes. */
  modificationReason?: string | null;
}

export interface BulkAttendanceRequestDto {
  date: string;
  internIds?: number[];
  status: AttendanceStatus;
  notes?: string;
  modificationReason: string;
}

export interface AttendanceDailyTrendDto {
  date: string;
  totalInterns: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendanceRatePercent: number;
}

export interface AttendanceInternSummaryDto {
  internId: number;
  firstName: string;
  lastName: string;
  supervisorName?: string | null;
  contractPhase: string;
  expectedWorkdays: number;
  countedPresentDays: number;
  attendanceRatePercent: number;
}

export interface AttendanceAnalyticsResponseDto {
  dailyTrend: AttendanceDailyTrendDto[];
  byIntern: AttendanceInternSummaryDto[];
  statusHistogram: Partial<Record<AttendanceStatus | string, number>>;
}

export interface PublicHolidayDto {
  id: number;
  date: string;
  name?: string | null;
}

const BASE = '/attendance';

export function listPublicHolidays(year?: number) {
  return api.get<PublicHolidayDto[]>(`${BASE}/public-holidays`, { params: year != null ? { year } : {} });
}

export function createPublicHoliday(body: { date: string; name?: string | null }) {
  return api.post<PublicHolidayDto>(`${BASE}/public-holidays`, body);
}

export function deletePublicHoliday(id: number) {
  return api.delete<void>(`${BASE}/public-holidays/${id}`);
}

/** Legacy: list without pagination (server returns array when combined=false). */
export function list(date: string, supervisorId?: number, status?: AttendanceStatus) {
  return api.get<AdminAttendanceRowDto[]>(BASE, {
    params: { date, supervisorId, status, combined: false },
  });
}

/** Combined list + KPI stats + pagination (spec). */
export function listCombined(params: {
  date: string;
  supervisorId?: number;
  status?: AttendanceStatus;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return api.get<AttendanceListResponseDto>(BASE, {
    params: { ...params, combined: true },
  });
}

export function stats(date: string, supervisorId?: number) {
  return api.get<AttendanceStatsDto>(`${BASE}/stats`, { params: { date, supervisorId } });
}

/** Upsert by intern + date (POST). */
export function upsert(payload: UpsertAttendanceRequestDto) {
  return api.post(BASE, payload);
}

export function create(payload: UpsertAttendanceRequestDto) {
  return upsert(payload);
}

export function update(id: number, payload: UpsertAttendanceRequestDto) {
  return api.put(`${BASE}/${id}`, payload);
}

export function patch(id: number, payload: UpsertAttendanceRequestDto) {
  return api.patch(`${BASE}/${id}`, payload);
}

export function remove(id: number) {
  return api.delete(`${BASE}/${id}`);
}

export function bulk(payload: BulkAttendanceRequestDto) {
  return api.post<AdminAttendanceRowDto[]>(`${BASE}/bulk`, payload);
}

export function range(from: string, to: string, supervisorId?: number) {
  return api.get<AdminAttendanceRowDto[]>(`${BASE}/range`, { params: { from, to, supervisorId } });
}

export function internHistory(internId: number, month: number, year: number) {
  return api.get(`${BASE}/intern/${internId}`, { params: { month, year } });
}

export function exportCsv(params: {
  from: string;
  to: string;
  supervisorId?: number;
  status?: AttendanceStatus;
}) {
  return api.get(`${BASE}/export`, { params: { ...params, format: 'csv' }, responseType: 'blob' });
}

export function exportPdf(params: {
  from: string;
  to: string;
  supervisorId?: number;
  status?: AttendanceStatus;
}) {
  return api.get(`${BASE}/export`, { params: { ...params, format: 'pdf' }, responseType: 'blob' });
}

export function analytics(params: {
  from: string;
  to: string;
  supervisorId?: number;
  includeCompleted?: boolean;
}) {
  return api.get<AttendanceAnalyticsResponseDto>(`${BASE}/analytics`, {
    params: {
      from: params.from,
      to: params.to,
      supervisorId: params.supervisorId,
      includeCompleted: params.includeCompleted ?? true,
    },
  });
}
