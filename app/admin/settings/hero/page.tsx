'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  Save,
  Loader2,
  Sparkles,
  Flame,
  Tag,
  ShoppingBag,
  Eye,
  Globe,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  DataTable,
  EmptyState,
  FormField,
  Modal,
  StatCard,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { cn } from '@/lib/utils';
import type { DbHeroSlide, DbLanguage, DbTranslation } from '@/lib/db/queries';
import { TranslateButton } from '@/components/admin/translations/TranslateButton';

export default function AdminHeroSlidesPage() {
  const at = useAdminTranslation();
  const [slides, setSlides] = useState<DbHeroSlide[]>([]);
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlide, setEditingSlide] = useState<Partial<DbHeroSlide> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, lRes] = await Promise.all([
        fetch('/api/hero-slides?all=1&includeTranslations=1'),
        fetch('/api/admin/languages')
      ]);
      const sData = await sRes.json();
      const lData = await lRes.json();
      if (sData.slides) setSlides(sData.slides);
      if (lData.languages) setLanguages(lData.languages);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeCount = slides.filter(s => s.active).length;
  const translatedCount = slides.filter(s => s.translations && s.translations.length > 0).length;

  const translateOne = async (slide: Partial<DbHeroSlide>) => {
    if (!slide.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/hero-slides/translate-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: slide.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(`Translated slide “${slide.titleLine1}”.`);
        await load();
        // Update editing slide if it's the same one
        if (editingSlide?.id === slide.id) {
          const updated = (await (await fetch('/api/hero-slides?all=1&includeTranslations=1')).json()).slides.find((s: any) => s.id === slide.id);
          if (updated) setEditingSlide(updated);
        }
      } else {
        setError(data.error || 'Translation failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const translateAll = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/hero-slides/translate-all', { method: 'POST' });
      const data = await response.json();
      if (response.ok) {
        setNotice(`Successfully translated all hero slides! (${data.translatedCount} fields localized)`);
        await load();
      } else {
        setError(data.error || 'Bulk translation failed.');
      }
    } catch {
      setError('Could not reach the translation service.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!editingSlide) return;
    setBusy(true);
    try {
      const res = await fetch('/api/hero-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingSlide),
      });
      if (res.ok) {
        setNotice(`Saved slide “${editingSlide.titleLine1}”.`);
        setEditingSlide(null);
        await load();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save slide.');
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Are you sure you want to delete this slide?')) return;
    try {
      const res = await fetch(`/api/hero-slides?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setNotice('Slide removed.');
        await load();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const columns: Column<DbHeroSlide>[] = [
    {
      key: 'title',
      header: 'Slide',
      sortValue: (s) => s.titleLine1,
      render: (s) => (
        <span className="flex items-center gap-3">
          <div className={cn("h-11 w-20 shrink-0 rounded-lg overflow-hidden bg-gradient-to-r", s.gradient)}>
            <img
              src={s.modelImage}
              alt=""
              className="h-full w-full object-cover object-top opacity-80"
              loading="lazy"
            />
          </div>
          <span className="min-w-0">
            <span className="block truncate font-bold text-slate-900">{s.titleLine1} {s.titleLine2}</span>
            <span className="block truncate text-[11px] text-slate-400">
              {s.badge}
            </span>
            {s.translations && s.translations.length > 0 && (
              <span className="mt-1 flex flex-wrap gap-1">
                {[...new Set(s.translations.map(t => t.locale))].map(locale => (
                  <span key={locale} className="inline-flex items-center gap-0.5 rounded bg-slate-50 px-1 py-0.5 text-[9px] font-black uppercase text-slate-400">
                    <Globe className="h-2 w-2" />
                    {locale}
                  </span>
                ))}
              </span>
            )}
          </span>
        </span>
      ),
    },
    {
      key: 'badge',
      header: 'Badge',
      sortValue: (s) => s.badge,
      hideOnMobile: true,
      render: (s) => <StatusBadge label={s.badge} tone="purple" />,
    },
    {
      key: 'sortOrder',
      header: 'Order',
      sortValue: (s) => s.sortOrder,
      align: 'right',
      hideOnMobile: true,
      render: (s) => <span className="font-mono text-[11px] font-bold text-slate-400">#{s.sortOrder}</span>,
    },
    {
      key: 'active',
      header: 'Status',
      sortValue: (s) => (s.active ? 1 : 0),
      render: (s) => (
        <StatusBadge
          label={s.active ? at("Active") : at("Inactive")}
          tone={s.active ? 'emerald' : 'slate'}
          dot
          className="capitalize"
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => (
        <span className="flex items-center justify-end gap-1">
          <button
            onClick={() => {
              setEditingSlide(s);
            }}
            aria-label={at("Edit slide")}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => remove(s.id)}
            aria-label={at("Delete slide")}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </span>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Hero Slider")}
        subtitle={at("Manage the rotating slides at the top of the home page.")}
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void translateAll()}
              className={adminButton.secondary}
              disabled={busy || loading}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-purple-600" />
              )}
              {at("Translate All")}</button>
            <button
              type="button"
              onClick={() => void load()}
              className={adminButton.secondary}
              disabled={loading}
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {at("Refresh")}</button>
            <button
              type="button"
              onClick={() => {
                setEditingSlide({ active: true, sortOrder: slides.length });
              }}
              className={adminButton.primary}
            >
              <Plus className="h-4 w-4" />
              {at("New slide")}</button>
          </div>
        }
      />

      {error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          <AlertCircle className="mt-px h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mb-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold text-emerald-700">
          {notice}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={at("Total Slides")} value={String(slides.length)} hint={at("in database")} />
        <StatCard label={at("Active")} value={String(activeCount)} hint={at("visible to shoppers")} tone={activeCount === 0 ? 'amber' : 'emerald'} />
        <StatCard label={at("Localized")} value={String(translatedCount)} hint={at("with translations")} />
      </div>

      <div className="mt-4">
        <DataTable
          rows={slides}
          columns={columns}
          rowKey={(s) => s.id}
          searchable={(s) => `${s.titleLine1} ${s.titleLine2} ${s.badge} ${s.subtitle}`}
          searchPlaceholder={at("Search slides…")}
          initialSort={{ key: 'sortOrder', dir: 'asc' }}
          empty={
            <EmptyState
              icon={Sparkles}
              title={loading ? at("Reading slides…") : at("No slides found")}
              body={at("Add your first promotional slide to greet shoppers.")}
              action={
                <button
                  onClick={() => setEditingSlide({ active: true, sortOrder: 0 })}
                  className={adminButton.primary}
                >
                  <Plus className="h-4 w-4" />
                  {at("New slide")}</button>
              }
            />
          }
          mobileRow={(s) => (
            <div className="flex items-start gap-3">
              <div className={cn("h-14 w-20 shrink-0 rounded-xl overflow-hidden bg-gradient-to-r", s.gradient)}>
                <img src={s.modelImage} alt="" className="h-full w-full object-cover object-top opacity-80" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="block truncate text-[13px] font-black text-slate-900">
                    {s.titleLine1}
                  </span>
                  <StatusBadge
                    label={s.active ? at("active") : at("inactive")}
                    tone={s.active ? 'emerald' : 'slate'}
                  />
                </div>
                <p className="mt-0.5 block truncate text-[11px] font-medium text-slate-400">
                  {s.badge} · #{s.sortOrder}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setEditingSlide(s);
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[12px] font-bold text-slate-600"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {at("Edit")}</button>
                  <button
                    onClick={() => remove(s.id)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-[12px] font-bold text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {at("Delete")}</button>
                </div>
              </div>
            </div>
          )}
        />
      </div>

      <Modal
        open={editingSlide != null}
        onClose={() => setEditingSlide(null)}
        title={editingSlide?.id ? at("Edit Slide") : at("New Slide")}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {editingSlide?.id && (
                <TranslateButton
                  tableName="hero_slides"
                  recordId={editingSlide.id}
                  fields={{
                    badge: editingSlide.badge || '',
                    titleLine1: editingSlide.titleLine1 || '',
                    titleLine2: editingSlide.titleLine2 || '',
                    subtitle: editingSlide.subtitle || '',
                    ctaText: editingSlide.ctaText || '',
                  }}
                  onApply={(results, locale) => {
                    const next = [...(editingSlide.translations || [])];
                    Object.entries(results).forEach(([fieldName, text]) => {
                      const idx = next.findIndex(t => t.locale === locale && t.fieldName === fieldName);
                      if (idx >= 0) next[idx].text = text;
                      else next.push({ tableName: 'hero_slides', recordId: String(editingSlide.id), fieldName, locale, text });
                    });
                    setEditingSlide({ ...editingSlide, translations: next });
                    setNotice(`Applied AI translations for ${locale.toUpperCase()}.`);
                  }}
                />
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditingSlide(null)} className={adminButton.secondary}>
                {at("Cancel")}</button>
              <button onClick={save} disabled={busy} className={adminButton.primary}>
                {busy ? at("Saving...") : at("Save Slide")}
              </button>
            </div>
          </div>
        }
      >
        {editingSlide && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={at("Badge Text")}>
                <input
                  value={editingSlide.badge}
                  onChange={(e) => setEditingSlide({ ...editingSlide, badge: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. New Collection 2026")}
                />
              </FormField>
              <FormField label={at("Badge Icon")}>
                <select
                  value={editingSlide.badgeIcon}
                  onChange={(e) => setEditingSlide({ ...editingSlide, badgeIcon: e.target.value as any })}
                  className={adminInput}
                >
                  <option value="sparkle">{at("Sparkle")}</option>
                  <option value="flame">{at("Flame")}</option>
                  <option value="tag">{at("Tag")}</option>
                  <option value="bag">{at("Bag")}</option>
                </select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={at("Title Line 1")}>
                <input
                  value={editingSlide.titleLine1}
                  onChange={(e) => setEditingSlide({ ...editingSlide, titleLine1: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. Find Your Style,")}
                />
              </FormField>
              <FormField label={at("Title Line 2")}>
                <input
                  value={editingSlide.titleLine2}
                  onChange={(e) => setEditingSlide({ ...editingSlide, titleLine2: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. Love Your Look")}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={at("Emoji")}>
                <input
                  value={editingSlide.sparkleEmoji}
                  onChange={(e) => setEditingSlide({ ...editingSlide, sparkleEmoji: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. ✨")}
                />
              </FormField>
              <FormField label={at("Accent Color (HEX)")}>
                <input
                  value={editingSlide.accentColor}
                  onChange={(e) => setEditingSlide({ ...editingSlide, accentColor: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. #ffd000")}
                />
              </FormField>
            </div>

            <FormField label={at("Subtitle")}>
              <textarea
                value={editingSlide.subtitle}
                onChange={(e) => setEditingSlide({ ...editingSlide, subtitle: e.target.value })}
                className={cn(adminInput, "h-20 py-2")}
                placeholder={at("Short description...")}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={at("CTA Text")}>
                <input
                  value={editingSlide.ctaText}
                  onChange={(e) => setEditingSlide({ ...editingSlide, ctaText: e.target.value })}
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("CTA Link")}>
                <input
                  value={editingSlide.ctaLink}
                  onChange={(e) => setEditingSlide({ ...editingSlide, ctaLink: e.target.value })}
                  className={adminInput}
                />
              </FormField>
            </div>

            <FormField label={at("Model Image URL")}>
              <input
                value={editingSlide.modelImage}
                onChange={(e) => setEditingSlide({ ...editingSlide, modelImage: e.target.value })}
                className={adminInput}
                placeholder={at("https://...")}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label={at("Gradient Classes")}>
                <input
                  value={editingSlide.gradient}
                  onChange={(e) => setEditingSlide({ ...editingSlide, gradient: e.target.value })}
                  className={adminInput}
                  placeholder={at("from-purple-600 to-indigo-600")}
                />
              </FormField>
              <FormField label={at("Blob Color 1")}>
                <input
                  value={editingSlide.blobColor1}
                  onChange={(e) => setEditingSlide({ ...editingSlide, blobColor1: e.target.value })}
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Blob Color 2")}>
                <input
                  value={editingSlide.blobColor2}
                  onChange={(e) => setEditingSlide({ ...editingSlide, blobColor2: e.target.value })}
                  className={adminInput}
                />
              </FormField>
            </div>

            <div className="pt-2">
              <Toggle
                label={at("Active")}
                description={at("Show this slide in the slider.")}
                checked={editingSlide.active ?? false}
                onChange={(val) => setEditingSlide({ ...editingSlide, active: val })}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
