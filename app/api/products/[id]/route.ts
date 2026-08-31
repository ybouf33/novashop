import { NextResponse } from 'next/server';
import {
  deleteProduct,
  getProductBy,
  restoreProduct,
  updateProduct,
  type ProductInput,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

/** Next 15 hands route params in as a promise. */
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const product = getProductBy(id);
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  // Include deleted rows: restoring one is the whole point of `{ restore: true }`.
  const existing = getProductBy(id, true);
  if (!existing) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  let body: Partial<ProductInput> & { restore?: boolean };
  try {
    body = (await request.json()) as Partial<ProductInput> & { restore?: boolean };
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  if (body.restore) return NextResponse.json({ product: restoreProduct(existing.id) });
  return NextResponse.json({ product: updateProduct(existing.id, body) });
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  // A soft-deleted product can still be hard-deleted, so look past `deleted_at`.
  const existing = getProductBy(id, true);
  if (!existing) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  // `?hard=1` removes the row outright; the default is a soft delete so past
  // orders keep resolving their line items.
  const hard = new URL(request.url).searchParams.get('hard') === '1';
  const removed = deleteProduct(existing.id, hard);
  return NextResponse.json({ ok: removed, id: existing.id, hard });
}
