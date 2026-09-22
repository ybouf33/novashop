'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import type { SectionProps } from '@/components/shared/section';
import { cn } from '@/lib/utils';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT, useLocale } from '@/context/LocaleContext';
import { DealsProductCard } from '@/components/deals/DealsProductCard';
import { Loader2 } from 'lucide-react';

export interface Product {
  id: number;
  slug?: string;
  title: string;
  category: string;
  secondaryCategory?: string;
  price: number;
  /** Optional so a `CatalogProduct` from `lib/products.ts` can be passed straight in. */
  originalPrice?: number | null;
  discount?: string | null;
  rating: number;
  reviews: number;
  image: string;
  stock?: number;
}

interface BestDealsProps extends SectionProps {
  onWishlistChange?: (countDelta: number) => void;
  onAddToCart?: (product: Product) => void;
  /** Heading. Defaults to the marketing home page's wording. */
  title?: string;
  /** Where "View all" goes. */
  viewAllHref?: string;
  /** Overrides the built-in demo row — used by the signed-in dashboard. */
  products?: Product[];
  /** Grid columns. The dashboard is narrower, so it asks for four. */
  columnsClass?: string;
  showDots?: boolean;
  /** Anchor id. Overridden when two rows share a page, so ids stay unique. */
  sectionId?: string;
  /** Ids pre-filled as wishlisted. */
  initialLiked?: number[];
  /** IDs to exclude when fetching (only used if products is not provided) */
  excludeIds?: number[];
  /** Callback when products are fetched */
  onLoad?: (products: Product[]) => void;
}

export function BestDeals({
  onWishlistChange,
  onAddToCart,
  title,
  viewAllHref = '/deals',
  products: initialProducts,
  columnsClass = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
  showDots = true,
  sectionId = 'deals',
  initialLiked = [1, 3],
  bare = false,
  excludeIds = [],
  onLoad,
}: BestDealsProps) {
  const t = useT();
  const { locale } = useLocale();
  const { showWishlistToast, showBagToast } = useToast();
  const { formatCurrency } = useStoreSettings();
  const { addToCart } = useShop();

  const [products, setProducts] = useState<Product[]>(initialProducts || []);
  const [loading, setLoading] = useState(!initialProducts);

  useEffect(() => {
    if (initialProducts) return;

    async function load() {
      setLoading(true);
      try {
        const endpoint = sectionId === 'recommended'
          ? '/api/products/recommended'
          : '/api/products/deals';

        const params = new URLSearchParams();
        params.set('count', '6');
        params.set('locale', locale);
        if (excludeIds.length > 0) params.set('excludeIds', excludeIds.join(','));

        const response = await fetch(`${endpoint}?${params.toString()}`);
        const data = await response.json();
        if (data.products) {
          setProducts(data.products);
          if (onLoad) onLoad(data.products);
        }
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [locale, initialProducts, sectionId, excludeIds.join(',')]);

  const [likedItems, setLikedItems] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(initialLiked.map((id) => [id, true]))
  );

  const toggleLike = (prod: Product, state: boolean) => {
    setLikedItems((prev) => ({ ...prev, [prod.id]: state }));

    if (onWishlistChange) {
      onWishlistChange(state ? 1 : -1);
    }

    showWishlistToast(
      {
        title: prod.title,
        price: prod.price,
        image: prod.image,
      },
      state
    );
  };

  const handleAddToCart = (prod: Product) => {
    addToCart(prod as any, prod.category || '', undefined, 1, prod.image);

    if (onAddToCart) {
      onAddToCart(prod);
    }

    showBagToast({
      title: prod.title,
      price: prod.price,
      image: prod.image,
      category: prod.category,
    });
  };

  if (loading && !bare) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <section
      id={sectionId}
      className={cn('my-8', !bare && 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8')}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          {title || t('home.bestDealsForYou')}
        </h2>
        <Link
          href={viewAllHref}
          className="shrink-0 px-3.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
        >
          {t('ui.viewAll')}
        </Link>
      </div>

      {/* Products grid using the shared DealsProductCard component */}
      <div className={cn('grid gap-4 sm:gap-5', columnsClass)}>
        {products.map((prod) => (
          <DealsProductCard
            key={prod.id}
            product={prod}
            isLiked={onWishlistChange ? !!likedItems[prod.id] : undefined}
            onToggleLike={onWishlistChange ? toggleLike : undefined}
            onAddToBag={handleAddToCart}
          />
        ))}
      </div>

      {/* 3 Pagination Carousel Dots */}
      {showDots && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <span className="w-2 h-2 rounded-full bg-[#5b4fe8]" />
          <span className="w-2 h-2 rounded-full bg-[#e0e0ff]" />
          <span className="w-2 h-2 rounded-full bg-[#e0e0ff]" />
        </div>
      )}
    </section>
  );
}
