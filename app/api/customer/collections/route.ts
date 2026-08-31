import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  getCustomerCollectionsWithProduct,
  listCollections,
  customerForToken,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = Number(searchParams.get('productId'));

  const cookieStore = await cookies();
  const token = cookieStore.get('customer_session')?.value;
  const customer = customerForToken(token);

  if (!customer) {
    return NextResponse.json({ authenticated: false, collections: [] });
  }

  if (productId) {
    const collections = getCustomerCollectionsWithProduct(customer.id, productId);
    return NextResponse.json({ authenticated: true, collections });
  }

  const collections = listCollections({ view: 'mine', customerId: customer.id });
  return NextResponse.json({ authenticated: true, collections });
}
