export type EvaluationType = 'MID_TERM' | 'FINAL' | 'SPOT_CHECK';
export type EvaluationStatus = 'DRAFT' | 'SUBMITTED' | 'ACKNOWLEDGED';

export interface EvaluationDTO {
  id: number;
  internId: number;
  internName?: string;
  evaluatorId?: number;
  evaluatorName?: string;
  groupId?: number | null;
  groupName?: string | null;
  type: EvaluationType;
  status: EvaluationStatus;
  technicalScore?: number | null;
  communicationScore?: number | null;
  attendanceScore?: number | null;
  initiativeScore?: number | null;
  overallScore?: number | null;
  strengthsNote?: string | null;
  improvementNote?: string | null;
  supervisorComment?: string | null;
  internResponse?: string | null;
  internAcknowledged?: boolean;
  acknowledgedAt?: string | null;
  evaluationDate?: string | null;
}

export interface CreateEvaluationPayload {
  internId: number;
  groupId?: number | null;
  type: EvaluationType;
  technicalScore?: number | null;
  communicationScore?: number | null;
  attendanceScore?: number | null;
  initiativeScore?: number | null;
  strengthsNote?: string | null;
  improvementNote?: string | null;
  supervisorComment?: string | null;
  evaluationDate?: string | null;
}

export interface UpdateEvaluationDraftPayload {
  technicalScore?: number | null;
  communicationScore?: number | null;
  attendanceScore?: number | null;
  initiativeScore?: number | null;
  strengthsNote?: string | null;
  improvementNote?: string | null;
  supervisorComment?: string | null;
  evaluationDate?: string | null;
}
