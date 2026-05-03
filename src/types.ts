export interface Provider {
  id: string;
  name: string;
  baseUrl: string;
  type: 'openai' | 'claude' | 'custom';
  apiKeys: ProviderKey[];
  enabled: boolean;
  createdAt: number;
}

export interface ProviderKey {
  id: string;
  key: string; // masked in UI
  label: string;
  enabled: boolean;
  usageCount: number;
  lastUsed?: number;
  errorCount: number;
}

export interface ClientKey {
  id: string;
  name: string;
  key: string;
  enabled: boolean;
  allowedProviders: string[]; // provider ids
  rateLimit: number; // per minute
  createdAt: number;
  lastUsed?: number;
  totalRequests: number;
}

export interface AdminConfig {
  passwordHash: string;
  sessionTtl: number;
}

export interface ProxyStats {
  totalRequests: number;
  successRequests: number;
  errorRequests: number;
  byProvider: Record<string, { requests: number; errors: number }>;
}

export type Tab = 'dashboard' | 'providers' | 'clientkeys' | 'logs' | 'settings' | 'guide';
