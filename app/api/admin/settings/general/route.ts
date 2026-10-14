import { normalizeSocialLinks } from '@/lib/social-links';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { NextResponse } from 'next/server';
import { getStoreSettings, upsertStoreSettings } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = getStoreSettings();
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch settings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const body = await request.json();
    if (body.socialLinks !== undefined) {
      try { body.socialLinks = normalizeSocialLinks(body.socialLinks); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid social links.' }, { status: 400 }); }
    }
    const current = getStoreSettings();
    const settings = upsertStoreSettings({ ...current, ...body });
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to save settings.' }, { status: 500 });
  }
}
