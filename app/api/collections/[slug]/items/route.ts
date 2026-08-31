import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  getCollectionBySlug,
  addProductToCollection,
  removeProductFromCollection,
  customerForToken,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_session')?.value;
    const customer = customerForToken(token);

    const collection = getCollectionBySlug(slug, customer?.id || null);
    if (!collection) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    if (collection.createdBy && (!customer || customer.id !== collection.createdBy)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const body = await request.json();
    const productId = Number(body.productId);
    const action = body.action || 'add';

    if (!productId) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 });
    }

    let ok = false;
    if (action === 'remove') {
      ok = removeProductFromCollection(collection.id, productId);
    } else {
      ok = addProductToCollection(collection.id, productId);
    }

    return NextResponse.json({ ok, action, productId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to modify collection items' }, { status: 500 });
  }
}
