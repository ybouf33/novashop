import { NextResponse } from 'next/server';
import { listSidePanelSuggestions } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url);
  const count = Number(params.searchParams.get('count')) || 2;
  const locale = params.searchParams.get('locale') || undefined;
  const rawExclude = params.searchParams.get('excludeIds');
  const excludeIds = rawExclude ? rawExclude.split(',').map(Number).filter(id => !isNaN(id)) : [];

  const products = listSidePanelSuggestions(count, { excludeIds, locale });

  return NextResponse.json({ products });
}
