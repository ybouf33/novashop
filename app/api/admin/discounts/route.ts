import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { createDiscount, listDiscounts, type DiscountInput } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }

  try {
    const discounts = listDiscounts();
    return NextResponse.json({ discounts }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load discounts.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as DiscountInput;
    const discount = createDiscount(body);
    return NextResponse.json({ discount }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create discount.';
    const status = message.includes('already exists') || message.includes('required') || message.includes('Select') || message.includes('End date') || message.includes('value') || message.includes('Invalid') || message.includes('exceed')
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
