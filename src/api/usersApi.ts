import { api } from './client';
import type {
  UserResponseDTO,
  CreateUserRequest,
  UpdateUserRequest,
  InternResponseDTO,
  SupervisorResponseDTO,
  InternDetailDTO,
  UserStatsDTO,
  ResetPasswordResponse,
  BulkOperationResponse,
  PageResponse,
  InternshipDatesResponse,
} from '../types/users';
import type { InternProfile } from '../types';
import type { HrApprovalStatus, Role } from '../types/users';

const BASE = '/users';

export function searchUsers(
  q?: string | null,
  role?: Role | null,
  active?: boolean | null,
  hrApproval?: HrApprovalStatus | null,
  page = 0,
  size = 20
) {
  const qTrim = typeof q === 'string' ? q.trim() : '';
  const params: Record<string, string | number | boolean> = { page, size };
  if (qTrim) params.q = qTrim;
  if (role) params.role = role;
  if (active !== undefined && active !== null) params.active = active;
  if (hrApproval) params.hrApproval = hrApproval;
  return api.get<PageResponse<UserResponseDTO>>(`${BASE}/search`, { params });
}

export function getAllUsers(page = 0, size = 20) {
  return api.get<PageResponse<UserResponseDTO>>(BASE, { params: { page, size } });
}

export function getUserById(id: number) {
  return api.get<UserResponseDTO>(`${BASE}/${id}`);
}

export function createUser(data: CreateUserRequest) {
  return api.post<UserResponseDTO>(BASE, data);
}

export function updateUser(id: number, data: UpdateUserRequest) {
  return api.put<UserResponseDTO>(`${BASE}/${id}`, data);
}

export function deleteUser(id: number) {
  return api.delete(`${BASE}/${id}`);
}

export function activateUser(id: number) {
  return api.patch<UserResponseDTO>(`${BASE}/${id}/activate`);
}

export function deactivateUser(id: number) {
  return api.patch<UserResponseDTO>(`${BASE}/${id}/deactivate`);
}

export function approveIntern(id: number) {
  return api.patch<UserResponseDTO>(`${BASE}/${id}/approve-intern`);
}

export function rejectIntern(id: number) {
  return api.patch<UserResponseDTO>(`${BASE}/${id}/reject-intern`);
}

export function resetPassword(id: number, newPassword?: string | null) {
  return api.patch<ResetPasswordResponse>(`${BASE}/${id}/reset-password`, {
    newPassword: newPassword ?? undefined,
  });
}

export function bulkDeactivate(ids: number[]) {
  return api.post<BulkOperationResponse>(`${BASE}/bulk-deactivate`, { ids });
}

export function bulkDelete(ids: number[]) {
  return api.post<BulkOperationResponse>(`${BASE}/bulk-delete`, { ids });
}

export function getUserStats() {
  return api.get<UserStatsDTO>(`${BASE}/stats`);
}

export function getInterns(
  q?: string | null,
  active?: boolean | null,
  supervisorId?: number | null,
  page = 0,
  size = 20
) {
  const qTrim = typeof q === 'string' ? q.trim() : '';
  const params: Record<string, string | number | boolean> = { page, size };
  if (qTrim) params.q = qTrim;
  if (active !== undefined && active !== null) params.active = active;
  if (supervisorId != null) params.supervisorId = supervisorId;
  return api.get<PageResponse<InternResponseDTO>>(`${BASE}/interns`, { params });
}

/** Interns whose contract end date has not passed (open period). Supervisor scope applied server-side for supervisors. */
export function getInternsOpenContract(supervisorId?: number | null) {
  return api.get<InternResponseDTO[]>(`${BASE}/interns/open-contract`, {
    params: { supervisorId: supervisorId ?? undefined },
  });
}

export function getInternDetails(id: number) {
  return api.get<InternDetailDTO>(`${BASE}/interns/${id}/details`);
}

export function getSupervisors(
  q?: string | null,
  active?: boolean | null,
  page = 0,
  size = 20
) {
  const qTrim = typeof q === 'string' ? q.trim() : '';
  const params: Record<string, string | number | boolean> = { page, size };
  if (qTrim) params.q = qTrim;
  if (active !== undefined && active !== null) params.active = active;
  return api.get<PageResponse<SupervisorResponseDTO>>(`${BASE}/supervisors`, { params });
}

export function getSupervisorInterns(supervisorId: number) {
  return api.get<InternResponseDTO[]>(`${BASE}/supervisors/${supervisorId}/interns`);
}

export function assignInternToSupervisor(supervisorId: number, internId: number) {
  return api.post<{ message: string }>(`${BASE}/supervisors/${supervisorId}/assign-intern`, {
    internId,
  });
}

export function extendInternship(internId: number, newEndDate: string) {
  return api.patch<InternshipDatesResponse>(`${BASE}/interns/${internId}/internship/extend`, { newEndDate });
}

export function completeInternshipEarly(internId: number, endDate?: string | null) {
  return api.post<InternshipDatesResponse>(`${BASE}/interns/${internId}/internship/complete`, {
    endDate: endDate ?? undefined,
  });
}

export function updateInternProfileAsAdmin(internId: number, data: Partial<InternProfile>) {
  return api.put<InternshipDatesResponse>(`${BASE}/interns/${internId}/intern-profile`, data);
}
