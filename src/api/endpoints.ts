import { api } from './client';
import type {
  User,
  InternProfile,
  Task,
  LeaveRequest,
  Feedback,
  Notification,
  PerformanceScore,
  Announcement,
  Project,
  ProjectGroup,
} from '../types';
import type {
  EvaluationDTO,
  CreateEvaluationPayload,
  UpdateEvaluationDraftPayload,
  EvaluationStatus,
  EvaluationType,
} from '../types/evaluations';
import type { Role } from '../types';

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  verifyOtp: (email: string, otp: string, otpType?: string) =>
    api.post('/auth/verify-otp', { email, otp, otpType: otpType || 'LOGIN' }),
  register: (data: { email: string; password: string; firstName: string; lastName: string; role: string; universityId?: string }) =>
    api.post('/auth/register', data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    api.post('/auth/reset-password', { token, newPassword }),
  resendOtp: (email: string, otpType?: string) =>
    api.post('/auth/resend-otp', { email, otpType: otpType || 'LOGIN' }),
  confirmFirstLoginKnowPassword: () =>
    api.post<{ message: string }>('/auth/first-login/confirm-know-password'),
  setPasswordFirstLogin: (newPassword: string, confirmPassword: string) =>
    api.post<{ message: string }>('/auth/first-login/set-password', { newPassword, confirmPassword }),
};

