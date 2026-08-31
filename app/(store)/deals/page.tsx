'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { DealsHero } from '@/components/deals/DealsHero';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { TopDealsDay } from '@/components/deals/TopDealsDay';
import { ChevronRight, Zap, ListFilter, Loader2, Sparkles, ShoppingBag } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useLocale, useT } from '@/context/LocaleContext';

interface CategoryItem {
  slug: string;
  name: string;
  displayName?: string;
  active: boolean;
}

type SortOption = 'discount-desc' | 'price-asc' | 'price-desc' | 'rating-desc' | 'popular';

export default function DealsPage() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const { locale } = useLocale();
  const t = useT();

  const [timeLeft, setTimeLeft] = useState({ hours: 2, mins: 45, secs: 18 });
  const [activeTab, setActiveTab] = useState('all');
  const [sortOption, setSortOption] = useState<SortOption>('discount-desc');
  const [flashDeals, setFlashDeals] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Countdown timer logic
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.secs > 0) return { ...prev, secs: prev.secs - 1 };
        if (prev.mins > 0) return { ...prev, mins: prev.mins - 1, secs: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, mins: 59, secs: 59 };
        return { hours: 2, mins: 45, secs: 18 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (n: number) => n.toString().padStart(2, '0');

  // Fetch real database products & categories
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      try {
        const [flashRes, prodsRes, catsRes] = await Promise.all([
          fetch(`/api/products/deals?count=6&locale=${encodeURIComponent(locale)}`),
          fetch(`/api/products?status=active&locale=${encodeURIComponent(locale)}`),
          fetch(`/api/categories?locale=${encodeURIComponent(locale)}`),
        ]);

        const flashData = await flashRes.json();
        const prodsData = await prodsRes.json();
        const catsData = await catsRes.json();

        if (cancelled) return;

        if (flashData.products) {
          setFlashDeals(flashData.products);
        }

        if (prodsData.products) {
          setAllProducts(prodsData.products);
        }

        if (catsData.categories) {
          setCategories(catsData.categories.filter((c: CategoryItem) => c.active));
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
    addToCart(p as any, p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  // Filter & sort the main deals catalog from database
  const filteredDeals = useMemo(() => {
    // 1. Separate discounted vs regular products, prioritizing on-sale
    let list = allProducts.filter((p) => {
      // Filter by category tab
      if (activeTab !== 'all') {
        const matchesCategory =
          p.category?.toLowerCase() === activeTab.toLowerCase() ||
          (p as any).group?.toLowerCase() === activeTab.toLowerCase();
        if (!matchesCategory) return false;
      }
      return true;
    });

    // 2. Sort
    list = [...list].sort((a, b) => {
      const getDiscountNum = (p: Product) => {
        if (p.originalPrice && p.originalPrice > p.price) {
          return ((p.originalPrice - p.price) / p.originalPrice) * 100;
        }
        if (p.discount) {
          const match = p.discount.match(/\d+/);
          return match ? parseInt(match[0], 10) : 0;
        }
        return 0;
      };

      if (sortOption === 'discount-desc') {
        return getDiscountNum(b) - getDiscountNum(a);
      }
      if (sortOption === 'price-asc') {
        return a.price - b.price;
      }
      if (sortOption === 'price-desc') {
        return b.price - a.price;
      }
      if (sortOption === 'rating-desc') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortOption === 'popular') {
        return ((b as any).unitsSold || 0) - ((a as any).unitsSold || 0);
      }
      return 0;
    });

    return list;
  }, [allProducts, activeTab, sortOption]);

  return (
    <div className="space-y-12">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        <Link href="/" className="hover:text-purple-600 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-slate-900 font-semibold">Deals</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-2">
            Deals & Special Offers
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            Explore exclusive discounts, limited-time flash sales, and top-rated bargains.
          </p>
        </div>
      </div>

      {/* Hero Banner */}
      <DealsHero />

      {/* Trust Badges */}
      <DealsTrustBadges />

      {/* Flash Deals Section */}
      <section className="my-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                <Zap className="w-5 h-5 fill-amber-500" />
              </span>
              <h2 className="text-2xl font-black tracking-tight">Flash Deals</h2>
            </div>
            <p className="text-sm text-slate-400 font-medium ml-10">
              Limited time offers directly from our live catalog. Grab them before they sell out!
            </p>
          </div>

          <div className="flex items-center gap-6">
            {/* Countdown */}
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-2">
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-rose-500 leading-none">{formatTime(timeLeft.hours)}</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Hours</span>
              </div>
              <span className="text-lg font-black text-slate-300 -mt-2">:</span>
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-rose-500 leading-none">{formatTime(timeLeft.mins)}</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Mins</span>
              </div>
              <span className="text-lg font-black text-slate-300 -mt-2">:</span>
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-rose-500 leading-none">{formatTime(timeLeft.secs)}</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Secs</span>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : flashDeals.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
            {flashDeals.map((p) => (
              <DealsProductCard key={p.id} product={p} onAddToBag={handleAddToBag} />
            ))}
          </div>
        ) : (
          <p className="text-center text-sm font-bold text-slate-400 py-8 bg-slate-50 rounded-2xl">
            No flash deals available right now.
          </p>
        )}
      </section>

      {/* Top Deals of the Day */}
      <section className="my-14">
        <div className="flex items-center justify-between mb-8">
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Top Deals of the Day</h2>
            <p className="text-sm text-slate-400 font-medium">Handpicked curated categories on sale</p>
          </div>
          <Link
            href="/products"
            className="px-4 py-2 text-xs font-black text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-full border border-slate-200 transition-all"
          >
            View All Products
          </Link>
        </div>
        <TopDealsDay />
      </section>

      {/* More Deals from Database */}
      <section className="my-14">
        <div className="flex flex-col space-y-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">All Store Deals</h2>
              <p className="text-sm text-slate-400 font-medium mt-0.5">
                Showing {filteredDeals.length} deals from your product database
              </p>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <ListFilter className="w-4 h-4 text-slate-400 shrink-0" />
              <label htmlFor="deals-sort-select" className="text-xs font-bold text-slate-400 shrink-0">
                Sort by:
              </label>
              <select
                id="deals-sort-select"
                aria-label="Sort deals by"
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-800 shadow-xs focus:border-purple-500 focus:outline-hidden"
              >
                <option value="discount-desc">Biggest Discount</option>
                <option value="popular">Most Popular</option>
                <option value="rating-desc">Highest Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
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
              All Deals ({allProducts.length})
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
            {filteredDeals.map((p) => (
              <DealsProductCard key={p.id} product={p} onAddToBag={handleAddToBag} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-100 bg-slate-50/60 p-10 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-800">No products found in this category</h3>
            <p className="mt-1 text-xs text-slate-400">Try selecting “All Deals” or another category.</p>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-purple-700 transition-colors"
            >
              Show all deals
            </button>
          </div>
        )}
      </section>

      <NewsletterBanner />
    </div>
  );
}
