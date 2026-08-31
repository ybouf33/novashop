import { NextResponse } from 'next/server';
import { listRecentlyViewedProducts } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const count = Number(params.get('count')) || 4;
  const locale = params.get('locale') || undefined;
  const rawIds = params.get('ids');
  const ids = rawIds ? rawIds.split(',').map(Number).filter(id => !isNaN(id)) : [];

  const products = listRecentlyViewedProducts(ids, count, { locale });

  return NextResponse.json({ products });
}
