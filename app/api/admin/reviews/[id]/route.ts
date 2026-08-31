import { NextResponse } from 'next/server';
import { adminUpdateReview, deleteReview, updateReviewStatus } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reviewId = Number(id);
    if (!reviewId || isNaN(reviewId)) {
      return NextResponse.json({ error: 'Invalid review id.' }, { status: 400 });
    }

    const body = await request.json();

    // If only status was passed, use updateReviewStatus or adminUpdateReview
    const ok = adminUpdateReview(reviewId, body);
    if (!ok) {
      return NextResponse.json({ error: 'Review not found or update failed.' }, { status: 404 });
    }

    return NextResponse.json({ ok });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update review.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reviewId = Number(id);
    if (!reviewId || isNaN(reviewId)) {
      return NextResponse.json({ error: 'Invalid review id.' }, { status: 400 });
    }

    const ok = deleteReview(reviewId);
    return NextResponse.json({ ok });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete review.' }, { status: 500 });
  }
}
