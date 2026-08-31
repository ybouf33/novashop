import { NextResponse } from 'next/server';
import { getSocialAuthSettings } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = getSocialAuthSettings();
  return NextResponse.json({
    providers: {
      google: settings?.googleEnabled ? { clientId: settings.googleClientId } : null,
      apple: settings?.appleEnabled ? { clientId: settings.appleClientId } : null,
    }
  });
}
