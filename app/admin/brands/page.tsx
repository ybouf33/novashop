'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Plus,
  Star,
  Tag,
  Pencil,
  Trash2,
  Save,
  Loader2,
  Sparkles,
  Globe,
  Upload,
  ExternalLink,
  Search,
  CheckCircle2,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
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
import { formatCurrency, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DbBrand, DbLanguage } from '@/lib/db/queries';

const ACCENT_GRADIENTS = [
  { key: 'from-orange-100 to-rose-100', label: 'Warm Sunset (Orange/Rose)' },
  { key: 'from-slate-100 to-slate-200', label: 'Minimal Slate (Apple style)' },
  { key: 'from-sky-100 to-indigo-100', label: 'Electric Indigo (Sport)' },
  { key: 'from-neutral-100 to-stone-200', label: 'Luxury Stone (Chanel style)' },
  { key: 'from-amber-100 to-orange-100', label: 'Golden Amber (Coach style)' },
  { key: 'from-purple-100 to-fuchsia-100', label: 'Purple Luxe (Dior style)' },
  { key: 'from-teal-100 to-emerald-100', label: 'Fresh Mint (Kitchen)' },
  { key: 'from-blue-100 to-cyan-100', label: 'Ocean Blue (Tech)' },
  { key: 'from-rose-100 to-pink-100', label: 'Blush Rose (Fashion)' },
];

