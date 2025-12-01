import { apiRequest } from './client';

export interface CostStats {
  today: {
    totalTokens: number;
    totalCost: number;
    dollarsSpent: number;
  };
  costPerJudge: Array<{
    judgeId: string;
    judgeName: string;
    totalCost: number;
    averageCost: number;
    evaluationCount: number;
  }>;
  averageCostPerSubmission: number;
  activeJudgesCount: number;
}

export async function getCostStats(): Promise<CostStats> {
  return apiRequest<CostStats>('/evaluations/cost-stats');
}

