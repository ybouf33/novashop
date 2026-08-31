import { NextResponse } from 'next/server';
import { signOutToken } from '@/lib/db/queries';
import { clearSessionCookie, readSessionToken } from '@/lib/db/session';

export const dynamic = 'force-dynamic';

export async function POST() {
  // Delete the row as well as the cookie, so a copied token stops working.
  signOutToken(await readSessionToken());
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
