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
  Flame,
  Truck,
  Zap,
  Tag,
  Gift,
  ShoppingBag,
  Eye,
  Globe,
  Palette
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
import type { DbPromoCard, DbLanguage } from '@/lib/db/queries';

const GRADIENT_THEMES: { key: string; label: string; bgClass: string; textClass: string; borderClass: string }[] = [
  { key: 'rose', label: 'Rose Coral', bgClass: 'bg-gradient-to-br from-[#fff1f2] via-[#ffe4e6] to-[#fed7aa]/30', textClass: 'text-rose-600', borderClass: 'border-rose-200' },
  { key: 'emerald', label: 'Mint Emerald', bgClass: 'bg-gradient-to-br from-[#f0fdf4] via-[#ecfdf5] to-[#dcfce7]/40', textClass: 'text-emerald-700', borderClass: 'border-emerald-200' },
  { key: 'amber', label: 'Almond Amber', bgClass: 'bg-gradient-to-br from-[#fffbeb] via-[#fef3c7]/60 to-[#fed7aa]/30', textClass: 'text-amber-700', borderClass: 'border-amber-200' },
  { key: 'purple', label: 'Purple Luxe', bgClass: 'bg-gradient-to-br from-[#faf5ff] via-[#f3e8ff] to-[#e9d5ff]/40', textClass: 'text-purple-600', borderClass: 'border-purple-200' },
  { key: 'blue', label: 'Ocean Sky', bgClass: 'bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd]/40', textClass: 'text-sky-600', borderClass: 'border-sky-200' },
  { key: 'indigo', label: 'Indigo Twilight', bgClass: 'bg-gradient-to-br from-[#eef2ff] via-[#e0e7ff] to-[#c7d2fe]/40', textClass: 'text-indigo-600', borderClass: 'border-indigo-200' },
];

