import { NextResponse } from 'next/server';
import { createGiftCard, listGiftCards } from '@/lib/db/queries';

export async function GET() {
  try {
    const cards = listGiftCards();
    return NextResponse.json({ cards });
  } catch (error) {
    console.error('Failed to list gift cards:', error);
    return NextResponse.json({ error: 'Failed to list gift cards.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const amount = Number(body.amount);

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Please specify a valid gift card amount.' }, { status: 400 });
    }

    if (!body.recipientEmail?.trim()) {
      return NextResponse.json({ error: 'Recipient email is required.' }, { status: 400 });
    }

    const card = createGiftCard({
      amount,
      currency: body.currency || 'USD',
      senderName: body.senderName?.trim() || '',
      senderEmail: body.senderEmail?.trim() || '',
      recipientName: body.recipientName?.trim() || '',
      recipientEmail: body.recipientEmail?.trim() || '',
      message: body.message?.trim() || '',
      design: body.design || 'aurora',
    });

    return NextResponse.json({ ok: true, card }, { status: 201 });
  } catch (error) {
    console.error('Failed to create gift card:', error);
    return NextResponse.json({ error: 'Failed to create gift card.' }, { status: 500 });
  }
}
