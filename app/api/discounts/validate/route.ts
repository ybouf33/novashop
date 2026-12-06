import { NextResponse } from 'next/server';
import { validateAndCalculateDiscount } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code?: string;
      items?: { productId: number; price?: number; qty: number }[];
      shipping?: number;
    };

    const result = validateAndCalculateDiscount({
      code: body.code || '',
      items: Array.isArray(body.items) ? body.items : [],
      shipping: body.shipping,
    });

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error || 'Invalid discount code.' },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    return NextResponse.json(
      { valid: false, error: err instanceof Error ? err.message : 'Could not validate discount code.' },
      { status: 500 }
    );
  }
}
