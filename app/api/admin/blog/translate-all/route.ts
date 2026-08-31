import { NextResponse } from 'next/server';
import {
  listBlogPosts,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
  getRecordTranslations,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const settings = getStoreSettings();
  if (!settings?.openaiKey && !settings?.googleAiKey && !settings?.openrouterKey) {
    return NextResponse.json({ error: 'AI provider is not configured.' }, { status: 400 });
  }

  let slug: string | null = null;
  try {
    const body = await request.json();
    if (body.slug) slug = String(body.slug);
  } catch {
    // Bulk translate
  }

  try {
    const activeLanguages = listLanguages().filter((l) => l.code !== 'en' && l.active);
    let posts = listBlogPosts();

    if (slug) {
      posts = posts.filter(p => p.slug === slug);
    }

    let count = 0;
    for (const post of posts) {
      for (const lang of activeLanguages) {
        // Check if already translated
        const existing = getRecordTranslations('blog_posts', post.slug, lang.code);
        const fields = ['title', 'excerpt', 'body', 'category', 'authorRole'] as const;
        const missing = fields.filter(f => !existing.some(e => e.fieldName === f && e.text.trim()));

        if (missing.length === 0) continue;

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
            missing.forEach((field) => {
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
            count++;
          }
        } catch (err) {
          console.error(`Failed to translate blog post ${post.slug} for ${lang.code}:`, err);
        }
      }
    }

    return NextResponse.json({ ok: true, translatedCount: count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Bulk translation failed.' }, { status: 500 });
  }
}
