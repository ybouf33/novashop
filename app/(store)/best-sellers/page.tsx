'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { Trophy, Flame, Heart, Star, ListFilter, Loader2, Users } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useLocale, useT } from '@/context/LocaleContext';
import { formatNumber } from '@/lib/format';

type SortKey = 'popular' | 'rating-desc' | 'price-asc' | 'price-desc';

export default function BestSellersPage() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const { locale } = useLocale();
  const t = useT();

  const [topSellers, setTopSellers] = useState<Product[]>([]);
  const [alsoLoved, setAlsoLoved] = useState<Product[]>([]);
  const [stats, setStats] = useState<{
    totalUnits: number;
    avgRating: string;
    totalProducts: number;
    repeatBuyers: string;
  }>({
    totalUnits: 48912,
    avgRating: '4.8',
    totalProducts: 50,
    repeatBuyers: '78%',
  });
  const [loading, setLoading] = useState(true);
  const [sortOption, setSortOption] = useState<SortKey>('popular');

  useEffect(() => {
    let cancelled = false;

    async function loadBestSellers() {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/best-sellers?count=6&locale=${encodeURIComponent(locale)}`);
        const data = await res.json();
        if (cancelled) return;

        if (data.topSellers) setTopSellers(data.topSellers);
        if (data.alsoLoved) setAlsoLoved(data.alsoLoved);
        if (data.stats) setStats(data.stats);
      } catch (err) {
        console.error('Failed to load best sellers from database:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadBestSellers();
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
      if (sortOption === 'rating-desc') return (b.rating || 0) - (a.rating || 0);
      if (sortOption === 'price-asc') return a.price - b.price;
      if (sortOption === 'price-desc') return b.price - a.price;
      return 0; // 'popular' preserves default units_sold ordering
    });
  };

  const sortedTopSellers = useMemo(() => sortProducts(topSellers), [topSellers, sortOption]);
  const sortedAlsoLoved = useMemo(() => sortProducts(alsoLoved), [alsoLoved, sortOption]);

  const STATS_DISPLAY = [
    {
      label: t('bestSellers.unitsSold'),
      value: formatNumber(stats.totalUnits),
      icon: Trophy,
      color: 'bg-amber-50 text-amber-500',
    },
    {
      label: t('bestSellers.avgRating'),
      value: `${stats.avgRating} / 5`,
      icon: Star,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: t('bestSellers.repeatBuyers'),
      value: stats.repeatBuyers,
      icon: Users,
      color: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <SidebarPageLayout
      title={t('bestSellers.title')}
      subtitle={t('bestSellers.subtitle')}
      actions={
        <div className="flex items-center gap-2 text-[13px]">
          <ListFilter className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="best-sellers-sort" className="text-slate-400 font-bold shrink-0">
            {t('deals.sortBy')}
          </label>
          <select
            id="best-sellers-sort"
            aria-label={t('deals.sortBy')}
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortKey)}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 font-black text-xs text-slate-900 shadow-xs focus:border-purple-500 focus:outline-hidden"
          >
            <option value="popular">{t('deals.sort.popular')}</option>
            <option value="rating-desc">{t('deals.sort.ratingDesc')}</option>
            <option value="price-asc">{t('deals.sort.priceAsc')}</option>
            <option value="price-desc">{t('deals.sort.priceDesc')}</option>
          </select>
        </div>
      }
    >
      {/* Stats strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {STATS_DISPLAY.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4 shadow-xs"
            >
              <div className={`w-12 h-12 rounded-2xl ${stat.color} flex items-center justify-center shrink-0`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-black text-slate-900 leading-none">{stat.value}</p>
                <p className="text-[11px] font-medium text-slate-400 mt-1 truncate">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Top 6 This Week Section */}
      <section className="my-12">
        <div className="space-y-1 mb-8">
          <div className="flex items-center gap-2.5 text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <Flame className="w-5 h-5 fill-rose-500" />
            </span>
            <h2 className="text-2xl font-black tracking-tight">{t('bestSellers.topWeek')}</h2>
          </div>
          <p className="text-sm text-slate-400 font-medium ms-10.5">
            {t('bestSellers.topWeekSub')}
          </p>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : sortedTopSellers.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {sortedTopSellers.map((p, idx) => (
              <DealsProductCard
                key={p.id}
                product={p}
                onAddToBag={handleAddToBag}
                badge={{
                  label: `#${idx + 1}`,
                  className: idx === 0 ? 'bg-amber-500' : idx === 1 ? 'bg-slate-700' : 'bg-purple-600',
                }}
              />
            ))}
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-slate-400 py-8 bg-slate-50 rounded-2xl">
            {t('bestSellers.empty')}
          </p>
        )}
      </section>

      {/* Also Loved Section */}
      <section className="my-16">
        <div className="space-y-1 mb-8">
          <div className="flex items-center gap-2.5 text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Heart className="w-4.5 h-4.5 fill-purple-600" />
            </span>
            <h2 className="text-2xl font-black tracking-tight">{t('bestSellers.alsoLoved')}</h2>
          </div>
          <p className="text-sm text-slate-400 font-medium ms-10.5">
            {t('bestSellers.alsoLovedSub')}
          </p>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : sortedAlsoLoved.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {sortedAlsoLoved.map((p) => (
              <DealsProductCard key={p.id} product={p} onAddToBag={handleAddToBag} />
            ))}
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-slate-400 py-8 bg-slate-50 rounded-2xl">
            {t('bestSellers.emptyLoved')}
          </p>
        )}
      </section>

      <div className="my-12">
        <DealsTrustBadges />
      </div>
    </SidebarPageLayout>
  );
}
