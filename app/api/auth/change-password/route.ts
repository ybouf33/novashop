import { NextResponse } from 'next/server';
import { customerForToken, getCustomerPasswordHashById, updateCustomerPasswordById } from '@/lib/db/queries';
import { readSessionToken } from '@/lib/db/session';
import { verifyPassword } from '@/lib/db/password';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const token = await readSessionToken();
  const customer = customerForToken(token);
  if (!customer) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Missing password fields.' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'New password must be at least 8 characters.', field: 'newPassword' }, { status: 400 });
    }

    const currentHash = getCustomerPasswordHashById(customer.id);
    if (!currentHash || !verifyPassword(currentPassword, currentHash)) {
      return NextResponse.json({ error: 'Incorrect current password.', field: 'currentPassword' }, { status: 400 });
    }

    const success = updateCustomerPasswordById(customer.id, newPassword);
    if (!success) {
      return NextResponse.json({ error: 'Failed to update password.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
