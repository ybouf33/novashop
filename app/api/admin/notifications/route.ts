import { NextResponse } from 'next/server';
import { listAdminNotifications, markAdminNotificationRead } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ notifications: listAdminNotifications() });
}

export async function PATCH(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    markAdminNotificationRead(Number(id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to update notification.' }, { status: 500 });
  }
}
