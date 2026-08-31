import { NextResponse } from 'next/server';
import { listHeroSlides, upsertHeroSlide, deleteHeroSlide, listLanguages, getStoreSettings, upsertTranslation } from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get('all') === '1';
  const includeTranslations = searchParams.get('includeTranslations') === '1';
  const locale = searchParams.get('locale') || undefined;
  return NextResponse.json({ slides: listHeroSlides({ includeInactive, includeTranslations, locale }) });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slide = upsertHeroSlide(body);

    // 1. Save manual translations if provided
    if (Array.isArray(body.translations)) {
      body.translations.forEach((t: any) => {
        if (t.text !== undefined) {
          upsertTranslation({
            tableName: 'hero_slides',
            recordId: slide.id,
            fieldName: t.fieldName,
            locale: t.locale,
            text: t.text,
          });
        }
      });
    }

    // 2. Auto-translate missing fields if AI is configured
    const settings = getStoreSettings();
    if (settings) {
      const activeLanguages = listLanguages().filter((l) => l.code !== 'en' && l.active);

      // Get current translations to see what's missing
      const existingSlides = listHeroSlides({ includeInactive: true, includeTranslations: true });
      const currentSlide = existingSlides.find(s => s.id === slide.id);

      for (const lang of activeLanguages) {
        const langTranslations = currentSlide?.translations?.filter(t => t.locale === lang.code) || [];
        const fields = ['badge', 'titleLine1', 'titleLine2', 'subtitle', 'ctaText'] as const;
        const missingFields = fields.filter(f => !langTranslations.find(t => t.fieldName === f && t.text));

        if (missingFields.length > 0) {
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
              missingFields.forEach((field) => {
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
            }
          } catch (err) {
            console.error(`Failed to auto-translate hero slide ${slide.id} for ${lang.code}:`, err);
          }
        }
      }
    }

    return NextResponse.json({ slide });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to save slide.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

  try {
    const ok = deleteHeroSlide(id);
    return NextResponse.json({ ok });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete slide.' }, { status: 500 });
  }
}
