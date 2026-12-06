'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useT, useLocale } from '@/context/LocaleContext';
import { motion } from 'motion/react';
import { IOS_SPRING_SNAPPY, IosReveal } from '@/components/motion/IosMotion';

export function NewsletterBanner() {
  const t = useT();
  const { locale } = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(false);
    try {
      const response = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, locale }) });
      if (!response.ok) throw new Error('Subscription failed');
      setSubscribed(true); setEmail('');
    } catch { setError(true); } finally { setBusy(false); }
  };

  return (
    <section className="my-6 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Compact Banner with identical height and layout to other horizontal banners */}
      <IosReveal className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-r rtl:bg-gradient-to-l from-[#8155f5] via-[#8657f6] to-[#9969f8] text-white py-5 sm:py-6 px-6 sm:px-10 lg:px-12 overflow-hidden shadow-md">

        {/* Soft radial background glow overlay */}
        <div className="absolute top-0 end-0 w-80 h-full bg-radial from-white/10 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-5 lg:gap-8">

          {/* Left Column: Heading and Subtitle */}
          <div className="space-y-0.5 text-center md:text-start">
            <h2 className="text-base sm:text-lg lg:text-xl font-bold text-white tracking-tight">
              {t('home.newsletter.title')}
            </h2>
            <p className="text-[11px] sm:text-xs text-white/90 font-normal">
              {t('home.newsletter.subtitle')}
            </p>
          </div>

          {/* Center Column: Form with clean white container and light-purple inline button */}
          <div className="flex-1 max-w-[440px] w-full z-10">
            {subscribed ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={IOS_SPRING_SNAPPY}
                className="flex items-center gap-1.5 text-emerald-300 font-semibold text-xs sm:text-sm justify-center md:justify-start"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{t('home.newsletter.success')}</span>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="w-full">
                <div className="relative w-full !bg-white rounded-full p-1 ps-4 pe-1.5 flex items-center shadow-xs">
                  <input
                    type="email"
                    aria-label={t('home.newsletter.placeholder')}
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('home.newsletter.placeholder')}
                    required
                    className="w-full bg-transparent border-none text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none py-1.5 sm:py-2 px-0.5"
                  />
                  <motion.button
                    type="submit"
                    disabled={busy}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    transition={IOS_SPRING_SNAPPY}
                    className="bg-[#f4f1fe] text-[#8155f5] hover:bg-[#eae6fe] px-4.5 py-1.5 sm:py-2 rounded-full text-xs font-bold transition-colors select-none shrink-0"
                  >
                    {t(busy ? 'home.newsletter.saving' : 'home.newsletter.button')}
                  </motion.button>
                </div>
                {error && <p role="alert" className="mt-2 text-xs text-white">{t('home.newsletter.error')}</p>}
              </form>
            )}
          </div>

          {/* Right Column: Floating 3D Vector Composite */}
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="relative w-[130px] h-[64px] shrink-0 select-none pointer-events-none hidden md:block overflow-visible"
          >

            {/* Bag 1: Lavender/Purple bag in the back */}
            <div className="absolute right-1 bottom-0 w-[42px] h-[52px] bg-gradient-to-b from-[#a48bf5] to-[#8155f5] rounded-lg shadow-md transform rotate-[4deg] flex items-center justify-center">
              {/* Bag handles */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-6 border-1.5 border-t-1.5 border-[#d3c8ff] rounded-t-full" />
              {/* Gold emblem */}
              <div className="w-2 h-2 bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full border border-amber-500/20 shadow-xs" />
            </div>

            {/* Bag 2: Coral/Red bag in the front with percent symbol */}
            <div className="absolute right-8 bottom-0 w-[36px] h-[44px] bg-gradient-to-b from-[#ff6b8b] to-[#e11d48] rounded-lg shadow-lg transform -rotate-[6deg] flex items-center justify-center z-10">
              {/* Bag handles */}
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-4.5 h-5 border-1.5 border-t-1.5 border-[#ffd3db] rounded-t-full" />
              {/* Percent symbol */}
              <span className="text-white text-[13px] font-black leading-none">%</span>
            </div>

            {/* Floating Lavender ribbon bow on the left */}
            <div className="absolute left-[30px] bottom-4 w-6 h-3 bg-gradient-to-r from-[#b3a1fc] to-[#8d77f4] rounded-sm transform rotate-[-30deg] shadow-xs" />
            <div className="absolute left-[34px] bottom-6 w-5 h-2 bg-[#a18efb] rounded-sm transform rotate-[40deg] shadow-xs" />

          </motion.div>

        </div>
      </IosReveal>
    </section>
  );
}
