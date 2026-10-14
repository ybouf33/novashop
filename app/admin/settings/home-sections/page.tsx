'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';
import { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Eye, EyeOff } from 'lucide-react';
import { AdminPageHeader, adminButton } from '@/components/admin/ui/AdminUI';
import type { StoreSection } from '@/lib/store-content';
const blank = (): StoreSection => ({ id: 0, enabled: true, position: 0, image: '', href: '/products', content: { en: { title: 'Build your setup', body: 'Explore keyboards, mice and controllers to make your space your own.', button: 'Explore the collection' }, fr: { title: 'Créez votre setup', body: 'Découvrez nos claviers, souris et manettes pour créer un espace qui vous ressemble.', button: 'Découvrir la collection' }, ar: { title: 'جهّز ركنك الخاص', body: 'اكتشف لوحات المفاتيح والفأرات وأذرع التحكم لتجهيز مساحة تناسبك.', button: 'اكتشف المجموعة' } } });
const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800';
export default function HomeSectionsAdmin() {
  const at = useAdminTranslation();
  const [sections, setSections] = useState<StoreSection[]>([]);
  const [draft, setDraft] = useState<StoreSection | null>(null);
  const [lang, setLang] = useState<'en' | 'fr' | 'ar'>('en');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function request(method = 'GET', section?: StoreSection) {
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await fetch('/api/admin/home-sections' + (method === 'DELETE' ? `?id=${section?.id}` : ''), { method, cache: 'no-store', ...(method === 'POST' ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(section) } : {}) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not load sections.');
      setSections(data.sections); setLoaded(true);
      if (method !== 'GET') { setDraft(null); setNotice(method === 'DELETE' ? 'Section removed.' : 'Section saved. Refresh your storefront to see it.'); }
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); } finally { setBusy(false); }
  }
  useEffect(() => { void request(); }, []);
  const updateText = (key: 'title' | 'body' | 'button', value: string) => setDraft(current => current && ({ ...current, content: { ...current.content, [lang]: { ...current.content[lang], [key]: value } } }));
  return <div className="space-y-6"><AdminPageHeader title={at("Store sections")} subtitle={at("Tell your store’s story or highlight a collection. Sections appear below the homepage product grids.")} actions={<button className={adminButton.primary} onClick={() => { setDraft({ ...blank(), position: sections.length }); setNotice(''); }} disabled={busy}><Plus size={16} />{at("Add section")}</button>} />
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-700">{error}<button onClick={() => void request()} className="ms-3 underline">{at("Retry")}</button></p>}
    {notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-700">{notice}</p>}
    {draft && <form onSubmit={event => { event.preventDefault(); void request('POST', draft); }} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <h2 className="text-lg font-bold">{draft.id ? at("Edit section") : at("New section")}</h2>
      <div className="flex gap-2">{(['en','fr','ar'] as const).map(code => <button type="button" key={code} onClick={() => setLang(code)} className={`rounded-lg px-4 py-2 text-sm ${code === lang ? 'bg-purple-600 text-white' : 'bg-slate-100'}`}>{({ en: 'English', fr: 'Français', ar: 'العربية' })[code]}</button>)}</div>
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="space-y-4"><label className="block space-y-1 text-sm font-semibold"><span>{at("Title")}</span><input className={input} maxLength={160} value={draft.content[lang].title} onChange={e => updateText('title', e.target.value)} /></label><label className="block space-y-1 text-sm font-semibold"><span>{at("Description")}</span><textarea className={input} rows={4} maxLength={1500} value={draft.content[lang].body} onChange={e => updateText('body', e.target.value)} /></label><label className="block space-y-1 text-sm font-semibold"><span>{at("Button label")}</span><input className={input} maxLength={80} value={draft.content[lang].button} onChange={e => updateText('button', e.target.value)} /></label></div>
      <p className="text-xs text-slate-500">{at("Empty translations use the English content.")}</p>
      <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-semibold"><span>{at("Image URL (optional)")}</span><input className={input} value={draft.image} onChange={e => setDraft({ ...draft, image: e.target.value })} placeholder={at("/uploads/your-image.jpg")} /></label><label className="space-y-1 text-sm font-semibold"><span>{at("Button destination")}</span><input className={input} value={draft.href} onChange={e => setDraft({ ...draft, href: e.target.value })} placeholder={at("/products")} /></label><label className="space-y-1 text-sm font-semibold"><span>{at("Display order (lowest first)")}</span><input type="number" min={-10000} max={10000} className={input} value={draft.position} onChange={e => setDraft({ ...draft, position: Number(e.target.value) })} /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={e => setDraft({ ...draft, enabled: e.target.checked })} />{at("Visible on homepage")}</label></div>
      <div className="flex gap-3"><button disabled={busy} className={adminButton.primary}><Save size={16} />{busy ? at("Saving…") : at("Save section")}</button><button type="button" disabled={busy} onClick={() => setDraft(null)} className={adminButton.secondary}>{at("Cancel")}</button></div>
    </form>}
    {!loaded && !error && <p>{at("Loading sections…")}</p>}
    {loaded && sections.length === 0 && <p className="rounded-2xl border border-dashed p-10 text-center text-slate-500">{at("Add your first store section to tell shoppers what makes your collection special.")}</p>}
    <div className="grid gap-4 md:grid-cols-2">{sections.map(section => <article key={section.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex justify-between gap-3"><h2 className="font-bold">{section.content.en.title}</h2><span className="flex items-center gap-1 text-xs text-slate-500">{section.enabled ? <Eye size={14} /> : <EyeOff size={14} />}{section.enabled ? at("Visible") : at("Hidden")}</span></div><p className="mt-3 line-clamp-3 text-sm text-slate-500">{section.content.en.body}</p><p className="mt-3 text-xs text-slate-400">{at("Position") + " "}{section.position}</p><div className="mt-4 flex gap-3"><button disabled={busy} onClick={() => setDraft(structuredClone(section))} className={adminButton.secondary}>{at("Edit")}</button><button disabled={busy} aria-label={`Delete ${section.content.en.title}`} onClick={() => { if (window.confirm('Remove this section from your homepage?')) void request('DELETE', section); }} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={17} /></button></div></article>)}</div>
  </div>;
}
