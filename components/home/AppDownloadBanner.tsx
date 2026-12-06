'use client';

import React, { useState } from 'react';
import { Check, QrCode } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { AppComingSoonModal } from '@/components/ui/AppComingSoonModal';
import { motion } from 'motion/react';
import { IOS_SPRING_SNAPPY, IosParallax, IosReveal } from '@/components/motion/IosMotion';

export function AppDownloadBanner() {
  const t = useT();
  const [appModalPlatform, setAppModalPlatform] = useState<'ios' | 'android' | null>(null);
  const FEATURES = [
    t('home.appFeature1'),
    t('home.appFeature2'),
    t('home.appFeature3'),
    t('home.appFeature4'),
  ];

  return (
    <section className="my-6 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Compact Banner with exact aspect ratio, height, rich purple gradient and rounded-3xl corners */}
      <IosReveal className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-r rtl:bg-gradient-to-l from-[#8155f5] via-[#8657f6] to-[#9969f8] text-white py-5 sm:py-6 px-6 sm:px-10 lg:px-12 overflow-hidden shadow-md">

        {/* Soft atmospheric radial gradient glow and organic fluid curves on background */}
        <div className="absolute top-0 end-0 w-72 h-full bg-radial from-white/15 to-transparent pointer-events-none" />
        <div className="absolute -start-12 -bottom-16 w-56 h-56 rounded-full border-[18px] border-white/10 pointer-events-none" />
        <div className="absolute -end-8 top-1/2 -translate-y-1/2 w-44 h-44 rounded-full border-[14px] border-white/10 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 lg:gap-10">

          {/* Left: Two Slanted White Phone Mockups with scroll parallax */}
          <div className="flex justify-center md:justify-start shrink-0 relative w-[240px] sm:w-[280px] h-[155px] sm:h-[165px]">
            {/* Phone 1 (Left tilted) */}
            <IosParallax offset={14} className="absolute start-0 -bottom-8 w-[130px] sm:w-[145px] h-[210px] sm:h-[230px]">
            <div className="w-full h-full bg-white rounded-[24px] p-2 shadow-2xl border-[3px] border-slate-100 transform -rotate-[10deg] rtl:rotate-[10deg] overflow-hidden select-none">
              {/* Phone Screen UI */}
              <div className="w-full h-full bg-slate-50 rounded-[18px] overflow-hidden flex flex-col">
                {/* Status Bar */}
                <div className="flex items-center justify-between px-2 pt-1 pb-0.5 text-[7px] text-slate-600 font-bold">
                  <span>9:41</span>
                  <div className="flex items-center gap-0.5">
                    <span className="w-2 h-1 bg-slate-600 rounded-xs" />
                  </div>
                </div>
                {/* Mini Header */}
                <div className="px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[9px] font-black tracking-tight text-slate-800">VegasTech</span>
                </div>
                {/* Mini Hero Banner */}
                <div className="mx-1.5 my-1 bg-gradient-to-r rtl:bg-gradient-to-l from-purple-500 to-indigo-500 rounded-lg p-1.5 text-white">
                  <span className="text-[7px] font-extrabold leading-none block">Find Your Style,</span>
                  <span className="text-[7px] font-extrabold leading-none block">Love Your Look ✨</span>
                </div>
                {/* Mini Category Circles */}
                <div className="flex justify-around px-1 my-1">
                  <div className="w-3.5 h-3.5 rounded-full bg-purple-100" />
                  <div className="w-3.5 h-3.5 rounded-full bg-pink-100" />
                  <div className="w-3.5 h-3.5 rounded-full bg-amber-100" />
                  <div className="w-3.5 h-3.5 rounded-full bg-indigo-100" />
                </div>
                {/* Mini Products Row */}
                <div className="grid grid-cols-2 gap-1 px-1.5 mt-0.5">
                  <div className="bg-rose-50 rounded p-0.5 h-9" />
                  <div className="bg-purple-50 rounded p-0.5 h-9" />
                </div>
              </div>
            </div>
            </IosParallax>

            {/* Phone 2 (Right tilted slightly) */}
            <IosParallax offset={-12} className="absolute start-[90px] sm:start-[105px] -bottom-10 w-[130px] sm:w-[145px] h-[210px] sm:h-[230px]">
            <div className="w-full h-full bg-white rounded-[24px] p-2 shadow-2xl border-[3px] border-slate-100 transform rotate-[8deg] rtl:-rotate-[8deg] overflow-hidden select-none">
              {/* Phone Screen UI */}
              <div className="w-full h-full bg-slate-50 rounded-[18px] overflow-hidden flex flex-col">
                {/* Status Bar */}
                <div className="flex items-center justify-between px-2 pt-1 pb-0.5 text-[7px] text-slate-600 font-bold">
                  <span>9:41</span>
                  <div className="flex items-center gap-0.5">
                    <span className="w-2 h-1 bg-slate-600 rounded-xs" />
                  </div>
                </div>
                {/* Mini Hero Banner */}
                <div className="mx-1.5 my-1 bg-gradient-to-r rtl:bg-gradient-to-l from-purple-500 to-indigo-500 rounded-lg p-1.5 text-white">
                  <span className="text-[7px] font-extrabold leading-none block">Find Your Style,</span>
                  <span className="text-[7px] font-extrabold leading-none block">Love Your Look ✨</span>
                </div>
                {/* Mini Product Cards */}
                <div className="grid grid-cols-2 gap-1 px-1.5 mt-1">
                  <div className="bg-rose-100/70 rounded-md p-1 h-12 flex items-center justify-center">
                    <span className="text-[7px] font-bold text-rose-500">Pink Bag</span>
                  </div>
                  <div className="bg-indigo-100/70 rounded-md p-1 h-12 flex items-center justify-center">
                    <span className="text-[7px] font-bold text-indigo-500">Sneaker</span>
                  </div>
                </div>
              </div>
            </div>
            </IosParallax>
          </div>

          {/* Center Column: Headings, Store Badges, and Feature Checklist */}
          <div className="flex-1 space-y-3 sm:space-y-3.5 text-center md:text-start">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
                {t('home.appTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-white/90 font-normal mt-0.5">
                {t('home.appSubtitle')}
              </p>
            </div>

            {/* App Store & Google Play Pill Buttons */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-0.5">
              {/* Apple App Store */}
              <motion.button
                type="button"
                onClick={() => setAppModalPlatform('ios')}
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.95 }}
                transition={IOS_SPRING_SNAPPY}
                className="flex items-center gap-2 px-3.5 py-1.5 bg-black text-white rounded-lg hover:bg-slate-900 transition-colors border border-black shadow-xs select-none cursor-pointer"
              >
                <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.13c.64-.78 1.08-1.85.96-2.93-.93.04-2.07.62-2.74 1.4-.6.7-1.12 1.81-.98 2.87 1.05.08 2.12-.56 2.76-1.34z" />
                </svg>
                <div className="text-start leading-none">
                  <span className="text-[8px] block text-slate-300 font-normal uppercase">{t('home.appStorePrefix')}</span>
                  <span className="text-[12px] font-bold tracking-tight">App Store</span>
                </div>
              </motion.button>

              {/* Google Play Store */}
              <motion.button
                type="button"
                onClick={() => setAppModalPlatform('android')}
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.95 }}
                transition={IOS_SPRING_SNAPPY}
                className="flex items-center gap-2 px-3.5 py-1.5 bg-black text-white rounded-lg hover:bg-slate-900 transition-colors border border-black shadow-xs select-none cursor-pointer"
              >
                <svg className="w-4.5 h-4.5 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M3 20.5v-17c0-.55.33-1.03.84-1.24L14.25 12 3.84 21.74c-.51-.21-.84-.69-.84-1.24zm12.67-7.09L6.5 2.58l11.17 6.44c.48.28.83.74.83 1.28 0 .54-.35 1-.83 1.28l-2 1.15z" />
                </svg>
                <div className="text-start leading-none">
                  <span className="text-[8px] block text-slate-300 font-normal uppercase">{t('home.googlePlayPrefix')}</span>
                  <span className="text-[12px] font-bold tracking-tight">Google Play</span>
                </div>
              </motion.button>
            </div>

            {/* Checkmark 2-Column Features */}
            <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 pt-1 text-[11px] sm:text-xs font-normal text-white/95 max-w-sm">
              {FEATURES.map((feat) => (
                <div key={feat} className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-white stroke-[3] shrink-0" />
                  <span className="truncate">{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Clean White QR Code Tile */}
          <div className="shrink-0 flex flex-col items-center justify-center">
            <motion.button
              type="button"
              onClick={() => setAppModalPlatform('ios')}
              whileHover={{ scale: 1.06, rotate: 1 }}
              whileTap={{ scale: 0.94 }}
              transition={IOS_SPRING_SNAPPY}
              className="!bg-white rounded-2xl p-3 shadow-md text-center flex flex-col items-center justify-center cursor-pointer"
            >
              <div className="w-[84px] h-[84px] flex items-center justify-center">
                <QrCode className="w-full h-full text-slate-900 stroke-[1.4]" />
              </div>
            </motion.button>
            <span className="text-[11px] font-medium text-white/90 block mt-2 text-center select-none">
              {t('home.scanToDownload')}
            </span>
          </div>

        </div>
      </IosReveal>

      <AppComingSoonModal
        isOpen={appModalPlatform !== null}
        onClose={() => setAppModalPlatform(null)}
        platform={appModalPlatform}
      />
    </section>
  );
}
