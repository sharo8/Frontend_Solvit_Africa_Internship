export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type AiPerfRow = {
  internId: number;
  internName: string;
  attendanceScore: number;
  taskCompletionScore: number;
  skillDevelopmentScore: number;
  engagementScore: number;
  compositeScore: number;
  riskLevel: RiskLevel;
  skillGaps: string[];
  recommendations: string[];
  earlyWarnings?: string[];
  cohortAvgAttendance?: number;
  cohortAvgTasks?: number;
  cohortAvgSkills?: number;
  cohortAvgEngagement?: number;
  modelSummary?: string;
};

export type AtRiskBrief = {
  internId: number;
  name: string;
  overallScore?: number;
  peerPercentile?: number;
  periodValue?: string;
};
