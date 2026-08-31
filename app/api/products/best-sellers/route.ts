import { NextResponse } from 'next/server';
import { listBestSellers } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const count = Number(searchParams.get('count')) || 6;
  const locale = searchParams.get('locale') || undefined;

  const result = listBestSellers({ count, locale });
  return NextResponse.json(result);
}
