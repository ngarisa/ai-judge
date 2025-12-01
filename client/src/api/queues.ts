import { apiRequest } from './client';

export interface Queue {
  queueId: string;
  submissionCount: number;
}

export interface QueueQuestion {
  id: string;
  questionType: string;
  questionText: string;
  assignedJudges: Array<{ id: string; name: string }>;
}

export interface RunEvaluationsResponse {
  planned: number;
  completed: number;
  failed: number;
}

export async function getQueues(): Promise<Queue[]> {
  return apiRequest<Queue[]>('/queues');
}

export async function getQueueQuestions(queueId: string): Promise<QueueQuestion[]> {
  return apiRequest<QueueQuestion[]>(`/queues/${queueId}/questions`);
}

export async function assignJudgesToQuestion(
  queueId: string,
  questionTemplateId: string,
  judgeIds: string[]
): Promise<{ success: boolean }> {
  return apiRequest(`/queues/${queueId}/questions/${questionTemplateId}/assignments`, {
    method: 'POST',
    body: JSON.stringify({ judgeIds }),
  });
}

export async function runEvaluations(
  queueId: string,
  retryFailed?: boolean
): Promise<RunEvaluationsResponse> {
  return apiRequest<RunEvaluationsResponse>(`/evaluations/queues/${queueId}/run-evaluations`, {
    method: 'POST',
    body: JSON.stringify({ retryFailed }),
  });
}

