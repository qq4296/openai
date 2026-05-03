import { ClientKey, Provider } from './types';

export interface AdminState {
  providers: Provider[];
  clientKeys: ClientKey[];
}

const DEFAULT_STATE: AdminState = { providers: [], clientKeys: [] };

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

async function request<T>(url: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    let message = `Request failed: ${response.status}`;
    try {
      const body = await parseJson<{ error?: { message?: string } }>(response);
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep fallback error message.
    }
    throw new Error(message);
  }
  return parseJson<T>(response);
}

export async function adminLogin(password: string): Promise<string> {
  const data = await request<{ token: string }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  return data.token;
}

export async function getAdminState(token: string): Promise<AdminState> {
  const data = await request<AdminState>('/api/admin/state', { method: 'GET' }, token);
  return {
    providers: data.providers || DEFAULT_STATE.providers,
    clientKeys: data.clientKeys || DEFAULT_STATE.clientKeys,
  };
}

export async function saveAdminState(token: string, state: AdminState): Promise<void> {
  await request<{ ok: boolean }>('/api/admin/state', {
    method: 'PUT',
    body: JSON.stringify(state),
  }, token);
}

export async function changeAdminPassword(token: string, currentPassword: string, newPassword: string): Promise<boolean> {
  await request<{ ok: boolean }>('/api/admin/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  }, token);
  return true;
}