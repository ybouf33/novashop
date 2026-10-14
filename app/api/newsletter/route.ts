import { NextResponse } from 'next/server';
import { subscribeEmail } from '@/lib/store-content';
export async function POST(request: Request) {
  try {
    if (Number(request.headers.get('content-length')) > 4096) return NextResponse.json({ error: 'Invalid request.' }, { status: 413 });
    const body = await request.json();
    subscribeEmail(body.email, body.locale);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const invalid = error instanceof Error && error.message === 'Enter a valid email address.';
    return NextResponse.json({ error: invalid ? 'Enter a valid email address.' : 'Unable to subscribe. Please try again.' }, { status: invalid ? 400 : 500 });
  }
}
