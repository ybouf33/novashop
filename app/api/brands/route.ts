import { NextResponse } from 'next/server';
import {
  deleteBrand,
  listBrands,
  upsertBrand,
  type DbBrand,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get('all') === '1';
  const featuredOnly = searchParams.get('featured') === '1';
  const locale = searchParams.get('locale') || undefined;
  const includeTranslations = searchParams.get('includeTranslations') === '1';

  const brands = listBrands({
    includeInactive,
    featuredOnly,
    locale,
    includeTranslations,
  });

  return NextResponse.json({ brands });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<DbBrand>;
    if (!body.id && !body.name?.trim()) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 });
    }
    if (body.id && body.name !== undefined && !body.name.trim()) {
      return NextResponse.json({ error: 'Brand name cannot be empty' }, { status: 400 });
    }

    const brand = upsertBrand(body);
    return NextResponse.json({ brand });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save brand' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const idOrSlug = searchParams.get('id') || searchParams.get('slug');
  if (!idOrSlug) {
    return NextResponse.json({ error: 'Missing brand ID or slug' }, { status: 400 });
  }

  const result = deleteBrand(idOrSlug);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || 'Cannot delete brand' }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
