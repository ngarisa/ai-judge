import { apiRequest } from './client';

export type Verdict = 'pass' | 'fail' | 'inconclusive';

export interface Evaluation {
  id: string;
  submissionId: string;
  queueId: string;
  questionTemplateId: string;
  judge: {
    id: string;
    name: string;
  };
  verdict: Verdict;
  reasoning: string;
  createdAt: string;
  submissionMeta: {
    submissionId: string;
  };
  questionMeta: {
    id: string;
    questionText: string;
  };
}

export interface EvaluationsResponse {
  evaluations: Evaluation[];
  summary: {
    total: number;
    passCount: number;
    failCount: number;
    inconclusiveCount: number;
    passRate: number;
  };
}

export interface EvaluationsFilters {
  judgeIds?: string[];
  questionTemplateIds?: string[];
  verdicts?: Verdict[];
  queueId?: string;
}

export async function getEvaluations(filters?: EvaluationsFilters): Promise<EvaluationsResponse> {
  const params = new URLSearchParams();
  if (filters?.judgeIds?.length) {
    params.append('judgeIds', filters.judgeIds.join(','));
  }
  if (filters?.questionTemplateIds?.length) {
    params.append('questionTemplateIds', filters.questionTemplateIds.join(','));
  }
  if (filters?.verdicts?.length) {
    params.append('verdicts', filters.verdicts.join(','));
  }
  if (filters?.queueId) {
    params.append('queueId', filters.queueId);
  }

  const query = params.toString();
  return apiRequest<EvaluationsResponse>(`/evaluations${query ? `?${query}` : ''}`);
}

