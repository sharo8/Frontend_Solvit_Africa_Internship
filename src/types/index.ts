export type Role = 'INTERN' | 'SUPERVISOR' | 'HR' | 'ADMIN';

export type HrApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  universityId?: string | null;
  hrApprovalStatus?: HrApprovalStatus | null;
  emailVerified: boolean;
  profileCompleted: boolean;
  profilePhotoUrl?: string | null;
  active: boolean;
  createdAt?: string | null;
  lastLoginAt?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  profileCompleted: boolean;
  emailVerified: boolean;
  requiresFirstLoginSetup?: boolean;
  pendingApproval?: boolean;
}

export interface LoginOtpResponse {
  requiresOtp: boolean;
  email: string;
  message: string;
}

export interface Notification {
  id: number;
  title: string;
  message?: string;
  notificationType?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface InternProfile {
  id: number;
  user?: { id: number; firstName?: string; lastName?: string };
  bio?: string;
  academicBackground?: string;
  careerGoals?: string;
  institution?: string;
  cvUrl?: string;
  transcriptUrl?: string;
  idPhotoUrl?: string;
  companyName?: string;
  supervisorUserId?: number;
  internshipStartDate?: string;
  internshipEndDate?: string;
  profileCompletenessPercent?: number;
  skills?: string[];
  learningObjectives?: string[];
}

export interface Attendance {
  id: number;
  attendanceDate: string;
  checkInAt?: string;
  checkOutAt?: string;
  status?: string;
  latitude?: string;
  longitude?: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  instructions?: string | null;
  status: string;
  priority?: string;
  progressPercent?: number;
  dueDate?: string;
  feedbackNote?: string;
  /** Proof of completion (links, notes) when submitted for review */
  completionEvidence?: string | null;
  evidenceUrl?: string | null;
  evidenceNotes?: string | null;
  supervisorComment?: string | null;
  rejectionReason?: string | null;
  estimatedHours?: number | null;
  loggedSeconds?: number;
  timeLoggedSeconds?: number;
  submissionCount?: number;
  projectId?: number | null;
  projectTitle?: string | null;
  startedAt?: string;
  completedAt?: string;
  validatedAt?: string;
  validatedByName?: string | null;
  daysOverdue?: number | null;
  assignedToName?: string | null;
  assignedToAvatar?: string | null;
  supervisorName?: string | null;
  groupName?: string | null;
  assignee?: User;
  assigner?: User;
  /** Accountable supervisor (required on new tasks). */
  supervisor?: User;
  cohortGroupId?: number | null;
  cohortGroupName?: string | null;
  groupAssignmentBatchId?: string | null;
  dependsOnTaskId?: number | null;
  createdAt?: string;
}

export interface LeaveRequest {
  id: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  approvedBy?: number | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  /** Present when loaded from admin/HR list endpoints (intern who requested leave). */
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email' | 'universityId' | 'profilePhotoUrl' | 'role'>;
}

export interface Feedback {
  id: number;
  feedbackType: string;
  ratingScore?: number;
  comment?: string;
  structuredRatings?: string;
  taskId?: number;
  acknowledged: boolean;
  createdAt: string;
  acknowledgedAt?: string;
  intern?: User;
  supervisor?: User;
}

export interface Announcement {
  id: number;
  title: string;
  content?: string;
  targetRole?: Role | null;
  pinned: boolean;
  createdAt: string;
  updatedAt?: string;
  authorId?: number;
  authorName?: string;
}

export interface PerformanceScore {
  id: number;
  overallScore?: number;
  atRisk: boolean;
  periodType?: string;
  periodValue?: string;
  recommendations?: string;
  createdAt: string;
}

export interface ProjectGroup {
  id: number;
  name: string;
  description?: string;
  startDate?: string | null;
  endDate?: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
  supervisorId?: number;
  supervisorName?: string;
  internCount?: number;
  createdAt?: string;
}

export interface Project {
  id: number;
  title: string;
  description?: string;
  startDate?: string | null;
  endDate?: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
  groupId?: number | null;
  groupName?: string | null;
  supervisorId?: number | null;
  supervisorName?: string | null;
  createdBy?: User | null;
  assignedInterns?: User[];
  active?: boolean;
}
