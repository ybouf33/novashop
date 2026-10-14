import { withOrderTracking } from '@/lib/ameex/order-tracking';
import { NextResponse } from 'next/server';
import { lookupOrder } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get('ref');
  const email = searchParams.get('email');



  if (!ref) {
    return NextResponse.json({ error: 'Reference required' }, { status: 400 });
  }

  try {
    const order = lookupOrder(ref, email || undefined);


    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order: await withOrderTracking(order, true) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {

    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 });
  }
}
