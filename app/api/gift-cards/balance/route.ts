import { NextResponse } from 'next/server';
import { getGiftCard } from '@/lib/db/queries';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code')?.trim();

    if (!code) {
      return NextResponse.json({ error: 'Please enter a gift card code.' }, { status: 400 });
    }

    const card = getGiftCard(code);
    if (!card) {
      return NextResponse.json({ error: 'Gift card not found in database.' }, { status: 404 });
    }

    return NextResponse.json({
      card: {
        code: card.code,
        balance: card.balance,
        initialBalance: card.initialBalance,
        currency: card.currency,
        status: card.status,
        design: card.design,
        expiresAt: card.expiresAt,
      },
    });
  } catch (error) {
    console.error('Gift card balance check error:', error);
    return NextResponse.json({ error: 'Failed to verify gift card balance.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const code = body.code?.trim();

    if (!code) {
      return NextResponse.json({ error: 'Please enter a gift card code.' }, { status: 400 });
    }

    const card = getGiftCard(code);
    if (!card) {
      return NextResponse.json({ error: 'Gift card not found in database.' }, { status: 404 });
    }

    return NextResponse.json({
      card: {
        code: card.code,
        balance: card.balance,
        initialBalance: card.initialBalance,
        currency: card.currency,
        status: card.status,
        design: card.design,
        expiresAt: card.expiresAt,
      },
    });
  } catch (error) {
    console.error('Gift card balance check error:', error);
    return NextResponse.json({ error: 'Failed to verify gift card balance.' }, { status: 500 });
  }
}
