import { NextResponse } from 'next/server';
import { markReviewHelpful } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; reviewId: string }> }
) {
  try {
    const { reviewId } = await params;
    const numericId = Number(reviewId);
    if (!numericId || Number.isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid review ID.' }, { status: 400 });
    }

    const res = markReviewHelpful(numericId);
    if (!res.ok) {
      return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, helpful: res.helpful });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update review.' },
      { status: 500 }
    );
  }
}
