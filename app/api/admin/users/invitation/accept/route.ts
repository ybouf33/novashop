import { NextResponse } from 'next/server';
import { getAdminInvitation, deleteAdminInvitation, createAdminUser } from '@/lib/db/queries';
import { hashPassword } from '@/lib/db/password';
import { setAdminSessionCookie } from '@/lib/db/admin-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, name, password } = body;

    if (!token || !name?.trim() || !password) {
      return NextResponse.json({ ok: false, error: 'Full name and password are required.' }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ ok: false, error: 'Password must be at least 8 characters long.' }, { status: 400 });
    }

    const invitation = getAdminInvitation(token);
    if (!invitation) {
      return NextResponse.json({ ok: false, error: 'Invalid or expired invitation.' }, { status: 400 });
    }

    if (new Date() > new Date(invitation.expires_at)) {
      deleteAdminInvitation(invitation.email);
      return NextResponse.json({ ok: false, error: 'This invitation has expired.' }, { status: 400 });
    }

    const initials = name
      .trim()
      .split(/\s+/)
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'AD';

    const targetRole = invitation.role || 'Support';

    const success = createAdminUser({
      email: invitation.email.trim().toLowerCase(),
      name: name.trim(),
      password_hash: hashPassword(password),
      role: targetRole,
      initials,
    });

    if (!success) {
      return NextResponse.json({ ok: false, error: 'Failed to create admin user account.' }, { status: 500 });
    }

    // Delete the one-time invitation token
    deleteAdminInvitation(invitation.email);

    // Issue admin session cookie for seamless sign in
    const sessionData = {
      email: invitation.email.trim().toLowerCase(),
      name: name.trim(),
      role: targetRole,
      initials,
      signedInAt: new Date().toISOString(),
    };

    const sessionToken = Buffer.from(JSON.stringify(sessionData)).toString('base64');
    await setAdminSessionCookie(sessionToken);

    return NextResponse.json({ ok: true, user: sessionData, role: targetRole });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
