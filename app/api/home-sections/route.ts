import { NextResponse } from 'next/server';
import { listStoreSections } from '@/lib/store-content';
export const dynamic = 'force-dynamic';
export function GET() { return NextResponse.json({ sections: listStoreSections(true) }); }
