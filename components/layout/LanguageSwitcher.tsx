'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

/**
 * Language picker. Two shapes from one component:
 * - `compact` — icon + short code, for the navbar
 * - default   — full-width list of buttons, for the footer and mobile drawer
 *
 * Each option shows the language in its own script, which is what someone who
 * can't read the current language needs to find their own.
 */
export function LanguageSwitcher({
  variant = 'default',
  className,
}: {
  variant?: 'compact' | 'default';
  className?: string;
}) {
  const { locale, locales, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const current = locales.find((entry) => entry.code === locale) ?? locales[0];

  if (variant === 'compact') {
    return (
      <div ref={wrapper} className={cn('relative', className)}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={t('language.change')}
          className="flex min-h-11 items-center gap-1 rounded-xl px-2.5 text-slate-500 transition-colors hover:bg-slate-50 hover:text-purple-600"
        >
          <Globe className="h-4.5 w-4.5" />
          <span className="text-[12px] font-black uppercase tracking-wide">{current.short}</span>
          <ChevronDown
            className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')}
          />
        </button>

        {open && (
          // `end-0` rather than `right-0` so the menu stays inside the viewport
          // when the document flips to RTL.
          <ul
            role="listbox"
            aria-label={t('language.label')}
            className="absolute end-0 top-full z-50 mt-1 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.28)] animate-in fade-in slide-in-from-top-1"
          >
            {locales.map((entry) => (
              <li key={entry.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={entry.code === locale}
                  onClick={() => {
                    setLocale(entry.code);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex min-h-11 w-full items-center gap-2.5 px-3.5 text-start text-[13px] font-bold transition-colors',
                    entry.code === locale
                      ? 'bg-purple-50 text-purple-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  )}
                >
                  <span
                    className="flex h-6 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10.5px] font-black uppercase text-slate-500"
                    aria-hidden="true"
                  >
                    {entry.short}
                  </span>
                  <span className="min-w-0 flex-1 truncate" lang={entry.code}>
                    {entry.nativeLabel}
                  </span>
                  {entry.code === locale && <Check className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
        <Globe className="h-3.5 w-3.5" />
        {t('language.label')}
      </p>
      <div className="flex flex-wrap gap-2">
        {locales.map((entry) => (
          <button
            key={entry.code}
            type="button"
            onClick={() => setLocale(entry.code)}
            aria-pressed={entry.code === locale}
            lang={entry.code}
            className={cn(
              'flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-[13px] font-bold transition-colors',
              entry.code === locale
                ? 'border-purple-500 bg-purple-600 text-white'
                : 'border-slate-200 text-slate-600 hover:border-purple-200 hover:text-purple-600'
            )}
          >
            {entry.nativeLabel}
            {entry.code === locale && <Check className="h-3.5 w-3.5" />}
          </button>
        ))}
      </div>
    </div>
  );
}
