import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  listCollections,
  createCollection,
  customerForToken,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const view = (searchParams.get('view') as any) || 'all';

  const cookieStore = await cookies();
  const token = cookieStore.get('customer_session')?.value;
  const customer = customerForToken(token);

  const collections = listCollections({
    view,
    customerId: customer ? customer.id : null,
  });

  return NextResponse.json({ collections, customerId: customer?.id || null });
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_session')?.value;
    const customer = customerForToken(token);

    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Collection name is required' }, { status: 400 });
    }

    const isGlobal = Boolean(body.isGlobal && !customer); // only admin can create global collections without customer id

    const collection = createCollection({
      name: body.name.trim(),
      slug: body.slug,
      tagline: body.tagline?.trim() || (isGlobal ? 'Featured' : 'Community Edit'),
      description: body.description?.trim() || '',
      cover: body.cover?.trim(),
      gradient: body.gradient || 'from-purple-600/85 to-purple-900/40',
      isGlobal,
      isPublic: body.isPublic !== undefined ? Boolean(body.isPublic) : true,
      createdBy: customer ? customer.id : null,
      authorName: customer ? customer.name : (body.authorName || 'VegasTech Team'),
      authorAvatar: customer ? (customer.avatar || '') : '',
      productIds: Array.isArray(body.productIds) ? body.productIds.map(Number) : [],
    });

    return NextResponse.json({ collection });
  } catch (err: any) {
    console.error('Failed to create collection:', err);
    return NextResponse.json({ error: err.message || 'Failed to create collection' }, { status: 500 });
  }
}
