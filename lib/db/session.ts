/** Shared cookie handling for the customer session. */
import { cookies } from 'next/headers';
import { customerForToken, type DbCustomer } from '@/lib/db/queries';

export const SESSION_COOKIE = 'novashop_session';

export async function setSessionCookie(token: string, maxAge?: number) {
  const jar = await cookies();
  const options: any = {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    // Set to false to allow authentication over plain HTTP (useful for VPS IP access without SSL).
    // In a strict production environment with SSL, this should be true.
    secure: false,
  };

  // If maxAge is 0 or undefined, it becomes a session cookie (expires when the browser closes).
  // Note: maxAge: 0 in Next.js/Response actually expires the cookie immediately.
  if (maxAge && maxAge > 0) {
    options.maxAge = maxAge;
  }

  jar.set(SESSION_COOKIE, token, options);
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function readSessionToken() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value;
}

export async function currentCustomer() {
  const token = await readSessionToken();
  return customerForToken(token);
}

/** The shape the client context stores — never includes the password hash. */
export function publicCustomer(customer: DbCustomer) {
  return {
    id: customer.id,
    email: customer.email,
    name: customer.name,
    initials: customer.initials,
    avatar: customer.avatar || '',
    phone: customer.phone,
    tier: customer.tier,
    orders: customer.orders,
    spent: customer.spent,
    joinedAt: customer.joinedAt,
    googleId: customer.googleId,
    appleId: customer.appleId,
    isVerified: customer.isVerified,
  };
}
