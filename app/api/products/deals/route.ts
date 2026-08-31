import { NextResponse } from 'next/server';
import { listBestDeals } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const count = Number(params.get('count')) || 6;
  const locale = params.get('locale') || undefined;

  const products = listBestDeals(count, locale);
  return NextResponse.json({ products });
}
