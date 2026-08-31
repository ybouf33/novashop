import { NextResponse } from 'next/server';
import { getSmtpSettings, upsertSmtpSettings } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = getSmtpSettings();
    // Don't return the actual password for security, just a placeholder if it exists
    if (settings && settings.pass) {
      settings.pass = '********';
    }
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch settings.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // If the password is the placeholder, keep the old password
    if (body.pass === '********') {
      const current = getSmtpSettings();
      if (current) body.pass = current.pass;
    }

    const settings = upsertSmtpSettings(body);
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to save settings.' }, { status: 500 });
  }
}
