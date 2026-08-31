import { NextResponse } from 'next/server';
import { listAdminInvitations } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const invitations = listAdminInvitations();
    return NextResponse.json({ invitations });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch invitations' }, { status: 500 });
  }
}
