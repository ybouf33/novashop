'use client';

import React from 'react';
import { Star, Clock, ShieldCheck, RotateCcw, Tag } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { motion } from 'motion/react';
import { IOS_SPRING, IosStaggerGrid, IosStaggerItem } from '@/components/motion/IosMotion';

export function DealsTrustBadges() {
  const t = useT();

  const BADGES = [
    {
      icon: Star,
      title: t('deals.badge.lowestPrices'),
      subtitle: t('deals.badge.lowestPricesSub'),
      color: 'text-rose-500',
      bg: 'bg-rose-50',
    },
    {
      icon: Tag,
      title: t('deals.badge.dailyDeals'),
      subtitle: t('deals.badge.dailyDealsSub'),
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      icon: Clock,
      title: t('deals.badge.limitedTime'),
      subtitle: t('deals.badge.limitedTimeSub'),
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      icon: ShieldCheck,
      title: t('deals.badge.securePayment'),
      subtitle: t('deals.badge.securePaymentSub'),
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      icon: RotateCcw,
      title: t('deals.badge.easyReturns'),
      subtitle: t('deals.badge.easyReturnsSub'),
      color: 'text-sky-500',
      bg: 'bg-sky-50',
    },
  ];

  return (
    <IosStaggerGrid className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible xl:grid-cols-5">
      {BADGES.map((badge, idx) => (
        <IosStaggerItem key={idx} className="w-[57%] shrink-0 snap-start sm:w-auto">
          <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={IOS_SPRING}
            className="h-full bg-white rounded-3xl border border-slate-100 p-4 xl:p-5 flex items-center gap-3 xl:gap-4 hover:shadow-md transition-shadow"
          >
            <div className={`w-11 h-11 xl:w-12 xl:h-12 rounded-2xl ${badge.bg} flex items-center justify-center shrink-0`}>
              <badge.icon className={`w-5 h-5 xl:w-6 xl:h-6 ${badge.color}`} />
            </div>
            <div className="min-w-0">
              <h4 className="text-[12.5px] xl:text-[13px] font-bold text-slate-900 leading-tight">
                {badge.title}
              </h4>
              <p className="text-[11px] font-medium text-slate-400 mt-0.5 leading-tight">
                {badge.subtitle}
              </p>
            </div>
          </motion.div>
        </IosStaggerItem>
      ))}
    </IosStaggerGrid>
  );
}
