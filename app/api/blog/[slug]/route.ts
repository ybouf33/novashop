import { getAdminSessionUser } from '@/lib/db/admin-session';
import { NextResponse } from 'next/server';
import { getBlogPostBySlug, listRelatedBlogPosts } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') || undefined;

  const post = getBlogPostBySlug(slug, locale);
  if (!post || (post.status !== 'published' && !(await getAdminSessionUser())?.email)) {
    return NextResponse.json({ error: 'Article not found.' }, { status: 404 });
  }

  const related = listRelatedBlogPosts(slug, post.category, { locale });

  return NextResponse.json({ post, related });
}
