'use client';

/**
 * Bottom tab bar for phones and small tablets. The desktop `Sidebar` is
 * `hidden lg:flex`, so below `lg` this plus `MobileDrawer` are the only way to
 * navigate.
 *
 * Mounted once in `app/layout.tsx` rather than per-page, so every storefront
 * route gets it. It renders its own bottom spacer so page footers clear the
 * fixed bar, and it hides itself on `/admin`, which has its own navigation.
 */

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, LogIn, Search, ShoppingBag, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';
import { useShop } from '@/context/ShopContext';
import { useWishlist } from '@/context/WishlistContext';
import type { TranslationKey } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils';

interface Tab {
  name: string;
  key: TranslationKey;
  href: string;
  icon: LucideIcon;
  /** Routes that should light this tab up, beyond an exact href match. */
  matches?: string[];
  exact?: boolean;
}

const TABS: Tab[] = [
  { name: 'Home', key: 'nav.home', href: '/', icon: Home, exact: true },
  {
    name: 'Shop',
    key: 'footer.shop',
    href: '/products',
    icon: LayoutGrid,
    matches: ['/categories', '/collections', '/products', '/deals', '/new-arrivals', '/best-sellers', '/brands'],
  },
  { name: 'Search', key: 'nav.search', href: '/search', icon: Search },
  {
    name: 'Bag',
    key: 'nav.bag',
    href: '/bag',
    icon: ShoppingBag,
    matches: ['/bag', '/checkout', '/order-confirmation'],
  },
  {
    name: 'Account',
    key: 'nav.account',
    href: '/profile',
    icon: User,
    matches: ['/profile', '/notifications'],
  },
];

function isTabActive(tab: Tab, pathname: string) {
  if (tab.exact) return pathname === tab.href;
  if (pathname === tab.href || pathname.startsWith(`${tab.href}/`)) return true;
  if (tab.matches?.some((match) => pathname === match || pathname.startsWith(`${match}/`))) {
    return true;
  }
  return false;
}

interface MobileTabBarProps {
  cartCount?: number;
  wishlistCount?: number;
}

export function MobileTabBar({ cartCount: propCartCount, wishlistCount: propWishlistCount }: MobileTabBarProps) {
  const pathname = usePathname() ?? '';
  const t = useT();
  const { user } = useCustomerAuth();
  const { cartCount: shopCartCount } = useShop();
  const { wishlistCount: ctxWishlistCount } = useWishlist();
  const cartCount = propCartCount ?? shopCartCount;
  const wishlistCount = propWishlistCount ?? ctxWishlistCount;
  const signedIn = user != null;

  // The admin panel ships its own mobile navigation.
  if (pathname.startsWith('/admin')) return null;

  return (
    <>
      {/* Spacer so footers and page bottoms aren't hidden behind the bar. */}
      <div className="h-[68px] shrink-0 lg:hidden" aria-hidden="true" />

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-100 bg-white/95 backdrop-blur-lg pb-safe shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.15)] lg:hidden"
        aria-label="Primary"
      >
        <ul className="mx-auto flex max-w-md items-stretch">
          {TABS.map((tab) => {
            const isAccount = tab.name === 'Account';
            /**
             * The account tab is the guest's way in: signed out it becomes
             * "Sign in" and points at the form, which then returns them here.
             */
            const guestAccount = isAccount && !signedIn;
            const href = guestAccount ? `/login?next=${encodeURIComponent(pathname || '/')}` : tab.href;
            const Icon = guestAccount ? LogIn : tab.icon;
            const label = guestAccount ? t('auth.signIn') : t(tab.key);
            const isActive = guestAccount ? pathname.startsWith('/login') : isTabActive(tab, pathname);
            // A guest has no wishlist, so no count to show.
            const badge = tab.name === 'Bag' ? cartCount : isAccount && signedIn ? wishlistCount : 0;

            return (
              <li key={tab.name} className="flex-1">
                <Link
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 pb-1.5 transition-colors',
                    isActive ? 'text-purple-600' : 'text-slate-400 active:text-slate-600'
                  )}
                >
                  <span className="relative">
                    <Icon
                      className={cn(
                        'h-[22px] w-[22px]',
                        isActive && 'stroke-[2.4]',
                        guestAccount && 'rtl:rotate-180'
                      )}
                    />
                    {badge > 0 && (
                      <span title={String(badge)} className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-purple-600 px-1 text-[9px] font-bold text-white leading-none">
                        {badge > 99 ? '...' : badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'max-w-full truncate text-[10px] leading-none',
                      isActive ? 'font-black' : 'font-bold'
                    )}
                  >
                    {label}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-purple-600" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export default MobileTabBar;
