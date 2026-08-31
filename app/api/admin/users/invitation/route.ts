import { NextResponse } from 'next/server';
import { getAdminInvitation } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json({ ok: false, error: 'Token is required.' }, { status: 400 });
  }

  const invitation = getAdminInvitation(token);
  if (!invitation) {
    return NextResponse.json({ ok: false, error: 'Invalid or expired invitation.' }, { status: 400 });
  }

  if (new Date() > new Date(invitation.expires_at)) {
    return NextResponse.json({ ok: false, error: 'This invitation has expired.' }, { status: 400 });
  }

  return NextResponse.json({ ok: true, email: invitation.email, role: invitation.role });
}

export async function DELETE(request: Request) {
  const { getAdminSessionUser } = await import('@/lib/db/admin-session');
  const sessionUser = await getAdminSessionUser();
  if (!sessionUser || sessionUser.role !== 'Owner') {
    return NextResponse.json({ ok: false, error: 'Forbidden: Only the Owner can remove invitations.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');

  if (!email) {
    return NextResponse.json({ ok: false, error: 'Email is required.' }, { status: 400 });
  }

  try {
    const { deleteAdminInvitation } = await import('@/lib/db/queries');
    deleteAdminInvitation(email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete invitation' }, { status: 500 });
  }
}
