import { NextResponse } from 'next/server';
import { readAdminSessionToken } from '@/lib/db/admin-session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const token = await readAdminSessionToken();
  if (!token) return NextResponse.json({ user: null });

  try {
    const sessionData = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
    return NextResponse.json({ user: sessionData });
  } catch {
    return NextResponse.json({ user: null });
  }
}
