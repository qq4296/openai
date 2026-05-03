import { createSession, error, getAdminPassword, json } from '../../_lib';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const password = typeof body?.password === 'string' ? body.password : '';
    const adminPassword = await getAdminPassword(env);

    if (!password || password !== adminPassword) {
      return error('Invalid password', 401);
    }

    const token = await createSession(env);
    return json({ token });
  } catch (e) {
    return error(e.message || 'Login failed', 500);
  }
}

export async function onRequestOptions() {
  return json({ ok: true });
}