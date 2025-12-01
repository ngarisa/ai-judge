import { apiRequest } from './client';

export interface Judge {
  id: string;
  name: string;
  systemPrompt: string;
  targetModel: string;
  active: boolean;
  createdAt: string;
}

export interface CreateJudgeInput {
  name: string;
  systemPrompt: string;
  targetModel?: string;
  active?: boolean;
}

export interface UpdateJudgeInput {
  name?: string;
  systemPrompt?: string;
  targetModel?: string;
  active?: boolean;
}

export async function getJudges(): Promise<Judge[]> {
  return apiRequest<Judge[]>('/judges');
}

export async function createJudge(input: CreateJudgeInput): Promise<Judge> {
  return apiRequest<Judge>('/judges', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateJudge(id: string, input: UpdateJudgeInput): Promise<Judge> {
  return apiRequest<Judge>(`/judges/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function toggleJudge(id: string): Promise<Judge> {
  return apiRequest<Judge>(`/judges/${id}/toggle`, {
    method: 'PATCH',
  });
}

