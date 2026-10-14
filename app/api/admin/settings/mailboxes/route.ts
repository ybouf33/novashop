import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { publicMailboxes, saveMailbox, removeMailbox } from '@/lib/mailboxes';
import { isMailRole } from '@/lib/mail-roles';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  return NextResponse.json({ mailboxes: publicMailboxes() }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const input = await request.json(); if (!isMailRole(input.role)) throw new Error('Invalid mailbox function.');
    if (input.action === 'remove') removeMailbox(input.role);
    else if (input.action === 'save') saveMailbox(input.role, input.settings);
    else throw new Error('Invalid action.');
    return NextResponse.json({ mailboxes: publicMailboxes() });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save mailbox.' }, { status: 400 }); }
}
