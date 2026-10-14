import { withOrderTracking } from '@/lib/ameex/order-tracking';
import { acceptWithAmeex, getParcel } from '@/lib/ameex/service';
import { AmeexError } from '@/lib/ameex/client';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { NextResponse } from 'next/server';
import { deleteOrder, getOrder, setOrderStatus, createCustomerNotification } from '@/lib/db/queries';
import { ORDER_STATUS_META, type OrderStatus } from '@/lib/orders';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

const STATUSES = Object.keys(ORDER_STATUS_META) as OrderStatus[];

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const order = getOrder(id);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  return NextResponse.json({ order: await withOrderTracking(order) }, { headers: { 'Cache-Control': 'no-store' } });
}

/**
 * `{ action: 'accept' }` is the button on the admin Orders screen: it moves a
 * pending order to processing and decrements stock. `{ status }` is the manual
 * override for everything after that.
 */
export async function PATCH(request: Request, { params }: Context) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  const { id } = await params;
  const existingOrder = getOrder(id);
  if (!existingOrder) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

  let body: { action?: string; status?: string; carrier?: string; trackingNumber?: string; estimatedDelivery?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  if (body.action === 'accept') {
    let result;
    try { result = await acceptWithAmeex(id); }
    catch (error) {
      return NextResponse.json({ error: error instanceof AmeexError ? error.message : 'Could not complete acceptance. Check Admin → Ameex before retrying.' }, { status: 409 });
    }
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });

    // Notify customer
    if (result.order.customerId) {
        createCustomerNotification({
            customerId: result.order.customerId,
            kind: 'order',
            title: 'Order Accepted',
            body: `Your order ${id} has been accepted and is now being packed.`,
            href: `/profile/orders/${id}`,
            action: 'Track Order',
            at: new Date().toISOString()
        });
    }

    return NextResponse.json({ order: result.order });
  }

  if (body.status) {
    if (getParcel(id)?.state === 'creating') return NextResponse.json({ error: 'Ameex parcel creation is in progress. Resolve it in Admin → Ameex first.' }, { status: 409 });
    if (body.status === 'pending' && existingOrder.acceptedAt) return NextResponse.json({ error: 'An accepted order cannot be returned to pending.' }, { status: 409 });
    if (existingOrder.status === 'pending' && ['processing', 'shipped', 'delivered'].includes(body.status)) {
      return NextResponse.json({ error: 'Accept the order first to reserve stock and create its Ameex parcel.' }, { status: 409 });
    }
    if (!STATUSES.includes(body.status as OrderStatus)) {
      return NextResponse.json({ error: `Unknown status "${body.status}".` }, { status: 400 });
    }
    const order = setOrderStatus(id, body.status as OrderStatus, {
      carrier: body.carrier,
      trackingNumber: body.trackingNumber,
      estimatedDelivery: body.estimatedDelivery,
    });

    if (order && order.customerId) {
        let title = 'Order Update';
        let content = `Your order ${id} status has been updated to ${body.status}.`;

        if (body.status === 'shipped') {
            title = 'Order Shipped 🚀';
            content = `Great news! Your order ${id} is on its way.`;
        } else if (body.status === 'delivered') {
            title = 'Order Delivered 🎁';
            content = `Your order ${id} has been successfully delivered. Enjoy!`;
        }

        createCustomerNotification({
            customerId: order.customerId,
            kind: 'order',
            title,
            body: content,
            href: `/profile/orders/${id}`,
            action: 'View Order',
            at: new Date().toISOString()
        });
    }

    return NextResponse.json({ order });
  }

  return NextResponse.json({ error: 'Send either an action or a status.' }, { status: 400 });
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  const { id } = await params;
  const parcel = getParcel(id);
  if (parcel && ['creating', 'uncertain'].includes(parcel.state)) return NextResponse.json({ error: 'Resolve the Ameex request before deleting this order.' }, { status: 409 });
  const removed = deleteOrder(id);
  if (!removed) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  return NextResponse.json({ ok: true, id });
}
