import { error, getAdminPassword, json, requireSession, setAdminPassword } from '../../_lib';

export async function onRequestPost({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) return error('Unauthorized', 401);

    const body = await request.json();
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!newPassword || newPassword.length < 6) {
      return error('New password must be at least 6 characters', 400);
    }

    const adminPassword = await getAdminPassword(env);
    if (currentPassword !== adminPassword) {
      return error('Current password is incorrect', 401);
    }

    await setAdminPassword(env, newPassword);
    return json({ ok: true });
  } catch (e) {
    return error(e.message || 'Failed to update password', 500);
  }
}

export async function onRequestOptions() {
  return json({ ok: true });
}