const PRESET_IMAGES = [
  { label: 'Luxury Handbag', url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=85&w=500' },
  { label: 'Shipping Package', url: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=85&w=500' },
  { label: 'Sunglasses', url: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=85&w=500' },
  { label: 'Sneakers', url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=85&w=500' },
  { label: 'Smart Watch', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=85&w=500' },
  { label: 'Headphones', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=85&w=500' },
];

export default function AdminPromoCardsPage() {
  const at = useAdminTranslation();
  const [cards, setCards] = useState<DbPromoCard[]>([]);
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCard, setEditingCard] = useState<Partial<DbPromoCard> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string>('en');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, lRes] = await Promise.all([
        fetch('/api/promo-cards?all=1&includeTranslations=1'),
        fetch('/api/admin/languages'),
      ]);
      const cData = await cRes.json();
      const lData = await lRes.json();
      if (cData.cards) setCards(cData.cards);
      if (lData.languages) setLanguages(lData.languages);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeCount = cards.filter((c) => c.active).length;

  const translateOne = async (card: Partial<DbPromoCard>) => {
    if (!card.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/promo-cards/translate-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: card.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(`Translated promo card “${card.title}”.`);
        await load();
        if (editingCard?.id === card.id) {
          const updated = (
            await (await fetch('/api/promo-cards?all=1&includeTranslations=1')).json()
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard) return;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/promo-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCard),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save promo card');

      setNotice(editingCard.id ? 'Promo card updated.' : 'New promo card added.');
      setEditingCard(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to save promo card.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this promo card?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/promo-cards?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setNotice('Promo card deleted.');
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
        tableName: 'promo_cards',
        recordId: String(editingCard?.id || 0),
        fieldName,
        locale: langCode,
        text: val,
      });
    }
    setEditingCard((prev) => ({ ...prev, translations }));
  };

  const columns: Column<DbPromoCard>[] = [
    {
      key: 'image',
      header: 'Card Preview',
      render: (c) => {
        const theme = GRADIENT_THEMES.find((g) => g.key === c.bgGradient) || GRADIENT_THEMES[0];
        return (
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-28 h-16 rounded-xl border p-2 flex items-center justify-between overflow-hidden shadow-2xs relative shrink-0',
                theme.bgClass,
                theme.borderClass
              )}
            >
              <div className="space-y-0.5 max-w-[60%]">
                <span className="text-[8px] font-black uppercase text-white bg-slate-900/80 px-1 py-0.2 rounded-sm truncate block">
                  {c.badge}
                </span>
                <span className="text-[10px] font-black text-slate-900 line-clamp-1 block">
                  {c.title}
                </span>
              </div>
              <img
                src={c.image}
                alt=""
                className="w-10 h-10 object-contain drop-shadow-xs shrink-0"
              />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">{c.title}</p>
              <p className="text-[11px] text-slate-400 font-medium">{c.subtitle || c.discountText}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'badge',
      header: 'Badge & CTA',
      render: (c) => (
        <div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
            {c.badge}
          </span>
          <span className="block text-[11px] text-purple-600 font-bold mt-1">
            {c.ctaText} → {c.ctaLink}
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
            await fetch('/api/promo-cards', {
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
        title={at("Homepage Promo Cards")}
        subtitle={at("Customize the 3 special offer promotional cards on the storefront homepage, including images, banners, and multilingual translations.")}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/settings" className={adminButton.ghost}>
              <ArrowLeft className="w-4 h-4" />
              {at("Settings")}</Link>
            <button
              type="button"
              onClick={() => {
                setEditingCard({
                  badge: 'Flash Sale',
                  badgeIcon: 'flame',
                  title: 'Limited time deals',
                  subtitle: 'Up to 50% OFF',
                  discountText: '02:45:18',
                  ctaText: 'Shop now',
                  ctaLink: '/deals',
                  image: PRESET_IMAGES[0].url,
                  bgGradient: 'rose',
                  cardType: 'countdown',
                  active: true,
                  sortOrder: cards.length,
                });
                setSelectedLang('en');
              }}
              className={adminButton.primary}
            >
              <Plus className="w-4 h-4" />
              {at("Add Promo Card")}</button>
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
        <StatCard label={at("Total Promo Cards")} value={String(cards.length)} icon={Palette} />
        <StatCard label={at("Active on Storefront")} value={String(activeCount)} icon={Eye} />
        <StatCard label={at("Languages Supported")} value={String(languages.length)} icon={Globe} />
      </div>

      <AdminCard title={at("Promo Cards List")} subtitle={at("Drag or edit the 3 promotional cards shown in the storefront feed.")}>
        <DataTable<DbPromoCard>
          columns={columns}
          rows={cards}
          rowKey={(c) => c.id}
          searchable={(c) => `${c.title} ${c.badge} ${c.subtitle}`}
          empty={
            <EmptyState
              icon={Palette}
              title={at("No promo cards")}
              body={at("Create your first promotional card to feature special offers on the homepage.")}
            />
          }
        />
      </AdminCard>

      {/* Edit / Add Modal */}
      {editingCard && (
        <Modal
          open={!!editingCard}
          onClose={() => setEditingCard(null)}
          title={editingCard.id ? at("Edit Promo Card") : at("New Promo Card")}
          subtitle={at("Configure the card banner content, visuals, and multilingual localizations.")}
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

            {/* Live Preview of Current Config */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2.5">
                {at("Live Card Preview (")}{selectedLang.toUpperCase()})
              </p>
              {(() => {
                const theme =
                  GRADIENT_THEMES.find((g) => g.key === editingCard.bgGradient) || GRADIENT_THEMES[0];
                return (
                  <div
                    className={cn(
                      'rounded-2xl p-5 border flex items-center justify-between min-h-[140px] shadow-xs relative overflow-hidden',
                      theme.bgClass,
                      theme.borderClass
                    )}
                  >
                    <div className="space-y-1 z-10 max-w-[65%]">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-black uppercase">
                        {getTranslationVal('badge', selectedLang) || 'Badge'}
                      </span>
                      <h4 className="text-base font-black text-slate-900 tracking-tight">
                        {getTranslationVal('title', selectedLang) || 'Card Title'}
                      </h4>
                      <p className="text-xs font-bold text-slate-600">
                        {getTranslationVal('subtitle', selectedLang) || 'Subtitle / Description'}
                      </p>
                      <p className="text-xs font-bold text-purple-700 pt-1">
                        {getTranslationVal('ctaText', selectedLang) || 'Shop now'} →
                      </p>
                    </div>
                    <img
                      src={editingCard.image || PRESET_IMAGES[0].url}
                      alt=""
                      className="w-20 h-20 object-contain drop-shadow-md shrink-0"
                    />
                  </div>
                );
              })()}
            </div>

            {/* Content Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={at("Badge Text")}>
                <input
                  type="text"
                  required
                  value={getTranslationVal('badge', selectedLang)}
                  onChange={(e) => setTranslationVal('badge', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Flash Sale / Free Shipping")}
                />
              </FormField>

              <FormField label={at("Card Title / Headline")}>
                <input
                  type="text"
                  required
                  value={getTranslationVal('title', selectedLang)}
                  onChange={(e) => setTranslationVal('title', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Limited time deals")}
                />
              </FormField>

              <FormField label={at("Subtitle / Note")}>
                <input
                  type="text"
                  value={getTranslationVal('subtitle', selectedLang)}
                  onChange={(e) => setTranslationVal('subtitle', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. Up to 50% OFF / On orders over $50")}
                />
              </FormField>

              <FormField label={at("Discount / Extra Badge")}>
                <input
                  type="text"
                  value={getTranslationVal('discountText', selectedLang)}
                  onChange={(e) => setTranslationVal('discountText', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("e.g. 2026 Collection / 02:45:18")}
                />
              </FormField>

              <FormField label={at("CTA Button Text")}>
                <input
                  type="text"
                  required
                  value={getTranslationVal('ctaText', selectedLang)}
                  onChange={(e) => setTranslationVal('ctaText', selectedLang, e.target.value)}
                  className={adminInput}
                  placeholder={at("Shop now")}
                />
              </FormField>

              <FormField label={at("CTA Link Destination")}>
                <input
                  type="text"
                  required
                  value={editingCard.ctaLink || '/deals'}
                  onChange={(e) => setEditingCard((prev) => ({ ...prev, ctaLink: e.target.value }))}
                  className={adminInput}
                  placeholder={at("/deals or /products")}
                />
              </FormField>
            </div>

            {/* Gradient Theme & Card Type (English only settings) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <FormField label={at("Background Gradient Theme")}>
                <select
                  value={editingCard.bgGradient || 'rose'}
                  onChange={(e) => setEditingCard((prev) => ({ ...prev, bgGradient: e.target.value }))}
                  className={adminInput}
                >
                  {GRADIENT_THEMES.map((theme) => (
                    <option key={theme.key} value={theme.key}>
                      {theme.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={at("Card Visual Type")}>
                <select
                  value={editingCard.cardType || 'badge'}
                  onChange={(e) => setEditingCard((prev) => ({ ...prev, cardType: e.target.value }))}
                  className={adminInput}
                >
                  <option value="countdown">{at("Countdown Timer (Flash Sale)")}</option>
                  <option value="badge">{at("Standard Badge & CTA")}</option>
                </select>
              </FormField>
            </div>

            {/* Image URL & Preset Selection */}
            <FormField label={at("Card Image URL")}>
              <input
                type="url"
                required
                value={editingCard.image || ''}
                onChange={(e) => setEditingCard((prev) => ({ ...prev, image: e.target.value }))}
                className={adminInput}
                placeholder={at("https://images.unsplash.com/...")}
              />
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
                label={at("Active on Storefront")}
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
                  {at("Save Promo Card")}</button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
