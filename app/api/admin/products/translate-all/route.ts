import { NextResponse } from 'next/server';
import {
  listProducts,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
  getRecordTranslations,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST() {
  const settings = getStoreSettings();
  if (!settings?.openaiKey && !settings?.googleAiKey && !settings?.openrouterKey) {
    return NextResponse.json({ error: 'AI provider is not configured.' }, { status: 400 });
  }

  try {
    const activeLanguages = listLanguages().filter((l) => l.code !== 'en');
    const products = listProducts({ status: 'active' });
    let count = 0;

    for (const product of products) {
      for (const lang of activeLanguages) {
        // Check if already translated
        const existing = getRecordTranslations('products', product.id, lang.code);
        const fields = ['title', 'category', 'description', 'features'] as const;
        const missing = fields.filter(f => !existing.some(e => e.fieldName === f && e.text.trim()));

        if (missing.length === 0) continue;

        try {
          const translated = await translateWithFallback(
            {
              title: product.title,
              category: product.category,
              description: product.description || '',
              features: JSON.stringify(product.features || []),
            },
            lang.name,
            settings
          );

          if (translated) {
            fields.forEach((field) => {
              const text = translated[field as keyof typeof translated];
              if (text) {
                upsertTranslation({
                  tableName: 'products',
                  recordId: product.id,
                  fieldName: field,
                  locale: lang.code,
                  text: text,
                });
              }
            });
            count++;
          }
        } catch (err) {
          console.error(`Failed to translate product ${product.id} for ${lang.code}:`, err);
        }
      }
    }

    return NextResponse.json({ ok: true, translatedCount: count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Bulk translation failed.' }, { status: 500 });
  }
}
