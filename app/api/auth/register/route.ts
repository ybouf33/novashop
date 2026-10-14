import { NextResponse } from 'next/server';
import { registerCustomer } from '@/lib/db/queries';
import { publicCustomer, setSessionCookie } from '@/lib/db/session';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  let body: {
    name?: string;
    email?: string;
    password?: string;
    phone?: string;
    avatar?: string;
    address?: {
      address: string;
      city: string;
      country?: string;
      zip?: string;
      label?: string;
    };
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
  }

  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');
  const phone = String(body.phone ?? '').trim();
  const avatar = String(body.avatar ?? '').trim();
  const address = body.address;

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: 'Enter your full name.', field: 'name' }, { status: 400 });
  }
  if (!EMAIL.test(email)) {
    return NextResponse.json({ ok: false, error: 'Enter a valid email address.', field: 'email' }, { status: 400 });
  }
  if (!phone || phone.length < 5) {
    return NextResponse.json(
      { ok: false, error: 'Phone number is required.', field: 'phone' },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Use at least 8 characters.', field: 'password' },
      { status: 400 }
    );
  }

  const result = registerCustomer(name, email, password, phone, avatar, address);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error, field: result.field }, { status: 409 });
  }

  await setSessionCookie(result.session.token, result.session.maxAge);
  return NextResponse.json({ ok: true, user: publicCustomer(result.customer) }, { status: 201 });
}
