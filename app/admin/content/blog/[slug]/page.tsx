'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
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
  Globe,
  Sparkles,
  Languages,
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
import type { DbBlogPost, DbLanguage } from '@/lib/db/queries';

type Category = BlogPost['category'];

const CATEGORIES: Category[] = ['Style', 'Tech', 'Beauty', 'Home', 'Behind the scenes'];

interface Section {
  image?: string;
  heading: string;
  text: string;
}

interface Draft extends Partial<DbBlogPost> {
  sections: Section[];
}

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

export default function AdminEditBlogPostPage() {
  const at = useAdminTranslation();
  const router = useRouter();
  const { slug } = useParams() as { slug: string };

  const [draft, setDraft] = useState<Draft | null>(null);
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<'content' | 'translations'>('content');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, lRes] = await Promise.all([
        fetch(`/api/admin/blog/${slug}?includeTranslations=1`),
        fetch('/api/admin/languages')
      ]);
      const pData = await pRes.json();
      const lData = await lRes.json();

      if (pData.post) {
        const post = pData.post as DbBlogPost;
        setDraft({
          ...post,
          sections: post.body.map(s => ({
            image: s.image,
            heading: s.heading,
            text: s.paragraphs.join('\n\n')
          }))
        });
      }
      if (lData.languages) setLanguages(lData.languages);
    } catch (err) {
      console.error(err);
      setError('Failed to load post.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const words = useMemo(
    () =>
      draft?.sections.reduce(
        (sum, section) =>
          sum + paragraphsOf(section).reduce((count, p) => count + p.split(/\s+/).length, 0),
        0
      ) || 0,
    [draft?.sections]
  );

  const readMinutes = Math.max(1, Math.round(words / 220));

  const updateSection = (index: number, patch: Partial<Section>) => {
    if (!draft) return;
    setDraft({
      ...draft,
      sections: draft.sections.map((section, i) =>
        i === index ? { ...section, ...patch } : section
      ),
    });
    setSaved(false);
  };

  const moveSection = (index: number, delta: number) => {
    if (!draft) return;
    const target = index + delta;
    if (target < 0 || target >= draft.sections.length) return;
    const sections = [...draft.sections];
    [sections[index], sections[target]] = [sections[target], sections[index]];
    setDraft({ ...draft, sections });
    setSaved(false);
  };

  const submit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!draft) return;

    const next: Record<string, string> = {};
    if (!draft.title?.trim()) next.title = 'A title is required.';
    if (!draft.excerpt?.trim()) next.excerpt = 'The excerpt shows on the /blog grid.';
    if (!draft.author?.trim()) next.author = 'An author is required.';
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
          body: draft.sections.map(s => ({ heading: s.heading, paragraphs: paragraphsOf(s), image: s.image }))
        }),
      });
      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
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

  const translateOne = async () => {
    if (!draft) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/blog/translate-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: draft.slug }),
      });
      if (res.ok) {
        await load();
        setTab('translations');
      } else {
        const data = await res.json();
        setError(data.error || 'Translation failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-slate-900">{at("Post not found")}</h2>
        <Link href="/admin/content/blog" className="mt-4 inline-block text-purple-600 font-bold">
          {at("Back to list")}</Link>
      </div>
    );
  }

  return (
    <div className="pb-20">
      <Link
        href="/admin/content/blog"
        className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {at("Back to posts")}</Link>

      <AdminPageHeader
        title={at("Edit post")}
        subtitle={draft.title}
        actions={
          <>
            <span className="hidden items-center gap-1.5 text-[11.5px] font-bold text-slate-400 sm:flex">
              <Clock className="h-3.5 w-3.5" />
              {words} {" " + at("words ·") + " "}{readMinutes} {at("min read")}</span>
            <button onClick={() => void submit()} className={adminButton.primary} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {at("Save changes")}</button>
          </>
        }
      />

      {saved && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold leading-relaxed text-emerald-800">
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          {at("Post saved successfully!")}</p>
      )}

      {notice && !error && (
        <p className="mb-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold text-emerald-700">
          {notice}
        </p>
      )}

      <div className="flex gap-1 border-b border-slate-100 mb-6">
        <button
          onClick={() => setTab('content')}
          className={cn(
            "px-4 py-2.5 text-[13px] font-bold transition-colors relative",
            tab === 'content' ? "text-purple-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          {at("General Content")}{tab === 'content' && <span className="absolute bottom-0 inset-x-4 h-0.5 bg-purple-600 rounded-full" />}
        </button>
        <button
          onClick={() => setTab('translations')}
          className={cn(
            "px-4 py-2.5 text-[13px] font-bold transition-colors relative flex items-center gap-1.5",
            tab === 'translations' ? "text-purple-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          {at("Translations")}{draft.translations && draft.translations.length > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-100 px-1 text-[9px] font-black text-slate-500">
              {new Set(draft.translations.map(t => t.locale)).size}
            </span>
          )}
          {tab === 'translations' && <span className="absolute bottom-0 inset-x-4 h-0.5 bg-purple-600 rounded-full" />}
        </button>
      </div>

      {tab === 'content' ? (
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <AdminCard title={at("Basics")}>
              <div className="space-y-3.5">
                <FormField label={at("Title")} required error={errors.title}>
                  <input
                    value={draft.title}
                    onChange={(e) => { setDraft({ ...draft, title: e.target.value }); setSaved(false); }}
                    className={adminInput}
                  />
                </FormField>

                <FormField label={at("Slug")} hint={at("Unique URL path.")}>
                  <input value={draft.slug} readOnly className={cn(adminInput, 'font-mono opacity-60')} />
                </FormField>

                <FormField label={at("Excerpt")} required error={errors.excerpt}>
                  <textarea
                    value={draft.excerpt}
                    onChange={(e) => { setDraft({ ...draft, excerpt: e.target.value }); setSaved(false); }}
                    rows={3}
                    className={cn(adminInput, 'min-h-20 resize-y py-2.5 leading-relaxed')}
                  />
                </FormField>
              </div>
            </AdminCard>

            <AdminCard
              title={at("Body")}
              subtitle={at("Headings and paragraphs")}
              actions={
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, sections: [...draft.sections, { heading: '', text: '' }] })}
                  className={adminButton.secondary}
                >
                  <Plus className="h-4 w-4" />
                  {at("Add section")}</button>
              }
            >
              <div className="space-y-3">
                {draft.sections.map((section, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[11px] font-black text-purple-700">
                        {index + 1}
                      </span>
                      <input
                        value={section.heading}
                        onChange={(e) => updateSection(index, { heading: e.target.value })}
                        placeholder={at("Section heading")}
                        className={cn(adminInput, 'flex-1 font-bold')}
                      />
                      <span className="flex shrink-0 items-center">
                        <button type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} className="p-2 text-slate-400 hover:text-purple-600 disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                        <button type="button" onClick={() => moveSection(index, 1)} disabled={index === draft.sections.length - 1} className="p-2 text-slate-400 hover:text-purple-600 disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                        <button type="button" onClick={() => setDraft({ ...draft, sections: draft.sections.filter((_, i) => i !== index) })} disabled={draft.sections.length === 1} className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                      </span>
                    </div>
                    <textarea
                      value={section.text}
                      onChange={(e) => updateSection(index, { text: e.target.value })}
                      rows={5}
                      className={cn(adminInput, 'mt-2 min-h-32 resize-y bg-white py-2.5')}
                    />
                  </div>
                ))}
              </div>
            </AdminCard>
          </div>

          <div className="space-y-3">
            <AdminCard title={at("Publishing")}>
              <div className="space-y-3.5">
                <FormField label={at("Status / Moderation")}>
                  <select
                    value={draft.status || 'published'}
                    onChange={(e) => { setDraft({ ...draft, status: e.target.value as any }); setSaved(false); }}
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
                    onChange={(e) => { setDraft({ ...draft, category: e.target.value as any }); setSaved(false); }}
                    className={adminInput}
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormField>
                <FormField label={at("Publish date")}>
                  <input type="date" value={draft.publishedAt} onChange={(e) => { setDraft({ ...draft, publishedAt: e.target.value }); setSaved(false); }} className={adminInput} />
                </FormField>
                <Toggle checked={draft.featured || false} onChange={(val) => { setDraft({ ...draft, featured: val }); setSaved(false); }} label={at("Feature on /blog")} />
              </div>
            </AdminCard>

            <AdminCard title={at("Author")}>
              <div className="space-y-3.5">
                <FormField label={at("Name")} required error={errors.author}>
                  <input value={draft.author} onChange={(e) => { setDraft({ ...draft, author: e.target.value }); setSaved(false); }} className={adminInput} />
                </FormField>
                <FormField label={at("Role")}>
                  <input value={draft.authorRole} onChange={(e) => { setDraft({ ...draft, authorRole: e.target.value }); setSaved(false); }} className={adminInput} />
                </FormField>
              </div>
            </AdminCard>

            <AdminCard title={at("Cover image")}>
              <FormField label={at("Image URL")}>
                <input value={draft.cover} onChange={(e) => { setDraft({ ...draft, cover: e.target.value }); setSaved(false); }} className={adminInput} />
              </FormField>
              {draft.cover && <img src={draft.cover} alt="" className="mt-3 h-32 w-full rounded-xl object-cover border border-slate-200" />}
            </AdminCard>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-purple-600">
              <Languages className="h-5 w-5" />
              <span className="text-[14px] font-black uppercase tracking-wider">{at("Localization")}</span>
            </div>
            <button
              type="button"
              onClick={() => void translateOne()}
              disabled={busy}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-50 text-[13px] font-bold text-purple-600 hover:bg-purple-100 transition-colors disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {at("Auto-translate All")}</button>
          </div>

          <div className="space-y-4">
            {languages.filter(l => l.code !== 'en' && l.active).map(lang => {
              const translations = draft.translations?.filter(t => t.locale === lang.code) || [];
              const titleT = translations.find(t => t.fieldName === 'title')?.text || '';
              const excerptT = translations.find(t => t.fieldName === 'excerpt')?.text || '';
              const categoryT = translations.find(t => t.fieldName === 'category')?.text || '';
              const authorRoleT = translations.find(t => t.fieldName === 'authorRole')?.text || '';
              const bodyT = translations.find(t => t.fieldName === 'body')?.text || '[]';

              const parsedBody = JSON.parse(bodyT) as { heading: string; paragraphs: string[] }[];

              return (
                <AdminCard key={lang.code}>
                  <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-100">
                    <Globe className="h-4 w-4 text-purple-600" />
                    <span className="text-[14px] font-black text-slate-900">{lang.name}</span>
                    <StatusBadge label={lang.code.toUpperCase()} tone="slate" />
                  </div>

                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">{at("Title")}</label>
                        <input
                          value={titleT}
                          onChange={(e) => {
                            const next = [...(draft.translations || [])];
                            const idx = next.findIndex(t => t.locale === lang.code && t.fieldName === 'title');
                            if (idx >= 0) next[idx].text = e.target.value;
                            else next.push({ tableName: 'blog_posts', recordId: draft.slug!, fieldName: 'title', locale: lang.code, text: e.target.value });
                            setDraft({ ...draft, translations: next });
                          }}
                          className={adminInput}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">{at("Category Name")}</label>
                        <input
                          value={categoryT}
                          onChange={(e) => {
                            const next = [...(draft.translations || [])];
                            const idx = next.findIndex(t => t.locale === lang.code && t.fieldName === 'category');
                            if (idx >= 0) next[idx].text = e.target.value;
                            else next.push({ tableName: 'blog_posts', recordId: draft.slug!, fieldName: 'category', locale: lang.code, text: e.target.value });
                            setDraft({ ...draft, translations: next });
                          }}
                          className={adminInput}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">{at("Excerpt")}</label>
                      <textarea
                        value={excerptT}
                        onChange={(e) => {
                          const next = [...(draft.translations || [])];
                          const idx = next.findIndex(t => t.locale === lang.code && t.fieldName === 'excerpt');
                          if (idx >= 0) next[idx].text = e.target.value;
                          else next.push({ tableName: 'blog_posts', recordId: draft.slug!, fieldName: 'excerpt', locale: lang.code, text: e.target.value });
                          setDraft({ ...draft, translations: next });
                        }}
                        rows={2}
                        className={cn(adminInput, "py-2")}
                      />
                    </div>

                    <div className="space-y-3 pt-2">
                       <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">{at("Body Content")}</label>
                       {parsedBody.map((section, sIdx) => (
                         <div key={sIdx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                           <input
                             value={section.heading}
                             onChange={(e) => {
                               const nextBody = [...parsedBody];
                               nextBody[sIdx].heading = e.target.value;
                               const next = [...(draft.translations || [])];
                               const idx = next.findIndex(t => t.locale === lang.code && t.fieldName === 'body');
                               if (idx >= 0) next[idx].text = JSON.stringify(nextBody);
                               else next.push({ tableName: 'blog_posts', recordId: draft.slug!, fieldName: 'body', locale: lang.code, text: JSON.stringify(nextBody) });
                               setDraft({ ...draft, translations: next });
                             }}
                             placeholder={at("Section heading")}
                             className={cn(adminInput, "bg-white font-bold text-[12.5px]")}
                           />
                           <textarea
                             value={section.paragraphs.join('\n\n')}
                             onChange={(e) => {
                               const nextBody = [...parsedBody];
                               nextBody[sIdx].paragraphs = e.target.value.split('\n\n').filter(Boolean);
                               const next = [...(draft.translations || [])];
                               const idx = next.findIndex(t => t.locale === lang.code && t.fieldName === 'body');
                               if (idx >= 0) next[idx].text = JSON.stringify(nextBody);
                               else next.push({ tableName: 'blog_posts', recordId: draft.slug!, fieldName: 'body', locale: lang.code, text: JSON.stringify(nextBody) });
                               setDraft({ ...draft, translations: next });
                             }}
                             rows={4}
                             className={cn(adminInput, "bg-white text-[12.5px] py-2")}
                           />
                         </div>
                       ))}
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          // Save just this language's translations
                          const langT = draft.translations?.filter(t => t.locale === lang.code) || [];
                          langT.forEach(t => {
                            void fetch('/api/admin/translations', {
                               method: 'POST',
                               headers: { 'Content-Type': 'application/json' },
                               body: JSON.stringify(t)
                            });
                          });
                          setNotice(`Saved ${lang.name} translations.`);
                          setTimeout(() => setNotice(null), 3000);
                        }}
                        className="text-[12px] font-bold text-purple-600 hover:text-purple-700"
                      >
                        {at("Save")}{lang.name} {at("only")}</button>
                    </div>
                  </div>
                </AdminCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
