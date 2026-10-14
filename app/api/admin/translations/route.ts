import { getAdminSessionUser } from '@/lib/db/admin-session';
import { NextResponse } from 'next/server';
import { listTranslations, upsertTranslation } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const tableName = params.get('tableName');
  const recordId = params.get('recordId');

  if (!tableName || !recordId) {
    return NextResponse.json({ error: 'Provide tableName and recordId.' }, { status: 400 });
  }

  try {
    return NextResponse.json({ translations: listTranslations(tableName, recordId) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list translations.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  let body: {
    tableName: string;
    recordId: string | number;
    fieldName: string;
    locale: string;
    text: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  if (!body.tableName || !body.recordId || !body.fieldName || !body.locale || body.text === undefined) {
    return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
  }

  try {
    return NextResponse.json({ translation: upsertTranslation(body) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to save translation.' }, { status: 500 });
  }
}
