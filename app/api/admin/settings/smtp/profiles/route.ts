import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { getSmtpSettings } from '@/lib/db/queries';
import { activateSmtpProfile, deleteSmtpProfile, listSmtpProfiles, maskSmtp, saveSmtpProfile } from '@/lib/smtp-profiles';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  return NextResponse.json({ profiles: listSmtpProfiles() }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const input = await request.json();
    if (input.action === 'save') saveSmtpProfile(input.name);
    else {
      if (!Number.isSafeInteger(input.id) || input.id < 1) throw new Error('Invalid profile.');
      if (input.action === 'activate') activateSmtpProfile(input.id);
      else if (input.action === 'delete') deleteSmtpProfile(input.id);
      else throw new Error('Invalid action.');
    }
    return NextResponse.json({ profiles: listSmtpProfiles(), settings: maskSmtp(getSmtpSettings()) });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update profiles.' }, { status: 400 }); }
}
