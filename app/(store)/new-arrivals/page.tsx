'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { Sparkles, ChevronRight, Loader2, Calendar, Clock, ListFilter } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useLocale, useT } from '@/context/LocaleContext';

type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'rating-desc';

export default function NewArrivalsPage() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const { locale } = useLocale();
  const t = useT();

  const [justDropped, setJustDropped] = useState<Product[]>([]);
  const [thisMonth, setThisMonth] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [sortOption, setSortOption] = useState<SortKey>('newest');

  useEffect(() => {
    let cancelled = false;

    async function loadNewArrivals() {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/new-arrivals?count=6&locale=${encodeURIComponent(locale)}`);
        const data = await res.json();
        if (cancelled) return;

        if (data.justDropped) setJustDropped(data.justDropped);
        if (data.thisMonth) setThisMonth(data.thisMonth);
        if (data.totalCount != null) setTotalCount(data.totalCount);
      } catch (err) {
        console.error('Failed to load new arrivals from database:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadNewArrivals();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const handleAddToBag = (p: Product) => {
    addToCart(p as any, p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  const sortProducts = (list: Product[]) => {
    return [...list].sort((a, b) => {
      if (sortOption === 'price-asc') return a.price - b.price;
      if (sortOption === 'price-desc') return b.price - a.price;
      if (sortOption === 'rating-desc') return (b.rating || 0) - (a.rating || 0);
      return 0; // 'newest' default preserved from SQL query
    });
  };

  const sortedJustDropped = useMemo(() => sortProducts(justDropped), [justDropped, sortOption]);
  const sortedThisMonth = useMemo(() => sortProducts(thisMonth), [thisMonth, sortOption]);

  return (
    <SidebarPageLayout
      title={t('newArrivals.title')}
      subtitle={t('newArrivals.subtitle')}
      actions={
        <div className="flex items-center gap-2 text-[13px]">
          <ListFilter className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="new-arrivals-sort" className="text-slate-400 font-bold shrink-0">
            {t('deals.sortBy')}
          </label>
          <select
            id="new-arrivals-sort"
            aria-label={t('deals.sortBy')}
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortKey)}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-black text-xs text-slate-900 shadow-xs focus:border-purple-500 focus:outline-hidden"
          >
            <option value="newest">{t('newArrivals.newestFirst')}</option>
            <option value="rating-desc">{t('deals.sort.ratingDesc')}</option>
            <option value="price-asc">{t('deals.sort.priceAsc')}</option>
            <option value="price-desc">{t('deals.sort.priceDesc')}</option>
          </select>
        </div>
      }
    >
      {/* Highlight banner */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#4f46e5] via-[#6d5cf6] to-[#a78bfa] px-6 sm:px-9 lg:px-10 py-8 shadow-lg shadow-indigo-100">
        <div className="pointer-events-none absolute -top-16 -end-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold text-white uppercase tracking-wider border border-white/20">
            <Sparkles className="w-3 h-3" />
            {t('newArrivals.justLanded')}
          </div>
          <h2 className="text-[26px] sm:text-[28px] font-black leading-[1.15] tracking-tight text-white">
            {totalCount > 0 ? t('newArrivals.freshCount', { count: totalCount }) : t('newArrivals.freshFallback')}
          </h2>
          <p className="mt-2 text-[13px] font-medium text-indigo-100">
            {t('newArrivals.bannerBody')}
          </p>
        </div>
      </section>

      {/* Just Dropped Section */}
      <section className="my-12">
        <div className="flex items-end justify-between gap-6 mb-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <Clock className="w-4.5 h-4.5" />
              </span>
              <h2 className="text-2xl font-black tracking-tight">{t('newArrivals.justDropped')}</h2>
            </div>
            <p className="text-sm text-slate-400 font-medium ms-10.5">
              {t('newArrivals.justDroppedSub')}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : sortedJustDropped.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {sortedJustDropped.map((p) => (
              <DealsProductCard
                key={p.id}
                product={p}
                onAddToBag={handleAddToBag}
                badge={{ label: t('newArrivals.badgeNew'), className: 'bg-purple-600' }}
              />
            ))}
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-slate-400 py-8 bg-slate-50 rounded-2xl">
            {t('newArrivals.emptyRecent')}
          </p>
        )}
      </section>

      {/* New This Month Section */}
      <section className="my-16">
        <div className="space-y-1 mb-8">
          <div className="flex items-center gap-2.5 text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Calendar className="w-4.5 h-4.5" />
            </span>
            <h2 className="text-2xl font-black tracking-tight">{t('newArrivals.thisMonth')}</h2>
          </div>
          <p className="text-sm text-slate-400 font-medium ms-10.5">
            {t('newArrivals.thisMonthSub')}
          </p>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : sortedThisMonth.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {sortedThisMonth.map((p) => (
              <DealsProductCard
                key={p.id}
                product={p}
                onAddToBag={handleAddToBag}
                badge={{ label: t('newArrivals.badgeNew'), className: 'bg-indigo-600' }}
              />
            ))}
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-slate-400 py-8 bg-slate-50 rounded-2xl">
            {t('newArrivals.emptyMonth')}
          </p>
        )}
      </section>

      <div className="my-12">
        <DealsTrustBadges />
      </div>
    </SidebarPageLayout>
  );
}
