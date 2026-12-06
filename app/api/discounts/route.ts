import { NextResponse } from 'next/server';
import { getStoreSettings, listDiscounts, listProducts } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const all = listDiscounts();
    const settings = getStoreSettings();
    const tz = settings?.timezone || 'UTC';
    let today = new Date().toISOString().slice(0, 10);
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const part = (type: string) => parts.find((p) => p.type === type)?.value || '';
      const formatted = `${part('year')}-${part('month')}-${part('day')}`;
      if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) today = formatted;
    } catch {}

    const products = listProducts({ status: 'active' });
    const productTitleMap = new Map(products.map((p) => [p.id, p.title]));

    const discounts = all.map((d) => ({
      id: d.id,
      code: d.code,
      description: d.description,
      type: d.type,
      value: d.value,
      minSpend: d.minSpend,
      limit: d.limit,
      used: d.used,
      startsAt: d.startsAt,
      endsAt: d.endsAt,
      appliesTo: d.appliesTo,
      productIds: d.productIds,
      productNames: d.productIds.map((id) => productTitleMap.get(id)).filter(Boolean) as string[],
      active: d.active,
      expired:
        !d.active ||
        (Boolean(d.endsAt) && today > d.endsAt) ||
        (d.limit > 0 && d.used >= d.limit),
      scheduled: d.active && Boolean(d.startsAt) && today < d.startsAt,
    }));

    return NextResponse.json({ discounts, today }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load discounts.' },
      { status: 500 }
    );
  }
}
