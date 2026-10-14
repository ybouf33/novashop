import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { listStoreSections, saveStoreSection, deleteStoreSection } from '@/lib/store-content';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  return NextResponse.json({ sections: listStoreSections() });
}
export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try { saveStoreSection(await request.json()); return NextResponse.json({ sections: listStoreSections() }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save section.' }, { status: 400 }); }
}
export async function DELETE(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: 'Invalid section.' }, { status: 400 });
  deleteStoreSection(id); return NextResponse.json({ sections: listStoreSections() });
}
