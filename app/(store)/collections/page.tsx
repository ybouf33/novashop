'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Globe,
  Layers,
  Lock,
  Plus,
  Search,
  Share2,
  Sparkles,
  User,
  Check,
  Palette,
  Loader2,
  Bookmark,
  Heart,
  SlidersHorizontal,
} from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { cn } from '@/lib/utils';
import type { DbCollection } from '@/lib/db/queries';
import { useToast } from '@/context/ToastContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';

const GRADIENTS = [
  { key: 'purple', label: 'Purple Luxe', val: 'from-purple-600/85 to-purple-900/40' },
  { key: 'rose', label: 'Rose Coral', val: 'from-rose-500/85 to-rose-900/40' },
  { key: 'indigo', label: 'Indigo Night', val: 'from-indigo-600/85 to-indigo-900/40' },
  { key: 'emerald', label: 'Mint Emerald', val: 'from-emerald-600/85 to-emerald-900/40' },
  { key: 'amber', label: 'Warm Amber', val: 'from-amber-600/85 to-amber-900/40' },
  { key: 'sky', label: 'Ocean Sky', val: 'from-sky-600/85 to-sky-900/40' },
  { key: 'dark', label: 'Obsidian Slate', val: 'from-slate-800/90 to-purple-950/70' },
];

const PRESET_COVERS = [
  { label: 'Fashion & Style', url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Sale & Deals', url: 'https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Sneakers & Street', url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Audio & Tech', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Luxury Bags', url: 'https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Home & Living', url: 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Minimalist Desk', url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Wardrobe Essentials', url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&q=80&w=1200' },
];

