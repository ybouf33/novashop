import { NextResponse } from 'next/server';
import { customerForToken, updateCustomerProfile } from '@/lib/db/queries';
import { publicCustomer, readSessionToken } from '@/lib/db/session';

export const dynamic = 'force-dynamic';

/** The client context calls this on mount to restore a session from the cookie. */
export async function GET() {
  const customer = customerForToken(await readSessionToken());
  if (!customer) return NextResponse.json({ user: null });
  return NextResponse.json({ user: publicCustomer(customer) });
}

export async function PATCH(request: Request) {
  const token = await readSessionToken();
  const customer = customerForToken(token);
  if (!customer) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, phone, avatar } = body;

    const updated = updateCustomerProfile(customer.id, { name, phone, avatar });
    if (!updated) {
      return NextResponse.json({ error: 'Failed to update profile' }, { status: 400 });
    }

    return NextResponse.json({ ok: true, user: publicCustomer(updated) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
