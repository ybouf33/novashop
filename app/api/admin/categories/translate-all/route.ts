import { NextResponse } from 'next/server';
import {
  listCategories,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
  getRecordTranslations,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST() {
  const settings = getStoreSettings();
  if (!settings) {
    return NextResponse.json({ error: 'Store settings not found.' }, { status: 404 });
  }

  const aiKey = settings.aiProvider === 'google' ? settings.googleAiKey :
               settings.aiProvider === 'openrouter' ? settings.openrouterKey :
               settings.openaiKey;

  if (!aiKey) {
    return NextResponse.json({ error: 'AI provider is not configured. Please add an API key in Integrations.' }, { status: 400 });
  }

  try {
    const activeLanguages = listLanguages().filter((l) => l.code !== 'en');
    const categories = listCategories();
    let count = 0;

    for (const category of categories) {
      for (const lang of activeLanguages) {
        // Check if already translated
        const existing = getRecordTranslations('categories', category.slug, lang.code);
        const fields = ['name', 'description'] as const;
        const missing = fields.filter(f => !existing.some(e => e.fieldName === f && e.text.trim()));

        if (missing.length === 0) continue;

        try {
          const translated = await translateWithFallback(
            { name: category.name, description: category.description || '' },
            lang.name,
            settings
          );

          if (translated) {
            fields.forEach((field) => {
              const text = translated[field as keyof typeof translated];
              if (text) {
                upsertTranslation({
                  tableName: 'categories',
                  recordId: category.slug,
                  fieldName: field,
                  locale: lang.code,
                  text: text,
                });
              }
            });
            count++;
          }
        } catch (err) {
          console.error(`Failed to translate category ${category.slug} for ${lang.code}:`, err);
        }
      }
    }

    return NextResponse.json({ ok: true, translatedCount: count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Bulk translation failed.' }, { status: 500 });
  }
}
