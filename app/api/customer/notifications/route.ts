import { NextResponse } from 'next/server';
import { listCustomerNotifications, markAllCustomerNotificationsRead, clearAllCustomerNotifications, markCustomerNotificationRead, deleteCustomerNotification } from '@/lib/db/queries';
import { currentCustomer } from '@/lib/db/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const customer = await currentCustomer();
  if (!customer) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const notifications = listCustomerNotifications(customer.id);
    return NextResponse.json({ notifications });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const customer = await currentCustomer();
  if (!customer) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, all } = body;

    if (all) {
      markAllCustomerNotificationsRead(customer.id);
    } else if (id) {
      markCustomerNotificationRead(Number(id), customer.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update notification' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const customer = await currentCustomer();
  if (!customer) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all') === '1';

    if (all) {
      clearAllCustomerNotifications(customer.id);
    } else if (id) {
      deleteCustomerNotification(Number(id), customer.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete notification' }, { status: 500 });
  }
}
