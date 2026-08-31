import { NextResponse } from 'next/server';
import { getSocialAuthSettings, upsertSocialAuthSettings } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = getSocialAuthSettings();
    // Mask secrets
    if (settings) {
      if (settings.googleClientSecret) settings.googleClientSecret = '********';
      if (settings.applePrivateKey) settings.applePrivateKey = '********';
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
    const current = getSocialAuthSettings();

    // Preserve secrets if they were masked
    if (body.googleClientSecret === '********' && current) {
      body.googleClientSecret = current.googleClientSecret;
    }
    if (body.applePrivateKey === '********' && current) {
      body.applePrivateKey = current.applePrivateKey;
    }

    const settings = upsertSocialAuthSettings(body);
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to save settings.' }, { status: 500 });
  }
}
