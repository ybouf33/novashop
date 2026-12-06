'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useT } from '@/context/LocaleContext';

/** 4-point sparkle used as background decoration in the hero artwork. */
function sparkle(cx: number, cy: number, r: number) {
  const k = r * 0.16;
  return [
    `M ${cx} ${cy - r}`,
    `Q ${cx + k} ${cy - k} ${cx + r} ${cy}`,
    `Q ${cx + k} ${cy + k} ${cx} ${cy + r}`,
    `Q ${cx - k} ${cy + k} ${cx - r} ${cy}`,
    `Q ${cx - k} ${cy - k} ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
}

/** Shopping-bag artwork sitting on the right side of the hero. */
function BagsArtwork() {
  return (
    <svg viewBox="0 0 320 190" fill="none" className="w-full h-full overflow-visible">
      <defs>
        <linearGradient id="dh-pink" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#ffa3c6" />
          <stop offset="45%" stopColor="#ff5f9e" />
          <stop offset="100%" stopColor="#e01f76" />
        </linearGradient>
        <linearGradient id="dh-pink-handle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd9e6" />
          <stop offset="100%" stopColor="#ffa8c8" />
        </linearGradient>
        <linearGradient id="dh-violet" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#e3d8ff" />
          <stop offset="100%" stopColor="#9c78f0" />
        </linearGradient>
        <linearGradient id="dh-violet-handle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0e9ff" />
          <stop offset="100%" stopColor="#c9b3fb" />
        </linearGradient>
        <linearGradient id="dh-lilac" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#dccfff" />
          <stop offset="100%" stopColor="#ab8bf5" />
        </linearGradient>
        <linearGradient id="dh-cyan" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a5f3fc" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <radialGradient id="dh-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Light behind the bags */}
      <ellipse cx="170" cy="98" rx="150" ry="92" fill="url(#dh-glow)" />

      {/* Decorative sparkles */}
      <path d={sparkle(30, 52, 11)} fill="#ffffff" fillOpacity="0.75" />
      <path d={sparkle(300, 46, 8)} fill="#ffffff" fillOpacity="0.6" />
      <path d={sparkle(252, 176, 7)} fill="#ffffff" fillOpacity="0.55" />

      {/* Lilac block, back left */}
      <g transform="rotate(-14 52 152)">
        <rect x="30" y="130" width="44" height="44" rx="11" fill="url(#dh-lilac)" />
        <rect x="30" y="130" width="44" height="14" rx="7" fill="#ffffff" fillOpacity="0.35" />
      </g>

      {/* Violet bag, behind right */}
      <g transform="rotate(5 224 130)">
        <path
          d="M 200 84 C 200 54, 250 54, 250 84"
          stroke="url(#dh-violet-handle)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="178" y="80" width="94" height="104" rx="13" fill="url(#dh-violet)" />
        <rect x="178" y="80" width="94" height="104" rx="13" fill="#ffffff" fillOpacity="0.06" />
      </g>

      {/* Cyan cube, front right */}
      <g transform="rotate(20 282 164)">
        <rect x="268" y="150" width="28" height="28" rx="7" fill="url(#dh-cyan)" />
      </g>

      {/* Pink bag, front */}
      <g>
        <path
          d="M 98 64 C 98 28, 156 28, 156 64"
          stroke="url(#dh-pink-handle)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <rect x="70" y="60" width="114" height="126" rx="15" fill="url(#dh-pink)" />
        <rect x="70" y="60" width="114" height="18" rx="9" fill="#ffffff" fillOpacity="0.16" />
        <text
          x="127"
          y="145"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="60"
          fontWeight="900"
          letterSpacing="-2"
        >
          %
        </text>
      </g>
    </svg>
  );
}

export function DealsHero({ maxDiscountPercent = 50 }: { maxDiscountPercent?: number }) {
  const t = useT();
  const displayPercent = maxDiscountPercent > 0 ? Math.round(maxDiscountPercent) : 50;

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#8155f5] via-[#8f5cf7] to-[#b183fa] px-6 sm:px-9 lg:px-10 py-7 shadow-lg shadow-purple-100">
      {/* Background wash */}
      <div className="pointer-events-none absolute inset-y-0 end-0 w-2/3 bg-radial from-white/12 to-transparent" />
      <div className="pointer-events-none absolute -bottom-16 -start-16 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

      {/* The entrance animations below are CSS (`tw-animate-css`), not JS. They
          animate *towards* the resting state, so the hero copy is visible even if
          the animation never runs — a JS-driven `opacity: 0` start would leave an
          empty purple band on a throttled or script-blocked load. */}
      <div className="relative z-10 flex flex-col items-center gap-6 md:flex-row md:justify-between md:gap-8">
        {/* Copy */}
        <div className="min-w-0 flex-1 max-w-sm text-center md:text-start">
          <h1 className="animate-in fade-in slide-in-from-bottom-3 duration-500 text-[26px] sm:text-[28px] lg:text-[30px] font-black leading-[1.15] tracking-tight text-white">
            {t('deals.heroTitle1')} <br />
            {t('deals.heroTitle2')} <span aria-hidden="true">✨</span>
          </h1>

          <p className="animate-in fade-in slide-in-from-bottom-3 duration-500 delay-100 fill-mode-backwards mx-auto mt-2.5 max-w-[230px] text-[13px] font-medium leading-relaxed text-purple-100 md:mx-0">
            {t('deals.heroSubtitle')}
          </p>

          <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 delay-200 fill-mode-backwards mt-4">
            <Link
              href="/products?sale=1"
              className="group inline-flex items-center gap-2 rounded-full !bg-white px-5 py-2.5 text-[13px] font-extrabold !text-purple-700 shadow-md transition-all hover:!bg-purple-50 hover:shadow-lg hover:shadow-purple-900/10 active:scale-[0.98]"
            >
              <span>{t('deals.shopAll')}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
            </Link>
          </div>
        </div>

        {/* Artwork + discount badge */}
        <div className="animate-in fade-in zoom-in-95 duration-700 ease-out relative w-full max-w-[280px] shrink-0 md:-my-3 md:w-[40%] md:max-w-[340px]">
          <div className="aspect-[17/10] w-full">
            <BagsArtwork />
          </div>

          {/* "Up to X% OFF" bubble */}
          <div className="animate-in fade-in zoom-in-50 duration-500 delay-300 fill-mode-backwards absolute end-[6%] top-[4%] z-20 h-[76px] w-[76px] sm:h-[84px] sm:w-[84px]">
            <span className="absolute -bottom-0.5 start-1.5 h-5 w-5 rotate-45 rounded-[5px] !bg-white" />
            <div className="relative flex h-full w-full flex-col items-center justify-center rounded-full !bg-white shadow-[0_12px_26px_-10px_rgba(67,20,140,0.55)]">
              <span className="text-[10px] font-bold leading-none text-slate-500">
                {t('deals.upTo')}
              </span>
              <span className="mt-1 text-[21px] font-black leading-none text-[#ec4899] sm:text-[23px]">
                {displayPercent}%
              </span>
              <span className="text-[11px] font-black uppercase leading-none text-[#ec4899]">
                {t('deals.off')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
