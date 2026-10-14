'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, Plus, Sparkles, Save, ExternalLink } from 'lucide-react';
import { AdminPageHeader, adminButton, adminInput } from '@/components/admin/ui/AdminUI';
import { SITE_PAGES } from '@/lib/site-pages';
import { PageBody } from '@/components/content/ManagedPage';
import type { PageDraft } from '@/lib/managed-pages';
const paths = ['/about','/shipping','/returns','/privacy','/terms','/careers'];
type SavedPage = PageDraft & { published: boolean; updatedAt: string };
function defaultDraft(path: string, locale: string): PageDraft {
  const title = SITE_PAGES.find(page => page.path === path)?.title || 'New VegasTech page';
  const descriptions: Record<string,string> = { en: 'VegasTech — tech accessories for your setup. Visit www.vegastech.store.', fr: 'VegasTech — des accessoires tech pour votre setup. Visitez www.vegastech.store.', ar: 'فيغاس تيك — إكسسوارات تقنية لتجهيز مساحتك. تفضل بزيارة www.vegastech.store.' };
  const templates: Record<string, Record<string,string>> = {
    '/about': { en: '## Welcome to VegasTech\n\nDiscover tech accessories for your setup at https://www.vegastech.store/. Browse our catalog to explore products and compare the details that matter to you.\n\n## Our store\n\n[Add your store’s story and what makes your selection different.]', fr: '## Bienvenue chez VegasTech\n\nDécouvrez des accessoires tech pour votre setup sur https://www.vegastech.store/. Explorez notre catalogue et les caractéristiques de chaque produit.\n\n## Notre boutique\n\n[Ajoutez l’histoire de votre boutique et ce qui distingue votre sélection.]', ar: '## مرحبًا بك في فيغاس تيك\n\nاكتشف الإكسسوارات التقنية لتجهيز مساحتك على https://www.vegastech.store/. تصفح الكتالوج وتعرّف على تفاصيل المنتجات.\n\n## متجرنا\n\n[أضف قصة متجرك وما يميز اختياراتك.]' },
  };
  const tasks: Record<string,string> = { '/shipping': 'delivery areas, costs and estimated delivery times', '/returns': 'return eligibility, deadlines and the refund process', '/privacy': 'data collected, purposes, retention and contact details', '/terms': 'ordering, payments and your applicable store terms', '/careers': 'current vacancies and how to apply' };
  const placeholder = locale === 'ar' ? '[أضف المعلومات المؤكدة الخاصة بهذه الصفحة قبل النشر.]' : locale === 'fr' ? '[Ajoutez les informations confirmées pour cette page avant publication.]' : `[Add your confirmed ${tasks[path] || 'page details'} before publishing.]`;
  return { path, locale, title, description: descriptions[locale], body: templates[path]?.[locale] || descriptions[locale] + '\n\n' + placeholder, indexable: true };
}
export default function PagesAdmin() {
  const at = useAdminTranslation();
  const [pages, setPages] = useState<SavedPage[]>([]);
  const [draft, setDraft] = useState<PageDraft>(defaultDraft('/about','en'));
  const [context, setContext] = useState('');
  const [idea, setIdea] = useState('Introduce VegasTech, an online tech accessories store. Explain how customers can discover products for their setup.');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [isNew, setIsNew] = useState(false);
  useEffect(() => { let live = true; fetch('/api/admin/pages', { cache: 'no-store' }).then(async res => { const data = await res.json(); if (!res.ok) throw new Error(data.error); return data; }).then(data => { if (!live) return; setPages(data.pages); setContext(data.context); setDraft(data.pages.find((p: SavedPage) => p.path === '/about' && p.locale === 'en') || defaultDraft('/about','en')); }).catch(err => { if (live) setError(err.message || 'Could not load pages.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, []);
  function choose(path: string, locale = draft.locale, newPage = false) {
    if (dirty && !window.confirm('Discard your unsaved edits?')) return;
    setDraft(pages.find(page => page.path === path && page.locale === locale) || defaultDraft(path,locale)); setDirty(false); setIsNew(newPage); setNotice(''); setError(''); setPreview(false);
  }
  function edit(patch: Partial<PageDraft>) { setDraft(current => ({ ...current,...patch })); setDirty(true); }
  async function save(action: string) {
    setBusy(true); setError(''); setNotice('');
    try { const res = await fetch('/api/admin/pages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, page: draft }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); setPages(data.pages); if (action !== 'unpublish') setDirty(false); setIsNew(false); setNotice(action === 'publish' ? 'Page published on your storefront.' : action === 'unpublish' ? 'Publication removed. Built-in pages return to their original content.' : 'Draft saved. Your live page has not changed.'); } catch (err) { setError(err instanceof Error ? err.message : 'Could not save.'); } finally { setBusy(false); }
  }
  async function generate() {
    if (dirty && !window.confirm('Replace the current editor content with a new AI draft?')) return;
    setBusy(true); setError(''); setNotice('');
    try { const res = await fetch('/api/admin/pages/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: draft.path, locale: draft.locale, idea, context }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); setDraft({ ...data.page, indexable: draft.indexable }); setDirty(true); setNotice('AI draft ready. Review the text and any placeholders, then save or publish.'); } catch (err) { setError(err instanceof Error ? err.message : 'Generation failed.'); } finally { setBusy(false); }
  }
  const allPaths = [...new Set([...paths,...pages.map(page => page.path)])];
  const saved = pages.find(page => page.path === draft.path && page.locale === draft.locale);
  return <div className="space-y-6"><AdminPageHeader title={at("Pages")} subtitle={at("Write and generate VegasTech page content. Saved drafts stay private until published.")} actions={<button disabled={busy || loading} onClick={() => choose('/pages/new-page',draft.locale,true)} className={adminButton.primary}><Plus size={16} />{at("New page")}</button>} />
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-700">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-700">{notice}</p>}
    {loading ? <p>{at("Loading pages…")}</p> : <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]"><aside className="space-y-2">{allPaths.map(path => <button disabled={busy} onClick={() => choose(path)} key={path} className={`flex w-full items-start gap-2 rounded-xl border p-3 text-start text-sm ${path === draft.path ? 'border-purple-300 bg-purple-50 text-purple-700' : 'border-slate-200 bg-white'}`}><FileText size={17} className="mt-1 shrink-0" /><span><span className="block font-bold">{pages.find(p => p.path === path && p.locale === draft.locale)?.title || SITE_PAGES.find(p => p.path === path)?.title || path}</span><span className="text-xs opacity-60">{path}</span></span></button>)}<p className="p-2 text-xs text-slate-500">{at("Commerce and account pages keep their interactive layouts. Their settings are managed in the corresponding admin sections.")}</p></aside>
      <div className="min-w-0 space-y-5"><fieldset disabled={busy} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">{at("Page editor") + " "}{dirty ? at("· Unsaved changes") : saved?.published ? at("· Published") : at("· Draft")}</h2><select aria-label={at("Page language")} value={draft.locale} onChange={e => choose(draft.path,e.target.value,isNew)} className={adminInput}><option value="en">{at("English")}</option><option value="fr">{at("Français")}</option><option value="ar">العربية</option></select></div>
      {isNew && <label className="block text-sm font-semibold">{at("Page path")}<input value={draft.path} onChange={e => edit({ path: e.target.value })} placeholder={at("/pages/your-page")} className={adminInput} /><span className="text-xs font-normal text-slate-500">{at("Use /pages/ followed by lowercase words separated with hyphens.")}</span></label>}
      <p className="break-all text-xs text-slate-500">{at("https://www.vegastech.store")}{draft.path}</p>
      <div className="space-y-3 rounded-xl bg-purple-50 p-4"><h3 className="flex items-center gap-2 font-bold text-purple-800"><Sparkles size={18} />{at("Generate with AI")}</h3><label className="block text-sm">{at("Your page idea")}<textarea maxLength={5000} rows={3} value={idea} onChange={e => setIdea(e.target.value)} className={adminInput} placeholder={at("Explain the purpose, audience and tone for this page…")} /></label><details><summary className="cursor-pointer text-sm font-semibold">{at("VegasTech store context")}</summary><textarea aria-label={at("Store context")} rows={7} maxLength={10000} className={adminInput} value={context} onChange={e => setContext(e.target.value)} /><p className="mt-2 text-xs text-slate-500">{at("Based on your store identity and local catalog/settings. Add your own policy facts before generating legal or delivery pages. Only this context and your prompt are sent to the configured AI provider.")}</p></details><button type="button" disabled={!idea.trim()} className={adminButton.primary} onClick={() => void generate()}><Sparkles size={16} />{busy ? at("Working…") : at("Generate draft")}</button><Link href="/admin/integrations" className="ms-3 text-xs font-semibold text-purple-700">{at("AI provider settings")}</Link></div>
      <label className="block space-y-1 text-sm font-semibold">{at("Title")}<input dir={draft.locale === 'ar' ? 'rtl' : 'ltr'} maxLength={160} className={adminInput} value={draft.title} onChange={e => edit({ title:e.target.value })} /></label><label className="block space-y-1 text-sm font-semibold">{at("SEO description")}<textarea dir={draft.locale === 'ar' ? 'rtl' : 'ltr'} maxLength={500} rows={2} className={adminInput} value={draft.description} onChange={e => edit({ description:e.target.value })} /></label><label className="block space-y-1 text-sm font-semibold">{at("Page content")}<textarea dir={draft.locale === 'ar' ? 'rtl' : 'ltr'} maxLength={30000} rows={16} className={adminInput} value={draft.body} onChange={e => edit({ body:e.target.value })} placeholder={at("Write your page content, or describe your idea above. Use ## for headings and - for list items.")} /></label><label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.indexable} onChange={e => edit({ indexable:e.target.checked })} />{at("Allow search engines to index the published page")}</label>
      <div className="flex flex-wrap gap-2"><button className={adminButton.secondary} onClick={() => setPreview(!preview)}>{at("Preview")}</button><button disabled={!draft.title.trim() || !draft.body.trim()} className={adminButton.secondary} onClick={() => void save('save')}><Save size={16} />{at("Save draft")}</button><button disabled={!draft.title.trim() || !draft.body.trim()} className={adminButton.primary} onClick={() => void save('publish')}>{at("Publish page")}</button>{saved?.published && <><Link href={draft.path} target="_blank" className={adminButton.secondary}><ExternalLink size={16} />{at("View live")}</Link><button className="px-3 text-sm text-rose-600" onClick={() => void save('unpublish')}>{at("Unpublish")}</button></>}</div></fieldset>
      {preview && <article dir={draft.locale === 'ar' ? 'rtl' : 'ltr'} className="rounded-2xl border bg-white p-6"><h1 className="mb-3 text-3xl font-black">{draft.title}</h1><p className="mb-7 text-slate-500">{draft.description}</p><PageBody body={draft.body} /></article>}
    </div></div>}
  </div>;
}
