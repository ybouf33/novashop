/** Shared cookie handling for the admin session. */
import { cookies } from 'next/headers';

export const ADMIN_SESSION_COOKIE = 'novashop_admin_session';

export async function setAdminSessionCookie(token: string, maxAge?: number) {
  const jar = await cookies();
  const options: any = {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: false, // Set to true in production with SSL
  };

  if (maxAge && maxAge > 0) {
    options.maxAge = maxAge;
  }

  jar.set(ADMIN_SESSION_COOKIE, token, options);
}

export async function clearAdminSessionCookie() {
  const jar = await cookies();
  jar.delete(ADMIN_SESSION_COOKIE);
}

export async function readAdminSessionToken() {
  const jar = await cookies();
  return jar.get(ADMIN_SESSION_COOKIE)?.value;
}

export interface AdminSessionUser {
  email: string;
  name: string;
  role: string;
  initials: string;
  signedInAt: string;
}

export async function getAdminSessionUser(): Promise<AdminSessionUser | null> {
  const token = await readAdminSessionToken();
  if (!token) return null;
  try {
    const data = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
    return data as AdminSessionUser;
  } catch {
    return null;
  }
}
