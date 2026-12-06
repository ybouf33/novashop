import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { listAllReviews, adminCreateReview } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get('status') as any) || 'all';
    const reviews = listAllReviews({ status });
    return NextResponse.json({ reviews }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) {
    return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  }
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
