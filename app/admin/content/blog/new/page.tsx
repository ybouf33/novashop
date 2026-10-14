'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  FormField,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
} from '@/components/admin/ui/AdminUI';
import { BLOG_POSTS, type BlogPost } from '@/lib/content';
import { cn } from '@/lib/utils';

type Category = BlogPost['category'];

const CATEGORIES: Category[] = ['Style', 'Tech', 'Beauty', 'Home', 'Behind the scenes'];

/** Authors already writing for the blog, offered as a datalist. */
const AUTHORS = Array.from(
  new Map(BLOG_POSTS.map((post) => [post.author, post.authorRole])).entries()
).map(([name, role]) => ({ name, role }));

interface Section {
  heading: string;
  /** One textarea per section; blank lines split it into paragraphs on save. */
  text: string;
}

interface Draft {
  title: string;
  slug: string;
  excerpt: string;
  category: Category;
  author: string;
  authorRole: string;
  publishedAt: string;
  cover: string;
  sections: Section[];
  featured: boolean;
  status: 'published' | 'pending' | 'rejected' | 'draft';
}

const EMPTY: Draft = {
  title: '',
  slug: '',
  excerpt: '',
  category: 'Style',
  author: '',
  authorRole: '',
  publishedAt: '2026-08-29',
  cover: '',
  sections: [{ heading: '', text: '' }],
  featured: false,
  status: 'published',
};

