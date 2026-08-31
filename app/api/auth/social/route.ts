import { NextResponse } from 'next/server';
import { signInSocial } from '@/lib/db/queries';
import { publicCustomer, setSessionCookie } from '@/lib/db/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { provider, credential } = await request.json();

    if (provider === 'google') {
      let payload;

      // Check if it's an ID Token (JWT starts with eyJ) or Access Token
      if (credential.startsWith('eyJ') && credential.includes('.')) {
        // ID Token Flow
        const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
        const data = await res.json();
        if (!res.ok) {
          console.error('Google ID Token Validation Error:', data);
          return NextResponse.json(
            { ok: false, error: `Google ID token validation failed: ${data.error_description || data.error || 'Unknown error'}` },
            { status: 400 }
          );
        }
        payload = data;
      } else {
        // Access Token Flow (TokenClient)
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${credential}` },
        });
        const data = await res.json();
        if (!res.ok) {
          console.error('Google UserInfo Error:', data);
          return NextResponse.json(
            { ok: false, error: `Google userinfo failed: ${data.error_description || data.error || 'Unknown error'}` },
            { status: 400 }
          );
        }
        payload = {
          sub: data.sub,
          email: data.email,
          name: data.name,
        };
      }

      if (!payload.sub || !payload.email) {
        return NextResponse.json({ ok: false, error: 'Malformed Google payload.' }, { status: 400 });
      }

      const result = signInSocial('google', payload.sub, payload.email, payload.name || payload.email);
      await setSessionCookie(result.session.token, result.session.maxAge);
      return NextResponse.json({ ok: true, user: publicCustomer(result.customer) });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported provider.' }, { status: 400 });
  } catch (err: any) {
    console.error('Social Auth Error:', err);
    return NextResponse.json({ ok: false, error: err.message || 'Social sign-in failed.' }, { status: 500 });
  }
}
