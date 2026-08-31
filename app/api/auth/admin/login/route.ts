import { NextResponse } from 'next/server';
import { getAdminUserByEmail, updateAdminUserLastActive } from '@/lib/db/queries';
import { verifyPassword } from '@/lib/db/password';
import { setAdminSessionCookie } from '@/lib/db/admin-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, remember } = body;

    if (!email || !password) {
      return NextResponse.json({ ok: false, error: 'Missing credentials.' }, { status: 400 });
    }

    const user = getAdminUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ ok: false, error: 'Invalid email or password.' }, { status: 401 });
    }

    // In a real app, you'd create a session in the database.
    // For this demo, we'll just use a signed JSON or similar.
    // To keep it simple and consistent with the user's preference,
    // we'll store the user info in the cookie (encrypted in a real app).

    const sessionData = {
        email: user.email,
        name: user.name,
        role: user.role,
        initials: user.initials,
        signedInAt: new Date().toISOString()
    };

    // We'll use the user's email as the "token" for now, or better,
    // a base64 of the sessionData to simulate a token.
    const token = Buffer.from(JSON.stringify(sessionData)).toString('base64');

    await setAdminSessionCookie(token, remember ? 30 * 24 * 60 * 60 : undefined); // 30 days if remember

    updateAdminUserLastActive(user.id);

    return NextResponse.json({ ok: true, user: sessionData });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: 'Server error' }, { status: 500 });
  }
}
