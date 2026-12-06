'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { DealsHero } from '@/components/deals/DealsHero';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { TopDealsDay } from '@/components/deals/TopDealsDay';
import {
  Check,
  ChevronRight,
  Copy,
  ListFilter,
  Loader2,
  ShoppingBag,
  Ticket,
  Zap,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useLocale, useT } from '@/context/LocaleContext';
import { IosReveal, IosStaggerGrid, IosStaggerItem } from '@/components/motion/IosMotion';

interface CategoryItem {
  slug: string;
  name: string;
  displayName?: string;
  active: boolean;
}

interface ActiveCoupon {
  id: number;
  code: string;
  description: string;
  type: 'percent' | 'fixed' | 'shipping';
  value: number;
  minSpend: number;
  endsAt: string;
  appliesTo: 'all' | 'products';
  productNames?: string[];
  expired: boolean;
  scheduled: boolean;
}

type SortOption = 'discount-desc' | 'price-asc' | 'price-desc' | 'rating-desc' | 'popular';

function getRemainingToday() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(23, 59, 59, 999);
  const diff = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(diff / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  const secs = diff % 60;
  return { hours, mins, secs };
}

function getDiscountPercent(p: Product): number {
  if (p.originalPrice && p.originalPrice > p.price) {
    return ((p.originalPrice - p.price) / p.originalPrice) * 100;
  }
  if (p.discount) {
    const match = p.discount.match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  }
  return 0;
}

