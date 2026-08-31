import { NextResponse } from 'next/server';
import { updateBlogPostStatus, getBlogPostBySlug, type BlogPostStatus } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const existing = getBlogPostBySlug(slug);
    if (!existing) {
      return NextResponse.json({ error: 'Article not found.' }, { status: 404 });
    }

    const body = await request.json();
    const status = body.status as BlogPostStatus;
    const rejectionReason = String(body.rejectionReason || '');

    if (!status || !['published', 'pending', 'rejected', 'draft'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
    }

    const ok = updateBlogPostStatus(slug, status, rejectionReason);
    const updated = getBlogPostBySlug(slug);

    return NextResponse.json({ ok, post: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update article status.' }, { status: 500 });
  }
}
