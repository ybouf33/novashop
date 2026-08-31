import { NextResponse } from 'next/server';
import {
  listBrands,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { slug } = await request.json();
    if (!slug) return NextResponse.json({ error: 'Brand slug required' }, { status: 400 });

    const settings = getStoreSettings();
    if (!settings) return NextResponse.json({ error: 'Settings not loaded' }, { status: 500 });

    const brands = listBrands({ includeInactive: true, includeTranslations: true });
    const brand = brands.find((b) => b.slug === slug);
    if (!brand) return NextResponse.json({ error: 'Brand not found' }, { status: 404 });

    const activeLanguages = listLanguages().filter((l) => l.code !== 'en' && l.active);

    for (const lang of activeLanguages) {
      try {
        const translated = await translateWithFallback(
          {
            name: brand.name,
            category: brand.category,
            description: brand.description,
          },
          lang.name,
          settings
        );

        if (translated) {
          const fields = ['name', 'category', 'description'] as const;
          fields.forEach((field) => {
            const text = translated[field as keyof typeof translated];
            if (text) {
              upsertTranslation({
                tableName: 'brands',
                recordId: brand.slug,
                fieldName: field,
                locale: lang.code,
                text: text,
              });
            }
          });
        }
      } catch (err) {
        console.error(`Failed translation for brand ${slug} to ${lang.code}:`, err);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Translation failed' }, { status: 500 });
  }
}
