import { NextResponse } from 'next/server';
import { currentCustomer } from '@/lib/db/session';
import {
  listWishlist,
  getWishlistIds,
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
  clearWishlist,
  syncWishlist,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') || 'en';

  const customer = await currentCustomer();
  if (!customer) {
    return NextResponse.json({
      authenticated: false,
      items: [],
      ids: [],
      count: 0,
    });
  }

  const items = listWishlist(customer.id, { locale });
  const ids = getWishlistIds(customer.id);

  return NextResponse.json({
    authenticated: true,
    items,
    ids,
    count: ids.length,
  });
}

export async function POST(request: Request) {
  try {
    const customer = await currentCustomer();
    const body = await request.json();
    const { action = 'toggle', productId, productIds = [], locale = 'en' } = body;

    if (!customer) {
      // Return guest-friendly response so client can maintain local storage
      return NextResponse.json({
        ok: true,
        authenticated: false,
        action,
        productId,
      });
    }

    if (action === 'toggle' && productId) {
      const isAdded = toggleWishlist(customer.id, Number(productId));
      const ids = getWishlistIds(customer.id);
      const items = listWishlist(customer.id, { locale });
      return NextResponse.json({
        ok: true,
        authenticated: true,
        isWishlisted: isAdded,
        ids,
        items,
        count: ids.length,
      });
    }

    if (action === 'add' && productId) {
      addToWishlist(customer.id, Number(productId));
      const ids = getWishlistIds(customer.id);
      return NextResponse.json({
        ok: true,
        authenticated: true,
        isWishlisted: true,
        ids,
        count: ids.length,
      });
    }

    if (action === 'remove' && productId) {
      removeFromWishlist(customer.id, Number(productId));
      const ids = getWishlistIds(customer.id);
      const items = listWishlist(customer.id, { locale });
      return NextResponse.json({
        ok: true,
        authenticated: true,
        isWishlisted: false,
        ids,
        items,
        count: ids.length,
      });
    }

    if (action === 'clear') {
      clearWishlist(customer.id);
      return NextResponse.json({
        ok: true,
        authenticated: true,
        ids: [],
        items: [],
        count: 0,
      });
    }

    if (action === 'sync') {
      const ids = syncWishlist(
        customer.id,
        Array.isArray(productIds) ? productIds.map(Number) : []
      );
      const items = listWishlist(customer.id, { locale });
      return NextResponse.json({
        ok: true,
        authenticated: true,
        ids,
        items,
        count: ids.length,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
