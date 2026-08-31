import { NextResponse } from 'next/server';
import { deleteLanguage, listLanguages, upsertLanguage } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ languages: listLanguages(true) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list languages.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: {
    code: string;
    name: string;
    nativeName: string;
    dir: 'ltr' | 'rtl';
    currency: string;
    active: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  if (!body.code || !body.name) {
    return NextResponse.json({ error: 'Code and Name are required.' }, { status: 400 });
  }

  try {
    return NextResponse.json({ language: upsertLanguage(body) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to save language.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const code = new URL(request.url).searchParams.get('code');
  if (!code) return NextResponse.json({ error: 'Pass ?code=.' }, { status: 400 });
  if (code === 'en') return NextResponse.json({ error: 'Cannot delete default language.' }, { status: 400 });

  try {
    return NextResponse.json({ ok: deleteLanguage(code) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete language.' }, { status: 500 });
  }
}
