'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Save,
  Loader2,
  Sparkles,
  Zap,
  Tag,
  Eye,
  Globe,
  Palette,
  Upload,
  ArrowRight,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  DataTable,
  EmptyState,
  FormField,
  Modal,
  StatCard,
  Toggle,
  adminButton,
  adminInput,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { cn } from '@/lib/utils';
import type { DbTopDealsCard, DbLanguage } from '@/lib/db/queries';

const CARD_THEMES: {
  key: string;
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentColor: string;
}[] = [
  {
    key: 'rose',
    label: 'Soft Rose (Fashion)',
    bgClass: 'bg-[#fef2f2]',
    textClass: 'text-rose-500',
    borderClass: 'border-rose-100',
    accentColor: 'text-rose-500',
  },
  {
    key: 'blue',
    label: 'Sky Blue (Electronics)',
    bgClass: 'bg-[#f0f9ff]',
    textClass: 'text-blue-500',
    borderClass: 'border-sky-100',
    accentColor: 'text-blue-500',
  },
  {
    key: 'pink',
    label: 'Blush Pink (Beauty)',
    bgClass: 'bg-[#fdf2f8]',
    textClass: 'text-pink-500',
    borderClass: 'border-pink-100',
    accentColor: 'text-pink-500',
  },
  {
    key: 'emerald',
    label: 'Mint Emerald',
    bgClass: 'bg-[#f0fdf4]',
    textClass: 'text-emerald-600',
    borderClass: 'border-emerald-100',
    accentColor: 'text-emerald-600',
  },
  {
    key: 'amber',
    label: 'Warm Amber',
    bgClass: 'bg-[#fffbeb]',
    textClass: 'text-amber-600',
    borderClass: 'border-amber-100',
    accentColor: 'text-amber-600',
  },
  {
    key: 'purple',
    label: 'Purple Luxe',
    bgClass: 'bg-[#faf5ff]',
    textClass: 'text-purple-600',
    borderClass: 'border-purple-100',
    accentColor: 'text-purple-600',
  },
];

const PRESET_IMAGES = [
  {
    label: 'Fashion Clothes',
    url: 'https://images.unsplash.com/photo-1591360236630-449db3532f67?auto=format&fit=crop&q=80&w=400',
  },
  {
    label: 'Electronics Headphone',
    url: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&q=80&w=400',
  },
  {
    label: 'Cosmetics / Beauty',
    url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400',
  },
  {
    label: 'Sneakers / Shoes',
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400',
  },
  {
    label: 'Handbags & Purses',
    url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=400',
  },
  {
    label: 'Watches & Accessories',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=400',
  },
];

