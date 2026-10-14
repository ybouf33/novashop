import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { listManagedPages, saveManagedPage, storePageContext, unpublishPage, validPagePath } from '@/lib/managed-pages';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  return NextResponse.json({ pages: listManagedPages(), context: storePageContext() }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const input = await request.json();
    if (input.action === 'unpublish') {
      if (typeof input.page?.path !== 'string' || !validPagePath(input.page.path) || !['en','fr','ar'].includes(input.page.locale)) throw new Error('Invalid page.');
      unpublishPage(input.page.path, input.page.locale);
    } else if (input.action === 'save' || input.action === 'publish') saveManagedPage(input.page, input.action === 'publish');
    else throw new Error('Invalid action.');
    return NextResponse.json({ pages: listManagedPages() });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save page.' }, { status: 400 }); }
}
