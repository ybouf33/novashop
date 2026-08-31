import { NextResponse } from 'next/server';
import { lookupOrder } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get('ref');
  const email = searchParams.get('email');

  console.log('Order lookup request:', { ref, email });

  if (!ref) {
    return NextResponse.json({ error: 'Reference required' }, { status: 400 });
  }

  try {
    const order = lookupOrder(ref, email || undefined);
    console.log('Order lookup result found:', !!order);

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err: any) {
    console.error('Order lookup system error:', err);
    return NextResponse.json({ error: 'Lookup failed', detail: err.message }, { status: 500 });
  }
}
