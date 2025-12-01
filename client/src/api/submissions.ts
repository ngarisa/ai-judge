import { apiRequest } from './client';

export interface UploadResponse {
  submissionsInserted: number;
  questionsUpserted: number;
  answersInserted: number;
}

export async function uploadSubmissions(data: unknown): Promise<UploadResponse> {
  return apiRequest<UploadResponse>('/submissions/upload', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

