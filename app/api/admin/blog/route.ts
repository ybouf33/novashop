import { getAdminSessionUser } from '@/lib/db/admin-session';
import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';
import { listBlogPosts, upsertBlogPost, listLanguages, getStoreSettings, upsertTranslation } from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const includeTranslations = searchParams.get('includeTranslations') === '1';
  const locale = searchParams.get('locale') || undefined;
  const status = (searchParams.get('status') as any) || 'all';
  return NextResponse.json({ posts: listBlogPosts({ includeTranslations, locale, status }) });
}

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const body = await request.json();
    const post = upsertBlogPost(body);

    // 1. Save manual translations if provided
    if (Array.isArray(body.translations)) {
      body.translations.forEach((t: any) => {
        if (t.text !== undefined) {
          upsertTranslation({
            tableName: 'blog_posts',
            recordId: post.slug,
            fieldName: t.fieldName,
            locale: t.locale,
            text: t.text,
          });
        }
      });
    }

    // 2. Auto-translate missing fields if AI is configured
    const settings = getStoreSettings();
    const sourceTable = getDb().prepare("SELECT name FROM sqlite_master WHERE name='product_blog_sources'").get();
    const productGenerated = sourceTable && getDb().prepare('SELECT slug FROM product_blog_sources WHERE slug=?').get(post.slug);
    if (settings && !productGenerated) {
      const activeLanguages = listLanguages().filter((l) => l.code !== 'en' && l.active);

      // Get current translations to see what's missing
      const existingPosts = listBlogPosts({ includeTranslations: true });
      const currentPost = existingPosts.find(p => p.slug === post.slug);

      for (const lang of activeLanguages) {
        const langTranslations = currentPost?.translations?.filter(t => t.locale === lang.code) || [];
        const fields = ['title', 'excerpt', 'body', 'category', 'authorRole'] as const;
        const missingFields = fields.filter(f => !langTranslations.find(t => t.fieldName === f && t.text));

        if (missingFields.length > 0) {
          try {
            const translated = await translateWithFallback(
              {
                title: post.title,
                excerpt: post.excerpt,
                body: JSON.stringify(post.body || []),
                category: post.category,
                authorRole: post.authorRole,
              },
              lang.name,
              settings
            );

            if (translated) {
              missingFields.forEach((field) => {
                const text = translated[field as keyof typeof translated];
                if (text) {
                  upsertTranslation({
                    tableName: 'blog_posts',
                    recordId: post.slug,
                    fieldName: field,
                    locale: lang.code,
                    text: text,
                  });
                }
              });
            }
          } catch (err) {
            console.error(`Failed to auto-translate blog post ${post.slug} for ${lang.code}:`, err);
          }
        }
      }
    }

    return NextResponse.json({ post });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to save post.' }, { status: 500 });
  }
}
