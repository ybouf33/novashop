import { NextResponse } from 'next/server';
import {
  deleteTopDealsCard,
  listTopDealsCards,
  upsertTopDealsCard,
  type DbTopDealsCard,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get('all') === '1';
  const locale = searchParams.get('locale') || undefined;
  const includeTranslations = searchParams.get('includeTranslations') === '1';

  const cards = listTopDealsCards({ includeInactive, locale, includeTranslations });
  return NextResponse.json({ cards });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<DbTopDealsCard>;
    const card = upsertTopDealsCard(body);
    return NextResponse.json({ card });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save card' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  if (!id) {
    return NextResponse.json({ error: 'Missing card ID' }, { status: 400 });
  }

  const success = deleteTopDealsCard(id);
  return NextResponse.json({ success });
}
