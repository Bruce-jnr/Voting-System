const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message: string, public code?: string, public status?: number) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(payload.error || 'Request failed', payload.code, response.status);
  return payload as T;
}

export type SessionUser = {
  id: number;
  indexNumber: string;
  fullName: string;
  role: 'VOTER' | 'OFFICER' | 'ADMIN' | 'SUPER_ADMIN';
  electionId?: number;
  electionTitle?: string;
};

export const authApi = {
  login: (indexNumber: string, password: string, voterKey?: string) =>
    api<{ user: SessionUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ indexNumber, password, voterKey }),
    }),
  me: () => api<{ user: SessionUser }>('/auth/me'),
  logout: () => api<void>('/auth/logout', { method: 'POST' }),
};