export const filesApi = {
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<{ url: string; filename: string }>('/files/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const usersApi = {
  me: () => api.get<User>('/users/me'),
  updateMe: (data: Record<string, unknown>) => api.patch<User>('/users/me', data),
  getById: (id: number) => api.get<User>(`/users/${id}`),
  setProfilePhoto: (profilePhotoUrl: string) =>
    api.patch<User>('/users/me/profile-photo', { profilePhotoUrl }),
  uploadProfilePhoto: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<{ url: string; user: User }>('/users/me/profile-photo/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const internProfileApi = {
  getMe: () => api.get<InternProfile>('/intern-profiles/me'),
  updateMe: (data: Partial<InternProfile>) => api.put<InternProfile>('/intern-profiles/me', data),
  getBySupervisor: (supervisorId: number) =>
    api.get<InternProfile[]>(`/intern-profiles/supervisor/${supervisorId}`),
};

/** Dynamic JWT QR per intern ({@code /api/attendance/qr/*}) — separate from daily office HMAC QR. */
export type DynamicQrTokenResponse = {
  token: string;
  expiresAt: number;
  firstName: string;
  lastName: string;
  internId: number;
};

export type DynamicQrScanResult = {
  action: string;
  internId: number;
  internName: string;
  time: string;
  status: string;
  lateMinutes?: number | null;
  durationMinutes?: number | null;
  message: string;
};

export type AttendanceLocationDto = {
  id?: number;
  name: string;
  address?: string;
  checkInStartTime?: string | null;
  checkInDeadline?: string | null;
  checkOutDeadline?: string | null;
  expectedHoursPerDay?: number | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  active?: boolean;
};

export type AttendanceQrRecordDto = {
  id: number;
  internName: string;
  date: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  durationMinutes?: number | null;
  status?: string | null;
  lateMinutes?: number | null;
  locationName?: string | null;
  scannedByName?: string | null;
};

export type QrDailyLimitsDto = {
  downloadsUsed: number;
  downloadsLimit: number;
  copiesUsed: number;
  copiesLimit: number;
  downloadsRemaining: number;
  copiesRemaining: number;
  generationsUsed?: number;
  generationsLimit?: number;
  generationsRemaining?: number;
  bonusGenerationsTotal?: number;
  baseGenerationLimit?: number;
  effectiveGenerationLimit?: number;
  /** NONE | PENDING | REJECTED */
  extraAccessRequestStatus?: string;
  canRequestExtraAccess?: boolean;
  supervisorAssigned?: boolean;
};

export type QrExtraAccessRequestItemDto = {
  id: number;
  internId: number;
  internName: string;
  requestDate: string;
  status: string;
  message: string | null;
  createdAt: string;
};

export type SupervisorContactDto = {
  supervisorName: string | null;
  supervisorEmail: string | null;
  available: boolean;
};

export type InternDynamicQrStatsDto = {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  attendanceRate: number;
  avgDurationMinutes: number;
};

export const attendanceApi = {
  checkIn: (body?: { latitude?: string; longitude?: string; location?: string }) =>
    api.post('/attendances/check-in', body || {}),
  checkInQr: (body: { token: string; latitude?: string; longitude?: string; location?: string }) =>
    api.post('/attendances/check-in-qr', body),
  checkOut: (body?: { latitude?: string; longitude?: string; location?: string }) =>
    api.post('/attendances/check-out', body || {}),
  getMe: (start: string, end: string) =>
    api.get('/attendances/me', { params: { start, end } }),
  getByDate: (date: string) => api.get(`/attendances/me/date/${date}`),
  validate: (id: number) => api.post(`/attendances/${id}/validate`),
  qrTokenToday: () => api.get<{ date: string; token: string }>('/attendances/qr-token/today'),
  /** Per-intern rotating JWT QR + supervisor scan (Redis-backed). */
  dynamicQr: {
    getMyQrToken: () => api.get<DynamicQrTokenResponse>('/attendance/qr/my-qr-token'),
    scan: (body: { token: string; locationId?: number | null; latitude?: number; longitude?: number }) =>
      api.post<DynamicQrScanResult>('/attendance/qr/scan', body),
    myHistory: (params?: { from?: string; to?: string; page?: number; size?: number }) =>
      api.get<{ content: AttendanceQrRecordDto[]; totalElements: number }>('/attendance/qr/my-history', {
        params,
      }),
    myStats: (params?: { from?: string; to?: string }) =>
      api.get<InternDynamicQrStatsDto>('/attendance/qr/my-stats', { params }),
    dailyLimits: () => api.get<QrDailyLimitsDto>('/attendance/qr/daily-limits'),
    trackDownload: () => api.post<QrDailyLimitsDto>('/attendance/qr/track-download'),
    trackTokenCopy: () => api.post<QrDailyLimitsDto>('/attendance/qr/track-token-copy'),
    supervisorContact: () => api.get<SupervisorContactDto>('/attendance/qr/supervisor-contact'),
    supervisorView: (params?: { internId?: number; date?: string; status?: string; page?: number; size?: number }) =>
      api.get<{ content: AttendanceQrRecordDto[]; totalElements: number }>('/attendance/qr/my-interns', { params }),
    locations: () => api.get<AttendanceLocationDto[]>('/attendance/qr/locations'),
    createLocation: (dto: AttendanceLocationDto) =>
      api.post<AttendanceLocationDto>('/attendance/qr/locations', dto),
    requestExtraAccess: (body?: { message?: string }) =>
      api.post<void>('/attendance/qr/extra-access/request', body ?? {}),
    pendingExtraAccess: () => api.get<QrExtraAccessRequestItemDto[]>('/attendance/qr/extra-access/pending'),
    resolveExtraAccess: (id: number, body: { approve: boolean; bonusGenerations?: number }) =>
      api.post<void>(`/attendance/qr/extra-access/${id}/resolve`, body),
  },
};

export const tasksApi = {
  listMe: (page = 0, size = 20) =>
    api.get<{ content: Task[]; totalElements: number }>('/tasks/me', { params: { page, size } }),
  getById: (id: number) => api.get<Task>(`/tasks/${id}`),
  list: (params: { status?: string; assignedTo?: number; projectId?: number; page?: number; size?: number } = {}) =>
    api.get<{ content: Task[]; totalElements: number; totalPages?: number }>('/tasks', { params }),
  create: (payload: {
    title: string;
    description?: string;
    instructions?: string;
    estimatedHours?: number;
    evidenceType?: string;
    dueDate?: string;
    priority: string;
    assigneeId?: number;
    projectId: number;
    supervisorId: number;
    assignmentMode?: 'INDIVIDUAL' | 'GROUP_COHORT';
    groupId?: number;
    dependsOnTaskId?: number;
  }) => api.post<{ tasks: Task[] }>('/tasks', payload),
  update: (id: number, payload: { progressPercent?: number; feedbackNote?: string; description?: string; dueDate?: string; priority?: string; projectId?: number | null; title?: string }) =>
    api.put<Task>(`/tasks/${id}`, payload),
  patchStatus: (id: number, payload: { status: string; feedbackNote?: string; completionEvidence?: string; evidenceUrl?: string; evidenceNotes?: string }) =>
    api.patch<Task>(`/tasks/${id}/status`, payload),
  updateProgress: (id: number, body: { progressPercent: number; completionEvidence?: string }) =>
    api.patch<Task>(`/tasks/${id}/progress`, body),
  logTime: (id: number, additionalSeconds: number) =>
    api.patch<Task>(`/tasks/${id}/time-log`, { additionalSeconds }),
  validate: (id: number) => api.post<Task>(`/tasks/${id}/validate`),
  reject: (id: number, reason: string) => api.post<Task>(`/tasks/${id}/reject`, { reason }),
  delete: (id: number) => api.delete(`/tasks/${id}`),
  stats: () =>
    api.get<{
      total: number;
      inProgress: number;
      inReview?: number;
      validated?: number;
      completed: number;
      overdue: number;
      notStarted: number;
    }>('/tasks/stats'),
  /** ADMIN only — raw DB row counts when the task list is empty */
  diagnosticsSummary: () =>
    api.get<{ tasksTableRowCount: number; activeTrueCount: number; hint: string }>('/tasks/diagnostics/summary'),
};

export const leaveApi = {
  listMe: (page = 0, size = 20) =>
    api.get<{ content: LeaveRequest[]; totalElements: number }>('/leave-requests/me', { params: { page, size } }),
  /** ADMIN / HR — optional status filter (PENDING, APPROVED, REJECTED, CANCELLED). Omit for all. */
  listStaff: (params?: { status?: string; page?: number; size?: number }) =>
    api.get<{ content: LeaveRequest[]; totalElements: number }>('/leave-requests', {
      params: { page: params?.page ?? 0, size: params?.size ?? 100, ...(params?.status ? { status: params.status } : {}) },
    }),
  pending: (page = 0, size = 20) =>
    api.get<{ content: LeaveRequest[]; totalElements: number }>('/leave-requests/pending', { params: { page, size } }),
  create: (data: { leaveType: string; startDate: string; endDate: string; reason?: string }) =>
    api.post<LeaveRequest>('/leave-requests', data),
  approve: (id: number) => api.post<LeaveRequest>(`/leave-requests/${id}/approve`),
  reject: (id: number, reason?: string) => api.post<LeaveRequest>(`/leave-requests/${id}/reject`, { reason }),
};

export const feedbackApi = {
  listMe: (page = 0) =>
    api.get<{ content: Feedback[] }>('/feedbacks/me', { params: { page, size: 20 } }),
  listSent: (page = 0) =>
    api.get<{ content: Feedback[]; totalElements: number }>('/feedbacks/sent', { params: { page, size: 20 } }),
  listReceivedBySupervisor: (page = 0) =>
    api.get<{ content: Feedback[]; totalElements: number }>('/feedbacks/history/received', { params: { page, size: 20 } }),
  create: (data: {
    intern: { id: number };
    feedbackType: string;
    ratingScore?: number;
    comment?: string;
    taskId?: number;
    structuredRatings?: string;
    anonymous?: boolean;
  }) =>
    api.post<Feedback>('/feedbacks', data),
  acknowledge: (id: number) => api.post<Feedback>(`/feedbacks/${id}/acknowledge`),
  summary: (internId: number, from?: string, to?: string) =>
    api.get('/feedbacks/summary/' + internId, { params: { from, to } }),
  summaryMe: (from?: string, to?: string) =>
    api.get('/feedbacks/summary/me', { params: { from, to } }),
  exportSummaryPdf: (internId: number, from?: string, to?: string) =>
    api.get('/feedbacks/summary/' + internId + '/export/pdf', { params: { from, to }, responseType: 'blob' }),
  exportMySummaryPdf: (from?: string, to?: string) =>
    api.get('/feedbacks/summary/me/export/pdf', { params: { from, to }, responseType: 'blob' }),
};

export interface MessageContact {
  id: number;
  firstName: string;
  lastName: string;
  role: Role;
  profilePhotoUrl?: string | null;
}

export interface MessageItem {
  id: number;
  content: string;
  createdAt: string;
  updatedAt?: string | null;
  readAt?: string | null;
  sender?: { id: number; firstName?: string; lastName?: string };
  receiver?: { id: number; firstName?: string; lastName?: string };
}

export const messagesApi = {
  contacts: () => api.get<MessageContact[]>('/messages/contacts'),
  conversation: (otherUserId: number, page = 0, size = 100) =>
    api.get<{ content: MessageItem[] }>('/messages/conversation/' + otherUserId, { params: { page, size } }),
  send: (receiverId: number, content: string) => api.post<MessageItem>('/messages', { receiverId, content }),
  update: (id: number, content: string) =>
    api.patch<MessageItem>('/messages/' + id, { content }),
  delete: (id: number) => api.delete('/messages/' + id),
  unreadCount: () => api.get<{ count: number }>('/messages/unread/count'),
  markRead: (id: number) => api.post('/messages/' + id + '/read'),
};

export const notificationsApi = {
  list: (page = 0, size = 50) => api.get<{ content: Notification[] }>('/notifications', { params: { page, size } }),
  unread: (page = 0) => api.get<{ content: Notification[] }>('/notifications/unread', { params: { page, size: 50 } }),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread/count'),
  markRead: (id: number) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post<{ markedCount: number }>('/notifications/read-all'),
};

export const dashboardApi = {
  kpis: () => api.get<Record<string, unknown>>('/dashboard/kpis'),
};

export const announcementsApi = {
  listVisible: (page = 0) =>
    api.get<{ content: Announcement[]; totalElements: number }>('/announcements', { params: { page, size: 20 } }),
  listAdmin: (page = 0) =>
    api.get<{ content: Announcement[]; totalElements: number }>('/announcements/admin', { params: { page, size: 20 } }),
  create: (body: { title: string; content?: string; targetRole?: 'INTERN' | 'SUPERVISOR' | 'HR' | null; pinned?: boolean }) =>
    api.post<Announcement>('/announcements', body),
  update: (id: number, body: { title: string; content?: string; targetRole?: 'INTERN' | 'SUPERVISOR' | 'HR' | null; pinned?: boolean }) =>
    api.put<Announcement>(`/announcements/${id}`, body),
  remove: (id: number) => api.delete(`/announcements/${id}`),
  visibleCount: () => api.get<{ count: number }>('/announcements/visible/count'),
};

export const performanceApi = {
  listMe: (limit = 10) => api.get<PerformanceScore[]>('/performance-scores/me', { params: { limit } }),
  atRisk: () => api.get<PerformanceScore[]>('/performance-scores/at-risk'),
};

export const auditApi = {
  myLogs: (page = 0, size = 50) => api.get('/audit/me', { params: { page, size } }),
  byEntity: (entityType: string, entityId: number, page = 0, size = 20) =>
    api.get(`/audit/entity/${entityType}/${entityId}`, { params: { page, size } }),
};

export const sidebarApi = {
  badges: () => api.get<{ pendingLeave: number; unreadMessages: number; unreadNotifications: number }>('/admin/sidebar/badges'),
};

export const aiApi = {
  summary: () =>
    api.get<{
      feedbackAnalyzed: number;
      positiveCount: number;
      negativeCount: number;
      neutralCount: number;
      averageSentimentScore: number;
    }>('/admin/ai/summary'),
  feedbackTrend: (months = 6) =>
    api.get<{ period: string; averageSentiment: number; count: number }[]>('/admin/ai/feedback-trend', { params: { months } }),
  atRisk: () =>
    api.get<{ internId: number; name: string; overallScore?: number; peerPercentile?: number; periodValue?: string }[]>(
      '/admin/ai/at-risk'
    ),
  peerComparison: (internId: number) =>
    api.get<{
      internId: number;
      internName: string;
      compositeScore: number;
      cohortAverage: number;
      peerPercentile: number;
      identifiedGaps: string[];
      earlyWarnings?: string[];
    }>(`/admin/ai/peer-comparison/${internId}`),
  performanceEvaluation: (internId: number) =>
    api.get<{
      internId: number;
      internName: string;
      attendanceScore: number;
      taskCompletionScore: number;
      skillDevelopmentScore: number;
      engagementScore: number;
      compositeScore: number;
      riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
      skillGaps: string[];
      recommendations: string[];
      cohortAvgAttendance?: number;
      cohortAvgTasks?: number;
      cohortAvgSkills?: number;
      cohortAvgEngagement?: number;
      earlyWarnings?: string[];
      modelSummary?: string;
    }>(`/admin/ai/performance-evaluation/${internId}`),
  performanceEvaluations: () =>
    api.get<
      {
        internId: number;
        internName: string;
        attendanceScore: number;
        taskCompletionScore: number;
        skillDevelopmentScore: number;
        engagementScore: number;
        compositeScore: number;
        riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
        skillGaps: string[];
        recommendations: string[];
        cohortAvgAttendance?: number;
        cohortAvgTasks?: number;
        cohortAvgSkills?: number;
        cohortAvgEngagement?: number;
        earlyWarnings?: string[];
        modelSummary?: string;
      }[]
    >('/admin/ai/performance-evaluations'),
  recomputeScores: () => api.post<{ internsUpdated: number }>('/admin/ai/recompute-scores'),
};

export type InternRecordV1 = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'SUSPENDED';
  preferredLanguage: 'EN' | 'FR' | 'KI';
  user?: { id: number };
  supervisor?: { id: number; firstName?: string; lastName?: string };
};

export type AiPerformanceScoreRecordV1 = {
  id: number;
  weekNumber: number;
  finalScore: number;
  grade: 'EXCELLENT' | 'GOOD' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT' | 'FAILING';
  prediction: 'ON_TRACK' | 'AT_RISK' | 'CRITICAL';
  predictionConfidence: number;
  scoreTrend?: 'IMPROVING' | 'STABLE' | 'DECLINING';
  scoreChange?: number;
  computedAt: string;
};

export const aiV1Api = {
  interns: (params?: { supervisorId?: number; status?: string }) =>
    api.get<InternRecordV1[]>('/v1/interns', { params }),
  internById: (internRecordId: number) => api.get<InternRecordV1>(`/v1/interns/${internRecordId}`),
  scoreLatest: (internRecordId: number) => api.get<AiPerformanceScoreRecordV1 | null>(`/v1/ai/scores/${internRecordId}`),
  scoreHistory: (internRecordId: number, weeks = 12) =>
    api.get<AiPerformanceScoreRecordV1[]>(`/v1/ai/scores/${internRecordId}/history`, { params: { weeks } }),
  computeScore: (internRecordId: number) => api.post<AiPerformanceScoreRecordV1>(`/v1/ai/scores/${internRecordId}/compute`),
};

export interface AdminLearningPathRow {
  id: number;
  title: string;
  description?: string;
  progressPercent?: number;
  recommendedFromSkillGap?: boolean;
  externalUrl?: string;
  user?: { id: number; firstName?: string; lastName?: string; email?: string };
}

export const adminLearningPathsApi = {
  list: (page = 0, size = 20) =>
    api.get<{ content: AdminLearningPathRow[]; totalElements: number; totalPages: number }>('/admin/learning-paths', {
      params: { page, size },
    }),
  create: (
    userId: number,
    body: { title: string; description?: string; externalUrl?: string; recommendedFromSkillGap?: boolean }
  ) => api.post<AdminLearningPathRow>('/admin/learning-paths', body, { params: { userId } }),
  delete: (id: number) => api.delete(`/admin/learning-paths/${id}`),
  recommendations: (userId: number) =>
    api.get<{ skillGap: string; title: string; description: string; externalUrl: string }[]>(
      '/admin/learning-paths/recommendations',
      { params: { userId } }
    ),
  autoAssign: (userId: number) => api.post<{ assigned: number }>('/admin/learning-paths/auto-assign', undefined, { params: { userId } }),
};

export type { EvaluationDTO, EvaluationStatus, EvaluationType, UpdateEvaluationDraftPayload };

export const evaluationsApi = {
  list: (params: {
    internId?: number;
    groupId?: number;
    type?: EvaluationType;
    status?: EvaluationStatus;
    page?: number;
    size?: number;
  }) =>
    api.get<{ content: EvaluationDTO[]; totalElements: number; totalPages: number; number: number; size: number }>(
      '/evaluations',
      { params }
    ),
  getById: (id: number) => api.get<EvaluationDTO>(`/evaluations/${id}`),
  create: (body: CreateEvaluationPayload) => api.post<EvaluationDTO>('/evaluations', body),
  updateDraft: (id: number, body: UpdateEvaluationDraftPayload) => api.put<EvaluationDTO>(`/evaluations/${id}`, body),
  submit: (id: number) => api.post<EvaluationDTO>(`/evaluations/${id}/submit`),
  acknowledge: (id: number, internResponse: string) =>
    api.post<EvaluationDTO>(`/evaluations/${id}/acknowledge`, { internResponse }),
  attendanceScore: (internId: number, evaluationDate?: string, lookbackDays = 30) =>
    api.get<{ internId: number; evaluationDate?: string | null; lookbackDays: number; attendanceScore: number | null }>(
      '/evaluations/attendance-score',
      { params: { internId, evaluationDate, lookbackDays } }
    ),
  delete: (id: number) => api.delete(`/evaluations/${id}`),
};

export const evaluationsMeApi = {
  listMe: (page = 0, size = 20) =>
    api.get<{ content: EvaluationDTO[]; totalElements: number; totalPages: number }>('/evaluations/me', {
      params: { page, size },
    }),
};

export const groupsApi = {
  list: (page = 0, size = 100) =>
    api.get<{ content: ProjectGroup[]; totalElements: number; totalPages?: number; number?: number }>('/groups', { params: { page, size } }),
  getById: (id: number) => api.get<ProjectGroup>(`/groups/${id}`),
  interns: (groupId: number) => api.get<User[]>('/groups/' + groupId + '/interns'),
  create: (body: { name: string; description?: string; startDate?: string; endDate?: string; supervisorId: number }) =>
    api.post<ProjectGroup>('/groups', body),
  update: (
    id: number,
    body: {
      name?: string;
      description?: string;
      startDate?: string;
      endDate?: string;
      status?: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
    }
  ) => api.put<ProjectGroup>(`/groups/${id}`, body),
  delete: (id: number) => api.delete<{ message: string }>(`/groups/${id}`),
  assignSupervisor: (groupId: number, supervisorUserId: number) =>
    api.put<ProjectGroup>(`/groups/${groupId}/supervisor/${supervisorUserId}`),
  addIntern: (groupId: number, internId: number) => api.post<ProjectGroup>(`/groups/${groupId}/interns/${internId}`),
  removeIntern: (groupId: number, internId: number) => api.delete<ProjectGroup>(`/groups/${groupId}/interns/${internId}`),
};

export const projectsApi = {
  list: () => api.get<Project[]>('/projects'),
  create: (payload: {
    /** Omit for a standalone project (no cohort). */
    groupId?: number;
    title: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
    /** Only when groupId is set. Omit or send [] to assign every intern in the cohort. */
    assignedInternIds?: number[];
  }) => api.post<Project>('/projects', payload),
  update: (id: number, payload: {
    title?: string;
    description?: string;
    startDate?: string | null;
    endDate?: string | null;
    status?: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
    assignedInternIds?: number[];
  }) => api.put<Project>(`/projects/${id}`, payload),
  delete: (id: number) => api.delete(`/projects/${id}`),
};

export interface SupervisorInternCard {
  internId: number;
  firstName: string;
  lastName: string;
  initials: string;
  avatarUrl?: string | null;
  email?: string | null;
  universityId?: string | null;
  institution?: string | null;
  companyName?: string | null;
  profileCompletenessPercent?: number | null;
  active: boolean;
}

export const supervisorScopeApi = {
  interns: () => api.get<SupervisorInternCard[]>('/supervisors/me/interns'),
  internById: (internUserId: number) =>
    api.get<SupervisorInternCard>(`/supervisors/me/interns/${internUserId}`),
  activeProjects: () => api.get<Project[]>('/supervisors/me/projects/active'),
};

export type ReportExportFormat = 'PDF' | 'CSV' | 'EXCEL';

export interface ReportExportRequest {
  reportType: string;
  format: ReportExportFormat;
  internId?: number | null;
  supervisorId?: number | null;
  groupId?: number | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  period?: string | null;
  year?: number | null;
  month?: number | null;
  week?: number | null;
  quarter?: number | null;
  comparisonGroupIds?: number[] | null;
}

export const adminReportsApi = {
  generate: (params: { type: string; month?: number; year?: number; internId?: number; format: string }) =>
    api.get('/admin/reports/generate', { params, responseType: 'blob' }),
  exportReport: (body: ReportExportRequest) =>
    api.post('/admin/reports/export', body, { responseType: 'blob' }),
  preview: (params: { type: string; month?: number; year?: number }) =>
    api.get<Record<string, unknown>>('/admin/reports/preview', { params }),
  previewBody: (body: ReportExportRequest) =>
    api.post<Record<string, unknown>>('/admin/reports/preview', body),
  history: (page = 0, size = 10) =>
    api.get<{ content: ReportHistoryItem[]; totalElements: number }>('/admin/reports/history', { params: { page, size } }),
  deleteHistory: (id: number) => api.delete(`/admin/reports/history/${id}`),
  downloadHistory: (id: number) => api.get(`/admin/reports/history/${id}/download`, { responseType: 'blob' }),
};

/** Supervisor-scoped: export/history only for the logged-in supervisor. */
export const supervisorReportsApi = {
  exportReport: (body: ReportExportRequest) =>
    api.post('/supervisor/reports/export', body, { responseType: 'blob' }),
  previewBody: (body: ReportExportRequest) =>
    api.post<Record<string, unknown>>('/supervisor/reports/preview', body),
  history: (page = 0, size = 10) =>
    api.get<{ content: ReportHistoryItem[]; totalElements: number }>('/supervisor/reports/history', { params: { page, size } }),
  downloadHistory: (id: number) => api.get(`/supervisor/reports/history/${id}/download`, { responseType: 'blob' }),
};

export interface ReportHistoryItem {
  id: number;
  reportType: string;
  period: string;
  referenceNumber?: string | null;
  format: string;
  generatedBy: number | null;
  generatedAt: string;
  filePath: string | null;
  fileSize: number | null;
  active: boolean;
}
