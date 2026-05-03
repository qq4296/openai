// Local state store (simulates KV data for the UI demo)
// In production, data is stored in Cloudflare KV via Pages Functions

import { Provider, ClientKey } from './types';

const STORAGE_KEY = 'llmproxy_config';

export interface AppState {
  providers: Provider[];
  clientKeys: ClientKey[];
  adminPasswordHash: string;
  isAuthenticated: boolean;
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function generateClientKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let key = 'llmp-';
  for (let i = 0; i < 32; i++) {
    key += chars[Math.floor(Math.random() * chars.length)];
  }
  return key;
}

export function hashPassword(password: string): string {
  // Simple hash for demo — in production use Workers crypto
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return 'hash_' + Math.abs(hash).toString(16);
}

const defaultState: AppState = {
  providers: [],
  clientKeys: [],
  adminPasswordHash: hashPassword('admin123'),
  isAuthenticated: false,
};

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...parsed, isAuthenticated: false };
    }
  } catch {}
  return defaultState;
}

export function saveState(state: AppState): void {
  const toSave = { ...state, isAuthenticated: false };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

export function createProvider(data: Omit<Provider, 'id' | 'apiKeys' | 'createdAt'>): Provider {
  return {
    ...data,
    id: generateId(),
    apiKeys: [],
    createdAt: Date.now(),
  };
}

export function createClientKey(data: Pick<ClientKey, 'name' | 'allowedProviders' | 'rateLimit'>): ClientKey {
  return {
    id: generateId(),
    name: data.name,
    key: generateClientKey(),
    enabled: true,
    allowedProviders: data.allowedProviders,
    rateLimit: data.rateLimit,
    createdAt: Date.now(),
    totalRequests: 0,
  };
}

export { generateId };
