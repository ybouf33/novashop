'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  LayoutGrid,
  Tag,
  Sparkles,
  Star,
  ShoppingBag,
  Layers,
  ClipboardList,
  Heart,
  Ticket,
  MapPin,
  Settings,
  Headphones,
  LogIn,
  UserPlus,
  Sun,
  ChevronRight,
  Newspaper,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { useT } from '@/context/LocaleContext';
import type { TranslationKey } from '@/lib/i18n/dictionaries';
import { motion } from 'motion/react';
import { IOS_SPRING } from '@/components/motion/IosMotion';
import { cn } from '@/lib/utils';

export interface NavItem {
  name: string;
  /** Translation key; `name` stays as the English fallback and React key. */
  key: TranslationKey;
  icon: LucideIcon;
  href: string;
  badge?: string;
}

/** Exported so `MobileDrawer` renders the same destinations without duplicating them. */
export const NAV_ITEMS: NavItem[] = [
  { name: 'Home', key: 'nav.home', icon: Home, href: '/' },
  { name: 'All Products', key: 'nav.products', icon: ShoppingBag, href: '/products' },
  { name: 'Categories', key: 'nav.categories', icon: LayoutGrid, href: '/categories' },
  { name: 'Deals', key: 'nav.deals', icon: Tag, href: '/deals', badge: 'Hot' },
  { name: 'New Arrivals', key: 'nav.newArrivals', icon: Sparkles, href: '/new-arrivals' },
  { name: 'Best Sellers', key: 'nav.bestSellers', icon: Star, href: '/best-sellers' },
  { name: 'Brands', key: 'nav.brands', icon: ShoppingBag, href: '/brands' },
  { name: 'Collections', key: 'nav.collections', icon: Layers, href: '/collections' },
  { name: 'Blog', key: 'nav.blog', icon: Newspaper, href: '/blog' },
];

/** The signed-in shopper's destinations. Every one is behind `requireCustomer`. */
export const USER_ITEMS: NavItem[] = [
  { name: 'My Orders', key: 'nav.orders', icon: ClipboardList, href: '/profile/orders' },
  { name: 'Wishlist', key: 'nav.wishlist', icon: Heart, href: '/profile/wishlist' },
  { name: 'Coupons', key: 'nav.coupons', icon: Ticket, href: '/profile/coupons' },
  { name: 'Addresses', key: 'nav.addresses', icon: MapPin, href: '/profile/addresses' },
  { name: 'Account Settings', key: 'nav.account', icon: Settings, href: '/profile' },
];

const ALL_HREFS = [...NAV_ITEMS, ...USER_ITEMS].map((item) => item.href);

/**
 * Height of the sticky navbar (`h-17 sm:h-18` plus its bottom border), which is
 * how far down the sidebar has to pin so it never slides underneath it.
 */
const NAV_OFFSET = 73;

/**
 * Resolves the single nav entry that matches the current route. The longest
 * match wins so `/profile/orders` highlights "My Orders" and not the shorter
 * "/profile" ("Account Settings") entry.
 */
export function resolveActiveHref(pathname: string) {
  return ALL_HREFS.filter((href) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
  ).sort((a, b) => b.length - a.length)[0];
}