export default function CollectionsPage() {
  const t = useT();
  const { user } = useCustomerAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'all' | 'curated' | 'community' | 'mine'>('all');
  const [collections, setCollections] = useState<DbCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Form state for creating collection
  const [form, setForm] = useState({
    name: '',
    tagline: 'Personal Curation',
    description: '',
    cover: PRESET_COVERS[0].url,
    gradient: GRADIENTS[0].val,
    isPublic: true,
  });
  const [creating, setCreating] = useState(false);

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    try {
      const viewParam = activeTab === 'mine' ? 'mine' : activeTab === 'curated' ? 'global' : activeTab === 'community' ? 'community' : 'all';
      const res = await fetch(`/api/collections?view=${viewParam}`);
      if (res.ok) {
        const data = await res.json();
        setCollections(data.collections || []);
      }
    } catch (err) {
      console.error('Failed to load collections:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!user && activeTab === 'mine') {
      setActiveTab('all');
    }
  }, [user, activeTab]);

  useEffect(() => {
    void fetchCollections();
  }, [fetchCollections]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast(t('auth.signIn'), t('product.signInToSaveCollection'), 'info');
      return;
    }
    if (!form.name.trim()) return;

    setCreating(true);
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.collection) {
        showToast(t('product.collectionCreated'), `“${data.collection.name}”`);
        setIsCreateOpen(false);
        setForm({
          name: '',
          tagline: 'Personal Curation',
          description: '',
          cover: PRESET_COVERS[0].url,
          gradient: GRADIENTS[0].val,
          isPublic: true,
        });
        setActiveTab('mine');
        await fetchCollections();
      } else {
        alert(data.error || 'Failed to create collection');
      }
    } catch (err) {
      console.error('Create collection error:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleShare = (e: React.MouseEvent, collection: DbCollection) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/collections/${collection.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedSlug(collection.slug);
      showToast(t('collections.linkCopied'), url);
      setTimeout(() => setCopiedSlug(null), 3000);
    }
  };

  // Filter collections by search query
  const filteredCollections = useMemo(() => {
    if (!searchQuery.trim()) return collections;
    const q = searchQuery.toLowerCase();
    return collections.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.authorName.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q)
    );
  }, [collections, searchQuery]);

  const featured = collections.find((c) => c.slug === 'new-season') || collections[0];

  return (
    <SidebarPageLayout
      title={t('collections.title')}
      subtitle={t('collections.subtitle')}
      breadcrumb={t('collections.title')}
      actions={
        <button
          type="button"
          onClick={() => {
            if (!user) {
              showToast(t('auth.signIn'), t('product.signInToSaveCollection'), 'info');
            } else {
              setIsCreateOpen(true);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-600/20 transition-all hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>{t('collections.createCollection')}</span>
        </button>
      }
    >
      {/* Featured Banner for All/Curated views */}
      {(activeTab === 'all' || activeTab === 'curated') && featured && !searchQuery && (
        <div className="mb-8 sm:mb-10">
          <Link
            href={`/collections/${featured.slug}`}
            className="group relative block overflow-hidden rounded-[2rem] shadow-xl shadow-purple-900/10 border border-purple-100"
          >
            <img
              src={featured.cover}
              alt={featured.name}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className={`absolute inset-0 bg-gradient-to-tr ${featured.gradient}`} />

            <div className="relative flex min-h-[260px] sm:min-h-[320px] flex-col justify-end gap-3 p-6 sm:p-10 text-white">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider backdrop-blur-md">
                  <Sparkles className="h-3 w-3" />
                  {featured.tagline || t('collections.curated')}
                </span>
                <span className="text-[11px] font-bold text-white/80 bg-black/30 backdrop-blur-md px-2.5 py-1 rounded-full">
                  {t('collections.officialEdit')}
                </span>
              </div>

              <h2 className="max-w-lg text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                {featured.name}
              </h2>
              <p className="max-w-xl text-xs sm:text-sm font-medium leading-relaxed text-white/85 line-clamp-2">
                {featured.description}
              </p>

              <div className="mt-2 flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-black text-purple-600 shadow-md transition-transform group-active:scale-95">
                  {t('collections.exploreProducts', { count: featured.itemCount || 0 })}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* Navigation Filter Tabs & Search Bar */}
      <div className="mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Tabs with clean icons & design consistency */}
        <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-2xl overflow-x-auto no-scrollbar">
          {[
            { key: 'all', label: t('collections.allCollections'), icon: Layers },
            { key: 'curated', label: t('collections.curated'), icon: Sparkles },
            { key: 'community', label: t('collections.community'), icon: Globe },
            ...(user ? [{ key: 'mine', label: t('collections.myCollections'), icon: Bookmark }] : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs transition-all whitespace-nowrap',
                  active
                    ? 'bg-white text-purple-600 font-black shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 font-bold'
                )}
              >
                <Icon className={cn('w-4 h-4', active ? 'text-purple-600' : 'text-slate-400')} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('collections.searchPlaceholder')}
            className="w-full pl-9 pr-3.5 rtl:pl-3.5 rtl:pr-9 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Collections Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
          <p className="text-xs font-semibold">{t('collections.loadingCollections')}</p>
        </div>
      ) : filteredCollections.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-slate-100 bg-slate-50/60 my-6">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-3">
            <Layers className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-900">{t('collections.noCollectionsFound')}</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
            {activeTab === 'mine'
              ? t('collections.noMyCollections')
              : t('collections.noSearchResults')}
          </p>
          {activeTab === 'mine' && (
            <button
              type="button"
              onClick={() => {
                if (!user) showToast(t('auth.signIn'), t('product.signInToSaveCollection'), 'info');
                else setIsCreateOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-purple-600 text-white font-bold text-xs shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>{t('collections.createFirstCollection')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredCollections.map((collection) => (
            <CollectionCard
              key={collection.slug}
              collection={collection}
              onShare={(e) => handleShare(e, collection)}
              copied={copiedSlug === collection.slug}
            />
          ))}
        </div>
      )}

      {/* Create Collection Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="space-y-0.5">
                <h3 className="text-lg font-black text-slate-900">{t('collections.modalTitle')}</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {t('collections.modalSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center font-bold text-sm"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 pt-4">
              {/* Collection Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('collections.collectionName')} *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t('collections.collectionNamePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-purple-600 focus:outline-none"
                />
              </div>

              {/* Tagline */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('collections.tagline')}</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="e.g. Summer Essentials, Tech Wishlist..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-purple-600 focus:outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('collections.description')}</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t('collections.descriptionPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-purple-600 focus:outline-none"
                />
              </div>

              {/* Gradient Palette */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">{t('collections.accentGradient')}</label>
                <div className="flex flex-wrap gap-2">
                  {GRADIENTS.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setForm({ ...form, gradient: g.val })}
                      className={cn(
                        'px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all',
                        form.gradient === g.val
                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-2xs'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      )}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preset Cover Photo */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">{t('collections.coverPhoto')}</label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {PRESET_COVERS.slice(0, 4).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setForm({ ...form, cover: preset.url })}
                      className={cn(
                        'relative aspect-video rounded-xl overflow-hidden border-2 transition-all',
                        form.cover === preset.url ? 'border-purple-600 ring-2 ring-purple-400/30' : 'border-transparent opacity-80 hover:opacity-100'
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
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[11px] font-medium focus:border-purple-600 focus:outline-none"
                />
              </div>

              {/* Privacy Setting (Public vs Private) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                <span className="text-xs font-bold text-slate-900 block">{t('collections.visibility')}</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, isPublic: true })}
                    className={cn(
                      'p-2.5 rounded-xl border text-start transition-all',
                      form.isPublic
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100/50'
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('collections.public')}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                      {t('collections.publicDesc')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, isPublic: false })}
                    className={cn(
                      'p-2.5 rounded-xl border text-start transition-all',
                      !form.isPublic
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100/50'
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t('collections.private')}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                      {t('collections.privateDesc')}
                    </p>
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  {t('ui.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md flex items-center gap-1.5"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creating ? t('collections.creating') : t('collections.createBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SidebarPageLayout>
  );
}

function CollectionCard({
  collection,
  onShare,
  copied,
}: {
  collection: DbCollection;
  onShare: (e: React.MouseEvent) => void;
  copied: boolean;
}) {
  const t = useT();

  return (
    <Link
      href={`/collections/${collection.slug}`}
      className="group flex flex-col justify-between overflow-hidden rounded-[1.75rem] border border-slate-100 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-900/5 min-h-[300px]"
    >
      {/* Cover Image with Gradient Overlay */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
        <img
          src={collection.cover}
          alt={collection.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className={`absolute inset-0 bg-gradient-to-t ${collection.gradient} opacity-80`} />

        {/* Top Badges */}
        <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-1.5">
            {collection.isGlobal ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-xs">
                <Sparkles className="w-2.5 h-2.5" />
                {t('collections.curated')}
              </span>
            ) : collection.isPublic ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 backdrop-blur-md text-white px-2.5 py-0.5 text-[10px] font-bold shadow-xs">
                <Globe className="w-2.5 h-2.5" />
                {t('collections.public')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-600/90 backdrop-blur-md text-white px-2.5 py-0.5 text-[10px] font-bold shadow-xs">
                <Lock className="w-2.5 h-2.5" />
                {t('collections.private')}
              </span>
            )}

            {collection.tagline && (
              <span className="hidden sm:inline-block text-[10px] font-bold text-white/90 bg-black/30 backdrop-blur-md px-2 py-0.5 rounded-full truncate max-w-[120px]">
                {collection.tagline}
              </span>
            )}
          </div>

          {/* Share Action */}
          {collection.isPublic && (
            <button
              type="button"
              onClick={onShare}
              title={t('collections.share')}
              className="w-7 h-7 rounded-full bg-white/80 hover:bg-white text-slate-700 flex items-center justify-center backdrop-blur-md shadow-xs transition-transform active:scale-90"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Floating Author Pill */}
        <div className="absolute bottom-3 start-3.5 flex items-center gap-2 z-10">
          {collection.authorAvatar ? (
            <img
              src={collection.authorAvatar}
              alt=""
              className="w-5 h-5 rounded-full object-cover border border-white/60 shadow-xs"
            />
          ) : (
            <div className="w-5 h-5 rounded-full bg-purple-500/80 text-white flex items-center justify-center text-[9px] font-black border border-white/60">
              {collection.authorName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="text-[11px] font-bold text-white drop-shadow-xs truncate max-w-[150px]">
            {collection.authorName}
          </span>
        </div>
      </div>

      {/* Info & Thumbs Stack */}
      <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 gap-3">
        <div>
          <h3 className="text-base font-black text-slate-900 group-hover:text-purple-600 transition-colors tracking-tight line-clamp-1">
            {collection.name}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 mt-1 font-medium leading-relaxed">
            {collection.description || t('collections.subtitle')}
          </p>
        </div>

        {/* Thumbnail Preview Stack & Explore link */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100/80 mt-auto">
          <div className="flex items-center gap-1.5">
            {collection.thumbs && collection.thumbs.length > 0 ? (
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {collection.thumbs.map((thumb, idx) => (
                  <img
                    key={idx}
                    src={thumb}
                    alt=""
                    className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-2xs"
                  />
                ))}
              </div>
            ) : null}
            <span className="text-[11px] font-black text-purple-600">
              {t('collections.itemCount', { count: collection.itemCount || 0 })}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 group-hover:text-purple-600 transition-colors">
            <span>{t('collections.view')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}
