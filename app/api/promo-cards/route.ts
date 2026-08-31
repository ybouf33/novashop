import { NextResponse } from 'next/server';
import {
  listPromoCards,
  upsertPromoCard,
  deletePromoCard,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get('all') === '1';
  const includeTranslations = searchParams.get('includeTranslations') === '1';
  const locale = searchParams.get('locale') || undefined;

  const cards = listPromoCards({ includeInactive, includeTranslations, locale });
  return NextResponse.json({ cards });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const card = upsertPromoCard(body);

    // 1. Save manual translations if provided
    if (Array.isArray(body.translations)) {
      body.translations.forEach((t: any) => {
        if (t.text !== undefined) {
          upsertTranslation({
            tableName: 'promo_cards',
            recordId: card.id,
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

      const existingCards = listPromoCards({ includeInactive: true, includeTranslations: true });
      const currentCard = existingCards.find((c) => c.id === card.id);

      for (const lang of activeLanguages) {
        const langTranslations =
          currentCard?.translations?.filter((t) => t.locale === lang.code) || [];
        const fields = ['badge', 'title', 'subtitle', 'discountText', 'ctaText'] as const;
        const missingFields = fields.filter(
          (f) => !langTranslations.find((t) => t.fieldName === f && t.text)
        );

        if (missingFields.length > 0) {
          try {
            const translated = await translateWithFallback(
              {
                badge: card.badge,
                title: card.title,
                subtitle: card.subtitle,
                discountText: card.discountText,
                ctaText: card.ctaText,
              },
              lang.name,
              settings
            );

            if (translated) {
              missingFields.forEach((field) => {
                const text = translated[field as keyof typeof translated];
                if (text) {
                  upsertTranslation({
                    tableName: 'promo_cards',
                    recordId: card.id,
                    fieldName: field,
                    locale: lang.code,
                    text: text,
                  });
                }
              });
            }
          } catch (err) {
            console.error(
              `Failed to auto-translate promo card ${card.id} for ${lang.code}:`,
              err
            );
          }
        }
      }
    }

    return NextResponse.json({ card });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to save promo card.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

  try {
    const ok = deletePromoCard(id);
    return NextResponse.json({ ok });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete promo card.' }, { status: 500 });
  }
}