export function Sidebar() {
  const pathname = usePathname();
  const activeHref = resolveActiveHref(pathname ?? '');
  const t = useT();

  /** The account block is only useful once there is an account. */
  const { user } = useCustomerAuth();
  const { wishlistCount } = useWishlist();

  const asideRef = useRef<HTMLElement>(null);
  const [stickyTop, setStickyTop] = useState(NAV_OFFSET);

  /**
   * "Sticky bottom": the sidebar scrolls up with the page until its last item
   * reaches the bottom of the viewport, then freezes there while the feed keeps
   * scrolling. Plain `sticky top-…` can't do that — it would pin the sidebar
   * immediately and hide whatever didn't fit — so the offset is measured.
   *
   * Taller than the viewport → a negative `top` equal to the overflow, which is
   * exactly how far it has to travel before pinning. Shorter → it pins straight
   * under the navbar, as before.
   */
  useEffect(() => {
    const element = asideRef.current;
    if (!element) return;

    const measure = () => {
      const overflow = element.offsetHeight + NAV_OFFSET - window.innerHeight;
      setStickyTop(overflow > 0 ? NAV_OFFSET - overflow : NAV_OFFSET);
    };

    measure();

    // The height changes with the account block, the locale and the viewport.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const itemClasses = (isActive: boolean) =>
    cn(
      'relative flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors duration-200 group',
      isActive
        ? 'text-white'
        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
    );

  const iconClasses = (isActive: boolean) =>
    cn('w-5 h-5', isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600');

  return (
    <aside
      ref={asideRef}
      style={{ top: stickyTop }}
      /* `self-start` is what gives sticky room to work: stretched to the row's
         full height there would be nothing to travel. `min-h` keeps the right
         border running the full viewport so the divider never stops mid-page. */
      className="w-[280px] hidden lg:flex flex-col bg-white border-r border-slate-100 shrink-0 self-start sticky min-h-[calc(100vh-73px)]"
    >
      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-8 space-y-6">
        <div>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === activeHref;
              /** When guest, "Home" feels like "Back to Home" rather than just a tab. */
              const label = (!user && item.key === 'nav.home') ? t('nav.backToHome') : t(item.key);

              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={itemClasses(isActive)}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={IOS_SPRING}
                        className="absolute inset-0 rounded-xl bg-purple-600 shadow-md shadow-purple-200"
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-3">
                      <item.icon className={iconClasses(isActive)} />
                      <span className="text-sm font-semibold tracking-tight">{label}</span>
                    </div>
                    {item.badge && (
                      <span className="relative z-10 px-2 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Account destinations. Hidden for guests — each one redirects to
            `/login`, so showing them would only produce a bounce. */}
        {user ? (
          <div className="pt-2">
            <ul className="space-y-1">
              {USER_ITEMS.map((item) => {
                const isActive = item.href === activeHref;
                const isWishlist = item.href === '/profile/wishlist';
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={itemClasses(isActive)}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={IOS_SPRING}
                          className="absolute inset-0 rounded-xl bg-purple-600 shadow-md shadow-purple-200"
                        />
                      )}
                      <div className="relative z-10 flex items-center justify-between w-full">
                        <div className="flex items-center gap-3">
                          <item.icon className={iconClasses(isActive)} />
                          <span className="text-sm font-semibold tracking-tight">{t(item.key)}</span>
                        </div>
                        {isWishlist && wishlistCount > 0 && (
                          <span
                            title={String(wishlistCount)}
                            className="min-w-[18px] h-[18px] px-1 bg-purple-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none shadow-xs"
                          >
                            {wishlistCount > 99 ? '...' : wishlistCount}
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="pt-2 px-2 space-y-2">
            <Link
              href={`/login?next=${encodeURIComponent(pathname || '/')}`}
              className="flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2.5 text-[13px] font-bold text-purple-700 transition-colors hover:bg-purple-100"
            >
              <LogIn className="h-4 w-4 rtl:rotate-180" />
              {t('auth.signIn')}
            </Link>
            <Link
              href={`/register?next=${encodeURIComponent(pathname || '/')}`}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] font-bold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <UserPlus className="h-4 w-4" />
              {t('auth.signUp')}
            </Link>
          </div>
        )}

        {/* Special Offer Banner Card */}
        <div className="mt-4 px-2">
          <div className="relative bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl p-4 overflow-hidden shadow-lg shadow-purple-200/40 group">
            <div className="relative z-10 space-y-2 text-start">
              <span className="block text-[10px] font-bold text-purple-100 uppercase tracking-widest">
                {t('sidebar.specialOffer')}
              </span>
              <h4 className="text-white text-lg font-bold leading-tight">
                {t('sidebar.summerSale')} <br />
                {t('sidebar.upTo50')}
              </h4>
              <Link
                href="/deals"
                className="inline-block !bg-white !text-purple-700 text-[11px] font-bold px-4 py-1.5 rounded-full shadow-sm hover:!bg-purple-50 transition-colors"
              >
                {t('sidebar.shopNow')}
              </Link>
            </div>
            {/* Background floating icon */}
            <div className="pointer-events-none absolute -bottom-2 end-2 opacity-20 transform rotate-12 rtl:-rotate-12 group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-20 h-20 text-white" />
            </div>
          </div>
        </div>

        {/* Support Section */}
        <div className="px-2 py-6 space-y-4">
          <Link href="/contact" className="flex items-start gap-3 group">
            <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 group-hover:border-purple-200 transition-colors">
              <Headphones className="w-5 h-5 text-slate-400 group-hover:text-purple-500" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-slate-900">{t('sidebar.needHelp')}</p>
              <p className="text-[11px] text-slate-400 font-medium">{t('sidebar.supportCenter')}</p>
            </div>
          </Link>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl group cursor-pointer hover:bg-slate-100 transition-colors">
             <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                 <Sun className="w-4 h-4 text-slate-600" />
               </div>
               <span className="text-[13px] font-bold text-slate-900">{t('sidebar.lightMode')}</span>
             </div>
             <ChevronRight className="w-4 h-4 text-slate-400 rtl:rotate-180" />
          </div>
        </div>
      </nav>
    </aside>
  );
}
