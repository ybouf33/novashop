'use client';

import { StoreSections } from '@/components/home/StoreSections';
import React, { useMemo, useState, useEffect } from 'react';
import { HeroBanner } from '@/components/home/HeroBanner';
import { CategoryGrid } from '@/components/home/CategoryGrid';
import { PromoCards } from '@/components/home/PromoCards';
import { TrustBadges } from '@/components/shared/TrustBadges';
import { BestDeals } from '@/components/shared/BestDeals';
import { HomeSidePanel } from '@/components/home/HomeSidePanel';
import { getProduct } from '@/lib/products';
import type { CatalogProduct } from '@/lib/products';
import { useT, useLocale } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useShop } from '@/context/ShopContext';
import type { DbPromoCard } from '@/lib/db/queries';

export function HomeDashboard({ promoCards }: { promoCards?: DbPromoCard[] }) {
  const { cartLines: lines, setWishlistCount, updateQuantity, removeFromCart, addToCart } = useShop();
  const { locale } = useLocale();
  const t = useT();
  const { settings } = useStoreSettings();

  const [deals, setDeals] = useState<CatalogProduct[]>([]);
  const [recommended, setRecommended] = useState<CatalogProduct[]>([]);
  const [suggestions, setSuggestions] = useState<CatalogProduct[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const cartIds = useMemo(() => lines.map((line) => line.id).join(','), [lines]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        // 1. Deals (from db)
        const dealsRes = await fetch(`/api/products/deals?count=4&locale=${locale}`);
        const dealsData = await dealsRes.json();
        if (dealsData.products) setDeals(dealsData.products);

        const dealIds = dealsData.products?.map((p: any) => p.id).join(',') || '';

        // 2. Main Recommendations (from db)
        const recRes = await fetch(`/api/products/recommended?count=4&locale=${locale}&excludeIds=${dealIds}`);
        const recData = await recRes.json();
        if (recData.products) setRecommended(recData.products);

        // 3. Side Panel Top Suggestions: Exactly 2 products from database (high rating, in stock, not in cart)
        const excludeForSuggestions = [cartIds, dealIds].filter(Boolean).join(',');
        const sugRes = await fetch(`/api/products/suggestions?count=2&locale=${locale}&excludeIds=${excludeForSuggestions}`);
        const sugData = await sugRes.json();
        if (sugData.products) setSuggestions(sugData.products);

        // 4. Side Panel Recently Viewed: Exactly 4 products from database
        let recentIdsStr = '';
        try {
          const stored = localStorage.getItem('novashop_recent_views');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              recentIdsStr = parsed.slice(0, 8).join(',');
            }
          }
        } catch {}

        const rvRes = await fetch(`/api/products/recently-viewed?ids=${recentIdsStr}&count=4&locale=${locale}`);
        const rvData = await rvRes.json();
        if (rvData.products) setRecentlyViewed(rvData.products);
      } catch (err) {
        console.error('Failed to load personalized products', err);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [locale, cartIds]);

  if (loading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="w-full h-[315px] rounded-3xl shimmer" />
        <div className="grid grid-cols-4 gap-4">
           {[1, 2, 3, 4].map(i => (
             <div key={i} className="aspect-square rounded-full shimmer mx-auto w-20" />
           ))}
        </div>
        <div className="space-y-4">
           <div className="w-48 h-8 rounded-lg shimmer" />
           <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
             {[1, 2, 3, 4].map(i => (
               <div key={i} className="space-y-3">
                 <div className="aspect-square rounded-[2rem] shimmer" />
                 <div className="h-4 w-2/3 rounded shimmer" />
                 <div className="h-4 w-1/3 rounded shimmer" />
               </div>
             ))}
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      <div className="flex-1 min-w-0">
        {settings.showHeroBanner && <HeroBanner bare />}
        {settings.showCategories && <CategoryGrid bare />}
        {settings.showPromoCards && <PromoCards bare initialCards={promoCards} />}

        {settings.showBestDeals && (
          <BestDeals
            bare
            sectionId="deals"
            title={t('home.bestDealsForYou')}
            viewAllHref="/deals"
            products={deals}
            columnsClass="grid-cols-2 lg:grid-cols-4"
            initialLiked={[deals[0]?.id ?? 0]}
            onWishlistChange={(delta) => setWishlistCount((count) => Math.max(0, count + delta))}
            onAddToCart={(product) => {
              const catalogProduct = getProduct(product.id);
              if (catalogProduct) addToCart(catalogProduct, catalogProduct.category);
            }}
          />
        )}

        {settings.showRecommended && (
          <BestDeals
            bare
            sectionId="recommended"
            title={t('home.recommendedForYou')}
            viewAllHref="/products"
            products={recommended}
            columnsClass="grid-cols-2 lg:grid-cols-4"
            initialLiked={[]}
            onWishlistChange={(delta) => setWishlistCount((count) => Math.max(0, count + delta))}
            onAddToCart={(product) => {
              const catalogProduct = getProduct(product.id);
              if (catalogProduct) addToCart(catalogProduct, catalogProduct.category);
            }}
          />
        )}

        <StoreSections bare />

        {settings.showTrustBadges && <TrustBadges bare />}
      </div>

      <div className="hidden xl:block">
        <HomeSidePanel
          lines={lines}
          onQuantityChange={updateQuantity}
          onRemove={removeFromCart}
          onAdd={(product) => addToCart(product, product.category)}
          suggestions={suggestions}
          recentlyViewed={recentlyViewed}
        />
      </div>
    </div>
  );
}
