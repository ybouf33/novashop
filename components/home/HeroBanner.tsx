'use client';

import { cn } from '@/lib/utils';
import type { SectionProps } from '@/components/shared/section';
import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, Tag, Flame, ShoppingBag, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocale } from '@/context/LocaleContext';
import { IOS_SPRING, IOS_SPRING_SOFT } from '@/components/motion/IosMotion';

export interface HeroSlide {
  id: number;
  badge: string;
  badgeIcon: 'sparkle' | 'flame' | 'tag' | 'bag';
  titleLine1: string;
  titleLine2: string;
  sparkleEmoji: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  gradient: string;
  blobColor1: string;
  blobColor2: string;
  modelImage: string;
  accentColor: string;
}

export function HeroBanner({ bare = false }: SectionProps = {}) {
  const { dir, locale } = useLocale();
  const isRtl = dir === 'rtl';
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const response = await fetch(`/api/hero-slides?locale=${locale}`, { cache: 'no-store' });
        const data = await response.json();
        if (data.slides && data.slides.length > 0) {
          setSlides(data.slides);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [locale]);

  const nextSlide = useCallback(() => {
    if (slides.length === 0) return;
    setDirection(1);
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    if (slides.length === 0) return;
    setDirection(-1);
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goToSlide = (idx: number) => {
    setDirection(idx >= currentSlide ? 1 : -1);
    setCurrentSlide(idx);
  };

  // Auto-play slides every 5 seconds unless hovered
  useEffect(() => {
    if (isPaused || slides.length === 0) return;
    const timer = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(timer);
  }, [nextSlide, isPaused, slides.length]);

  if (loading) {
    return (
      <section className={cn('relative my-4 sm:my-6', !bare && 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8')}>
        <div className="w-full h-[270px] sm:h-[295px] md:h-[315px] rounded-2xl sm:rounded-3xl bg-slate-100 animate-pulse flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
        </div>
      </section>
    );
  }

  if (slides.length === 0) return null;

  const slide = slides[currentSlide];

  return (
    <section className={cn('relative my-4 sm:my-6 group/hero', !bare && 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8')}>
      {/* Compact Banner Container with Exact Aspect Ratio and Rounded Corners */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative w-full h-[160px] xs:h-[175px] sm:h-[220px] md:h-[260px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl transition-all duration-700 bg-[#09041a]"
        style={{
          background: 'linear-gradient(135deg, #09041a 0%, #110931 50%, #1b0d46 100%)',
          backgroundColor: '#09041a',
        }}
      >

        {/* Ambient background glow behind product on the right */}
        <div className="absolute end-4 sm:end-12 top-1/2 -translate-y-1/2 w-48 h-48 sm:w-64 sm:h-64 bg-purple-600/35 rounded-full blur-3xl pointer-events-none" />

        {/* Right Side Product / Model Image */}
        <div className="flex absolute end-2 sm:end-8 top-0 bottom-0 h-full w-[40%] xs:w-[42%] sm:w-[45%] md:w-[48%] items-center justify-end pointer-events-none z-10 pr-1 sm:pr-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={`model-${slide.id}`}
              initial={{ opacity: 0, x: direction * 30 * (isRtl ? -1 : 1), scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -25 * (isRtl ? -1 : 1), scale: 0.96 }}
              transition={IOS_SPRING_SOFT}
              className="relative h-full w-full flex items-center justify-end"
            >
              <img
                src={slide.modelImage}
                alt={slide.titleLine1}
                className="h-[86%] sm:h-[90%] w-auto max-w-full object-contain drop-shadow-2xl select-none"
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Content Layout: Animated typography and interactive controls */}
        <div className="relative z-20 h-full flex flex-col justify-center px-4 sm:px-10 md:px-12 max-w-[62%] xs:max-w-[64%] sm:max-w-xl py-2 sm:py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={`content-${slide.id}`}
              initial={{ opacity: 0, y: direction * 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction * -10 }}
              transition={IOS_SPRING_SOFT}
              className="space-y-1 sm:space-y-2"
            >

              {/* Pill Badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.05 }}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/10 backdrop-blur-md text-[10px] sm:text-xs font-semibold text-white/90 border border-white/15 shadow-xs w-fit"
              >
                {slide.badgeIcon === 'sparkle' && <Sparkles className="w-3 h-3 text-purple-300" />}
                {slide.badgeIcon === 'flame' && <Flame className="w-3 h-3 text-orange-400" />}
                {slide.badgeIcon === 'tag' && <Tag className="w-3 h-3 text-purple-300" />}
                {slide.badgeIcon === 'bag' && <ShoppingBag className="w-3 h-3 text-yellow-300" />}
                <span>{slide.badge}</span>
              </motion.div>

              {/* Main Title: TitleLine1 (White) + TitleLine2 (Purple) */}
              <motion.h1
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="text-base xs:text-lg sm:text-2xl md:text-3xl lg:text-[2.2rem] font-black tracking-tight text-white leading-tight"
              >
                <span>{slide.titleLine1} </span>
                <span className="text-purple-400">{slide.titleLine2}</span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.15 }}
                className="text-[10px] xs:text-[11px] sm:text-xs md:text-sm text-slate-300 font-normal leading-snug max-w-xs sm:max-w-md line-clamp-1 sm:line-clamp-2"
              >
                {slide.subtitle}
              </motion.p>

              {/* Shop Deals CTA Pill Button */}
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.2 }}
                className="pt-0.5 sm:pt-1.5 flex items-center gap-2.5"
              >
                <motion.a
                  href={slide.ctaLink}
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  transition={IOS_SPRING}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-5 sm:py-2.5 !bg-white !text-purple-700 text-[11px] sm:text-xs md:text-sm font-bold rounded-full shadow-md hover:!bg-purple-50 w-fit"
                >
                  <span>{slide.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.5] rtl:rotate-180 !text-purple-700" />
                </motion.a>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Previous & Next Arrow Buttons (hover on desktop) */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              className="absolute start-2 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/25 hover:bg-black/45 text-white backdrop-blur-xs flex items-center justify-center opacity-0 group-hover/hero:opacity-100 transition-opacity z-30"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <button
              type="button"
              onClick={nextSlide}
              className="absolute end-2 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/25 hover:bg-black/45 text-white backdrop-blur-xs flex items-center justify-center opacity-0 group-hover/hero:opacity-100 transition-opacity z-30"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </>
        )}

        {/* Carousel Pagination Dots at Bottom-Right */}
        <div className="absolute bottom-2.5 sm:bottom-3.5 end-4 sm:end-6 flex items-center gap-1.5 z-30">
          {slides.length > 1 ? (
            slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToSlide(idx)}
                className={`transition-all duration-300 rounded-full ${
                  currentSlide === idx
                    ? 'w-5 h-1.5 bg-white shadow-xs'
                    : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))
          ) : (
            <>
              <span className="w-5 h-1.5 bg-white rounded-full shadow-xs" />
              <span className="w-1.5 h-1.5 bg-white/40 rounded-full" />
              <span className="w-1.5 h-1.5 bg-white/40 rounded-full" />
              <span className="w-1.5 h-1.5 bg-white/40 rounded-full" />
            </>
          )}
        </div>

      </div>
    </section>
  );
}
