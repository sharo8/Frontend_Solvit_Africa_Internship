import { api } from './client';

const BASE = '/admin/analytics';

export interface UsersByRoleDto {
  role: string;
  count: number;
}

export interface UserGrowthDto {
  month: string;
  newUsers: number;
}

export interface AttendanceDailyDto {
  date: string;
  present: number;
  absent: number;
  late: number;
}

export interface AttendanceRateDistributionDto {
  range: string;
  internCount: number;
}

export interface TaskStatusSummaryDto {
  status: string;
  count: number;
}

export interface TaskWeeklyTrendDto {
  week: string;
  completed: number;
  assigned: number;
}

export interface ScoreDistributionDto {
  range: string;
  count: number;
}

export interface PerformanceBySupervisorDto {
  supervisorName: string;
  avgScore: number;
  internCount: number;
}

export interface FeedbackScoresByTypeDto {
  type: string;
  avgRating: number;
  count: number;
}

export interface FeedbackMonthlyAvgDto {
  month: string;
  supervisor: number;
  self: number;
  peer: number;
}

export interface LeaveByTypeDto {
  type: string;
  count: number;
}

export interface LeaveStatusMonthlyDto {
  month: string;
  approved: number;
  rejected: number;
  pending: number;
}

export interface LearningCompletionByPathDto {
  pathName: string;
  avgCompletion: number;
  enrolledCount: number;
}

export interface AuditActionsByTypeDto {
  action: string;
  count: number;
}

export interface AuditDailyActivityDto {
  date: string;
  actions: number;
}

export const analyticsApi = {
  getUsersByRole: () => api.get<UsersByRoleDto[]>(`${BASE}/users/by-role`),
  getUserGrowth: (months = 6) => api.get<UserGrowthDto[]>(`${BASE}/users/growth`, { params: { months } }),
  getAttendanceDaily: (days = 14) => api.get<AttendanceDailyDto[]>(`${BASE}/attendance/daily`, { params: { days } }),
  getAttendanceRateDistribution: () => api.get<AttendanceRateDistributionDto[]>(`${BASE}/attendance/rate-distribution`),
  getTaskStatusSummary: () => api.get<TaskStatusSummaryDto[]>(`${BASE}/tasks/status-summary`),
  getTaskWeeklyTrend: (weeks = 6) => api.get<TaskWeeklyTrendDto[]>(`${BASE}/tasks/weekly-trend`, { params: { weeks } }),
  getPerformanceScoreDistribution: () => api.get<ScoreDistributionDto[]>(`${BASE}/performance/score-distribution`),
  getPerformanceBySupervisor: () => api.get<PerformanceBySupervisorDto[]>(`${BASE}/performance/by-supervisor`),
  getFeedbackScoresByType: () => api.get<FeedbackScoresByTypeDto[]>(`${BASE}/feedback/scores-by-type`),
  getFeedbackMonthlyAvg: (months = 6) => api.get<FeedbackMonthlyAvgDto[]>(`${BASE}/feedback/monthly-avg`, { params: { months } }),
  getLeaveByType: () => api.get<LeaveByTypeDto[]>(`${BASE}/leave/by-type`),
  getLeaveStatusMonthly: (months = 6) => api.get<LeaveStatusMonthlyDto[]>(`${BASE}/leave/status-monthly`, { params: { months } }),
  getLearningCompletionByPath: () => api.get<LearningCompletionByPathDto[]>(`${BASE}/learning/completion-by-path`),
  getAuditActionsByType: () => api.get<AuditActionsByTypeDto[]>(`${BASE}/audit/actions-by-type`),
  getAuditDailyActivity: (days = 7) => api.get<AuditDailyActivityDto[]>(`${BASE}/audit/daily-activity`, { params: { days } }),
};
