import { NextResponse } from 'next/server';
import { getCustomerVerificationToken, deleteCustomerVerificationToken, verifyCustomerEmail } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ ok: false, error: 'Token is required.' }, { status: 400 });
    }

    const verificationToken = getCustomerVerificationToken(token);
    if (!verificationToken) {
      return NextResponse.json({ ok: false, error: 'Invalid or expired verification link.' }, { status: 400 });
    }

    if (new Date() > new Date(verificationToken.expires_at)) {
      deleteCustomerVerificationToken(verificationToken.email);
      return NextResponse.json({ ok: false, error: 'This verification link has expired.' }, { status: 400 });
    }

    const success = verifyCustomerEmail(verificationToken.email);
    if (!success) {
      return NextResponse.json({ ok: false, error: 'Failed to verify email.' }, { status: 500 });
    }

    // Create welcome notification
    const { listCustomers, createCustomerNotification } = await import('@/lib/db/queries');
    const customer = listCustomers().find(c => c.email === verificationToken.email);
    if (customer) {
        createCustomerNotification({
            customerId: customer.id,
            kind: 'system',
            title: 'Welcome to NovaShop!',
            body: `Hi ${customer.name}, we're excited to have you here. Explore our latest collections and exclusive deals.`,
            href: '/products',
            action: 'Start Shopping',
            at: new Date().toISOString()
        });
    }

    deleteCustomerVerificationToken(verificationToken.email);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: 'Server error' }, { status: 500 });
  }
}
