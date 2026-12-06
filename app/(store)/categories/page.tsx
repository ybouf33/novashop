'use client';

import React, { useEffect, useState } from 'react';
import { CategoryDetailedGrid, type CategorySort } from '@/components/categories/CategoryDetailedGrid';
import { BestDeals } from '@/components/shared/BestDeals';
import { TrustBadges } from '@/components/shared/TrustBadges';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { ChevronRight, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useT } from '@/context/LocaleContext';
import { IosParallax, IosReveal } from '@/components/motion/IosMotion';

const FALLBACK_IMAGES = ['/uploads/categories/mouse.jpg', '/uploads/categories/keyboard.jpg'];

export default function CategoriesPage() {
  const t = useT();
  const [sortBy, setSortBy] = useState<CategorySort>('popular');
  const [promoImages, setPromoImages] = useState<string[]>(FALLBACK_IMAGES);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/products?status=active', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !Array.isArray(data.products)) return;
        const imgs = data.products
          .map((p: { image?: string }) => p.image)
          .filter((img: string | undefined): img is string => Boolean(img && img.trim()))
          .slice(0, 2);
        if (imgs.length >= 2) {
          setPromoImages(imgs);
        } else if (imgs.length === 1) {
          setPromoImages([imgs[0], FALLBACK_IMAGES[1]]);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-4">
        <Link href="/" className="hover:text-purple-600 cursor-pointer transition-colors">
          {t('nav.home')}
        </Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{t('categories.title')}</span>
      </div>

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-2">
            {t('categories.title')}
          </h1>
          <p className="text-sm text-slate-500 font-medium">{t('categories.subtitle')}</p>
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-slate-400 font-medium">{t('deals.sortBy')}</span>
          <select
            aria-label={t('deals.sortBy')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CategorySort)}
            className="px-4 py-2 bg-white border border-slate-100 rounded-xl font-bold text-slate-900 shadow-sm hover:border-slate-200 focus:outline-hidden focus:border-purple-500 transition-all"
          >
            <option value="popular">{t('categories.sortPopular')}</option>
            <option value="most-items">{t('categories.sortMostItems')}</option>
            <option value="alpha">{t('categories.sortAlpha')}</option>
          </select>
        </div>
      </div>

      {/* Detailed Categories Grid */}
      <CategoryDetailedGrid sortBy={sortBy} />

      {/* Promotional Banner */}
      <IosReveal className="my-12 relative rounded-[2rem] overflow-hidden bg-gradient-to-r from-purple-500 to-indigo-600 p-8 sm:p-12 shadow-xl shadow-purple-100">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-md text-center md:text-start">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold text-white uppercase tracking-wider border border-white/20 mb-4">
              {t('categories.promoBadge')}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4 leading-tight">
              {t('categories.promoTitle')} <span className="inline-block animate-pulse">✨</span>
            </h2>
            <p className="text-purple-100 text-sm sm:text-base font-medium mb-6">
              {t('categories.promoSubtitle')}
            </p>
            <Link
              href="/deals"
              className="!bg-white !text-purple-700 px-6 py-3 rounded-full font-bold text-sm shadow-lg hover:!bg-purple-50 transition-all inline-flex items-center gap-2 mx-auto md:mx-0 active:scale-95"
            >
              <span>{t('categories.promoCta')}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>

          {/* Visual assets with iOS scroll parallax */}
          <div className="flex items-center gap-4 sm:gap-5">
            <IosParallax offset={14}>
              <img
                src={promoImages[0]}
                alt={t('categories.promoTitle')}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGES[0];
                }}
                className="w-40 h-40 sm:w-56 sm:h-56 object-cover rounded-2xl -rotate-6 shadow-2xl border-4 border-white/25 bg-white/10"
              />
            </IosParallax>
            <IosParallax offset={-14}>
              <img
                src={promoImages[1]}
                alt={t('categories.promoTitle')}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGES[1];
                }}
                className="w-40 h-40 sm:w-56 sm:h-56 object-cover rounded-2xl rotate-6 shadow-2xl border-4 border-white/25 bg-white/10 mt-8"
              />
            </IosParallax>
          </div>
        </div>

        {/* Background Decorative Blobs */}
        <div className="pointer-events-none absolute top-0 end-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="pointer-events-none absolute bottom-0 start-0 w-48 h-48 bg-purple-400/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
      </IosReveal>

      {/* Best Selling Section */}
      <div className="mb-12">
        <BestDeals bare />
      </div>

      {/* Trust Badges */}
      <div className="mb-12">
        <TrustBadges bare />
      </div>

      {/* Newsletter */}
      <NewsletterBanner />
    </div>
  );
}
