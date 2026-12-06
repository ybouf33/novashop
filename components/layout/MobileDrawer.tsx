'use client';

/**
 * Slide-in navigation sheet for viewports below `lg`, where the desktop
 * `Sidebar` is hidden. It renders the exact same destination lists exported by
 * `Sidebar.tsx`, so the two can't drift apart.
 */

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Headphones, LifeBuoy, Truck, X } from 'lucide-react';
import { NAV_ITEMS, USER_ITEMS, resolveActiveHref } from './Sidebar';
import { GuestPrompt } from './UserMenu';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import type { TranslationKey } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils';

const SUPPORT_ITEMS: { name: string; key: TranslationKey; icon: typeof LifeBuoy; href: string }[] = [
  { name: 'Help Center', key: 'footer.helpCenter', icon: LifeBuoy, href: '/help' },
  { name: 'Track Order', key: 'footer.trackOrder', icon: Truck, href: '/track' },
  { name: 'Contact Us', key: 'footer.contact', icon: Headphones, href: '/contact' },
];

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const pathname = usePathname() ?? '';
  const activeHref = resolveActiveHref(pathname);
  const t = useT();
  const { settings } = useStoreSettings();

  /** The account card and the account link list are session-dependent. */
  const { user } = useCustomerAuth();

  // Close on route change, so tapping a link doesn't leave the sheet open.
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Escape to close, and freeze the page behind the sheet.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const linkClasses = (isActive: boolean) =>
    cn(
      'flex min-h-11 items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors',
      isActive ? 'bg-purple-600 text-white' : 'text-slate-600 active:bg-slate-100'
    );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default bg-slate-900/45 backdrop-blur-[2px]"
            aria-label="Close menu"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="absolute inset-y-0 left-0 flex w-[86%] max-w-[330px] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <Link href="/" className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-purple-600 text-sm font-black text-white">
                  {settings.storeName[0]}
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900">{settings.storeName}</span>
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="-mr-1 flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 active:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              {/* Signed in: the real account, with initials instead of a stock
                  photo. Signed out: the sign-in / create-account pair. */}
              {user ? (
                <Link
                  href="/profile"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-[1.25rem] bg-slate-50 p-3 active:bg-slate-100"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-[13px] font-black text-white ring-1 ring-purple-100">
                    {user.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-black text-slate-900">{user.name}</p>
                    <p className="truncate text-[11px] font-medium text-slate-400">{user.email}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 rtl:rotate-180" />
                </Link>
              ) : (
                <GuestPrompt onNavigate={onClose} />
              )}

              <p className="mt-6 mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                {t('footer.shop')}
              </p>
              <ul className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const isActive = item.href === activeHref;
                  const label = (!user && item.key === 'nav.home') ? t('nav.backToHome') : t(item.key);

                  return (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={isActive ? 'page' : undefined}
                        className={linkClasses(isActive)}
                      >
                        <span className="flex items-center gap-3">
                          <item.icon
                            className={cn('h-5 w-5', isActive ? 'text-white' : 'text-slate-400')}
                          />
                          <span className="text-sm font-bold tracking-tight">{label}</span>
                        </span>
                        {item.badge && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-bold',
                              isActive ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'
                            )}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* Hidden for guests: every one of these routes redirects to
                  `/login`, so offering them would only lead to a bounce. */}
              {user && (
                <>
                  <p className="mt-6 mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {t('nav.account')}
                  </p>
                  <ul className="space-y-0.5">
                    {USER_ITEMS.map((item) => {
                      const isActive = item.href === activeHref;
                      return (
                        <li key={item.name}>
                          <Link
                            href={item.href}
                            onClick={onClose}
                            aria-current={isActive ? 'page' : undefined}
                            className={linkClasses(isActive)}
                          >
                            <span className="flex items-center gap-3">
                              <item.icon
                                className={cn('h-5 w-5', isActive ? 'text-white' : 'text-slate-400')}
                              />
                              <span className="text-sm font-bold tracking-tight">{t(item.key)}</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              <p className="mt-6 mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                {t('footer.customerService')}
              </p>
              <ul className="space-y-0.5 pb-4">
                {SUPPORT_ITEMS.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={isActive ? 'page' : undefined}
                        className={linkClasses(isActive)}
                      >
                        <span className="flex items-center gap-3">
                          <item.icon
                            className={cn('h-5 w-5', isActive ? 'text-white' : 'text-slate-400')}
                          />
                          <span className="text-sm font-bold tracking-tight">{t(item.key)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-3 border-t border-slate-100 p-4 pb-safe">
              {/* Language and theme live here on phones: the navbar shows them
                  only from `sm` up so the top bar stays uncluttered. */}
              <div className="flex items-center gap-2">
                <LanguageSwitcher className="min-w-0 flex-1" />
                <ThemeToggle />
              </div>
              <Link
                href="/deals"
                onClick={onClose}
                className="relative flex items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 px-4 py-3.5 text-white"
              >
                <span className="text-start">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-purple-100">
                    {t('sidebar.summerSale')}
                  </span>
                  <span className="block text-sm font-black">{t('sidebar.upTo50')}</span>
                </span>
                <ChevronRight className="h-5 w-5 rtl:rotate-180" />
              </Link>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
