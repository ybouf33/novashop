import { NextResponse } from 'next/server';
import {
  listHeroSlides,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
  getRecordTranslations,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const settings = getStoreSettings();
  if (!settings?.openaiKey && !settings?.googleAiKey && !settings?.openrouterKey) {
    return NextResponse.json({ error: 'AI provider is not configured.' }, { status: 400 });
  }

  let slideId: number | null = null;
  try {
    const body = await request.json();
    if (body.id) slideId = Number(body.id);
  } catch {
    // Ignore, might be bulk translate
  }

  try {
    const activeLanguages = listLanguages().filter((l) => l.code !== 'en' && l.active);
    let slides = listHeroSlides({ includeInactive: true });

    if (slideId) {
      slides = slides.filter(s => s.id === slideId);
    }

    let count = 0;
    for (const slide of slides) {
      for (const lang of activeLanguages) {
        // Check if already translated
        const existing = getRecordTranslations('hero_slides', slide.id, lang.code);
        const fields = ['badge', 'titleLine1', 'titleLine2', 'subtitle', 'ctaText'] as const;
        const missing = fields.filter(f => !existing.some(e => e.fieldName === f && e.text.trim()));

        if (missing.length === 0) continue;

        try {
          const translated = await translateWithFallback(
            {
              badge: slide.badge,
              titleLine1: slide.titleLine1,
              titleLine2: slide.titleLine2,
              subtitle: slide.subtitle,
              ctaText: slide.ctaText,
            },
            lang.name,
            settings
          );

          if (translated) {
            missing.forEach((field) => {
              const text = translated[field as keyof typeof translated];
              if (text) {
                upsertTranslation({
                  tableName: 'hero_slides',
                  recordId: slide.id,
                  fieldName: field,
                  locale: lang.code,
                  text: text,
                });
              }
            });
            count++;
          }
        } catch (err) {
          console.error(`Failed to translate hero slide ${slide.id} for ${lang.code}:`, err);
        }
      }
    }

    return NextResponse.json({ ok: true, translatedCount: count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Bulk translation failed.' }, { status: 500 });
  }
}
