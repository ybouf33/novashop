import { NextResponse } from 'next/server';
import {
  deleteCategory,
  listCategories,
  upsertCategory,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const locale = params.get('locale') || undefined;
  const includeTranslations = params.get('includeTranslations') === '1';
  return NextResponse.json({ categories: listCategories({ locale, includeTranslations }) });
}

export async function POST(request: Request) {
  let body: {
    slug?: string;
    name?: string;
    description?: string;
    image?: string;
    icon?: string;
    active?: boolean;
    sortOrder?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  const name = String(body.name ?? '').trim();
  if (!name) return NextResponse.json({ error: 'Name is required.', field: 'name' }, { status: 400 });

  const slug =
    String(body.slug ?? '').trim().toLowerCase() ||
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const category = upsertCategory({ ...body, name, slug });

  // Auto-translate if AI is configured
  const settings = getStoreSettings();
  if (settings) {
    const activeLanguages = listLanguages().filter((l) => l.code !== 'en');
    for (const lang of activeLanguages) {
      try {
        const translated = await translateWithFallback(
          { name, description: body.description || '' },
          lang.name,
          settings
        );

        if (translated) {
          if (translated.name) {
            upsertTranslation({
              tableName: 'categories',
              recordId: slug,
              fieldName: 'name',
              locale: lang.code,
              text: translated.name,
            });
          }
          if (translated.description) {
            upsertTranslation({
              tableName: 'categories',
              recordId: slug,
              fieldName: 'description',
              locale: lang.code,
              text: translated.description,
            });
          }
        }
      } catch (err) {
        console.error(`Failed to auto-translate category for ${lang.code}:`, err);
      }
    }
  }

  return NextResponse.json({ category });
}

export async function DELETE(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Pass ?slug=.' }, { status: 400 });

  // Refuse while products still point at it — otherwise those products vanish
  // from /categories with no way to find them again.
  const category = listCategories().find((entry) => entry.slug === slug);
  if (!category) return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
  if (category.productCount > 0) {
    return NextResponse.json(
      { error: `${category.productCount} product(s) still use this category. Move them first.` },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: deleteCategory(slug) });
}
