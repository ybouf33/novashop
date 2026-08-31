import { NextResponse } from 'next/server';
import {
  listPromoCards,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'Card ID required' }, { status: 400 });

    const settings = getStoreSettings();
    if (!settings) return NextResponse.json({ error: 'Settings not loaded' }, { status: 500 });

    const cards = listPromoCards({ includeInactive: true, includeTranslations: true });
    const card = cards.find((c) => c.id === Number(id));
    if (!card) return NextResponse.json({ error: 'Card not found' }, { status: 404 });

    const activeLanguages = listLanguages().filter((l) => l.code !== 'en' && l.active);

    for (const lang of activeLanguages) {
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
          const fields = ['badge', 'title', 'subtitle', 'discountText', 'ctaText'] as const;
          fields.forEach((field) => {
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
        console.error(`Failed translation for promo card ${id} to ${lang.code}:`, err);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Translation failed' }, { status: 500 });
  }
}