/** `Sneaker Sizing Guide` → `sneaker-sizing-guide` */
function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function paragraphsOf(section: Section) {
  return section.text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export default function AdminNewBlogPostPage() {
  const at = useAdminTranslation();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const words = useMemo(
    () =>
      draft.sections.reduce(
        (sum, section) =>
          sum + paragraphsOf(section).reduce((count, p) => count + p.split(/\s+/).length, 0),
        0
      ),
    [draft.sections]
  );

  /** 220 wpm, the figure the existing posts' `readMinutes` values line up with. */
  const readMinutes = Math.max(1, Math.round(words / 220));

  const slugTaken = draft.slug !== '' && BLOG_POSTS.some((post) => post.slug === draft.slug);

  const updateSection = (index: number, patch: Partial<Section>) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section, i) =>
        i === index ? { ...section, ...patch } : section
      ),
    }));
    setSaved(false);
  };

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    setDraft((current) => {
      if (target < 0 || target >= current.sections.length) return current;
      const sections = [...current.sections];
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });
    setSaved(false);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!draft.title.trim()) next.title = 'A title is required.';
    if (!draft.excerpt.trim()) next.excerpt = 'The excerpt shows on the /blog grid.';
    if (!draft.author.trim()) next.author = 'An author is required.';
    if (slugTaken) next.slug = 'That slug already belongs to another post.';
    if (words === 0) next.body = 'Write at least one paragraph before publishing.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          readMinutes,
          body: draft.sections.map(s => ({ heading: s.heading, paragraphs: paragraphsOf(s) }))
        }),
      });
      if (response.ok) {
        setSaved(true);
        setTimeout(() => router.push('/admin/content/blog'), 1500);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to save post.');
      }
    } catch {
      setError('Could not reach the server.');
    } finally {
      setBusy(false);
    }
  };

  const authorRoleFor = (name: string) =>
    AUTHORS.find((author) => author.name === name)?.role ?? '';

  return (
    <form onSubmit={submit}>
      <Link
        href="/admin/content/blog"
        className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {at("Back to posts")}</Link>

      <Link href="/admin/content/blog/product" className="mb-4 inline-flex rounded-xl bg-purple-50 px-4 py-3 text-sm font-bold text-purple-700">{at("Generate from a product in all languages →")}</Link>
      <AdminPageHeader
        title={at("New post")}
        subtitle={at("Headings and paragraphs, matching the structure app/blog/[slug] renders.")}
        actions={
          <>
            <span className="hidden items-center gap-1.5 text-[11.5px] font-bold text-slate-400 sm:flex">
              <Clock className="h-3.5 w-3.5" />
              {words} {" " + at("words ·") + " "}{readMinutes} {at("min read")}</span>
            <button type="submit" className={adminButton.primary} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {at("Publish")}</button>
          </>
        }
      />

      {saved && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold leading-relaxed text-emerald-800">
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          {at("Post published successfully! Redirecting to the list...")}</p>
      )}

      {error && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          {error}
        </p>
      )}

      {errors.body && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          {errors.body}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <AdminCard title={at("Basics")}>
            <div className="space-y-3.5">
              <FormField label={at("Title")} required error={errors.title}>
                <input
                  value={draft.title}
                  onChange={(event) => {
                    const title = event.target.value;
                    setDraft((current) => ({
                      ...current,
                      title,
                      // Keep the slug in step until someone edits it by hand.
                      slug:
                        current.slug === slugify(current.title) ? slugify(title) : current.slug,
                    }));
                    setSaved(false);
                  }}
                  placeholder={at("The 12-piece capsule wardrobe that actually works")}
                  className={adminInput}
                />
              </FormField>

              <FormField
                label={at("Slug")}
                error={errors.slug}
                hint={draft.slug ? `/blog/${draft.slug}` : at("Generated from the title.")}
              >
                <input
                  value={draft.slug}
                  onChange={(event) => set('slug', slugify(event.target.value))}
                  placeholder={at("capsule-wardrobe")}
                  className={cn(adminInput, 'font-mono')}
                />
              </FormField>

              <FormField
                label={at("Excerpt")}
                required
                error={errors.excerpt}
                hint={at("Two sentences. Shown on the blog grid and in search results.")}
              >
                <textarea
                  value={draft.excerpt}
                  onChange={(event) => set('excerpt', event.target.value)}
                  rows={3}
                  className={cn(adminInput, 'min-h-20 resize-y py-2.5 leading-relaxed')}
                />
              </FormField>
            </div>
          </AdminCard>

          <AdminCard
            title={at("Body")}
            subtitle={`${draft.sections.length} section${draft.sections.length === 1 ? '' : 's'} · blank line starts a new paragraph`}
            actions={
              <button
                type="button"
                onClick={() =>
                  set('sections', [...draft.sections, { heading: '', text: '' }])
                }
                className={adminButton.secondary}
              >
                <Plus className="h-4 w-4" />
                {at("Add section")}</button>
            }
          >
            <div className="space-y-3">
              {draft.sections.map((section, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[11px] font-black text-purple-700">
                      {index + 1}
                    </span>
                    <input
                      value={section.heading}
                      onChange={(event) => updateSection(index, { heading: event.target.value })}
                      placeholder={at("Section heading")}
                      className={cn(adminInput, 'flex-1 font-bold')}
                    />
                    <span className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => moveSection(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move section ${index + 1} up`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-purple-600 disabled:opacity-30"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(index, 1)}
                        disabled={index === draft.sections.length - 1}
                        aria-label={`Move section ${index + 1} down`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-purple-600 disabled:opacity-30"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          set(
                            'sections',
                            draft.sections.filter((_, i) => i !== index)
                          )
                        }
                        disabled={draft.sections.length === 1}
                        aria-label={`Remove section ${index + 1}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  </div>

                  <textarea
                    value={section.text}
                    onChange={(event) => updateSection(index, { text: event.target.value })}
                    rows={5}
                    placeholder={
                      at("Write the section here.\n\nLeave a blank line between paragraphs.")
                    }
                    className={cn(
                      adminInput,
                      'mt-2 min-h-32 resize-y bg-white py-2.5 leading-relaxed'
                    )}
                  />
                  <p className="mt-1.5 text-[11px] font-bold text-slate-400">
                    {paragraphsOf(section).length} {at("paragraph")}{paragraphsOf(section).length === 1 ? '' : 's'}
                  </p>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard title={at("Preview")} subtitle={at("How app/blog/[slug] will render the article.")}>
            <article className="rounded-xl border border-slate-200 p-4">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-purple-600">
                {draft.category}
              </p>
              <h3 className="mt-1 text-lg font-black leading-tight tracking-tight text-slate-900">
                {draft.title || 'Untitled post'}
              </h3>
              <p className="mt-1.5 text-[11.5px] font-bold text-slate-400">
                {draft.author || 'Author name'}
                {draft.authorRole ? `, ${draft.authorRole}` : ''} · {draft.publishedAt} ·{' '}
                {readMinutes} {at("min read")}</p>
              {draft.excerpt && (
                <p className="mt-3 text-[13px] font-semibold leading-relaxed text-slate-600">
                  {draft.excerpt}
                </p>
              )}
              {draft.cover && (
                <img
                  src={draft.cover}
                  alt=""
                  className="mt-3 h-40 w-full rounded-xl object-cover"
                />
              )}
              <div className="mt-4 space-y-4">
                {draft.sections.map((section, index) => {
                  const paragraphs = paragraphsOf(section);
                  if (!section.heading && paragraphs.length === 0) return null;
                  return (
                    <section key={index}>
                      {section.heading && (
                        <h4 className="text-[13.5px] font-black tracking-tight text-slate-900">
                          {section.heading}
                        </h4>
                      )}
                      {paragraphs.map((paragraph, i) => (
                        <p
                          key={i}
                          className="mt-1.5 text-[12.5px] font-medium leading-relaxed text-slate-600"
                        >
                          {paragraph}
                        </p>
                      ))}
                    </section>
                  );
                })}
                {words === 0 && (
                  <p className="text-[12px] font-medium italic text-slate-400">
                    {at("The body preview fills in as you write.")}</p>
                )}
              </div>
            </article>
          </AdminCard>
        </div>

        <div className="space-y-3">
          <AdminCard title={at("Publishing")}>
            <div className="space-y-3.5">
              <FormField label={at("Status / Moderation")}>
                <select
                  value={draft.status}
                  onChange={(event) => set('status', event.target.value as any)}
                  className={adminInput}
                >
                  <option value="published">{at("🟢 Published")}</option>
                  <option value="pending">{at("🟡 Pending Verification")}</option>
                  <option value="rejected">{at("🔴 Needs Revision (Rejected)")}</option>
                  <option value="draft">{at("⚪ Draft")}</option>
                </select>
              </FormField>

              <FormField label={at("Category")}>
                <select
                  value={draft.category}
                  onChange={(event) => set('category', event.target.value as Category)}
                  className={adminInput}
                >
                  {CATEGORIES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={at("Publish date")} hint={at("A future date shows as scheduled.")}>
                <input
                  type="date"
                  value={draft.publishedAt}
                  onChange={(event) => set('publishedAt', event.target.value)}
                  className={adminInput}
                />
              </FormField>

              <Toggle
                checked={draft.featured}
                onChange={(next) => set('featured', next)}
                label={at("Feature on /blog")}
                description={at("Pins the post to the top of the archive.")}
              />

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                <span className="text-[11.5px] font-bold text-slate-500">{at("Reading time")}</span>
                <StatusBadge label={`${readMinutes} min`} tone="purple" />
              </div>
            </div>
          </AdminCard>

          <AdminCard title={at("Author")}>
            <div className="space-y-3.5">
              <FormField label={at("Name")} required error={errors.author}>
                <input
                  value={draft.author}
                  onChange={(event) => {
                    const author = event.target.value;
                    const role = authorRoleFor(author);
                    setDraft((current) => ({
                      ...current,
                      author,
                      // Filling the role for a known author saves retyping it.
                      authorRole: role || current.authorRole,
                    }));
                    setSaved(false);
                  }}
                  list="admin-blog-authors"
                  placeholder={at("Amara Sen")}
                  className={adminInput}
                />
                <datalist id="admin-blog-authors">
                  {AUTHORS.map((author) => (
                    <option key={author.name} value={author.name} />
                  ))}
                </datalist>
              </FormField>

              <FormField label={at("Role")} hint={at("Shown under the byline.")}>
                <input
                  value={draft.authorRole}
                  onChange={(event) => set('authorRole', event.target.value)}
                  placeholder={at("Style editor")}
                  className={adminInput}
                />
              </FormField>
            </div>
          </AdminCard>

          <AdminCard title={at("Cover image")}>
            <FormField label={at("Image URL")} hint={at("Unsplash delivery URLs work well.")}>
              <input
                value={draft.cover}
                onChange={(event) => set('cover', event.target.value)}
                placeholder={at("https://images.unsplash.com/…")}
                className={adminInput}
              />
            </FormField>
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {draft.cover ? (
                <img src={draft.cover} alt="" className="h-32 w-full object-cover" />
              ) : (
                <div className="flex h-32 flex-col items-center justify-center gap-1.5 text-slate-300">
                  <ImagePlus className="h-6 w-6" />
                  <span className="text-[11px] font-bold">{at("No cover yet")}</span>
                </div>
              )}
            </div>
          </AdminCard>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-4 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:hidden">
        <button type="submit" className={cn(adminButton.primary, 'w-full justify-center')}>
          <Save className="h-4 w-4" />
          {at("Publish post")}</button>
      </div>
    </form>
  );
}
