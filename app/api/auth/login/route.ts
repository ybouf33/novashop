import { NextResponse } from 'next/server';
import { signInCustomer } from '@/lib/db/queries';
import { publicCustomer, setSessionCookie } from '@/lib/db/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { email?: string; password?: string; remember?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
  }

  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');
  if (!email) return NextResponse.json({ ok: false, error: 'Enter your email.', field: 'email' }, { status: 400 });
  if (!password) return NextResponse.json({ ok: false, error: 'Enter your password.', field: 'password' }, { status: 400 });

  const result = signInCustomer(email, password);
  if (!result.ok) {
    return NextResponse.json({
        ok: false,
        error: result.error,
        field: 'password',
        unverified: (result as any).unverified
    }, { status: 401 });
  }

  // "Remember me" off still needs a cookie, just a session-length one.
  await setSessionCookie(result.session.token, body.remember === false ? 0 : result.session.maxAge);
  return NextResponse.json({ ok: true, user: publicCustomer(result.customer) });
}
