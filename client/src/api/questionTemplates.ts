import { apiRequest } from './client';

export interface QuestionTemplate {
  id: string;
  questionType: string;
  questionText: string;
}

export async function getQuestionTemplates(): Promise<QuestionTemplate[]> {
  return apiRequest<QuestionTemplate[]>('/question-templates');
}

