import { NextResponse } from 'next/server';
import { listRecommended } from '@/lib/db/queries';
import { currentCustomer } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const count = Number(params.get('count')) || 6;
  const locale = params.get('locale') || undefined;
  const excludeIds = params.get('excludeIds')?.split(',').map(Number).filter(id => !isNaN(id));

  const customer = await currentCustomer();
  const products = listRecommended(count, { customerId: customer?.id, locale, excludeIds });

  return NextResponse.json({ products });
}
