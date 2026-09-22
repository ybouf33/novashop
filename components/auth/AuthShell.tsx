'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, ShoppingBag } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';

interface AuthShellProps {
  title: string;
  subtitle: string;
  /** Shown under the form: the "no account yet?" / "already registered?" line. */
  footer: React.ReactNode;
  /** Selling points on the purple panel — hidden below `lg` to keep the fold short. */
  highlights: string[];
  children: React.ReactNode;
}

/**
 * Split-screen shell for `/login`, `/register` and `/forgot-password`.
 *
 * It renders neither `Navbar` nor `Footer` on purpose: an auth screen with the
 * full site chrome invites people to wander off mid-flow. On phones the purple
 * panel collapses into a compact header so the form is above the fold.
 */
export function AuthShell({
  title,
  subtitle,
  footer,
  highlights,
  children,
}: AuthShellProps) {
  const t = useT();
  const { settings } = useStoreSettings();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Brand panel */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#8155f5] via-[#8f5cf7] to-[#b183fa] px-4 py-6 sm:px-6 lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:px-12 lg:py-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.storeName}
                className="h-9 w-auto max-w-[130px] object-contain brightness-0 invert"
              />
            ) : (
              <>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                  <ShoppingBag className="h-4.5 w-4.5 text-white" />
                </span>
                <span className="text-lg font-black tracking-tight text-white">{settings.storeName}</span>
              </>
            )}
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11.5px] font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/25 lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('auth.backToStoreShort')}
          </Link>
        </div>

        {/* Selling points: desktop only — on a phone the form should be first */}
        <div className="relative z-10 hidden lg:block">
          <h2 className="text-[26px] font-black leading-tight tracking-tight text-white">
            {t('auth.brandPanelHeading')}
          </h2>
          <ul className="mt-6 space-y-3">
            {highlights.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25">
                  <Check className="h-3 w-3 text-white stroke-[3]" />
                </span>
                <span className="text-[13px] font-medium leading-relaxed text-purple-50">
                  {point}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 hidden text-[11.5px] font-medium text-purple-200 lg:block">
          {t('auth.brandPanelLegal', {
            privacy: (
              <Link href="/privacy" className="font-bold text-white hover:underline">
                {t('auth.privacyLink').toLowerCase()}
              </Link>
            ) as any
          })}
        </p>
      </div>

      {/* Form panel */}
      <main className="flex flex-1 items-start justify-center bg-white px-4 py-8 sm:px-6 lg:items-center lg:py-12">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 hidden items-center gap-1.5 text-[12.5px] font-bold text-slate-400 transition-colors hover:text-purple-600 lg:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('auth.backToStore')}
          </Link>

          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-slate-400">
            {subtitle}
          </p>

          <div className="mt-6">{children}</div>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-[12.5px] font-medium text-slate-400">
            {footer}
          </div>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------ form controls */

interface AuthFieldProps {
  label: string;
  htmlFor: string;
  /** Right-aligned extra, e.g. a "Forgot?" link next to the password label. */
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}

export function AuthField({ label, htmlFor, hint, error, children }: AuthFieldProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label
          htmlFor={htmlFor}
          className="text-[11.5px] font-black uppercase tracking-wider text-slate-500"
        >
          {label}
        </label>
        {hint}
      </div>
      {children}
      {error && (
        <p className="mt-1.5 text-[11.5px] font-bold text-rose-600">{error}</p>
      )}
    </div>
  );
}

/** Shared input styling so the three auth forms cannot drift apart. */
export const authInputClass =
  'min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-[13.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-300 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-50';

export const authInputErrorClass =
  'border-rose-300 focus:border-rose-400 focus:ring-rose-50';
