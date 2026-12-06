'use client';

import { cn } from '@/lib/utils';
import type { SectionProps } from '@/components/shared/section';
import React from 'react';
import { PackageOpen, ShieldCheck, RotateCcw, Headphones, Star } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { formatCurrency } from '@/lib/format';
import { motion } from 'motion/react';
import {
  IOS_SPRING_SNAPPY,
  IosReveal,
  IosStaggerGrid,
  IosStaggerItem,
} from '@/components/motion/IosMotion';

export function TrustBadges({ bare = false }: SectionProps = {}) {
  const t = useT();
  const { settings } = useStoreSettings();
  const BADGES = [
    {
      id: 'shipping',
      icon: <PackageOpen className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-slate-800 stroke-[2.2]" />,
      circleBg: 'bg-[#fff0f3]',
      title: t('home.trust.shippingTitle'),
      subtitle: t('home.trust.shippingSubtitle', { amount: formatCurrency(settings.freeShippingThreshold) }),
    },
    {
      id: 'security',
      icon: <ShieldCheck className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#5850ec] stroke-[2.2]" />,
      circleBg: 'bg-[#f4effe]',
      title: t('home.trust.securityTitle'),
      subtitle: t('home.trust.securitySubtitle'),
    },
    {
      id: 'returns',
      icon: <RotateCcw className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#5850ec] stroke-[2.4]" />,
      circleBg: 'bg-[#f4effe]',
      title: t('home.trust.returnsTitle'),
      subtitle: t('home.trust.returnsSubtitle'),
    },
    {
      id: 'support',
      icon: <Headphones className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#5850ec] stroke-[2.2]" />,
      circleBg: 'bg-[#f4effe]',
      title: t('home.trust.supportTitle'),
      subtitle: t('home.trust.supportSubtitle'),
    },
    {
      id: 'rating',
      icon: <Star className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#f59e0b] fill-none stroke-[2.2]" />,
      circleBg: 'bg-[#f4effe]',
      title: t('home.trust.ratingTitle'),
      subtitle: t('home.trust.ratingSubtitle'),
    },
  ];

  return (
    <section className={cn('my-5 sm:my-6', !bare && 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8')}>
      {/* Outer Card with exact rounded corners, crisp light border and subtle elevation */}
      <IosReveal className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100/90 py-4 sm:py-5 px-4 sm:px-6 md:px-8 shadow-xs">
        <IosStaggerGrid className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-y-4 gap-x-3 lg:gap-x-0">
          {BADGES.map((badge, idx) => {
            const isLast = idx === BADGES.length - 1;

            return (
              <IosStaggerItem
                key={badge.id}
                className={`flex items-center gap-3 sm:gap-3.5 ${
                  idx !== 0 ? 'lg:ps-5 xl:ps-7' : ''
                } ${!isLast ? 'lg:border-r rtl:lg:border-r-0 rtl:lg:border-l lg:border-slate-100/90 lg:pe-4 xl:pe-6' : ''}`}
              >
                {/* Icon Container with subtle tinted round background */}
                <motion.div
                  whileHover={{ scale: 1.1, rotate: -4 }}
                  whileTap={{ scale: 0.94 }}
                  transition={IOS_SPRING_SNAPPY}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full ${badge.circleBg} flex items-center justify-center shrink-0`}
                >
                  {badge.icon}
                </motion.div>

                {/* Text info matching typography and line heights */}
                <div className="min-w-0">
                  <h3 className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug tracking-tight truncate">
                    {badge.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-400 font-normal leading-tight mt-0.5 truncate">
                    {badge.subtitle}
                  </p>
                </div>
              </IosStaggerItem>
            );
          })}
        </IosStaggerGrid>
      </IosReveal>
    </section>
  );
}
