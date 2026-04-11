export interface AdminKpisDto {
  totalUsers: number;
  totalInterns: number;
  totalSupervisors: number;
  atRiskInterns: number;
  averageAttendanceRate: number;
  averagePerformanceScore: number;
  pendingLeaveRequests: number;
  taskCompletionRate: number;
  activeInterns: number;
  completedInternships: number;
}

export interface AttendanceTrendDto {
  date: string;
  rate: number;
}

export interface PerformanceByCohortDto {
  cohort: string;
  averageScore: number;
}

export interface TaskCompletionWeeklyDto {
  week: string;
  completed: number;
  pending: number;
  overdue: number;
}

export interface SkillDistributionDto {
  skill: string;
  averageScore: number;
}

export interface InternStatusDistributionDto {
  status: string;
  count: number;
}

export interface AttendanceHistogramDto {
  range: string;
  count: number;
}

export interface MonthlyRegistrationsDto {
  month: string;
  interns: number;
  supervisors: number;
}

export interface FeedbackScoresTrendDto {
  week: string;
  supervisorScore: number;
  selfScore: number;
  peerScore: number;
}

export interface TopPerformerDto {
  internId: number;
  name: string;
  score: number;
  attendance: number;
  tasksCompleted: number;
}
