'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { IOS_SPRING, IosStaggerGrid, IosStaggerItem } from '@/components/motion/IosMotion';
import { useLocale, useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';
import type { DbTopDealsCard } from '@/lib/db/queries';

const THEME_BG_MAP: Record<string, string> = {
  rose: 'bg-rose-50 border-rose-100',
  blue: 'bg-sky-50 border-sky-100',
  pink: 'bg-pink-50 border-pink-100',
  emerald: 'bg-emerald-50 border-emerald-100',
  amber: 'bg-amber-50 border-amber-100',
  purple: 'bg-purple-50 border-purple-100',
};

const DEFAULT_DEALS: DbTopDealsCard[] = [
  {
    id: 1,
    title: 'Gaming Mice Deals',
    subtitle: 'Up to 30% Off',
    discountText: 'Limited Stock',
    ctaText: 'Shop Now',
    ctaLink: '/products?group=MOUSE',
    image: '/uploads/categories/mouse.jpg',
    bgGradient: 'rose',
    accentColor: 'text-rose-500',
    sortOrder: 0,
    active: true,
  },
  {
    id: 2,
    title: 'Keyboard Deals',
    subtitle: 'Up to 35% Off',
    discountText: 'Top Brands',
    ctaText: 'Shop Now',
    ctaLink: '/products?group=KEYBOARD',
    image: '/uploads/categories/keyboard.jpg',
    bgGradient: 'blue',
    accentColor: 'text-blue-500',
    sortOrder: 1,
    active: true,
  },
  {
    id: 3,
    title: 'Controller Deals',
    subtitle: 'Up to 25% Off',
    discountText: 'Trending',
    ctaText: 'Shop Now',
    ctaLink: '/products?group=CONTROLLER',
    image: '/uploads/categories/controller.jpg',
    bgGradient: 'purple',
    accentColor: 'text-purple-600',
    sortOrder: 2,
    active: true,
  },
];

export function TopDealsDay() {
  const { locale } = useLocale();
  const t = useT();
  const [deals, setDeals] = useState<DbTopDealsCard[]>(DEFAULT_DEALS);
  const [loading, setLoading] = useState(true);
  const [brokenIds, setBrokenIds] = useState<number[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadDeals() {
      try {
        const res = await fetch(`/api/top-deals-cards?locale=${encodeURIComponent(locale)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!cancelled && Array.isArray(data.cards) && data.cards.length > 0) {
          setDeals(data.cards);
        }
      } catch (err) {
        console.error('Failed to load top deals cards:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDeals();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  if (loading && (!deals || deals.length === 0)) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-56 rounded-[2.5rem] bg-slate-100 animate-pulse border border-slate-200/50"
          />
        ))}
      </div>
    );
  }

  return (
    <IosStaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {deals.map((deal) => {
        const themeStyle = THEME_BG_MAP[deal.bgGradient] || 'bg-rose-50 border-rose-100';
        const imgSrc =
          !deal.image || brokenIds.includes(deal.id)
            ? '/uploads/categories/mouse.jpg'
            : deal.image;

        return (
          <IosStaggerItem key={deal.id}>
            <Link
              href={deal.ctaLink || '/products'}
              className="block focus:outline-hidden"
            >
              <motion.div
                whileHover={{ y: -5, scale: 1.01 }}
                whileTap={{ scale: 0.985 }}
                transition={IOS_SPRING}
                className={cn(
                  'relative h-56 rounded-[2.5rem] p-7 sm:p-8 flex items-center justify-between overflow-hidden group cursor-pointer border shadow-xs hover:shadow-md transition-shadow',
                  themeStyle
                )}
              >
              <div className="relative z-10 flex flex-col justify-between max-w-[58%] h-full">
                <div className="space-y-2">
                  {deal.discountText && (
                    <span className="inline-block rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-700">
                      {deal.discountText}
                    </span>
                  )}
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-tight line-clamp-2">
                    {deal.title}
                  </h3>
                  <p className={cn('text-sm font-bold', deal.accentColor || 'text-rose-500')}>
                    {deal.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-black text-slate-900 group-hover:gap-3 transition-all">
                  <span>{deal.ctaText || t('ui.shopNow')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </div>
              </div>

              <div className="relative z-10 w-[40%] h-[86%] shrink-0 flex items-center justify-center">
                <img
                  src={imgSrc}
                  alt={deal.title}
                  onError={() =>
                    setBrokenIds((prev) => (prev.includes(deal.id) ? prev : [...prev, deal.id]))
                  }
                  className="w-full h-full object-cover rounded-3xl shadow-md transform group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              </motion.div>
            </Link>
          </IosStaggerItem>
        );
      })}
    </IosStaggerGrid>
  );
}
