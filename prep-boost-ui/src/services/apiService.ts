import { Category, Question, ApiError } from '../types';
import { getAccessToken } from './tokenService';

const API_BASE = process.env.REACT_APP_API_URL || '';

export class ApiServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiServiceError';
  }
}

async function authFetch<T>(url: string): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const body: ApiError = await response.json();
    throw new ApiServiceError(body.error);
  }
  return response.json();
}

export async function getCategories(): Promise<Category[]> {
  return authFetch<Category[]>(`${API_BASE}/api/v1/categories`);
}

export async function getQuestionsByCategory(categoryId: string): Promise<Question[]> {
  return authFetch<Question[]>(`${API_BASE}/api/v1/categories/${categoryId}/questions`);
}
