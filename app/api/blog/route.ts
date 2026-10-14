import { getAdminSessionUser } from '@/lib/db/admin-session';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  listBlogPosts,
  upsertBlogPost,
  customerForToken,
  getBlogPostBySlug,
  listRelatedBlogPosts,
} from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') || undefined;
  const slug = searchParams.get('slug') || undefined;

  if (slug) {
    const post = getBlogPostBySlug(slug, locale);
    if (!post || (post.status !== 'published' && !(await getAdminSessionUser())?.email)) {
      return NextResponse.json({ error: 'Article not found.' }, { status: 404 });
    }
    const related = listRelatedBlogPosts(slug, post.category, { locale });
    return NextResponse.json({ post, related });
  }

  const posts = listBlogPosts({ locale, status: 'published' });
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_session')?.value;
    const customer = customerForToken(token);

    if (!customer) {
      return NextResponse.json({ error: 'Please sign in to submit a blog article.' }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title || '').trim();
    const excerpt = String(body.excerpt || '').trim();
    const category = body.category || 'Style';
    const cover = String(body.cover || '').trim() || 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200';
    const articleBody = Array.isArray(body.body) ? body.body : [{ heading: 'Introduction', paragraphs: [String(body.content || '')] }];

    if (!title) {
      return NextResponse.json({ error: 'Article title is required.' }, { status: 400 });
    }
    if (!excerpt) {
      return NextResponse.json({ error: 'A short summary / excerpt is required.' }, { status: 400 });
    }

    // Generate unique slug from title
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `article-${Date.now()}`;
    
    let slug = baseSlug;
    let counter = 1;
    while (getBlogPostBySlug(slug)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const words = articleBody.reduce(
      (sum: number, section: any) =>
        sum + (section.paragraphs || []).reduce((count: number, p: string) => count + p.split(/\s+/).length, 0),
      0
    );
    const readMinutes = Math.max(1, Math.ceil(words / 180));

    const post = upsertBlogPost({
      slug,
      title,
      excerpt,
      category,
      author: customer.name,
      authorRole: 'Community Writer',
      publishedAt: new Date().toISOString().slice(0, 10),
      readMinutes,
      cover,
      body: articleBody,
      featured: false,
      status: 'pending', // Requires admin verification and approval
      authorId: customer.id,
      authorAvatar: customer.avatar || '',
      authorEmail: customer.email,
      rejectionReason: '',
    });

    return NextResponse.json({
      post,
      message: 'Your article has been submitted for review! It will be published once verified by the admin team.',
    });
  } catch (err: any) {
    console.error('Failed to submit blog post:', err);
    return NextResponse.json({ error: err.message || 'Failed to submit article.' }, { status: 500 });
  }
}
