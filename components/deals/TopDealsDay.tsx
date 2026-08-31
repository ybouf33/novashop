'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';
import type { DbTopDealsCard } from '@/lib/db/queries';

const THEME_BG_MAP: Record<string, string> = {
  rose: 'bg-[#fef2f2] border-rose-100',
  blue: 'bg-[#f0f9ff] border-sky-100',
  pink: 'bg-[#fdf2f8] border-pink-100',
  emerald: 'bg-[#f0fdf4] border-emerald-100',
  amber: 'bg-[#fffbeb] border-amber-100',
  purple: 'bg-[#faf5ff] border-purple-100',
};

const DEFAULT_DEALS: DbTopDealsCard[] = [
  {
    id: 1,
    title: 'Fashion Deals',
    subtitle: 'Up to 50% Off',
    discountText: 'Limited Stock',
    ctaText: 'Shop Now',
    ctaLink: '/products?category=Fashion',
    image: 'https://images.unsplash.com/photo-1591360236630-449db3532f67?auto=format&fit=crop&q=80&w=400',
    bgGradient: 'rose',
    accentColor: 'text-rose-500',
    sortOrder: 0,
    active: true,
  },
  {
    id: 2,
    title: 'Electronics Deals',
    subtitle: 'Up to 40% Off',
    discountText: 'Top Brands',
    ctaText: 'Shop Now',
    ctaLink: '/products?category=Electronics',
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&q=80&w=400',
    bgGradient: 'blue',
    accentColor: 'text-blue-500',
    sortOrder: 1,
    active: true,
  },
  {
    id: 3,
    title: 'Beauty Deals',
    subtitle: 'Up to 45% Off',
    discountText: 'Trending',
    ctaText: 'Shop Now',
    ctaLink: '/products?category=Beauty',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400',
    bgGradient: 'pink',
    accentColor: 'text-pink-500',
    sortOrder: 2,
    active: true,
  },
];

export function TopDealsDay() {
  const { locale } = useLocale();
  const [deals, setDeals] = useState<DbTopDealsCard[]>(DEFAULT_DEALS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadDeals() {
      try {
        const res = await fetch(`/api/top-deals-cards?locale=${encodeURIComponent(locale)}`);
        const data = await res.json();
        if (!cancelled && data.cards && data.cards.length > 0) {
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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {deals.map((deal) => {
        const themeStyle = THEME_BG_MAP[deal.bgGradient] || 'bg-[#fef2f2] border-rose-100';

        return (
          <Link
            key={deal.id}
            href={deal.ctaLink || '/products'}
            className="block focus:outline-hidden"
          >
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.25 }}
              className={cn(
                'relative h-56 rounded-[2.5rem] p-8 flex overflow-hidden group cursor-pointer border shadow-xs hover:shadow-md transition-all',
                themeStyle
              )}
            >
              <div className="relative z-10 flex flex-col justify-between max-w-[60%] h-full">
                <div className="space-y-1.5">
                  <h3 className="text-xl font-black text-slate-900 leading-tight">
                    {deal.title}
                  </h3>
                  <p className={cn('text-sm font-bold', deal.accentColor || 'text-rose-500')}>
                    {deal.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-black text-slate-900 group-hover:gap-3 transition-all">
                  <span>{deal.ctaText || 'Shop Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>

              <div className="absolute right-[-10%] bottom-[-10%] w-[65%] h-[90%] transform group-hover:scale-110 transition-transform duration-500">
                <img
                  src={deal.image}
                  alt={deal.title}
                  className="w-full h-full object-contain drop-shadow-2xl"
                />
              </div>
            </motion.div>
          </Link>
        );
      })}
    </div>
  );
}
