import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  getCollectionBySlug,
  updateCollection,
  deleteCollection,
  customerForToken,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_session')?.value;
  const customer = customerForToken(token);

  const collection = getCollectionBySlug(slug, customer?.id || null);

  if (!collection) {
    return NextResponse.json({ error: 'Collection not found or private' }, { status: 404 });
  }

  return NextResponse.json({ collection, currentCustomerId: customer?.id || null });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_session')?.value;
    const customer = customerForToken(token);

    const existing = getCollectionBySlug(slug, customer?.id || null);
    if (!existing) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    // Permission check: must be owner or admin
    if (existing.createdBy && (!customer || customer.id !== existing.createdBy)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const body = await request.json();
    const updated = updateCollection(existing.id, body);

    return NextResponse.json({ collection: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update collection' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_session')?.value;
    const customer = customerForToken(token);

    const existing = getCollectionBySlug(slug, customer?.id || null);
    if (!existing) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    if (existing.createdBy && (!customer || customer.id !== existing.createdBy)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const ok = deleteCollection(existing.id);
    return NextResponse.json({ ok });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete collection' }, { status: 500 });
  }
}
