import { useEffect, useState, useCallback } from 'react';
import { dashboardApi } from '../api/dashboardApi';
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

export interface DashboardData {
  kpis: AdminKpisDto | null;
  attendanceTrend: AttendanceTrendDto[];
  performanceByCohort: PerformanceByCohortDto[];
  taskCompletionWeekly: TaskCompletionWeeklyDto[];
  skillDistribution: SkillDistributionDto[];
  internStatusDistribution: InternStatusDistributionDto[];
  attendanceHistogram: AttendanceHistogramDto[];
  monthlyRegistrations: MonthlyRegistrationsDto[];
  feedbackScoresTrend: FeedbackScoresTrendDto[];
  topPerformers: TopPerformerDto[];
}

export interface DashboardFilters {
  attendanceTrendDays: number;
  histogramMonth: number;
  histogramYear: number;
  registrationsYear: number;
  feedbackWeeks: number;
  topPerformersLimit: number;
  topPerformersSortBy: string;
  topPerformersSearch: string;
}

const defaultFilters: DashboardFilters = {
  attendanceTrendDays: 30,
  histogramMonth: new Date().getMonth() + 1,
  histogramYear: new Date().getFullYear(),
  registrationsYear: new Date().getFullYear(),
  feedbackWeeks: 8,
  topPerformersLimit: 5,
  topPerformersSortBy: 'score',
  topPerformersSearch: '',
};

const emptyData: DashboardData = {
  kpis: null,
  attendanceTrend: [],
  performanceByCohort: [],
  taskCompletionWeekly: [],
  skillDistribution: [],
  internStatusDistribution: [],
  attendanceHistogram: [],
  monthlyRegistrations: [],
  feedbackScoresTrend: [],
  topPerformers: [],
};

export function useDashboardData(initialFilters?: Partial<DashboardFilters>) {
  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardFilters>({ ...defaultFilters, ...initialFilters });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const f = filters;
    try {
      const [
        kpisRes,
        attendanceTrendRes,
        performanceByCohortRes,
        taskCompletionRes,
        skillDistRes,
        internStatusRes,
        histogramRes,
        monthlyRegRes,
        feedbackTrendRes,
        topPerformersRes,
      ] = await Promise.allSettled([
        dashboardApi.fetchKpis(),
        dashboardApi.fetchAttendanceTrend(f.attendanceTrendDays),
        dashboardApi.fetchPerformanceByCohort(),
        dashboardApi.fetchTaskCompletionWeekly(),
        dashboardApi.fetchSkillDistribution(),
        dashboardApi.fetchInternStatusDistribution(),
        dashboardApi.fetchAttendanceHistogram(f.histogramMonth, f.histogramYear),
        dashboardApi.fetchMonthlyRegistrations(f.registrationsYear),
        dashboardApi.fetchFeedbackScoresTrend(f.feedbackWeeks),
        dashboardApi.fetchTopPerformers(
          f.topPerformersLimit,
          f.topPerformersSortBy || undefined,
          f.topPerformersSearch || undefined
        ),
      ]);

      setData({
        kpis: kpisRes.status === 'fulfilled' ? kpisRes.value.data : null,
        attendanceTrend: attendanceTrendRes.status === 'fulfilled' ? attendanceTrendRes.value.data : [],
        performanceByCohort: performanceByCohortRes.status === 'fulfilled' ? performanceByCohortRes.value.data : [],
        taskCompletionWeekly: taskCompletionRes.status === 'fulfilled' ? taskCompletionRes.value.data : [],
        skillDistribution: skillDistRes.status === 'fulfilled' ? skillDistRes.value.data : [],
        internStatusDistribution: internStatusRes.status === 'fulfilled' ? internStatusRes.value.data : [],
        attendanceHistogram: histogramRes.status === 'fulfilled' ? histogramRes.value.data : [],
        monthlyRegistrations: monthlyRegRes.status === 'fulfilled' ? monthlyRegRes.value.data : [],
        feedbackScoresTrend: feedbackTrendRes.status === 'fulfilled' ? feedbackTrendRes.value.data : [],
        topPerformers: topPerformersRes.status === 'fulfilled' ? topPerformersRes.value.data : [],
      });
      const failures = [
        kpisRes.status === 'rejected' && 'KPIs',
        attendanceTrendRes.status === 'rejected' && 'Attendance trend',
        performanceByCohortRes.status === 'rejected' && 'Performance by cohort',
        taskCompletionRes.status === 'rejected' && 'Task completion',
        skillDistRes.status === 'rejected' && 'Skill distribution',
        internStatusRes.status === 'rejected' && 'Intern status',
        histogramRes.status === 'rejected' && 'Histogram',
        monthlyRegRes.status === 'rejected' && 'Monthly registrations',
        feedbackTrendRes.status === 'rejected' && 'Feedback trend',
        topPerformersRes.status === 'rejected' && 'Top performers',
      ].filter(Boolean);
      if (failures.length === 10) setError('Failed to load dashboard data.');
      else if (failures.length > 0) setError(`Some data failed: ${failures.join(', ')}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const updateFilters = useCallback((next: Partial<DashboardFilters>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  }, []);

  return { data, loading, error, filters, updateFilters, refetch: fetchAll };
}
