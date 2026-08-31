import { NextResponse } from 'next/server';
import { broadcastCustomerNotification } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { kind, title, body: content, href, action } = body;

    if (!kind || !title || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const count = broadcastCustomerNotification({
      kind,
      title,
      body: content,
      href: href || null,
      action: action || null,
      at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to broadcast notification' }, { status: 500 });
  }
}