export default function DealsPage() {
  const { showBagToast, addToast } = useToast();
  const { addToCart } = useShop();
  const { formatCurrency } = useStoreSettings();
  const { locale } = useLocale();
  const t = useT();

  const [timeLeft, setTimeLeft] = useState(getRemainingToday);
  const [activeTab, setActiveTab] = useState('all');
  const [sortOption, setSortOption] = useState<SortOption>('discount-desc');
  const [flashDeals, setFlashDeals] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [activeCoupons, setActiveCoupons] = useState<ActiveCoupon[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getRemainingToday());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (n: number) => n.toString().padStart(2, '0');

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      try {
        const [flashRes, prodsRes, catsRes, discountsRes] = await Promise.all([
          fetch(`/api/products/deals?count=6&locale=${encodeURIComponent(locale)}`, { cache: 'no-store' }),
          fetch(`/api/products?status=active&locale=${encodeURIComponent(locale)}`, { cache: 'no-store' }),
          fetch(`/api/categories?locale=${encodeURIComponent(locale)}`, { cache: 'no-store' }),
          fetch('/api/discounts', { cache: 'no-store' }),
        ]);

        const [flashData, prodsData, catsData, discountsData] = await Promise.all([
          flashRes.json().catch(() => ({})),
          prodsRes.json().catch(() => ({})),
          catsRes.json().catch(() => ({})),
          discountsRes.json().catch(() => ({})),
        ]);

        if (cancelled) return;

        if (Array.isArray(flashData.products)) {
          setFlashDeals(flashData.products);
        }
        if (Array.isArray(prodsData.products)) {
          setAllProducts(prodsData.products);
        }
        if (Array.isArray(catsData.categories)) {
          setCategories(catsData.categories.filter((c: CategoryItem) => c.active));
        }
        if (Array.isArray(discountsData.discounts)) {
          setActiveCoupons(
            discountsData.discounts.filter((d: ActiveCoupon) => !d.expired && !d.scheduled)
          );
        }
      } catch (err) {
        console.error('Failed to load deals from database:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const handleAddToBag = (p: Product) => {
    addToCart(p as unknown as Parameters<typeof addToCart>[0], p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  const handleCopyCoupon = async (coupon: ActiveCoupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {}
    setCopiedCode(coupon.code);
    addToast({
      type: 'success',
      title: coupon.code,
      subtitle: coupon.description || t('deals.copied'),
      duration: 2500,
    });
    setTimeout(() => setCopiedCode((cur) => (cur === coupon.code ? null : cur)), 2000);
  };

  // Prioritize discounted products; fall back to all active products only if none are on sale
  const dealProducts = useMemo(() => {
    const onSale = allProducts.filter(
      (p) => Boolean(p.discount) || (p.originalPrice != null && p.originalPrice > p.price)
    );
    return onSale.length > 0 ? onSale : allProducts;
  }, [allProducts]);

  const maxDiscountPercent = useMemo(() => {
    let max = 0;
    for (const p of dealProducts) {
      const pct = getDiscountPercent(p);
      if (pct > max) max = pct;
    }
    return max > 0 ? Math.round(max) : 50;
  }, [dealProducts]);

  const filteredDeals = useMemo(() => {
    const list = dealProducts.filter((p) => {
      if (activeTab !== 'all') {
        const group = (p as Product & { group?: string }).group;
        const matchesCategory =
          p.category?.toLowerCase() === activeTab.toLowerCase() ||
          group?.toLowerCase() === activeTab.toLowerCase();
        if (!matchesCategory) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOption === 'discount-desc') {
        return getDiscountPercent(b) - getDiscountPercent(a);
      }
      if (sortOption === 'price-asc') return a.price - b.price;
      if (sortOption === 'price-desc') return b.price - a.price;
      if (sortOption === 'rating-desc') return (b.rating || 0) - (a.rating || 0);
      if (sortOption === 'popular') {
        return (
          ((b as Product & { unitsSold?: number }).unitsSold || 0) -
          ((a as Product & { unitsSold?: number }).unitsSold || 0)
        );
      }
      return 0;
    });
  }, [dealProducts, activeTab, sortOption]);

  return (
    <div className="space-y-12">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        <Link href="/" className="hover:text-purple-600 transition-colors">
          {t('nav.home')}
        </Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{t('deals.breadcrumb')}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-2">
            {t('deals.title')}
          </h1>
          <p className="text-sm text-slate-500 font-medium">{t('deals.subtitle')}</p>
        </div>
      </div>

      {/* Hero Banner */}
      <IosReveal y={14}>
        <DealsHero maxDiscountPercent={maxDiscountPercent} />
      </IosReveal>

      {/* Trust Badges */}
      <DealsTrustBadges />

      {/* Active Promo Codes from Admin Discounts */}
      {activeCoupons.length > 0 && (
        <section className="my-8 rounded-3xl border border-purple-100 bg-purple-50/70 p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 text-white shadow-xs">
                <Ticket className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-lg font-black text-slate-900 tracking-tight">
                  {t('deals.activeCoupons')}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {t('deals.activeCouponsSubtitle')}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCoupons.map((coupon) => {
              const badgeVal =
                coupon.type === 'percent'
                  ? `${coupon.value}% OFF`
                  : coupon.type === 'fixed'
                  ? `${formatCurrency(coupon.value)} OFF`
                  : t('bag.free');
              const isCopied = copiedCode === coupon.code;
              return (
                <div
                  key={coupon.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs"
                >
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-black uppercase text-purple-700">
                      {badgeVal}
                    </span>
                    <p className="mt-1.5 font-mono text-sm font-black tracking-wider text-slate-900">
                      {coupon.code}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-400 truncate">
                      {coupon.description ||
                        (coupon.appliesTo === 'products' && coupon.productNames?.length
                          ? coupon.productNames.join(', ')
                          : coupon.minSpend > 0
                          ? `Min. ${formatCurrency(coupon.minSpend)}`
                          : t('deals.allDeals'))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCoupon(coupon)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-700 transition-colors"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? t('deals.copied') : t('deals.copyCode')}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Flash Deals Section */}
      <section className="my-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                <Zap className="w-5 h-5 fill-amber-500" />
              </span>
              <h2 className="text-2xl font-black tracking-tight">{t('deals.flashDeals')}</h2>
            </div>
            <p className="text-sm text-slate-400 font-medium ms-10">{t('deals.flashSubtitle')}</p>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-2">
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-rose-500 leading-none">
                  {formatTime(timeLeft.hours)}
                </span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  {t('deals.hours')}
                </span>
              </div>
              <span className="text-lg font-black text-slate-300 -mt-2">:</span>
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-rose-500 leading-none">
                  {formatTime(timeLeft.mins)}
                </span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  {t('deals.mins')}
                </span>
              </div>
              <span className="text-lg font-black text-slate-300 -mt-2">:</span>
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-rose-500 leading-none">
                  {formatTime(timeLeft.secs)}
                </span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  {t('deals.secs')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : flashDeals.length > 0 ? (
          <IosStaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
            {flashDeals.map((p) => (
              <IosStaggerItem key={p.id}>
                <DealsProductCard product={p} onAddToBag={handleAddToBag} />
              </IosStaggerItem>
            ))}
          </IosStaggerGrid>
        ) : (
          <p className="text-center text-sm font-bold text-slate-400 py-8 bg-slate-50 rounded-2xl">
            {t('deals.noFlash')}
          </p>
        )}
      </section>

      {/* Top Deals of the Day */}
      <section className="my-14">
        <div className="flex items-center justify-between mb-8 gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {t('deals.topDealsDay')}
            </h2>
            <p className="text-sm text-slate-400 font-medium">{t('deals.topDealsSubtitle')}</p>
          </div>
          <Link
            href="/products"
            className="shrink-0 px-4 py-2 text-xs font-black text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-full border border-slate-200 transition-all"
          >
            {t('deals.viewAllProducts')}
          </Link>
        </div>
        <TopDealsDay />
      </section>

      {/* All Store Deals */}
      <section className="my-14">
        <div className="flex flex-col space-y-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                {t('deals.allDeals')}
              </h2>
              <p className="text-sm text-slate-400 font-medium mt-0.5">
                {t('deals.showingDeals', { count: filteredDeals.length })}
              </p>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <ListFilter className="w-4 h-4 text-slate-400 shrink-0" />
              <label htmlFor="deals-sort-select" className="text-xs font-bold text-slate-400 shrink-0">
                {t('deals.sortBy')}
              </label>
              <select
                id="deals-sort-select"
                aria-label={t('deals.sortBy')}
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-800 shadow-xs focus:border-purple-500 focus:outline-hidden"
              >
                <option value="discount-desc">{t('deals.sort.discountDesc')}</option>
                <option value="popular">{t('deals.sort.popular')}</option>
                <option value="rating-desc">{t('deals.sort.ratingDesc')}</option>
                <option value="price-asc">{t('deals.sort.priceAsc')}</option>
                <option value="price-desc">{t('deals.sort.priceDesc')}</option>
              </select>
            </div>
          </div>

          {/* Dynamic Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap active:scale-95 ${
                activeTab === 'all'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-200'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-purple-200 hover:text-purple-600'
              }`}
            >
              {t('deals.allDealsCount', { count: dealProducts.length })}
            </button>
            {categories.map((cat) => {
              const isActive = activeTab.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setActiveTab(cat.name)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap active:scale-95 ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-200'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-purple-200 hover:text-purple-600'
                  }`}
                >
                  {cat.displayName || cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : filteredDeals.length > 0 ? (
          <IosStaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
            {filteredDeals.map((p) => (
              <IosStaggerItem key={p.id}>
                <DealsProductCard product={p} onAddToBag={handleAddToBag} />
              </IosStaggerItem>
            ))}
          </IosStaggerGrid>
        ) : (
          <div className="rounded-3xl border border-slate-100 bg-slate-50/60 p-10 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-800">{t('deals.noDeals')}</h3>
            <p className="mt-1 text-xs text-slate-400">{t('deals.noDealsHint')}</p>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-purple-700 transition-colors"
            >
              {t('deals.showAllDeals')}
            </button>
          </div>
        )}
      </section>

      <NewsletterBanner />
    </div>
  );
}
