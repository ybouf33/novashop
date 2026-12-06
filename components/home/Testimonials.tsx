'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { motion } from 'motion/react';
import {
  IOS_SPRING,
  IosReveal,
  IosStaggerGrid,
  IosStaggerItem,
} from '@/components/motion/IosMotion';

export function Testimonials() {
  const t = useT();
  const TESTIMONIALS = [
    {
      name: 'Sarah Johnson',
      role: t('home.verifiedCustomer'),
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200',
      comment: t('home.testimonial1'),
      stars: 5,
    },
    {
      name: 'Michael Chen',
      role: t('home.verifiedCustomer'),
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200',
      comment: t('home.testimonial2'),
      stars: 5,
    },
    {
      name: 'Emily Williams',
      role: t('home.verifiedCustomer'),
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200',
      comment: t('home.testimonial3'),
      stars: 5,
    },
  ];

  return (
    <section id="reviews" className="my-12 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <IosReveal className="text-center max-w-xl mx-auto mb-8">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          {t('home.testimonialsTitle')}
        </h2>
      </IosReveal>

      {/* 3 Testimonial Cards */}
      <IosStaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TESTIMONIALS.map((item) => (
          <IosStaggerItem key={item.name}>
            <motion.div
              whileHover={{ y: -4, scale: 1.01 }}
              transition={IOS_SPRING}
              className="h-full bg-white rounded-2xl p-6 border border-slate-100 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              {/* Stars */}
              <div className="flex items-center gap-1 mb-3">
                {[...Array(item.stars)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                ))}
              </div>

              {/* Comment */}
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal mb-6">
                &quot;{item.comment}&quot;
              </p>

              {/* User Info */}
              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <img
                  src={item.avatar}
                  alt={item.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-purple-100"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {item.role}
                  </p>
                </div>
              </div>
            </motion.div>
          </IosStaggerItem>
        ))}
      </IosStaggerGrid>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-1.5 mt-6">
        <span className="w-2 h-2 rounded-full bg-purple-600" />
        <span className="w-2 h-2 rounded-full bg-slate-200" />
        <span className="w-2 h-2 rounded-full bg-slate-200" />
        <span className="w-2 h-2 rounded-full bg-slate-200" />
      </div>
    </section>
  );
}
