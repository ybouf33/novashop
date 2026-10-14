'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ExternalLink, FolderPlus, Pencil, RefreshCw, Trash2, Upload, Loader2, Sparkles, Globe } from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  FormField,
  Modal,
  StatCard,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
} from '@/components/admin/ui/AdminUI';
import { CATEGORY_META, STANDARD_ICONS, categoryStats } from '@/lib/categories';
import type { CategoryGroup } from '@/lib/products';
import { formatCurrency, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { DynamicIcon } from '@/components/shared/DynamicIcon';
import { TranslateButton } from '@/components/admin/translations/TranslateButton';
import { IconPickerModal } from '@/components/admin/ui/IconPickerModal';
import { type DbTranslation } from '@/lib/db/queries';

/**
 * Categories, read from and written to the SQLite database.
 *
 * The list is the same seven groups the storefront browses by — `lib/categories.ts`
 * is the shared source — so adding or hiding one here changes what shoppers see
 * rather than only what this table shows. Sales figures still come from the static
 * catalog, which is where `unitsSold` lives.
 */

interface ApiCategory {
  slug: string;
  name: string;
  description: string;
  image: string;
  icon: string;
  active: boolean;
  productCount: number;
  liveCount: number;
  stock: number;
  unitsSold: number;
  revenue: number;
  subcategories?: string[];
  sortOrder: number;
  translations?: DbTranslation[];
}

interface Draft {
  slug: string;
  name: string;
  description: string;
  image: string;
  icon: string;
  active: boolean;
  sortOrder: string;
}

const EMPTY: Draft = {
  slug: '',
  name: '',
  description: '',
  image: '',
  icon: 'Shirt',
  active: true,
  sortOrder: '0',
};

export default function AdminCategoriesPage() {
  const at = useAdminTranslation();
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [draft, setDraft] = useState<Draft | null>(null);
  /** Set when editing an existing row; null when creating. */
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ApiCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<'image' | 'icon' | null>(null);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, target: 'image' | 'icon') => {
    const file = event.target.files?.[0];
    if (!file || !draft) return;

    setUploading(target);
    const form = new FormData();
    form.append('files', file);
    form.append('folder', 'categories');
    form.append('itemName', draft.name || draft.slug || 'category');

    try {
      const response = await fetch('/api/media', { method: 'POST', body: form });
      const data = await response.json();
      if (data.media?.[0]?.url) {
        setDraft((prev) => prev ? { ...prev, [target]: data.media[0].url } : prev);
      } else {
        setError(data.error ?? 'Upload failed.');
      }
    } catch {
      setError('Could not reach the server.');
    } finally {
      setUploading(null);
      if (event.target) event.target.value = '';
    }
  };

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await fetch('/api/categories?includeTranslations=1', { cache: 'no-store' });
      const data = (await response.json()) as { categories?: ApiCategory[]; error?: string };
      if (data.categories) setCategories(data.categories);
      else setError(data.error ?? 'Could not load categories.');
    } catch {
      setError('Could not reach the database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** Sales figures per group, live from the categories database table and products catalog. */
  const salesByName = useMemo(() => {
    const map = new Map<string, { unitsSold: number; revenue: number; live: number; subcategories: string[] }>();
    categories.forEach((cat) =>
      map.set(cat.name, {
        unitsSold: cat.unitsSold || 0,
        revenue: cat.revenue || 0,
        live: cat.liveCount || cat.productCount || 0,
        subcategories: cat.subcategories || [],
      })
    );
    return map;
  }, [categories]);

  const totalUnits = useMemo(
    () => categories.reduce((sum, entry) => sum + (entry.unitsSold || 0), 0),
    [categories]
  );
  const maxRevenue = useMemo(
    () => Math.max(1, ...categories.map((entry) => entry.revenue || 0)),
    [categories]
  );
  const busiest = useMemo(
    () => [...categories].sort((a, b) => (b.unitsSold || 0) - (a.unitsSold || 0))[0],
    [categories]
  );

  const save = async () => {
    if (!draft || !draft.name.trim()) return;
    setBusy(true);
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? 'Save failed.');
      } else {
        setNotice(`Saved “${draft.name}” to the database.`);
        setDraft(null);
        setEditingSlug(null);
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/categories?slug=${encodeURIComponent(deleting.slug)}`, {
        method: 'DELETE',
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) setError(data.error ?? 'Delete failed.');
      else {
        setNotice(`Removed “${deleting.name}”.`);
        await load();
      }
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  const toggleActive = async (category: ApiCategory, active: boolean) => {
    setCategories((current) =>
      current.map((entry) => (entry.slug === category.slug ? { ...entry, active } : entry))
    );
    await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...category, active }),
    });
    setNotice(`${category.name} is now ${active ? 'visible' : 'hidden'} on the storefront.`);
  };

  const translateAll = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/categories/translate-all', { method: 'POST' });
      const data = await response.json();
      if (response.ok) {
        setNotice(`Successfully translated all categories! (${data.translatedCount} fields localized)`);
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

  return (
    <>
      <AdminPageHeader
        title={at("Categories")}
        subtitle={at("The same seven groups the storefront browses by. Saved to the SQLite database.")}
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
                setDraft({ ...EMPTY, sortOrder: String(categories.length) });
                setEditingSlug(null);
              }}
              className={adminButton.primary}
            >
              <FolderPlus className="h-4 w-4" />
              {at("New category")}</button>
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
        <StatCard label={at("Categories")} value={formatNumber(categories.length)} hint={at("in the database")} />
        <StatCard
          label={at("Best performing")}
          value={busiest ? busiest.name : '—'}
          hint={busiest ? `${formatNumber(busiest.unitsSold)} units sold (${formatCurrency(busiest.revenue)})` : undefined}
        />
        <StatCard label={at("Units sold")} value={formatNumber(totalUnits)} hint={at("all categories")} />
      </div>

      {loading ? (
        <p className="mt-4 rounded-2xl bg-slate-100 px-4 py-6 text-center text-[12.5px] font-bold text-slate-500">
          {at("Reading categories…")}</p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => {
            const sales = salesByName.get(category.name);
            const share = totalUnits > 0 ? (sales?.unitsSold ?? 0) / totalUnits : 0;
            const meta = CATEGORY_META[category.name as CategoryGroup];
            const Icon = meta?.icon;

            return (
              <article
                key={category.slug}
                className={cn(
                  'overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-sm',
                  !category.active && 'opacity-60'
                )}
              >
                <div className="relative h-28 bg-slate-100">
                  {category.image && (
                    <img src={category.image} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-slate-900/70 to-transparent" />
                  <span className="absolute bottom-2.5 start-3 flex items-center gap-2">
                    <span className="text-[15px] font-black text-white">{category.name}</span>
                    <StatusBadge
                      label={category.active ? at("Visible") : at("Hidden")}
                      tone={category.active ? 'emerald' : 'slate'}
                    />
                  </span>
                  <span className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-white backdrop-blur">
                    <DynamicIcon
                      name={category.icon}
                      className="h-3.5 w-3.5"
                      fallback={meta?.iconName}
                    />
                  </span>
                </div>

                <div className="p-4">
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    <Metric label={at("Products")} value={formatNumber(category.productCount)} />
                    <Metric label={at("In stock")} value={formatNumber(category.stock)} />
                    <Metric label={at("Sold")} value={formatNumber(sales?.unitsSold ?? 0)} />
                  </dl>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                      <span>{at("Share of units")}</span>
                      <span>{(share * 100).toFixed(1)}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-purple-600"
                        style={{ width: `${Math.max(share * 100, 2)}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-[11.5px] font-medium leading-relaxed text-slate-400">
                    {sales?.subcategories.length
                      ? sales.subcategories.slice(0, 3).join(' · ')
                      : category.description}
                  </p>

                  {category.translations && category.translations.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {[...new Set(category.translations.map(t => t.locale))].map(locale => (
                        <span key={locale} className="inline-flex items-center gap-1 rounded bg-slate-50 px-1.5 py-0.5 text-[10px] font-black uppercase text-slate-400">
                          <Globe className="h-2.5 w-2.5" />
                          {locale}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft({
                          slug: category.slug,
                          name: category.name,
                          description: category.description,
                          image: category.image,
                          icon: category.icon,
                          active: category.active,
                          sortOrder: String(category.sortOrder),
                        });
                        setEditingSlug(category.slug);
                      }}
                      className={cn(adminButton.secondary, 'flex-1 justify-center')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {at("Edit")}</button>
                    <button
                      type="button"
                      onClick={() => setDeleting(category)}
                      aria-label={`Delete ${category.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      href={`/products?category=${encodeURIComponent(category.name)}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition-colors hover:border-purple-200 hover:text-purple-600"
                      aria-label={`View ${category.name} in the storefront`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <Toggle
                      checked={category.active}
                      onChange={(next) => void toggleActive(category, next)}
                      label={at("Show on the storefront")}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AdminCard
        title={at("Revenue by category")}
        subtitle={at("Price × units sold, live from the product catalog database")}
        className="mt-3"
        bodyClassName="p-0"
      >
        <ul className="divide-y divide-slate-100">
          {[...categories]
            .sort((a, b) => (b.revenue || 0) - (a.revenue || 0))
            .map((cat) => {
              const rev = cat.revenue || 0;
              const pct = maxRevenue > 0 ? (rev / maxRevenue) * 100 : 0;
              return (
                <li key={cat.slug || cat.name} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="w-28 shrink-0 truncate text-[12.5px] font-bold text-slate-700">{cat.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-700 transition-all duration-500"
                      style={{ width: `${Math.max(pct, rev > 0 ? 2 : 0)}%` }}
                    />
                  </span>
                  <span className="w-32 shrink-0 text-end text-[12px] font-black text-slate-900">
                    {formatCurrency(rev)}
                  </span>
                </li>
              );
            })}
        </ul>
      </AdminCard>

      <Modal
        open={draft != null}
        onClose={() => {
          setDraft(null);
          setEditingSlug(null);
        }}
        title={editingSlug ? `Edit ${draft?.name}` : at("New category")}
        subtitle={at("Saved to the categories table in the SQLite database.")}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {draft && (
                <TranslateButton
                  tableName="categories"
                  recordId={editingSlug || undefined}
                  fields={{
                    name: draft.name,
                    description: draft.description,
                  }}
                  onApply={(results, locale) => {
                    setNotice(`Applied AI translations for ${locale.toUpperCase()}.`);
                  }}
                />
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setEditingSlug(null);
                }}
                className={adminButton.secondary}
              >
                {at("Cancel")}</button>
              <button
                type="button"
                onClick={() => void save()}
                disabled={busy || !draft?.name.trim()}
                className={adminButton.primary}
              >
                {busy ? at("Saving…") : at("Save category")}
              </button>
            </div>
          </div>
        }
      >
        {draft && (() => {
          const meta = CATEGORY_META[draft.name as CategoryGroup];
          return (
            <div className="space-y-3.5">
              <FormField label={at("Name")} required>
                <input
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  placeholder={at("e.g. Outdoor")}
                  className={adminInput}
                />
              </FormField>
              <FormField
                label={at("URL slug")}
                hint={
                  editingSlug
                    ? at("Changing this creates a new row — the old slug stays until you delete it.")
                    : at("Generated from the name if you leave it blank.")
                }
              >
                <input
                  value={draft.slug}
                  onChange={(event) => setDraft({ ...draft, slug: event.target.value })}
                  placeholder={at("outdoor")}
                  className={adminInput}
                />
              </FormField>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label={at("Cover image")} hint={at("Background banner.")}>
                  <div className="flex gap-2">
                    <input
                      value={draft.image}
                      onChange={(event) => setDraft({ ...draft, image: event.target.value })}
                      placeholder={at("https://…")}
                      className={adminInput}
                    />
                    <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600">
                      {uploading === 'image' ? (
                        <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => void handleUpload(e, 'image')}
                        disabled={uploading != null}
                      />
                    </label>
                  </div>
                  {draft.image && (
                    <div className="relative mt-2 h-20 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <img src={draft.image} alt="Preview" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, image: '' })}
                        className="absolute end-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-rose-600 transition-colors"
                        title={at("Remove cover")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </FormField>

                <FormField label={at("Icon")} hint={at("Search 1,000+ open-source icons or upload custom.")}>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIconPickerOpen(true)}
                      className={cn(
                        adminInput,
                        'flex flex-1 items-center justify-between gap-2 px-3 text-start transition-colors hover:border-purple-300 active:scale-[0.99]'
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                          <DynamicIcon name={draft.icon} className="h-4 w-4" fallback={meta?.iconName} />
                        </span>
                        <span className="truncate text-xs font-bold text-slate-800">
                          {draft.icon || 'Search 1,000+ Icons…'}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-lg bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-700">
                        {at("Browse Icons")}</span>
                    </button>

                    <label
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600"
                      title={at("Upload custom icon image")}
                    >
                      {uploading === 'icon' ? (
                        <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => void handleUpload(e, 'icon')}
                        disabled={uploading != null}
                      />
                    </label>
                  </div>
                </FormField>
              </div>
              <FormField label={at("Short description")}>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  placeholder={at("One or two lines describing what belongs in this group.")}
                  className={cn(adminInput, 'min-h-20 resize-y py-2.5 leading-relaxed')}
                />
              </FormField>
              <div className="border-t border-slate-100 pt-3.5">
                <Toggle
                  checked={draft.active}
                  onChange={(next) => setDraft({ ...draft, active: next })}
                  label={at("Show on the storefront")}
                  description={at("Products stay live but the group disappears from navigation.")}
                />
              </div>
              <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-[11.5px] font-bold leading-relaxed text-amber-800">
                {at("Translations will be automatically generated by AI in all active store languages.")}</p>
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={deleting != null}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete ${deleting.name}?` : at("Delete category")}
        subtitle={at("This action cannot be undone.")}
        footer={
          <>
            <button type="button" onClick={() => setDeleting(null)} className={adminButton.secondary}>
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={() => void remove()}
              disabled={busy}
              className={adminButton.danger}
            >
              <Trash2 className="h-4 w-4" />
              {busy ? at("Deleting…") : at("Delete category")}
            </button>
          </>
        }
      >
        <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">
          {deleting && deleting.productCount > 0
            ? `${deleting.productCount} product(s) still use this category. Move them to another group first — the database will refuse the delete otherwise.`
            : at("No products use this category, so deleting it is safe.")}
        </p>
      </Modal>

      <IconPickerModal
        open={iconPickerOpen}
        onClose={() => setIconPickerOpen(false)}
        value={draft?.icon || ''}
        onSelect={(iconName) => {
          if (draft) setDraft({ ...draft, icon: iconName });
        }}
      />
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const at = useAdminTranslation();
  return (
    <div className="rounded-xl bg-slate-50 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{at(label)}</dt>
      <dd className="text-[13px] font-black text-slate-900">{value}</dd>
    </div>
  );
}
