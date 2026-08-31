'use client';

import { cn } from '@/lib/utils';
import type { SectionProps } from '@/components/shared/section';
import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, Tag, Flame, ShoppingBag, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useT, useLocale } from '@/context/LocaleContext';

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
  const t = useT();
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
        className={`relative w-full h-[270px] sm:h-[295px] md:h-[315px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-md bg-gradient-to-r ${slide.gradient} transition-colors duration-700`}
      >

        {/* Animated 3D Glossy Fluid Shapes on Bottom-Right */}
        <AnimatePresence mode="popLayout">
          <motion.div
            key={`blob-1-${slide.id}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.95 }}
            exit={{ scale: 1.1, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`absolute -bottom-14 -end-12 w-80 h-80 sm:w-96 sm:h-96 bg-gradient-to-tr ${slide.blobColor1} rounded-full pointer-events-none`}
          />
          <motion.div
            key={`blob-2-${slide.id}`}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.75 }}
            exit={{ scale: 1.05, opacity: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
            className={`absolute -bottom-24 end-48 sm:end-64 w-60 h-60 bg-gradient-to-tr ${slide.blobColor2} rounded-full pointer-events-none`}
          />
        </AnimatePresence>

        {/* Soft atmospheric ambient light */}
        <div className="absolute top-0 end-0 w-80 h-full bg-gradient-to-l rtl:bg-gradient-to-r from-white/10 to-transparent pointer-events-none" />

        {/* Right Side Animated Fashion Model Cutout */}
        <div className="hidden sm:flex absolute end-0 bottom-0 h-full w-[260px] sm:w-[310px] md:w-[350px] lg:w-[380px] items-end justify-end pointer-events-none z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={`model-${slide.id}`}
              initial={{ opacity: 0, x: direction * 40 * (isRtl ? -1 : 1), scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -30 * (isRtl ? -1 : 1), scale: 0.96 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-[95%] w-full flex items-end justify-end"
            >
              <img
                src={slide.modelImage}
                alt={slide.titleLine1}
                className="h-full w-auto object-contain object-bottom object-right-bottom drop-shadow-2xl select-none"
                style={{
                  maskImage: 'linear-gradient(to top, black 85%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to top, black 85%, transparent 100%)',
                }}
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Content Layout: Animated changing typography and interactive controls */}
        <div className="relative z-20 h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={`content-${slide.id}`}
              initial={{ opacity: 0, y: direction * 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction * -12 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="space-y-2 sm:space-y-3"
            >

              {/* Pill Badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.05 }}
                className="inline-flex items-center gap-1.5 px-3.5 py-0.5 sm:py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] sm:text-xs font-semibold text-white border border-white/30 shadow-xs"
              >
                {slide.badgeIcon === 'sparkle' && <Sparkles className="w-3 h-3 text-amber-300" />}
                {slide.badgeIcon === 'flame' && <Flame className="w-3 h-3 text-orange-300" />}
                {slide.badgeIcon === 'tag' && <Tag className="w-3 h-3 text-sky-200" />}
                {slide.badgeIcon === 'bag' && <ShoppingBag className="w-3 h-3 text-yellow-300" />}
                <span>{slide.badge}</span>
              </motion.div>

              {/* Main Title (2 Lines) */}
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-white leading-[1.14]"
              >
                <span className="block">{slide.titleLine1}</span>
                <span className="inline-flex items-center gap-2">
                  <span>{slide.titleLine2}</span>
                  <span className="inline-block text-xl sm:text-2xl drop-shadow-xs animate-bounce" style={{ animationDuration: '2s' }}>
                    {slide.sparkleEmoji}
                  </span>
                </span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.15 }}
                className="text-xs sm:text-sm md:text-[0.925rem] text-white/95 font-normal leading-relaxed max-w-sm sm:max-w-md"
              >
                {slide.subtitle}
              </motion.p>

              {/* Shop Now CTA Pill Button */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.2 }}
                className="pt-1.5 sm:pt-2 flex items-center gap-3"
              >
                <a
                  href={slide.ctaLink}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-2 sm:py-2.5 bg-white text-purple-700 text-xs sm:text-sm font-bold rounded-full shadow-sm hover:bg-slate-50 transition-all transform hover:scale-[1.03] active:scale-[0.98]"
                >
                  <span>{slide.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] rtl:rotate-180" />
                </a>

                {/* Auto-Slide Play/Pause indicator */}
                <span className="hidden sm:inline-block text-[11px] text-white/70 font-medium">
                  {currentSlide + 1} / {slides.length}
                </span>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Previous & Next Arrow Buttons (appear on hover) */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/20 hover:bg-black/40 text-white backdrop-blur-xs flex items-center justify-center opacity-0 group-hover/hero:opacity-100 transition-opacity z-30"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <button
              type="button"
              onClick={nextSlide}
              className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/20 hover:bg-black/40 text-white backdrop-blur-xs flex items-center justify-center opacity-0 group-hover/hero:opacity-100 transition-opacity z-30"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </>
        )}

        {/* Carousel Pagination Indicators */}
        {slides.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-30">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToSlide(idx)}
                className={`transition-all duration-300 rounded-full ${
                  currentSlide === idx
                    ? 'w-6 h-2.5 bg-white shadow-xs'
                    : 'w-2.5 h-2.5 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}

      </div>
    </section>
  );
}
