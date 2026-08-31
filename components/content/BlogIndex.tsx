'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Newspaper,
  Loader2,
  Plus,
  Send,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Trash2,
} from 'lucide-react';
import { ContentPage } from '@/components/ui/ContentPage';
import { BLOG_CATEGORIES, type BlogPost } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useLocale, useT } from '@/context/LocaleContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useToast } from '@/context/ToastContext';
import type { DbBlogPost } from '@/lib/db/queries';

const PRESET_COVERS = [
  { label: 'Style & Trends', url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Tech & Gadgets', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Shoes & Sneakers', url: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Home & Decor', url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Beauty & Glow', url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=1200' },
];

export function BlogIndex() {
  const t = useT();
  const { locale } = useLocale();
  const { user } = useCustomerAuth();
  const { showToast } = useToast();

  const [posts, setPosts] = useState<DbBlogPost[]>([]);
  const [myPosts, setMyPosts] = useState<DbBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'published' | 'mine'>('published');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);

  // Form State
  const [form, setForm] = useState({
    title: '',
    excerpt: '',
    category: 'Style' as any,
    cover: PRESET_COVERS[0].url,
    sections: [
      { heading: 'Introduction', text: '' },
      { heading: 'Main Insights', text: '' },
    ],
  });
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/blog?locale=${locale}`);
      const data = await response.json();
      if (data.posts) setPosts(data.posts);
    } catch (err) {
      console.error('Failed to load blog posts:', err);
    } finally {
      setLoading(false);
    }
  }, [locale]);

  const loadMyPosts = useCallback(async () => {
    if (!user) return;
    try {
      const response = await fetch('/api/customer/blog');
      const data = await response.json();
      if (data.posts) setMyPosts(data.posts);
    } catch (err) {
      console.error('Failed to load customer posts:', err);
    }
  }, [user]);

  useEffect(() => {
    void loadPosts();
    if (user) void loadMyPosts();
  }, [loadPosts, loadMyPosts, user]);

  const handleSubmitArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Sign in required', 'Please sign in to write an article.', 'info');
      return;
    }
    if (!form.title.trim() || !form.excerpt.trim()) return;

    setSubmitting(true);
    try {
      const body = form.sections.map((s) => ({
        heading: s.heading.trim() || 'Section',
        paragraphs: s.text.split('\n\n').filter((p) => p.trim()),
      }));

      const res = await fetch('/api/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          excerpt: form.excerpt.trim(),
          category: form.category,
          cover: form.cover,
          body,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast(
          'Article Submitted for Verification! 🛡️',
          'Your post has been sent to our admin team and will be published once approved.'
        );
        setIsSubmitOpen(false);
        setForm({
          title: '',
          excerpt: '',
          category: 'Style',
          cover: PRESET_COVERS[0].url,
          sections: [
            { heading: 'Introduction', text: '' },
            { heading: 'Main Insights', text: '' },
          ],
        });
        setActiveTab('mine');
        await loadMyPosts();
      } else {
        alert(data.error || 'Failed to submit article');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  /** Filter posts */
  const filteredPosts = useMemo(() => {
    const sorted = [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    return category === 'All' ? sorted : sorted.filter((post) => post.category === category);
  }, [posts, category]);

  const [featured, ...rest] = filteredPosts;

  return (
    <ContentPage
      title={t('blog.title')}
      subtitle={t('blog.subtitle')}
      eyebrow={t('blog.eyebrow')}
      icon={Newspaper}
      breadcrumb={t('blog.eyebrow')}
      hero={
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl bg-white/12 p-4 sm:p-5 backdrop-blur-sm">
          <div className="space-y-1">
            <p className="text-[11px] font-black uppercase tracking-wider text-purple-100">
              {t('blog.articles', { count: posts.length || 0 })}
            </p>
            <p className="text-[12.5px] font-medium leading-relaxed text-white max-w-lg">
              Stories, style guides, tech deep-dives, and community reviews. Community submissions are verified by NovaShop editors.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!user) {
                showToast('Sign in required', 'Please sign in to write an article.', 'info');
              } else {
                setIsSubmitOpen(true);
              }
            }}
            className="shrink-0 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-black text-purple-600 shadow-md transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>Write an Article</span>
          </button>
        </div>
      }
    >
      {/* Submissions Switcher if logged in */}
      {user && (
        <div className="mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('published')}
            className={cn(
              'px-4 py-1.5 text-xs font-bold rounded-xl transition-all',
              activeTab === 'published'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            )}
          >
            Published Articles ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mine')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-xl transition-all',
              activeTab === 'mine'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>My Submissions ({myPosts.length})</span>
          </button>
        </div>
      )}

      {activeTab === 'mine' ? (
        /* Customer Submissions Panel */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Your Submitted Articles</h3>
            <button
              type="button"
              onClick={() => setIsSubmitOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              Write New Article
            </button>
          </div>

          {myPosts.length === 0 ? (
            <div className="p-8 text-center rounded-3xl border border-slate-100 bg-slate-50">
              <Newspaper className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-800">You haven’t submitted any articles yet.</p>
              <p className="text-[11px] text-slate-500 mt-1 mb-4">
                Share your product experiences, styling tips, or guides with the community.
              </p>
              <button
                type="button"
                onClick={() => setIsSubmitOpen(true)}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold shadow-xs"
              >
                Start Writing
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myPosts.map((post) => (
                <div
                  key={post.slug}
                  className="p-4 rounded-2xl border border-slate-100 bg-white shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                        {post.category}
                      </span>
                      <h4 className="text-sm font-black text-slate-900">{post.title}</h4>
                    </div>

                    {/* Status Badge */}
                    {post.status === 'published' ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[10px] font-bold border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Live & Published
                      </span>
                    ) : post.status === 'pending' ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold border border-amber-200 animate-pulse">
                        <Clock className="w-3 h-3" />
                        Pending Verification
                      </span>
                    ) : (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 px-2.5 py-0.5 text-[10px] font-bold border border-rose-200">
                        <AlertCircle className="w-3 h-3" />
                        Needs Revision
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2">{post.excerpt}</p>

                  {post.rejectionReason && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-[11px] text-rose-800">
                      <strong>Admin Feedback:</strong> {post.rejectionReason}
                    </div>
                  )}

                  {post.status === 'published' && (
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:text-purple-700 pt-1"
                    >
                      View Live Article →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Published Blog View */
        <>
          {/* Category row */}
          <div className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {BLOG_CATEGORIES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setCategory(option)}
                aria-pressed={category === option}
                className={cn(
                  'min-h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
                  category === option
                    ? 'border-purple-600 bg-purple-600 text-white'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
                )}
              >
                {option === 'All' ? t('category.all') : t(`blog.category.${option}` as any) || option}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
            </div>
          ) : featured ? (
            <div className="mt-6 space-y-6">
              <FeaturedPost post={featured} />

              {rest.length > 0 && (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post) => (
                    <PostCard key={post.slug} post={post} />
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-12 text-center">
              <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                {t('blog.noArticles', {
                  category:
                    category === 'All' ? t('category.all') : t(`blog.category.${category}` as any) || category,
                })}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] font-medium leading-relaxed text-slate-400">
                {t('blog.noArticlesBody')}
              </p>
              <button
                type="button"
                onClick={() => setCategory('All')}
                className="mt-4 min-h-11 rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
              >
                {t('blog.showEverything')}
              </button>
            </div>
          )}
        </>
      )}

      {/* Customer Write Article Modal */}
      {isSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="space-y-0.5">
                <h3 className="text-lg font-black text-slate-900">Submit Article for Review</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Share your expertise. Admin users will review and confirm your post before it goes live.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center font-bold text-sm"
              >
                ×
              </button>
            </div>

            {/* Editorial verification notice */}
            <div className="mt-4 p-3.5 rounded-2xl bg-purple-50 border border-purple-200/70 flex items-start gap-3 text-xs text-purple-900">
              <ShieldCheck className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <strong>Editorial Confirmation Process:</strong>
                <p className="text-[11.5px] text-purple-800 mt-0.5 leading-relaxed">
                  Your article will be saved in <em>Pending Verification</em>. An administrator will verify the content, format, and confirm it for public publishing.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitArticle} className="space-y-4 pt-4">
              {/* Title & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Article Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. 5 Must-Have Essentials for Everyday Life"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-purple-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-purple-600 focus:outline-none"
                  >
                    {BLOG_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Excerpt */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Short Excerpt / Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  placeholder="A brief 1-2 sentence hook describing your article..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-purple-600 focus:outline-none"
                />
              </div>

              {/* Cover Photo */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Cover Image</label>
                <div className="grid grid-cols-5 gap-2 mb-2">
                  {PRESET_COVERS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setForm({ ...form, cover: preset.url })}
                      className={cn(
                        'relative aspect-video rounded-xl overflow-hidden border-2 transition-all',
                        form.cover === preset.url ? 'border-purple-600 ring-2 ring-purple-400/30' : 'border-transparent opacity-80'
                      )}
                    >
                      <img src={preset.url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  value={form.cover}
                  onChange={(e) => setForm({ ...form, cover: e.target.value })}
                  placeholder="Or paste custom image URL..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[11px] font-medium focus:border-purple-600 focus:outline-none"
                />
              </div>

              {/* Content Sections */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Article Content Sections</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        sections: [...form.sections, { heading: '', text: '' }],
                      })
                    }
                    className="text-xs font-bold text-purple-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Section
                  </button>
                </div>

                {form.sections.map((section, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={section.heading}
                        onChange={(e) => {
                          const next = [...form.sections];
                          next[idx].heading = e.target.value;
                          setForm({ ...form, sections: next });
                        }}
                        placeholder={`Section ${idx + 1} Heading (e.g. Why It Matters)`}
                        className="flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 focus:outline-none"
                      />
                      {form.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = form.sections.filter((_, i) => i !== idx);
                            setForm({ ...form, sections: next });
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <textarea
                      rows={3}
                      required
                      value={section.text}
                      onChange={(e) => {
                        const next = [...form.sections];
                        next[idx].text = e.target.value;
                        setForm({ ...form, sections: next });
                      }}
                      placeholder="Write your paragraphs here. Separate multiple paragraphs with an empty line..."
                      className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 focus:outline-none focus:border-purple-600"
                    />
                  </div>
                ))}
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSubmitOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md flex items-center gap-1.5"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Submit for Verification</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ContentPage>
  );
}

function FeaturedPost({ post }: { post: DbBlogPost }) {
  const t = useT();
  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-100 bg-white transition-shadow hover:shadow-lg">
      <Link href={`/blog/${post.slug}`} className="flex flex-col lg:flex-row">
        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 lg:aspect-auto lg:w-[52%]">
          <img
            src={post.cover}
            alt=""
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-black text-purple-700 backdrop-blur-sm">
            {post.displayCategory || t(`blog.category.${post.category}` as any) || post.category}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-center p-4 sm:p-6 lg:p-8">
          <p className="text-[11px] font-black uppercase tracking-wider text-purple-600">Latest</p>
          <h2 className="mt-2 text-lg font-black leading-tight tracking-tight text-slate-900 sm:text-xl lg:text-2xl">
            {post.title}
          </h2>
          <p className="mt-2 text-[13px] font-medium leading-relaxed text-slate-500">{post.excerpt}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-bold text-slate-400">
            <span>{post.author}</span>
            <span className="h-1 w-1 rounded-full bg-slate-200" />
            <span>{formatDate(post.publishedAt)}</span>
            <span className="h-1 w-1 rounded-full bg-slate-200" />
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readMinutes} min read
            </span>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-purple-600">
            {t('blog.readArticle')}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </article>
  );
}

function PostCard({ post }: { post: DbBlogPost }) {
  const t = useT();
  return (
    <li>
      <article className="group h-full overflow-hidden rounded-3xl border border-slate-100 bg-white transition-shadow hover:shadow-md">
        <Link href={`/blog/${post.slug}`} className="flex h-full flex-col">
          <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
            <img
              src={post.cover}
              alt=""
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10.5px] font-black text-purple-700 backdrop-blur-sm">
              {post.displayCategory || t(`blog.category.${post.category}` as any) || post.category}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-4">
            <h3 className="text-[14.5px] font-black leading-snug tracking-tight text-slate-900 group-hover:text-purple-600">
              {post.title}
            </h3>
            <p className="mt-1.5 line-clamp-3 flex-1 text-[12.5px] font-medium leading-relaxed text-slate-400">
              {post.excerpt}
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] font-bold text-slate-400">
              <span className="truncate">{post.author}</span>
              <span className="h-1 w-1 shrink-0 rounded-full bg-slate-200" />
              <span className="shrink-0">{post.readMinutes} min</span>
            </div>
          </div>
        </Link>
      </article>
    </li>
  );
}
