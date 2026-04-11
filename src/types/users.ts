export type Role = 'INTERN' | 'SUPERVISOR' | 'HR' | 'ADMIN';

export type HrApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserResponseDTO {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  hrApprovalStatus?: HrApprovalStatus | null;
  universityId?: string | null;
  active: boolean;
  emailVerified: boolean;
  profileCompleted: boolean;
  profilePhotoUrl?: string | null;
  createdAt?: string | null;
  lastLoginAt?: string | null;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: Role;
  universityId?: string | null;
  profilePhotoUrl?: string | null;
}

export interface UpdateUserRequest {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  role?: Role | null;
  universityId?: string | null;
  active?: boolean | null;
  profilePhotoUrl?: string | null;
}

export type InternshipStatus = 'ACTIVE' | 'UPCOMING' | 'COMPLETED' | 'NO_DATES';

export interface InternResponseDTO extends UserResponseDTO {
  supervisorName?: string | null;
  attendanceRate?: number | null;
  performanceScore?: number | null;
  profileCompleted: boolean;
  internshipStartDate?: string | null;
  internshipEndDate?: string | null;
  internshipStatus?: InternshipStatus | string | null;
}

export interface SupervisorResponseDTO extends UserResponseDTO {
  assignedInternsCount: number;
}

export interface InternDetailDTO {
  user: UserResponseDTO;
  attendanceRate: number;
  tasksCompleted: number;
  tasksPending: number;
  performanceScore?: number | null;
  lastLoginAt?: string | null;
  internshipStartDate?: string | null;
  internshipEndDate?: string | null;
  internshipStatus?: InternshipStatus | string | null;
}

export interface InternshipDatesResponse {
  internshipStartDate?: string | null;
  internshipEndDate?: string | null;
  internshipStatus?: string | null;
}

export interface UserStatsDTO {
  total: number;
  active: number;
  inactive: number;
  byRole: Record<string, number>;
  newThisMonth: number;
  verifiedEmails: number;
}

export interface ResetPasswordResponse {
  message: string;
  temporaryPassword: string;
}

export interface BulkOperationResponse {
  updated?: number;
  deleted?: number;
  skipped?: number;
  message: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}
