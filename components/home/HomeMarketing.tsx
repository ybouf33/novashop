'use client';

/**
 * The home page a guest sees: a marketing landing page.
 *
 * This is the original home page, lifted out of `app/page.tsx` so that file can
 * become a server component and branch on the session. Signed-in shoppers get
 * `HomeDashboard` instead.
 */

import { StoreSections } from '@/components/home/StoreSections';
import React, { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { HeroBanner } from '@/components/home/HeroBanner';
import { TrustBadges } from '@/components/shared/TrustBadges';
import { CategoryGrid } from '@/components/home/CategoryGrid';
import { PromoCards } from '@/components/home/PromoCards';
import { BestDeals, type Product } from '@/components/shared/BestDeals';
import { AppDownloadBanner } from '@/components/home/AppDownloadBanner';
import { Testimonials } from '@/components/home/Testimonials';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { Footer } from '@/components/layout/Footer';
import { useShop } from '@/context/ShopContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { getProduct } from '@/lib/products';
import type { DbPromoCard } from '@/lib/db/queries';
import { IosScrollProgress, IosScrollToTop } from '@/components/motion/IosMotion';

export function HomeMarketing({ promoCards }: { promoCards?: DbPromoCard[] }) {
  const { setWishlistCount, addToCart } = useShop();
  const { settings } = useStoreSettings();
  const t = useT();
  const [dealIds, setDealIds] = useState<number[]>([]);

  const handleWishlistChange = (delta: number) => {
    setWishlistCount((prev) => Math.max(0, prev + delta));
  };

  const handleAddToBag = (product: Product) => {
    const catalogProduct = getProduct(product.id);
    if (catalogProduct) {
      addToCart(catalogProduct, catalogProduct.category);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-purple-500 selection:text-white flex flex-col justify-between antialiased">
      <IosScrollProgress />
      {/* VegasTech Navbar with dynamic wishlist and bag counts */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-grow pb-12 bg-white">
        {/* Hero Banner */}
        {settings.showHeroBanner && <HeroBanner />}

        {/* 5 Trust Feature Badges */}
        {settings.showTrustBadges && <TrustBadges />}

        {/* Category Quick Select Circles */}
        {settings.showCategories && <CategoryGrid />}

        {/* 3 Promo Offer Cards (Flash Sale + Free Shipping + New Arrivals) */}
        {settings.showPromoCards && <PromoCards initialCards={promoCards} />}

        {/* Best Deals Product Grid */}
        {settings.showBestDeals && (
          <BestDeals
            title={t('home.bestDealsForYou')}
            onWishlistChange={handleWishlistChange}
            onAddToCart={handleAddToBag}
            onLoad={(prods) => setDealIds(prods.map((p) => p.id))}
          />
        )}

        {/* Recommended for You Grid */}
        {settings.showRecommended && (
          <BestDeals
            sectionId="recommended"
            title={t('home.recommendedForYou')}
            viewAllHref="/products"
            excludeIds={dealIds}
            onWishlistChange={handleWishlistChange}
            onAddToCart={handleAddToBag}
          />
        )}

        <StoreSections />

        {/* App Download Promo Banner */}
        {settings.showAppDownload && <AppDownloadBanner />}

        {/* Testimonials / Customer Reviews */}
        {settings.showTestimonials && <Testimonials />}

        {/* Newsletter Email Subscription */}
        {settings.showNewsletter && <NewsletterBanner />}
      </main>

      {/* VegasTech Footer */}
      <Footer />
      <IosScrollToTop />
    </div>
  );
}
