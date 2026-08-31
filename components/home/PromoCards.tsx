'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Flame,
  Gift,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SectionProps } from '@/components/shared/section';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useLocale, useT } from '@/context/LocaleContext';
import type { DbPromoCard } from '@/lib/db/queries';

const THEMES: Record<
  string,
  {
    bgClass: string;
    borderClass: string;
    badgeBg: string;
    textHover: string;
    glowBg: string;
    pillBg: string;
    timerText: string;
  }
> = {
  rose: {
    bgClass: 'bg-gradient-to-br from-[#fff1f2] via-[#ffe4e6] to-[#fed7aa]/30',
    borderClass: 'border-rose-100/70',
    badgeBg: 'bg-rose-500',
    textHover: 'group-hover:text-rose-600',
    glowBg: 'bg-rose-300/20',
    pillBg: 'bg-rose-50 text-rose-600 border-rose-100',
    timerText: 'text-rose-600',
  },
  emerald: {
    bgClass: 'bg-gradient-to-br from-[#f0fdf4] via-[#ecfdf5] to-[#dcfce7]/40',
    borderClass: 'border-emerald-100/70',
    badgeBg: 'bg-emerald-600',
    textHover: 'group-hover:text-emerald-700',
    glowBg: 'bg-emerald-300/20',
    pillBg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    timerText: 'text-emerald-600',
  },
  amber: {
    bgClass: 'bg-gradient-to-br from-[#fffbeb] via-[#fef3c7]/60 to-[#fed7aa]/30',
    borderClass: 'border-amber-100/70',
    badgeBg: 'bg-amber-500',
    textHover: 'group-hover:text-amber-700',
    glowBg: 'bg-amber-300/20',
    pillBg: 'bg-amber-50 text-amber-800 border-amber-100',
    timerText: 'text-amber-600',
  },
  purple: {
    bgClass: 'bg-gradient-to-br from-[#faf5ff] via-[#f3e8ff] to-[#e9d5ff]/40',
    borderClass: 'border-purple-100/70',
    badgeBg: 'bg-purple-600',
    textHover: 'group-hover:text-purple-700',
    glowBg: 'bg-purple-300/20',
    pillBg: 'bg-purple-50 text-purple-700 border-purple-100',
    timerText: 'text-purple-600',
  },
  blue: {
    bgClass: 'bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd]/40',
    borderClass: 'border-sky-100/70',
    badgeBg: 'bg-sky-600',
    textHover: 'group-hover:text-sky-700',
    glowBg: 'bg-sky-300/20',
    pillBg: 'bg-sky-50 text-sky-700 border-sky-100',
    timerText: 'text-sky-600',
  },
  indigo: {
    bgClass: 'bg-gradient-to-br from-[#eef2ff] via-[#e0e7ff] to-[#c7d2fe]/40',
    borderClass: 'border-indigo-100/70',
    badgeBg: 'bg-indigo-600',
    textHover: 'group-hover:text-indigo-700',
    glowBg: 'bg-indigo-300/20',
    pillBg: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    timerText: 'text-indigo-600',
  },
};

function renderIcon(icon: string) {
  switch (icon?.toLowerCase()) {
    case 'truck':
      return <Truck className="w-3 h-3" />;
    case 'sparkles':
      return <Sparkles className="w-3 h-3 fill-current" />;
    case 'zap':
      return <Zap className="w-3 h-3 fill-current" />;
    case 'tag':
      return <Tag className="w-3 h-3 fill-current" />;
    case 'gift':
      return <Gift className="w-3 h-3" />;
    case 'bag':
      return <ShoppingBag className="w-3 h-3" />;
    case 'flame':
    default:
      return <Flame className="w-3 h-3 fill-current" />;
  }
}

