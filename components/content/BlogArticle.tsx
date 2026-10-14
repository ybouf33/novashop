'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock, Newspaper, Share2 } from 'lucide-react';
import { ContentPage } from '@/components/ui/ContentPage';
import { type BlogPost } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import { useLocale, useT } from '@/context/LocaleContext';

export function BlogArticle({
  post: initialPost,
  initialRelated = []
}: {
  post: BlogPost;
  initialRelated?: BlogPost[];
}) {
  const t = useT();
  const { locale } = useLocale();
  const { addToast } = useToast();
  const [post, setPost] = useState<BlogPost>(initialPost);
  const [related, setRelated] = useState<BlogPost[]>(initialRelated);

  useEffect(() => {
    let cancelled = false;
    async function fetchLocalized() {
      try {
        const res = await fetch(`/api/blog?slug=${encodeURIComponent(initialPost.slug)}&locale=${locale}`, { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled && data.post) {
          setPost(data.post);
          if (data.related) setRelated(data.related);
        }
      } catch (err) {
        console.error('Failed to fetch localized article:', err);
      }
    }
    if (locale) {
      void fetchLocalized();
    }
    return () => {
      cancelled = true;
    };
  }, [locale, initialPost.slug]);

  /**
   * `navigator.share` on phones, clipboard everywhere else — both end in the
   * same toast so the button always gives feedback.
   */
  const share = async () => {
    const url = typeof window === 'undefined' ? '' : window.location.href;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: post.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      addToast({ type: 'success', title: 'Link copied', subtitle: post.title });
    } catch {
      addToast({
        type: 'info',
        title: 'Could not share',
        subtitle: 'Copy the address from your browser bar instead.',
      });
    }
  };

  return (
    <ContentPage
      title={post.title}
      subtitle={post.excerpt}
      eyebrow={(post as any).displayCategory || t(`blog.category.${post.category}` as any) || post.category}
      icon={Newspaper}
      breadcrumb={post.title}
      width="prose"
      hero={
        <div className="overflow-hidden rounded-2xl bg-white/12 p-2 backdrop-blur-sm">
          <img
            src={post.cover}
            alt=""
            className="aspect-[16/10] w-full rounded-xl object-cover"
          />
        </div>
      }
    >
      {/* Moderation Preview Alert */}
      {(post as any).status && (post as any).status !== 'published' && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
          <div>
            <strong className="block font-black">
              {(post as any).status === 'pending' ? '⚠️ Editorial Preview Mode' : '🔴 Article Needs Revision'}
            </strong>
            <p className="text-[11.5px] text-amber-800 mt-0.5">
              {(post as any).status === 'pending'
                ? 'This article is currently pending admin verification and is not yet listed publicly.'
                : `Feedback: ${(post as any).rejectionReason || 'Please update content before publishing.'}`}
            </p>
          </div>
          <span className="shrink-0 px-2.5 py-1 rounded-full bg-amber-200/80 font-bold text-[10px] uppercase">
            {(post as any).status}
          </span>
        </div>
      )}

      <article>
        {/* Byline */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-[13px] font-black text-purple-700">
              {post.author
                .split(' ')
                .map((part) => part[0])
                .join('')}
            </span>
            <div>
              <p className="text-[13px] font-black tracking-tight text-slate-900">
                {post.author}
              </p>
              <p className="text-[11.5px] font-bold text-slate-400">
                {(post as any).displayAuthorRole || post.authorRole} · {formatDate(post.publishedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-[11.5px] font-bold text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              {post.readMinutes} min read
            </span>
            <button
              type="button"
              onClick={share}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600"
              aria-label="Share this article"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="mt-7 space-y-8">
          {post.body.map((section) => (
            <section key={section.heading}>
              {section.image && <img src={section.image} alt={section.heading} className="mb-5 max-h-[480px] w-full rounded-2xl bg-slate-50 object-contain" loading="lazy" />}
              <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                {section.heading}
              </h2>
              <div className="mt-2.5 space-y-3.5">
                {section.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-[13.5px] font-medium leading-[1.75] text-slate-600"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="mt-9 flex flex-col gap-3 rounded-3xl bg-purple-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-[13.5px] font-black tracking-tight text-slate-900">
              {t('blog.readyToPractice')}
            </p>
            <p className="mt-0.5 text-[12.5px] font-medium text-slate-500">
              {t('blog.readyToPracticeBody')}
            </p>
          </div>
          <Link
            href="/products"
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            {t('ui.browse' as any) || 'Browse products'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <Link
          href="/blog"
          className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-bold text-purple-600 hover:text-purple-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('ui.viewAll')}
        </Link>
      </article>

      {related.length > 0 && (
        <section className="mt-11 border-t border-slate-100 pt-7">
          <h2 className="text-lg font-black tracking-tight text-slate-900">
            {t('blog.keepReading')}
          </h2>
          <ul className="mt-4 space-y-3">
            {related.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/blog/${item.slug}`}
                  className="group flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-3 transition-shadow hover:shadow-md sm:p-4"
                >
                  <img
                    src={item.cover}
                    alt=""
                    className="h-16 w-20 shrink-0 rounded-2xl bg-slate-100 object-cover sm:h-20 sm:w-28"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10.5px] font-black uppercase tracking-wider text-purple-600">
                      {(item as any).displayCategory || t(`blog.category.${item.category}` as any) || item.category}
                    </span>
                    <span className="mt-0.5 block text-[13.5px] font-black leading-snug tracking-tight text-slate-900 group-hover:text-purple-600">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-[11.5px] font-bold text-slate-400">
                      {formatDate(item.publishedAt)} · {item.readMinutes} min read
                    </span>
                  </span>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-purple-600 sm:block" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ContentPage>
  );
}
