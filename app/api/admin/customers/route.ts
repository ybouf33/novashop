import { NextResponse } from 'next/server';
import {
  listCustomers,
  adminCreateCustomer,
  adminUpdateCustomer,
  adminDeleteCustomer,
} from '@/lib/db/queries';
import { getAdminSessionUser } from '@/lib/db/admin-session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tier = searchParams.get('tier');
    const q = searchParams.get('q')?.trim().toLowerCase();

    let customers = listCustomers();

    if (tier && tier !== 'all') {
      customers = customers.filter((c) => c.tier === tier);
    }

    if (q) {
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ customers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch customers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = adminCreateCustomer(body);

    if (!result.ok) {
      return NextResponse.json({ error: result.error || 'Failed to create customer' }, { status: 400 });
    }

    return NextResponse.json({ ok: true, customer: result.customer }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });

    const body = await request.json();
    const updated = adminUpdateCustomer(id, body);

    if (!updated) {
      return NextResponse.json({ error: 'Customer not found or update failed' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, customer: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const sessionUser = await getAdminSessionUser();
    if (!sessionUser || sessionUser.role !== 'Owner') {
      return NextResponse.json(
        { error: 'Forbidden: Only the store Owner can delete customers.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });

    const ok = adminDeleteCustomer(id);
    return NextResponse.json({ ok });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