export function PromoCards({ bare = false, initialCards }: SectionProps & { initialCards?: DbPromoCard[] } = {}) {
  const t = useT();
  const { locale } = useLocale();
  const { settings, formatCurrency } = useStoreSettings();

  const [cards, setCards] = useState<DbPromoCard[]>(initialCards || []);
  const [loading, setLoading] = useState(!initialCards);

  // Dynamic countdown timer for Flash Sale
  const [timeLeft, setTimeLeft] = useState({ hours: 2, minutes: 45, seconds: 18 });

  useEffect(() => {
    // Only fetch if not provided by server or if locale changed
    if (initialCards && cards.length > 0 && cards[0].translations) {
        // If we have initial cards and translations for the current locale, skip fetch
        // (This is a bit simplified, usually you'd check if the locale matches)
    }

    async function loadCards() {
      try {
        const res = await fetch(`/api/promo-cards?locale=${locale}`);
        if (res.ok) {
          const data = await res.json();
          if (data.cards && data.cards.length > 0) {
            setCards(data.cards);
          }
        }
      } catch (err) {
        console.error('Failed to load promo cards:', err);
      } finally {
        setLoading(false);
      }
    }

    // If we have initial cards but the locale might be different from what was fetched on server
    // we might still want to fetch, but for now let's trust the server-side fetch for the initial render.
    if (!initialCards) {
        void loadCards();
    }
  }, [locale, initialCards]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 2, minutes: 45, seconds: 18 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num: number) => String(num).padStart(2, '0');

  // If no DB cards returned, use default preset items
  const displayCards =
    cards.length > 0
      ? cards
      : [
          {
            id: 1,
            badge: t('home.flashSale'),
            badgeIcon: 'flame',
            title: t('home.limitedTime'),
            subtitle: t('home.upToOff', { percent: 50 }),
            discountText: '',
            ctaText: t('ui.shopNow'),
            ctaLink: '/deals',
            image:
              'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=85&w=500',
            bgGradient: 'rose',
            cardType: 'countdown',
            sortOrder: 0,
            active: true,
          },
          {
            id: 2,
            badge: t('home.freeShipping'),
            badgeIcon: 'truck',
            title: t('product.freeDelivery'),
            subtitle: t('home.onOrdersOver', {
              amount: formatCurrency(settings.freeShippingThreshold),
            }),
            discountText: t('home.freeShipping'),
            ctaText: t('ui.shopNow'),
            ctaLink: '/products',
            image:
              'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=85&w=500',
            bgGradient: 'emerald',
            cardType: 'badge',
            sortOrder: 1,
            active: true,
          },
          {
            id: 3,
            badge: t('nav.newArrivals'),
            badgeIcon: 'sparkles',
            title: t('home.newArrivals'),
            subtitle: t('home.latestTrends'),
            discountText: '2026 Collection',
            ctaText: t('ui.shopNow'),
            ctaLink: '/new-arrivals',
            image:
              'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=85&w=500',
            bgGradient: 'amber',
            cardType: 'badge',
            sortOrder: 2,
            active: true,
          },
        ];

  return (
    <section
      id="promos"
      className={cn('my-6 sm:my-8', !bare && 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8')}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {displayCards.map((card) => {
          const theme = THEMES[card.bgGradient] || THEMES.rose;
          const isCountdown = card.cardType === 'countdown' || card.bgGradient === 'rose';

          return (
            <Link
              key={card.id}
              href={card.ctaLink || '/deals'}
              className={cn(
                'group relative overflow-hidden rounded-[2rem] p-6 sm:p-7 border shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[200px]',
                theme.bgClass,
                theme.borderClass
              )}
            >
              {/* Ambient Glow */}
              <div
                className={cn(
                  'absolute -top-12 -right-12 w-36 h-36 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500',
                  theme.glowBg
                )}
              />

              <div className="flex items-start justify-between gap-4 z-10">
                <div className="space-y-1.5 max-w-[62%]">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-xs',
                      theme.badgeBg
                    )}
                  >
                    {renderIcon(card.badgeIcon)}
                    <span>{card.badge}</span>
                  </span>

                  <h3
                    className={cn(
                      'text-lg sm:text-xl font-black text-slate-900 tracking-tight pt-1 transition-colors break-words',
                      theme.textHover
                    )}
                  >
                    {card.title}
                  </h3>

                  {card.subtitle && (
                    <p className="text-xs font-bold text-slate-600 leading-relaxed break-words">
                      {card.subtitle}
                    </p>
                  )}
                </div>

                {/* Floating Product Asset Image */}
                <div className="relative w-28 sm:w-32 h-28 sm:h-32 shrink-0 flex items-center justify-center">
                  <div className="absolute inset-0 bg-slate-900/5 rounded-full blur-xl scale-75 group-hover:scale-100 transition-transform duration-300" />
                  <img
                    src={card.image}
                    alt={card.title}
                    className="relative z-10 w-full h-full object-contain rounded-2xl drop-shadow-md group-hover:scale-110 group-hover:rotate-2 transition-all duration-300 select-none"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>

              {/* Bottom Action / Timer Bar */}
              <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between z-10">
                {isCountdown ? (
                  <div className="flex items-center gap-1.5">
                    <span className="w-7 h-7 bg-white/95 backdrop-blur-sm rounded-lg flex items-center justify-center font-black text-xs shadow-xs border border-slate-100 text-rose-600">
                      {formatNumber(timeLeft.hours)}
                    </span>
                    <span className="text-slate-400 font-black text-xs">:</span>
                    <span className="w-7 h-7 bg-white/95 backdrop-blur-sm rounded-lg flex items-center justify-center font-black text-xs shadow-xs border border-slate-100 text-rose-600">
                      {formatNumber(timeLeft.minutes)}
                    </span>
                    <span className="text-slate-400 font-black text-xs">:</span>
                    <span className="w-7 h-7 bg-white/95 backdrop-blur-sm rounded-lg flex items-center justify-center font-black text-xs shadow-xs border border-slate-100 text-rose-600">
                      {formatNumber(timeLeft.seconds)}
                    </span>
                  </div>
                ) : card.discountText ? (
                  <span
                    className={cn(
                      'text-[11px] font-bold px-3 py-1 rounded-full border shadow-xs bg-white/90',
                      theme.pillBg
                    )}
                  >
                    {card.discountText}
                  </span>
                ) : (
                  <span />
                )}

                <span
                  className={cn(
                    'inline-flex items-center gap-1 text-xs font-bold text-slate-800 transition-colors',
                    theme.textHover
                  )}
                >
                  <span>{card.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
