import { AuthRequest, TokenPair, ApiError } from '../types';

const API_BASE = process.env.REACT_APP_API_URL || '';

export class AuthServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthServiceError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body: ApiError = await response.json();
    throw new AuthServiceError(body.error);
  }
  return response.json();
}

export async function login(request: AuthRequest): Promise<TokenPair> {
  const response = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  return handleResponse<TokenPair>(response);
}
