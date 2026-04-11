import { api } from './client';
import type {
  AdminKpisDto,
  AttendanceTrendDto,
  PerformanceByCohortDto,
  TaskCompletionWeeklyDto,
  SkillDistributionDto,
  InternStatusDistributionDto,
  AttendanceHistogramDto,
  MonthlyRegistrationsDto,
  FeedbackScoresTrendDto,
  TopPerformerDto,
} from '../types/dashboard';

const BASE = '/admin/dashboard';
const SUP_BASE = '/supervisor/dashboard';

/** Scoped metrics for supervisors (their interns only). Same shape as admin KPIs/charts. */
export const supervisorDashboardApi = {
  fetchKpis: () => api.get<AdminKpisDto>(`${SUP_BASE}/kpis`),

  fetchAttendanceTrend: (days = 30) =>
    api.get<AttendanceTrendDto[]>(`${SUP_BASE}/attendance-trend`, { params: { days } }),

  fetchPerformanceByCohort: () =>
    api.get<PerformanceByCohortDto[]>(`${SUP_BASE}/performance-by-cohort`),

  fetchTaskCompletionWeekly: () =>
    api.get<TaskCompletionWeeklyDto[]>(`${SUP_BASE}/task-completion-weekly`),

  fetchSkillDistribution: () => api.get<SkillDistributionDto[]>(`${SUP_BASE}/skill-distribution`),

  fetchAttendanceHistogram: (month: number, year: number) =>
    api.get<AttendanceHistogramDto[]>(`${SUP_BASE}/attendance-histogram`, { params: { month, year } }),

  fetchMonthlyRegistrations: (year: number) =>
    api.get<MonthlyRegistrationsDto[]>(`${SUP_BASE}/monthly-registrations`, { params: { year } }),

  fetchFeedbackScoresTrend: (weeks = 8) =>
    api.get<FeedbackScoresTrendDto[]>(`${SUP_BASE}/feedback-scores-trend`, { params: { weeks } }),
};

export const dashboardApi = {
  fetchKpis: () => api.get<AdminKpisDto>(`${BASE}/kpis`),

  fetchAttendanceTrend: (days = 30) =>
    api.get<AttendanceTrendDto[]>(`${BASE}/attendance-trend`, { params: { days } }),

  fetchPerformanceByCohort: () =>
    api.get<PerformanceByCohortDto[]>(`${BASE}/performance-by-cohort`),

  fetchTaskCompletionWeekly: () =>
    api.get<TaskCompletionWeeklyDto[]>(`${BASE}/task-completion-weekly`),

  fetchSkillDistribution: () =>
    api.get<SkillDistributionDto[]>(`${BASE}/skill-distribution`),

  fetchInternStatusDistribution: () =>
    api.get<InternStatusDistributionDto[]>(`${BASE}/intern-status-distribution`),

  fetchAttendanceHistogram: (month: number, year: number) =>
    api.get<AttendanceHistogramDto[]>(`${BASE}/attendance-histogram`, { params: { month, year } }),

  fetchMonthlyRegistrations: (year: number) =>
    api.get<MonthlyRegistrationsDto[]>(`${BASE}/monthly-registrations`, { params: { year } }),

  fetchFeedbackScoresTrend: (weeks = 8) =>
    api.get<FeedbackScoresTrendDto[]>(`${BASE}/feedback-scores-trend`, { params: { weeks } }),

  fetchTopPerformers: (limit = 5, sortBy?: string, search?: string) =>
    api.get<TopPerformerDto[]>(`${BASE}/top-performers`, {
      params: { limit, sortBy, search },
    }),
};