export default function AdminBrandsPage() {
  const at = useAdminTranslation();
  const [brands, setBrands] = useState<DbBrand[]>([]);
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBrand, setEditingBrand] = useState<Partial<DbBrand> | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string>('en');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/brands?all=1&includeTranslations=1');
      if (res.ok) {
        const data = await res.json();
        if (data.brands) setBrands(data.brands);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to load brands.');
      }
    } catch {
      setError('Could not reach server for brands.');
    }

    try {
      const lRes = await fetch('/api/admin/languages');
      if (lRes.ok) {
        const lData = await lRes.json();
        if (lData.languages) setLanguages(lData.languages);
      }
    } catch {
      // languages optional fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalRevenue = useMemo(
    () => brands.reduce((sum, b) => sum + (b.revenue || 0), 0),
    [brands]
  );
  const bestBrand = useMemo(
    () => [...brands].sort((a, b) => (b.revenue || 0) - (a.revenue || 0))[0],
    [brands]
  );
  const featuredCount = useMemo(
    () => brands.filter((b) => b.featured).length,
    [brands]
  );

  const translateOne = async (brand: Partial<DbBrand>) => {
    if (!brand.slug) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/brands/translate-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: brand.slug }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(`Translated brand “${brand.name}”.`);
        await load();
        if (editingBrand?.slug === brand.slug) {
          const updated = (
            await (await fetch('/api/brands?all=1&includeTranslations=1')).json()
          ).brands.find((b: any) => b.slug === brand.slug);
          if (updated) setEditingBrand(updated);
        }
      } else {
        setError(data.error || 'Translation failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    field: 'logo' | 'cover'
  ) => {
    const file = event.target.files?.[0];
    if (!file || !editingBrand) return;

    if (field === 'logo') setUploadingLogo(true);
    else setUploadingCover(true);

    const form = new FormData();
    form.append('files', file);
    form.append('folder', 'brands');
    form.append('itemName', editingBrand.name || 'brand');

    try {
      const response = await fetch('/api/media', { method: 'POST', body: form });
      const data = await response.json();
      if (data.media?.[0]?.url) {
        setEditingBrand((prev) => (prev ? { ...prev, [field]: data.media[0].url } : prev));
      } else {
        setError(data.error ?? 'Upload failed.');
      }
    } catch {
      setError('Could not upload image.');
    } finally {
      if (field === 'logo') setUploadingLogo(false);
      else setUploadingCover(false);
      if (event.target) event.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBrand) return;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingBrand),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save brand');

      setNotice(editingBrand.id ? 'Brand updated.' : 'New brand created.');
      setEditingBrand(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to save brand.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (brand: DbBrand) => {
    if (!confirm(`Are you sure you want to delete brand “${brand.name}”?`)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/brands?id=${brand.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setNotice(`Brand “${brand.name}” deleted.`);
        await load();
      } else {
        setError(data.error || 'Cannot delete brand.');
      }
    } catch {
      setError('Failed to delete brand.');
    } finally {
      setBusy(false);
    }
  };

  const getTranslationVal = (fieldName: string, langCode: string) => {
    if (langCode === 'en') {
      return (editingBrand as any)?.[fieldName] || '';
    }
    const t = editingBrand?.translations?.find(
      (entry) => entry.locale === langCode && entry.fieldName === fieldName
    );
    return t?.text || '';
  };

  const setTranslationVal = (fieldName: string, langCode: string, val: string) => {
    if (langCode === 'en') {
      setEditingBrand((prev) => ({ ...prev, [fieldName]: val }));
      return;
    }
    const translations = [...(editingBrand?.translations || [])];
    const idx = translations.findIndex(
      (entry) => entry.locale === langCode && entry.fieldName === fieldName
    );
    if (idx >= 0) {
      translations[idx] = { ...translations[idx], text: val };
    } else {
      translations.push({
        tableName: 'brands',
        recordId: String(editingBrand?.slug || 'brand'),
        fieldName,
        locale: langCode,
        text: val,
      });
    }
    setEditingBrand((prev) => ({ ...prev, translations }));
  };

  const columns: Column<DbBrand>[] = [
    {
      key: 'name',
      header: 'Brand',
      sortValue: (row) => row.name,
      render: (row) => (
        <span className="flex items-center gap-3">
          <div
            className={cn(
              'h-10 w-10 shrink-0 rounded-2xl bg-gradient-to-br flex items-center justify-center font-black text-slate-900 border border-slate-100 shadow-2xs overflow-hidden',
              row.accent
            )}
          >
            {row.logo ? (
              <img src={row.logo} alt="" className="h-full w-full object-cover" />
            ) : row.cover ? (
              <img src={row.cover} alt="" className="h-full w-full object-cover" />
            ) : (
              row.name.charAt(0)
            )}
          </div>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate font-black text-slate-900">{row.name}</span>
              {row.featured && <BadgeCheck className="h-4 w-4 shrink-0 text-purple-600" />}
            </span>
            <span className="block truncate text-[11px] text-slate-400 font-medium">
              {row.category || (row.groups && row.groups.length > 0 ? row.groups.join(' · ') : 'General')}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'products',
      header: 'Products',
      sortValue: (row) => row.productCount,
      align: 'right',
      render: (row) => (
        <span className="whitespace-nowrap">
          <span className="font-bold text-slate-800">{row.productCount}</span>
          <span className="text-[11px] text-slate-400"> · {row.liveCount} {" " + at("live")}</span>
        </span>
      ),
    },
    {
      key: 'unitsSold',
      header: 'Units Sold',
      sortValue: (row) => row.unitsSold,
      align: 'right',
      hideOnMobile: true,
      render: (row) => formatNumber(row.unitsSold),
    },
    {
      key: 'rating',
      header: 'Avg Rating',
      sortValue: (row) => row.rating,
      align: 'right',
      hideOnMobile: true,
      render: (row) => (
        <span className="inline-flex items-center gap-1">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          <span className="font-bold text-slate-700">{row.rating.toFixed(1)}</span>
        </span>
      ),
    },
    {
      key: 'revenue',
      header: 'Revenue',
      sortValue: (row) => row.revenue,
      align: 'right',
      render: (row) => (
        <span className="font-black text-slate-900">{formatCurrency(row.revenue)}</span>
      ),
    },
    {
      key: 'featured',
      header: 'Featured',
      render: (row) => (
        <Toggle
          checked={row.featured}
          onChange={async (next) => {
            await fetch('/api/brands', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: row.id, featured: next }),
            });
            await load();
          }}
          label={at("")}
        />
      ),
    },
    {
      key: 'active',
      header: 'Active',
      render: (row) => (
        <Toggle
          checked={row.active}
          onChange={async (next) => {
            await fetch('/api/brands', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: row.id, active: next }),
            });
            await load();
          }}
          label={at("")}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => translateOne(row)}
            title={at("Auto-translate with AI")}
            className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingBrand(row);
              setSelectedLang('en');
            }}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={at("Brands Management")}
        subtitle={at("Manage brands and manufacturers in your store, feature top labels in the storefront rail, and track sales revenue.")}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/brands" className={adminButton.ghost} target="_blank">
              <ExternalLink className="w-4 h-4" />
              {at("View Storefront Rail")}</Link>
            <button
              type="button"
              onClick={() => {
                setEditingBrand({
                  name: '',
                  category: 'Footwear & Sportswear',
                  description: '',
                  logo: '',
                  cover: '',
                  website: '',
                  accent: 'from-orange-100 to-rose-100',
                  featured: false,
                  active: true,
                  sortOrder: brands.length,
                });
                setSelectedLang('en');
              }}
              className={adminButton.primary}
            >
              <Plus className="h-4 w-4" />
              {at("New Brand")}</button>
          </div>
        }
      />

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:text-emerald-900">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:text-rose-900">
            ×
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={at("Total Brands")} value={formatNumber(brands.length)} hint={at("in database")} />
        <StatCard
          label={at("Top Brand")}
          value={bestBrand ? bestBrand.name : '—'}
          hint={bestBrand ? `${formatCurrency(bestBrand.revenue)} revenue` : undefined}
        />
        <StatCard
          label={at("Featured in Brand Rail")}
          value={formatNumber(featuredCount)}
          hint={at("prominently shown on /brands")}
        />
      </div>

      <AdminCard
        title={at("Brands Catalog")}
        subtitle={at("Every product assigned to a brand is automatically indexed for filtering in search and catalog.")}
      >
        <DataTable
          rows={brands}
          columns={columns}
          rowKey={(row) => row.id}
          searchable={(row) => `${row.name} ${row.category} ${row.description}`}
          searchPlaceholder={at("Search brands…")}
          initialSort={{ key: 'revenue', dir: 'desc' }}
          pageSize={12}
          empty={
            <EmptyState
              icon={Tag}
              title={at("No brands found")}
              body={at("Add your first brand or create products to populate the catalog.")}
            />
          }
        />
      </AdminCard>

      {/* Edit / Create Brand Modal */}
      {editingBrand && (
        <Modal
          open={!!editingBrand}
          onClose={() => setEditingBrand(null)}
          title={editingBrand.id ? `Edit Brand: ${editingBrand.name}` : at("New Brand")}
          subtitle={at("Configure brand profile, storefront visual accents, and translations.")}
          width="max-w-2xl"
        >
          <form onSubmit={handleSave} className="space-y-5">
            {/* Language Selector Bar */}
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-3 overflow-x-auto no-scrollbar">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setSelectedLang(lang.code)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-bold transition-colors shrink-0',
                    selectedLang === lang.code
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {lang.name} ({lang.code.toUpperCase()})
                </button>
              ))}
            </div>

            {/* Live Storefront Card Preview */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2.5">
                {at("Storefront Brand Card Preview (")}{selectedLang.toUpperCase()})
              </p>
              <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm max-w-sm mx-auto">
                <div
                  className={cn(
                    'absolute inset-x-0 top-0 h-20 bg-gradient-to-br opacity-70',
                    editingBrand.accent || 'from-orange-100 to-rose-100'
                  )}
                />
                <div className="relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center text-xl font-black text-slate-900 border border-slate-100 overflow-hidden">
                    {editingBrand.logo ? (
                      <img src={editingBrand.logo} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (editingBrand.name || 'B').charAt(0)
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-black text-slate-900">
                    {getTranslationVal('name', selectedLang) || 'Brand Name'}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-400">
                    {getTranslationVal('category', selectedLang) || 'Footwear & Sportswear'}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                    {getTranslationVal('description', selectedLang) || 'Authentic products and official collections.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Content Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={at("Brand Name")} required>
                <input
                  type="text"
                  required
                  value={getTranslationVal('name', selectedLang)}
                  onChange={(e) => setTranslationVal('name', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Nike, Apple, Chanel")}
                />
              </FormField>

              <FormField label={at("Category / Tagline")} required>
                <input
                  type="text"
                  required
                  value={getTranslationVal('category', selectedLang)}
                  onChange={(e) => setTranslationVal('category', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Footwear & Sportswear")}
                />
              </FormField>

              <FormField label={at("Website URL")}>
                <input
                  type="text"
                  value={editingBrand.website || ''}
                  onChange={(e) => setEditingBrand((prev) => ({ ...prev, website: e.target.value }))}
                  className={adminInput}
                  placeholder={at("https://brand.com")}
                />
              </FormField>

              <FormField label={at("Accent Gradient (Theme)")}>
                <select
                  value={editingBrand.accent || 'from-orange-100 to-rose-100'}
                  onChange={(e) => setEditingBrand((prev) => ({ ...prev, accent: e.target.value }))}
                  className={adminInput}
                >
                  {ACCENT_GRADIENTS.map((acc) => (
                    <option key={acc.key} value={acc.key}>
                      {acc.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label={at("Brand Description")}>
              <textarea
                rows={2}
                value={getTranslationVal('description', selectedLang)}
                onChange={(e) => setTranslationVal('description', selectedLang, e.target.value)}
                className={adminInput}
                placeholder={at("Brief summary about the brand...")}
              />
            </FormField>

            {/* Logo and Cover Uploads */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <FormField label={at("Brand Logo (Square Image)")}>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingBrand.logo || ''}
                    onChange={(e) => setEditingBrand((prev) => ({ ...prev, logo: e.target.value }))}
                    className={adminInput}
                    placeholder={at("Logo URL or upload")}
                  />
                  <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600">
                    {uploadingLogo ? (
                      <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'logo')}
                      disabled={uploadingLogo}
                    />
                  </label>
                </div>
              </FormField>

              <FormField label={at("Brand Cover / Sample Image")}>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingBrand.cover || ''}
                    onChange={(e) => setEditingBrand((prev) => ({ ...prev, cover: e.target.value }))}
                    className={adminInput}
                    placeholder={at("Cover URL or upload")}
                  />
                  <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600">
                    {uploadingCover ? (
                      <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'cover')}
                      disabled={uploadingCover}
                    />
                  </label>
                </div>
              </FormField>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
              <Toggle
                checked={editingBrand.featured ?? false}
                onChange={(next) => setEditingBrand((prev) => ({ ...prev, featured: next }))}
                label={at("Featured Brand")}
                description={at("Show prominently in the top rail on /brands")}
              />
              <Toggle
                checked={editingBrand.active ?? true}
                onChange={(next) => setEditingBrand((prev) => ({ ...prev, active: next }))}
                label={at("Active Status")}
                description={at("Visible across the storefront")}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingBrand(null)}
                className={adminButton.secondary}
              >
                {at("Cancel")}</button>
              <button type="submit" disabled={busy} className={adminButton.primary}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {at("Save Brand")}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
