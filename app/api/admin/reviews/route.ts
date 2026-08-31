import { NextResponse } from 'next/server';
import { listAllReviews, adminCreateReview } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get('status') as any) || 'all';
    const reviews = listAllReviews({ status });
    return NextResponse.json({ reviews });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = adminCreateReview(body);

    if (!result.ok) {
      return NextResponse.json({ error: result.error || 'Failed to create review' }, { status: 400 });
    }

    return NextResponse.json({ ok: true, reviewId: result.reviewId }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
