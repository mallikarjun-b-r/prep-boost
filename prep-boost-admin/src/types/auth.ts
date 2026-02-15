export interface User {
  id: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export interface AuthRequest {
  email: string;
  password: string;
}

export interface ApiError {
  error: string;
}

export interface JwtPayload {
  sub: string;
  role: string;
  type: string;
  iat: number;
  exp: number;
}
