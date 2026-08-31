import { NextResponse } from 'next/server';
import { getStoreSettings } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = getStoreSettings();
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch settings.' }, { status: 500 });
  }
}
