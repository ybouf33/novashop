import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { getSmtpSettings, upsertSmtpSettings } from '@/lib/db/queries';
import { maskSmtp, validateSmtp } from '@/lib/smtp-profiles';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  return NextResponse.json({ settings: maskSmtp(getSmtpSettings()) }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try { return NextResponse.json({ settings: maskSmtp(upsertSmtpSettings(validateSmtp(await request.json()))) }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save SMTP settings.' }, { status: 400 }); }
}
