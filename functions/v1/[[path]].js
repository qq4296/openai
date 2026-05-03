import { corsHeaders, error, getHostMap, getState } from '../_lib';

function withCors(headers) {
  const responseHeaders = new Headers(headers || {});
  const base = corsHeaders();
  for (const [k, v] of Object.entries(base)) {
    responseHeaders.set(k, v);
  }
  return responseHeaders;
}

export async function onRequest(context) {
  const { request, env, params } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: withCors() });
  }

  try {
    const state = await getState(env);
    const auth = request.headers.get('Authorization') || '';
    const clientToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!clientToken) return error('Missing client key in Authorization header', 401);

    const client = state.clientKeys.find((k) => k.key === clientToken && k.enabled);
    if (!client) return error('Invalid client key', 403);

    const host = new URL(request.url).host;
    const hostMap = await getHostMap(env);
    let providerId = hostMap[host] || request.headers.get('x-provider') || '';

    if (!providerId && state.providers.length === 1) {
      providerId = state.providers[0].id;
    }
    if (!providerId) {
      return error('Provider resolution failed. Add host mapping in KV key config:hostmap.', 400);
    }

    if (Array.isArray(client.allowedProviders) && client.allowedProviders.length > 0 && !client.allowedProviders.includes(providerId)) {
      return error('Client key cannot access this provider', 403);
    }

    const provider = state.providers.find((p) => p.id === providerId && p.enabled);
    if (!provider) return error(`Provider ${providerId} not found or disabled`, 404);

    const keys = (provider.apiKeys || []).filter((k) => k.enabled && k.key);
    if (keys.length === 0) return error('No enabled upstream API keys', 503);

    const method = request.method.toUpperCase();
    const hasBody = !['GET', 'HEAD'].includes(method);
    const rawBody = hasBody ? await request.arrayBuffer() : null;

    const routePath = params.path ? params.path.join('/') : '';
    const apiPath = `/v1/${routePath}`;
    const targetUrl = `${provider.baseUrl.replace(/\/$/, '')}${apiPath}`;

    const counterKey = `counter:${provider.id}`;
    const currentIndex = parseInt((await env.PROXY_CONFIG.get(counterKey)) || '0', 10) || 0;
    const maxRetries = Math.min(3, keys.length);

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const keyIndex = (currentIndex + attempt) % keys.length;
      const upstreamKey = keys[keyIndex].key;
      const upstreamHeaders = new Headers(request.headers);
      upstreamHeaders.delete('authorization');
      upstreamHeaders.delete('x-api-key');
      upstreamHeaders.delete('host');

      if (provider.type === 'claude') {
        upstreamHeaders.set('x-api-key', upstreamKey);
        if (!upstreamHeaders.get('anthropic-version')) {
          upstreamHeaders.set('anthropic-version', '2023-06-01');
        }
      } else {
        upstreamHeaders.set('Authorization', `Bearer ${upstreamKey}`);
      }

      try {
        const upstreamResponse = await fetch(targetUrl, {
          method,
          headers: upstreamHeaders,
          body: hasBody ? rawBody : undefined,
        });

        if ((upstreamResponse.status === 429 || upstreamResponse.status >= 500) && attempt < maxRetries - 1) {
          continue;
        }

        context.waitUntil(env.PROXY_CONFIG.put(counterKey, String((keyIndex + 1) % keys.length)));

        const outHeaders = withCors(upstreamResponse.headers);
        outHeaders.set('x-proxy-provider', provider.id);
        outHeaders.set('x-proxy-attempts', String(attempt + 1));

        return new Response(upstreamResponse.body, {
          status: upstreamResponse.status,
          statusText: upstreamResponse.statusText,
          headers: outHeaders,
        });
      } catch (e) {
        if (attempt === maxRetries - 1) {
          return error(e.message || 'Proxy request failed', 502);
        }
      }
    }

    return error('All upstream keys exhausted', 503);
  } catch (e) {
    return error(e.message || 'Proxy runtime error', 500);
  }
}