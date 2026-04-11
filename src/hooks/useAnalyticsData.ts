import { useEffect, useState, useCallback } from 'react';
import { analyticsApi } from '../api/analyticsApi';
import type {
  UsersByRoleDto,
  UserGrowthDto,
  AttendanceDailyDto,
  AttendanceRateDistributionDto,
  TaskStatusSummaryDto,
  TaskWeeklyTrendDto,
  ScoreDistributionDto,
  PerformanceBySupervisorDto,
  FeedbackScoresByTypeDto,
  FeedbackMonthlyAvgDto,
  LeaveByTypeDto,
  LeaveStatusMonthlyDto,
  LearningCompletionByPathDto,
  AuditActionsByTypeDto,
  AuditDailyActivityDto,
} from '../api/analyticsApi';

export interface AnalyticsData {
  usersByRole: UsersByRoleDto[];
  userGrowth: UserGrowthDto[];
  attendanceDaily: AttendanceDailyDto[];
  attendanceRateDistribution: AttendanceRateDistributionDto[];
  taskStatusSummary: TaskStatusSummaryDto[];
  taskWeeklyTrend: TaskWeeklyTrendDto[];
  performanceScoreDistribution: ScoreDistributionDto[];
  performanceBySupervisor: PerformanceBySupervisorDto[];
  feedbackScoresByType: FeedbackScoresByTypeDto[];
  feedbackMonthlyAvg: FeedbackMonthlyAvgDto[];
  leaveByType: LeaveByTypeDto[];
  leaveStatusMonthly: LeaveStatusMonthlyDto[];
  learningCompletionByPath: LearningCompletionByPathDto[];
  auditActionsByType: AuditActionsByTypeDto[];
  auditDailyActivity: AuditDailyActivityDto[];
}

const emptyData: AnalyticsData = {
  usersByRole: [],
  userGrowth: [],
  attendanceDaily: [],
  attendanceRateDistribution: [],
  taskStatusSummary: [],
  taskWeeklyTrend: [],
  performanceScoreDistribution: [],
  performanceBySupervisor: [],
  feedbackScoresByType: [],
  feedbackMonthlyAvg: [],
  leaveByType: [],
  leaveStatusMonthly: [],
  learningCompletionByPath: [],
  auditActionsByType: [],
  auditDailyActivity: [],
};

export function useAnalyticsData() {
  const [data, setData] = useState<AnalyticsData>(emptyData);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      analyticsApi.getUsersByRole(),
      analyticsApi.getUserGrowth(6),
      analyticsApi.getAttendanceDaily(14),
      analyticsApi.getAttendanceRateDistribution(),
      analyticsApi.getTaskStatusSummary(),
      analyticsApi.getTaskWeeklyTrend(6),
      analyticsApi.getPerformanceScoreDistribution(),
      analyticsApi.getPerformanceBySupervisor(),
      analyticsApi.getFeedbackScoresByType(),
      analyticsApi.getFeedbackMonthlyAvg(6),
      analyticsApi.getLeaveByType(),
      analyticsApi.getLeaveStatusMonthly(6),
      analyticsApi.getLearningCompletionByPath(),
      analyticsApi.getAuditActionsByType(),
      analyticsApi.getAuditDailyActivity(7),
    ]);
    setData({
      usersByRole: results[0].status === 'fulfilled' ? results[0].value.data : [],
      userGrowth: results[1].status === 'fulfilled' ? results[1].value.data : [],
      attendanceDaily: results[2].status === 'fulfilled' ? results[2].value.data : [],
      attendanceRateDistribution: results[3].status === 'fulfilled' ? results[3].value.data : [],
      taskStatusSummary: results[4].status === 'fulfilled' ? results[4].value.data : [],
      taskWeeklyTrend: results[5].status === 'fulfilled' ? results[5].value.data : [],
      performanceScoreDistribution: results[6].status === 'fulfilled' ? results[6].value.data : [],
      performanceBySupervisor: results[7].status === 'fulfilled' ? results[7].value.data : [],
      feedbackScoresByType: results[8].status === 'fulfilled' ? results[8].value.data : [],
      feedbackMonthlyAvg: results[9].status === 'fulfilled' ? results[9].value.data : [],
      leaveByType: results[10].status === 'fulfilled' ? results[10].value.data : [],
      leaveStatusMonthly: results[11].status === 'fulfilled' ? results[11].value.data : [],
      learningCompletionByPath: results[12].status === 'fulfilled' ? results[12].value.data : [],
      auditActionsByType: results[13].status === 'fulfilled' ? results[13].value.data : [],
      auditDailyActivity: results[14].status === 'fulfilled' ? results[14].value.data : [],
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { data, loading, refetch: fetchAll };
}
