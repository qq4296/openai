import { error, getState, json, putState, requireSession, sanitizeState } from '../../_lib';

export async function onRequestGet({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) return error('Unauthorized', 401);
    const state = await getState(env);
    return json(state);
  } catch (e) {
    return error(e.message || 'Failed to read state', 500);
  }
}

export async function onRequestPut({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) return error('Unauthorized', 401);

    const body = await request.json();
    const nextState = sanitizeState(body);
    await putState(env, nextState);
    return json({ ok: true });
  } catch (e) {
    return error(e.message || 'Failed to save state', 500);
  }
}

export async function onRequestOptions() {
  return json({ ok: true });
}