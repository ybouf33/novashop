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
      <div className="h-[72px] shrink-0 lg:hidden" aria-hidden="true" />

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-100/90 bg-white pb-safe shadow-[0_-4px_24px_-6px_rgba(15,23,42,0.08)] lg:hidden"
        aria-label="Primary"
      >
        {/* Subtle curved notch backing under the center floating button */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-4 bg-white rounded-t-full border-t border-slate-100/70 pointer-events-none" />

        <ul className="mx-auto flex max-w-md items-center justify-between h-[64px] px-2">
          {TABS.map((tab) => {
            const isCenterSearch = tab.name === 'Search';
            const isAccount = tab.name === 'Account';
            const guestAccount = isAccount && !signedIn;
            const href = guestAccount ? `/login?next=${encodeURIComponent(pathname || '/')}` : tab.href;
            const Icon = tab.icon;
            const label = tab.name === 'Bag' ? 'My Bag' : isAccount ? 'Account' : t(tab.key);
            const isActive = isCenterSearch
              ? pathname.startsWith('/search')
              : guestAccount
              ? pathname.startsWith('/login')
              : isTabActive(tab, pathname);
            const badge = tab.name === 'Bag' ? cartCount : isAccount && signedIn ? wishlistCount : 0;

            if (isCenterSearch) {
              return (
                <li key={tab.name} className="flex-1 flex justify-center">
                  <Link
                    href="/search"
                    aria-label="Search"
                    className="relative -top-4.5 flex items-center justify-center w-[54px] h-[54px] rounded-full bg-[#6e4cf0] text-white shadow-lg shadow-purple-600/35 border-[3.5px] border-white active:scale-95 hover:bg-purple-700 transition-transform"
                  >
                    <Search className="w-6 h-6 text-white stroke-[2.4]" />
                  </Link>
                </li>
              );
            }

            return (
              <li key={tab.name} className="flex-1">
                <Link
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative flex h-[64px] flex-col items-center justify-center gap-1 px-1 transition-colors select-none',
                    isActive ? 'text-[#6e4cf0]' : 'text-slate-500 active:text-slate-700'
                  )}
                >
                  {/* Top active indicator line */}
                  {isActive && (
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-[#6e4cf0]" />
                  )}

                  <span className="relative flex items-center justify-center">
                    <Icon
                      className={cn(
                        'h-[23px] w-[23px] transition-transform',
                        isActive ? 'text-[#6e4cf0] stroke-[2.3]' : 'text-[#64748b] stroke-[1.85]'
                      )}
                    />
                    {badge > 0 && (
                      <span
                        title={String(badge)}
                        className="absolute -top-1.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#f43f5e] px-1 text-[10px] font-black text-white leading-none shadow-xs"
                      >
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>

                  <span
                    className={cn(
                      'max-w-full truncate text-[11px] leading-none',
                      isActive ? 'font-black text-[#6e4cf0]' : 'font-semibold text-[#64748b]'
                    )}
                  >
                    {label}
                  </span>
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
