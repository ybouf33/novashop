import { NextResponse } from 'next/server';
import { getPasswordResetToken, deletePasswordResetToken, updateCustomerPassword } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { token?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
  }

  const token = String(body.token ?? '').trim();
  const password = String(body.password ?? '');

  if (!token) {
    return NextResponse.json({ ok: false, error: 'Invalid or missing token.' }, { status: 400 });
  }

  if (!password || password.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Password must be at least 8 characters.', field: 'password' },
      { status: 400 }
    );
  }

  // 1. Find token
  const resetToken = getPasswordResetToken(token);
  if (!resetToken) {
    return NextResponse.json({ ok: false, error: 'Invalid or expired reset link.' }, { status: 400 });
  }

  // 2. Check expiration
  const now = new Date();
  const expiresAt = new Date(resetToken.expires_at);
  if (now > expiresAt) {
    deletePasswordResetToken(resetToken.email);
    return NextResponse.json({ ok: false, error: 'This reset link has expired.' }, { status: 400 });
  }

  // 3. Update password
  updateCustomerPassword(resetToken.email, password);

  // 4. Cleanup token
  deletePasswordResetToken(resetToken.email);

  return NextResponse.json({ ok: true });
}
