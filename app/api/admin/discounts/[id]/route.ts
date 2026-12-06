import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { deleteDiscount, updateDiscount, type DiscountInput } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }

  const { id } = await params;
  const discountId = Number(id);
  if (!discountId || Number.isNaN(discountId)) {
    return NextResponse.json({ error: 'Invalid discount ID.' }, { status: 400 });
  }

  try {
    const body = (await request.json()) as Partial<DiscountInput>;
    const updated = updateDiscount(discountId, body);
    if (!updated) {
      return NextResponse.json({ error: 'Discount not found.' }, { status: 404 });
    }
    return NextResponse.json({ discount: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update discount.';
    const status = message.includes('already exists') || message.includes('required') || message.includes('Select') || message.includes('End date') || message.includes('value') || message.includes('Invalid') || message.includes('exceed')
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }

  const { id } = await params;
  const discountId = Number(id);
  if (!discountId || Number.isNaN(discountId)) {
    return NextResponse.json({ error: 'Invalid discount ID.' }, { status: 400 });
  }

  const ok = deleteDiscount(discountId);
  if (!ok) {
    return NextResponse.json({ error: 'Discount not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id: discountId });
}
