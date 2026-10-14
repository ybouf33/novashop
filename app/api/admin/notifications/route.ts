import { NextResponse } from 'next/server';
import { listAdminNotifications, markAdminNotificationRead, getStoreSettings } from '@/lib/db/queries';
import { formatNotificationText } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = getStoreSettings();
  const currency = settings?.currency || 'USD';
  const locale = settings?.locale || 'en-US';

  const raw = listAdminNotifications();
  const notifications = raw.map((n) => ({
    ...n,
    body: formatNotificationText(n.body, currency, locale),
  }));

  return NextResponse.json({ notifications });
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
