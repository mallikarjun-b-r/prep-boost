import {
  Category,
  Question,
  ApiError,
  CreateCategoryRequest,
  CreateQuestionRequest,
} from '../types';
import { getAccessToken } from './tokenService';

const API_BASE = process.env.REACT_APP_API_URL || '';

export class AdminServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AdminServiceError';
  }
}

async function authFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...options?.headers,
    },
  });
  if (!response.ok) {
    const body: ApiError = await response.json();
    throw new AdminServiceError(body.error);
  }
  return response.json();
}

export async function getCategories(): Promise<Category[]> {
  return authFetch<Category[]>(`${API_BASE}/api/v1/categories`);
}

export async function createCategory(request: CreateCategoryRequest): Promise<Category> {
  return authFetch<Category>(`${API_BASE}/api/v1/categories`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function getQuestionsByCategory(categoryId: string): Promise<Question[]> {
  return authFetch<Question[]>(`${API_BASE}/api/v1/categories/${categoryId}/questions`);
}

export async function createQuestion(request: CreateQuestionRequest): Promise<Question> {
  return authFetch<Question>(`${API_BASE}/api/v1/questions`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}
