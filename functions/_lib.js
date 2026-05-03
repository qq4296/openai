const APP_STATE_KEY = 'config:state';
const ADMIN_PASSWORD_KEY = 'config:admin_password';
const HOST_MAP_KEY = 'config:hostmap';
const SESSION_PREFIX = 'session:';

const DEFAULT_STATE = {
  providers: [],
  clientKeys: [],
};

export function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key, anthropic-version, x-provider',
  };
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
    },
  });
}

export function error(message, status = 500) {
  return json({ error: { message } }, status);
}

export function ensureKv(env) {
  if (!env.PROXY_CONFIG) {
    throw new Error('KV binding PROXY_CONFIG is missing. Please bind it in Pages Settings -> Functions.');
  }
}

export async function getState(env) {
  ensureKv(env);
  const value = await env.PROXY_CONFIG.get(APP_STATE_KEY, { type: 'json' });
  if (!value || typeof value !== 'object') {
    return DEFAULT_STATE;
  }
  return {
    providers: Array.isArray(value.providers) ? value.providers : [],
    clientKeys: Array.isArray(value.clientKeys) ? value.clientKeys : [],
  };
}

export async function putState(env, state) {
  ensureKv(env);
  await env.PROXY_CONFIG.put(APP_STATE_KEY, JSON.stringify(state));
}

export async function getHostMap(env) {
  ensureKv(env);
  const kvMap = await env.PROXY_CONFIG.get(HOST_MAP_KEY, { type: 'json' });
  if (kvMap && typeof kvMap === 'object') {
    return kvMap;
  }
  if (env.HOST_PROVIDER_MAP) {
    try {
      return JSON.parse(env.HOST_PROVIDER_MAP);
    } catch {
      return {};
    }
  }
  return {};
}

export async function getAdminPassword(env) {
  ensureKv(env);
  const kvPassword = await env.PROXY_CONFIG.get(ADMIN_PASSWORD_KEY);
  if (kvPassword) return kvPassword;
  if (env.ADMIN_PASSWORD) return env.ADMIN_PASSWORD;
  return 'admin123';
}

export async function setAdminPassword(env, password) {
  ensureKv(env);
  await env.PROXY_CONFIG.put(ADMIN_PASSWORD_KEY, password);
}

export function getTokenFromRequest(request) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return request.headers.get('x-admin-token') || '';
}

export async function createSession(env) {
  ensureKv(env);
  const token = crypto.randomUUID().replace(/-/g, '');
  await env.PROXY_CONFIG.put(`${SESSION_PREFIX}${token}`, JSON.stringify({ createdAt: Date.now() }), {
    expirationTtl: 86400 * 7,
  });
  return token;
}

export async function requireSession(request, env) {
  ensureKv(env);
  const token = getTokenFromRequest(request);
  if (!token) return null;
  const session = await env.PROXY_CONFIG.get(`${SESSION_PREFIX}${token}`);
  if (!session) return null;
  return token;
}

export function sanitizeState(input) {
  return {
    providers: Array.isArray(input?.providers) ? input.providers : [],
    clientKeys: Array.isArray(input?.clientKeys) ? input.clientKeys : [],
  };
}