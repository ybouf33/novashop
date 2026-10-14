import { NextResponse } from 'next/server';
import { cities, credentials } from '@/lib/ameex/service';
export const dynamic = 'force-dynamic';
let cache: { key: string; until: number; data: Awaited<ReturnType<typeof cities>> } | undefined;
export async function GET() {
  const config = credentials();
  if (!config.enabled) return NextResponse.json({ cities: [] });
  try {
    const key = `${config.apiId}:${config.apiKey}`;
    if (!cache || cache.key !== key || cache.until < Date.now()) cache = { key, until: Date.now() + 300000, data: await cities() };
    return NextResponse.json({ cities: cache.data });
  } catch {
    return NextResponse.json({ error: 'Delivery cities are temporarily unavailable.' }, { status: 503 });
  }
}
