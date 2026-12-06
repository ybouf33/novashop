import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { adminUpdateReview, deleteReview, getReviewById } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }
  try {
    const { id } = await params;
    const reviewId = Number(id);
    if (!reviewId || isNaN(reviewId)) {
      return NextResponse.json({ error: 'Invalid review id.' }, { status: 400 });
    }

    const body = await request.json();

    const ok = adminUpdateReview(reviewId, body);
    if (!ok) {
      return NextResponse.json({ error: 'Review not found or update failed.' }, { status: 404 });
    }

    const review = getReviewById(reviewId);
    return NextResponse.json({ ok, review });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update review.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }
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