export default function AdminTopDealsPage() {
  const at = useAdminTranslation();
  const [cards, setCards] = useState<DbTopDealsCard[]>([]);
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCard, setEditingCard] = useState<Partial<DbTopDealsCard> | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string>('en');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cRes = await fetch('/api/top-deals-cards?all=1&includeTranslations=1');
      if (cRes.ok) {
        const cData = await cRes.json();
        if (cData.cards) setCards(cData.cards);
      } else {
        const cData = await cRes.json().catch(() => ({}));
        setError(cData.error || 'Failed to load Top Deals cards.');
      }
    } catch (err: any) {
      setError('Failed to reach server for Top Deals cards.');
    }

    try {
      const lRes = await fetch('/api/admin/languages');
      if (lRes.ok) {
        const lData = await lRes.json();
        if (lData.languages) setLanguages(lData.languages);
      }
    } catch {
      // languages optional
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeCount = cards.filter((c) => c.active).length;

  const translateOne = async (card: Partial<DbTopDealsCard>) => {
    if (!card.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/top-deals-cards/translate-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: card.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(`Translated card “${card.title}”.`);
        await load();
        if (editingCard?.id === card.id) {
          const updated = (
            await (await fetch('/api/top-deals-cards?all=1&includeTranslations=1')).json()
          ).cards.find((c: any) => c.id === card.id);
          if (updated) setEditingCard(updated);
        }
      } else {
        setError(data.error || 'Translation failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !editingCard) return;

    setUploadingImage(true);
    const form = new FormData();
    form.append('files', file);
    form.append('folder', 'promos');
    form.append('itemName', editingCard.title || 'top-deal');

    try {
      const response = await fetch('/api/media', { method: 'POST', body: form });
      const data = await response.json();
      if (data.media?.[0]?.url) {
        setEditingCard((prev) => (prev ? { ...prev, image: data.media[0].url } : prev));
      } else {
        setError(data.error ?? 'Upload failed.');
      }
    } catch {
      setError('Could not upload image.');
    } finally {
      setUploadingImage(false);
      if (event.target) event.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard) return;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/top-deals-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCard),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save card');

      setNotice(editingCard.id ? 'Card updated.' : 'New Top Deals card added.');
      setEditingCard(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to save card.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this Top Deals card?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/top-deals-cards?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setNotice('Card deleted.');
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const getTranslationVal = (fieldName: string, langCode: string) => {
    if (langCode === 'en') {
      return (editingCard as any)?.[fieldName] || '';
    }
    const t = editingCard?.translations?.find(
      (entry) => entry.locale === langCode && entry.fieldName === fieldName
    );
    return t?.text || '';
  };

  const setTranslationVal = (fieldName: string, langCode: string, val: string) => {
    if (langCode === 'en') {
      setEditingCard((prev) => ({ ...prev, [fieldName]: val }));
      return;
    }
    const translations = [...(editingCard?.translations || [])];
    const idx = translations.findIndex(
      (entry) => entry.locale === langCode && entry.fieldName === fieldName
    );
    if (idx >= 0) {
      translations[idx] = { ...translations[idx], text: val };
    } else {
      translations.push({
        tableName: 'top_deals_cards',
        recordId: String(editingCard?.id || 0),
        fieldName,
        locale: langCode,
        text: val,
      });
    }
    setEditingCard((prev) => ({ ...prev, translations }));
  };

  const columns: Column<DbTopDealsCard>[] = [
    {
      key: 'image',
      header: 'Card Preview',
      render: (c) => {
        const theme = CARD_THEMES.find((g) => g.key === c.bgGradient) || CARD_THEMES[0];
        return (
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-32 h-18 rounded-2xl border p-3 flex items-center justify-between overflow-hidden shadow-2xs relative shrink-0',
                theme.bgClass,
                theme.borderClass
              )}
            >
              <div className="space-y-0.5 max-w-[60%]">
                <span className="text-[11px] font-black text-slate-900 line-clamp-1 block">
                  {c.title}
                </span>
                <span className={cn('text-[9.5px] font-bold block', c.accentColor || theme.accentColor)}>
                  {c.subtitle}
                </span>
              </div>
              <img
                src={c.image}
                alt=""
                className="w-12 h-12 object-contain drop-shadow-xs shrink-0"
              />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">{c.title}</p>
              <p className="text-[11px] text-slate-400 font-medium">{c.subtitle}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'cta',
      header: 'CTA & Destination',
      render: (c) => (
        <div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
            {c.ctaText || 'Shop Now'}
          </span>
          <span className="block text-[11px] text-purple-600 font-bold mt-1 truncate max-w-[200px]">
            → {c.ctaLink}
          </span>
        </div>
      ),
    },
    {
      key: 'translations',
      header: 'Translations',
      render: (c) => {
        const trCount = new Set(c.translations?.map((t) => t.locale)).size;
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span>{trCount} {" " + at("translated")}</span>
          </span>
        );
      },
    },
    {
      key: 'active',
      header: 'Status',
      render: (c) => (
        <Toggle
          checked={c.active}
          onChange={async (next) => {
            await fetch('/api/top-deals-cards', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: c.id, active: next }),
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
      render: (c) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => translateOne(c)}
            title={at("Auto-translate with AI")}
            className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCard(c);
              setSelectedLang('en');
            }}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(c.id)}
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
        title={at("Top Deals of the Day Cards")}
        subtitle={at("Manage the 3 highlighted banner category deals shown in the Deals storefront page, with custom banners, images, colors, and translations.")}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/settings" className={adminButton.ghost}>
              <ArrowLeft className="w-4 h-4" />
              {at("Settings")}</Link>
            <button
              type="button"
              onClick={() => {
                setEditingCard({
                  title: 'Fashion Deals',
                  subtitle: 'Up to 50% Off',
                  discountText: 'Limited Stock',
                  ctaText: 'Shop Now',
                  ctaLink: '/products?category=Fashion',
                  image: PRESET_IMAGES[0].url,
                  bgGradient: 'rose',
                  accentColor: 'text-rose-500',
                  active: true,
                  sortOrder: cards.length,
                });
                setSelectedLang('en');
              }}
              className={adminButton.primary}
            >
              <Plus className="w-4 h-4" />
              {at("Add Deal Card")}</button>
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label={at("Total Deal Cards")} value={String(cards.length)} icon={Zap} />
        <StatCard label={at("Active on Deals Page")} value={String(activeCount)} icon={Eye} />
        <StatCard label={at("Languages Supported")} value={String(languages.length)} icon={Globe} />
      </div>

      <AdminCard
        title={at("Top Deals Cards List")}
        subtitle={at("These banners appear prominently on the /deals page to guide shoppers to hot sales.")}
      >
        <DataTable<DbTopDealsCard>
          columns={columns}
          rows={cards}
          rowKey={(c) => c.id}
          searchable={(c) => `${c.title} ${c.subtitle} ${c.ctaLink}`}
          empty={
            <EmptyState
              icon={Zap}
              title={at("No Top Deals cards")}
              body={at("Create your first deal banner to feature on the deals page.")}
            />
          }
        />
      </AdminCard>

      {/* Edit / Add Modal */}
      {editingCard && (
        <Modal
          open={!!editingCard}
          onClose={() => setEditingCard(null)}
          title={editingCard.id ? at("Edit Top Deals Card") : at("New Top Deals Card")}
          subtitle={at("Configure the visual style, category links, and multilingual translations.")}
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

            {/* Live Preview */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2.5">
                {at("Live Banner Preview (")}{selectedLang.toUpperCase()})
              </p>
              {(() => {
                const theme =
                  CARD_THEMES.find((g) => g.key === editingCard.bgGradient) || CARD_THEMES[0];
                return (
                  <div
                    className={cn(
                      'relative h-44 rounded-[2rem] p-6 flex overflow-hidden border border-white/60 shadow-sm',
                      theme.bgClass
                    )}
                  >
                    <div className="relative z-10 flex flex-col justify-between max-w-[60%] h-full">
                      <div className="space-y-1">
                        <h4 className="text-xl font-black text-slate-900 leading-tight">
                          {getTranslationVal('title', selectedLang) || 'Fashion Deals'}
                        </h4>
                        <p className={cn('text-sm font-bold', editingCard.accentColor || theme.accentColor)}>
                          {getTranslationVal('subtitle', selectedLang) || 'Up to 50% Off'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                        <span>{getTranslationVal('ctaText', selectedLang) || 'Shop Now'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="absolute end-[-5%] bottom-[-5%] w-[60%] h-[95%]">
                      <img
                        src={editingCard.image || PRESET_IMAGES[0].url}
                        alt=""
                        className="w-full h-full object-contain drop-shadow-xl"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Content Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={at("Deal Title / Category")} required>
                <input
                  type="text"
                  required
                  value={getTranslationVal('title', selectedLang)}
                  onChange={(e) => setTranslationVal('title', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Fashion Deals / Electronics Deals")}
                />
              </FormField>

              <FormField label={at("Subtitle / Discount Text")} required>
                <input
                  type="text"
                  required
                  value={getTranslationVal('subtitle', selectedLang)}
                  onChange={(e) => setTranslationVal('subtitle', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Up to 50% Off")}
                />
              </FormField>

              <FormField label={at("CTA Button Text")}>
                <input
                  type="text"
                  required
                  value={getTranslationVal('ctaText', selectedLang)}
                  onChange={(e) => setTranslationVal('ctaText', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("Shop Now")}
                />
              </FormField>

              <FormField label={at("CTA Link Destination")} required>
                <input
                  type="text"
                  required
                  value={editingCard.ctaLink || '/products'}
                  onChange={(e) => setEditingCard((prev) => ({ ...prev, ctaLink: e.target.value }))}
                  className={adminInput}
                  placeholder={at("/products?category=Fashion or /deals")}
                />
              </FormField>
            </div>

            {/* Theme & Styling (English only) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <FormField label={at("Color Theme")}>
                <select
                  value={editingCard.bgGradient || 'rose'}
                  onChange={(e) => {
                    const sel = CARD_THEMES.find((t) => t.key === e.target.value);
                    setEditingCard((prev) => ({
                      ...prev,
                      bgGradient: e.target.value,
                      accentColor: sel?.accentColor || 'text-rose-500',
                    }));
                  }}
                  className={adminInput}
                >
                  {CARD_THEMES.map((theme) => (
                    <option key={theme.key} value={theme.key}>
                      {theme.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={at("Accent Text Class")}>
                <input
                  type="text"
                  value={editingCard.accentColor || 'text-rose-500'}
                  onChange={(e) => setEditingCard((prev) => ({ ...prev, accentColor: e.target.value }))}
                  className={adminInput}
                  placeholder={at("text-rose-500, text-blue-500, text-pink-500")}
                />
              </FormField>
            </div>

            {/* Image URL & Upload */}
            <FormField label={at("Card Image (URL or Upload)")}>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={editingCard.image || ''}
                  onChange={(e) => setEditingCard((prev) => ({ ...prev, image: e.target.value }))}
                  className={adminInput}
                  placeholder={at("https://images.unsplash.com/... or /uploads/...")}
                />
                <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600">
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={uploadingImage}
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setEditingCard((prev) => ({ ...prev, image: preset.url }))}
                    className="text-[11px] font-bold text-purple-600 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </FormField>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <Toggle
                checked={editingCard.active ?? true}
                onChange={(next) => setEditingCard((prev) => ({ ...prev, active: next }))}
                label={at("Active on Deals Page")}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className={adminButton.secondary}
                >
                  {at("Cancel")}</button>
                <button type="submit" disabled={busy} className={adminButton.primary}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {at("Save Deal Card")}</button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
