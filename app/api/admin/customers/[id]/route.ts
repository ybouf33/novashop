import { NextResponse } from 'next/server';
import {
  getCustomerById,
  adminUpdateCustomer,
  adminDeleteCustomer,
  listOrders,
  listAllReviews,
} from '@/lib/db/queries';
import { getAdminSessionUser } from '@/lib/db/admin-session';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const customer = getCustomerById(id);

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const orders = listOrders({ email: customer.email });
    const allReviews = listAllReviews();
    const reviews = allReviews.filter(
      (r) => r.author === customer.name || (r.authorEmail && r.authorEmail === customer.email)
    );

    return NextResponse.json({ customer, orders, reviews });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const customerId = Number(id);
    if (!customerId) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const body = await request.json();
    const updated = adminUpdateCustomer(customerId, body);

    if (!updated) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, customer: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await getAdminSessionUser();
    if (!sessionUser || sessionUser.role !== 'Owner') {
      return NextResponse.json(
        { error: 'Forbidden: Only the store Owner can delete customers.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const customerId = Number(id);
    if (!customerId) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const ok = adminDeleteCustomer(customerId);
    return NextResponse.json({ ok });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
