import { getAdminSessionUser } from '@/lib/db/admin-session';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogArticle } from '@/components/content/BlogArticle';
import { getBlogPostBySlug, listRelatedBlogPosts } from '@/lib/db/queries';
import { getServerLocale } from '@/lib/i18n/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getServerLocale();
  const post = getBlogPostBySlug(slug, locale);
  if (!post || (post.status !== 'published' && !(await getAdminSessionUser())?.email)) return { title: 'Article not found — VegasTech' };

  return {
    title: `${post.title} — VegasTech`,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [post.cover],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const post = getBlogPostBySlug(slug, locale);
  if (!post || (post.status !== 'published' && !(await getAdminSessionUser())?.email)) notFound();

  const related = listRelatedBlogPosts(slug, post.category, { locale });

  return <BlogArticle post={post} initialRelated={related} />;
}
