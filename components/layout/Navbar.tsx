'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Search, Heart, Bell, Menu, X } from 'lucide-react';
import { MobileDrawer } from './MobileDrawer';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSwitcher } from './LanguageSwitcher';
import { UserMenu } from './UserMenu';
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { useShop } from '@/context/ShopContext';
import type { TranslationKey } from '@/lib/i18n/dictionaries';
import { NOTIFICATIONS, unreadCount } from '@/lib/notifications';
import { cn } from '@/lib/utils';

interface NavbarProps {
  wishlistCount?: number;
  cartCount?: number;
  onOpenCart?: () => void;
  minimal?: boolean;
}

/** Secondary nav. Every entry is a real route — no in-page anchors. */
const NAV_ITEMS: { name: string; key: TranslationKey; href: string; badge: string | null }[] = [
  { name: 'Home', key: 'nav.home', href: '/', badge: null },
  { name: 'All Products', key: 'nav.products', href: '/products', badge: null },
  { name: 'Categories', key: 'nav.categories', href: '/categories', badge: null },
  { name: 'Deals', key: 'nav.deals', href: '/deals', badge: 'Hot' },
  { name: 'New Arrivals', key: 'nav.newArrivals', href: '/new-arrivals', badge: null },
  { name: 'Best Sellers', key: 'nav.bestSellers', href: '/best-sellers', badge: null },
  { name: 'Brands', key: 'nav.brands', href: '/brands', badge: null },
  { name: 'Collections', key: 'nav.collections', href: '/collections', badge: null },
  { name: 'Blog', key: 'nav.blog', href: '/blog', badge: null },
];

export function Navbar({ wishlistCount: propWishlistCount, cartCount: propCartCount, onOpenCart, minimal = false }: NavbarProps) {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const t = useT();
  const { settings } = useStoreSettings();
  const { wishlistCount: ctxWishlistCount } = useWishlist();
  const { cartCount: ctxCartCount } = useShop();

  const wishlistCount = ctxWishlistCount;
  const cartCount = propCartCount !== undefined ? propCartCount : ctxCartCount;

  const QUICK_SEARCHES = [
    t('category.Shoes' as any),
    t('category.Electronics' as any),
    t('nav.bestSellers'),
    t('nav.deals'),
    t('nav.newArrivals')
  ];

  /**
   * Which actions the bar shows depends on the session: an account has a
   * wishlist and notifications, a guest has neither.
   */
  const { user } = useCustomerAuth();
  const signedIn = user != null;
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!signedIn) {
        setUnread(0);
        return;
    }
    async function loadUnread() {
        try {
            const res = await fetch('/api/customer/notifications');
            const data = await res.json();
            if (data.notifications) {
                setUnread(data.notifications.filter((n: any) => !n.read).length);
            }
        } catch {}
    }
    void loadUnread();
  }, [signedIn, pathname]); // Re-fetch on sign in or route change

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  // Show/hide subnav bar on scroll with smooth directional logic
  const [showOptionsBar, setShowOptionsBar] = useState(true);
  const [isScrolledPastTop, setIsScrolledPastTop] = useState(false);

  const lastScrollY = useRef(0);
  const scrollDelta = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY;
          const prevY = lastScrollY.current;
          const diff = currentY - prevY;

          // Check if scrolled past top margin
          setIsScrolledPastTop(currentY > 15);

          if (currentY <= 20) {
            // At the very top: always fully open
            setShowOptionsBar(true);
            scrollDelta.current = 0;
          } else if (diff > 4) {
            // Scrolling down with positive delta -> hide options bar
            scrollDelta.current = Math.min(scrollDelta.current + diff, 50);
            if (scrollDelta.current > 15) {
              setShowOptionsBar(false);
            }
          } else if (diff < -6) {
            // Scrolling up with negative delta -> reveal options bar smoothly
            scrollDelta.current = Math.max(scrollDelta.current + diff, -50);
            if (scrollDelta.current < -15) {
              setShowOptionsBar(true);
            }
          }

          lastScrollY.current = currentY;
          ticking.current = false;
        });
        ticking.current = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) mobileSearchRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const query = searchQuery.trim();
    setSearchOpen(false);
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
  };

  const isNavItemActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    /* The drawer is a sibling of the header, not a child: once scrolled, the
       header gets `backdrop-blur`, which would make it the containing block for
       the drawer's `fixed inset-0` and collapse it to the header's height. */
    <>
      <header
        className={`sticky top-0 z-50 w-full bg-white transition-[box-shadow,border-color,background-color] duration-300 ease-out font-sans ${
          isScrolledPastTop
            ? 'shadow-sm border-b border-slate-100 bg-white/98 backdrop-blur-md'
            : 'border-b border-slate-100 bg-white'
        }`}
      >
        <div className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8">

          {/* Main Top Header Bar (Logo, Search, Actions, Profile) */}
          <div className="flex items-center justify-between h-16 sm:h-18 gap-2 sm:gap-6 w-full transition-all duration-300">

            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink min-w-0 group">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.storeName}
                  className="h-8 sm:h-9 w-auto max-w-[140px] object-contain group-hover:opacity-90 transition-opacity"
                />
              ) : (
                <>
                  <ShoppingBag className="w-5.5 h-5.5 sm:w-6 sm:h-6 text-purple-600 stroke-[2.2] shrink-0 group-hover:scale-105 transition-transform" />
                  <span className="text-base sm:text-xl font-bold tracking-tight text-slate-900 truncate">
                    {settings.storeName}
                  </span>
                </>
              )}
            </Link>

            {/* Center-Right Search Bar: Pill shaped with search icon on the right */}
            <form onSubmit={submitSearch} className="hidden md:flex flex-1 max-w-xl mx-4 justify-end">
              <div className="relative w-full max-w-lg">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('ui.searchPlaceholder')}
                  className="w-full pl-5 pr-11 py-2.5 bg-white border border-slate-200 rounded-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-all shadow-xs"
                  aria-label={t('nav.search')}
                />
                <button
                  type="submit"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-700 hover:text-purple-600 transition-colors p-1"
                  aria-label={t('nav.search')}
                >
                  <Search className="w-4 h-4 stroke-[2.2]" />
                </button>
              </div>
            </form>

            {/* Right Action Icons & Profile */}
            <div className="flex items-center gap-1 sm:gap-4.5 shrink-0">
              {/* Mobile search toggle — the full input lives in a sheet below */}
              <button
                type="button"
                onClick={() => setSearchOpen((open) => !open)}
                className="md:hidden flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 active:bg-slate-100"
                aria-label={t('nav.search')}
                aria-expanded={searchOpen}
              >
                {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5 stroke-[2]" />}
              </button>

              <ThemeToggle />
              <LanguageSwitcher variant="compact" className="hidden sm:flex" />

              {/* Wishlist and notifications belong to an account, so they only
                  appear once you are signed in. The bag is always there — you can
                  fill it as a guest and sign in at checkout. */}
              {signedIn && (
                <Link
                  href="/profile/wishlist"
                  className="relative hidden sm:flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:text-purple-600 transition-colors"
                  aria-label={t('nav.wishlist')}
                >
                  <Heart className="w-5 h-5 stroke-[2]" />
                  {wishlistCount > 0 && (
                    <span title={String(wishlistCount)} className="absolute top-1 end-1 min-w-[17px] h-[17px] px-1 bg-purple-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-xs leading-none">
                      {wishlistCount > 99 ? '...' : wishlistCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Shopping Bag / Cart Icon with Vibrant Badge */}
              <Link
                href="/bag"
                onClick={onOpenCart}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:text-purple-600 transition-colors"
                aria-label={t('nav.bag')}
              >
                <ShoppingBag className="w-5 h-5 stroke-[2]" />
                {cartCount > 0 && (
                  <span title={String(cartCount)} className="absolute top-1 end-1 min-w-[17px] h-[17px] px-1 bg-[#6e4cf0] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-xs animate-in zoom-in-50 duration-200 leading-none">
                    {cartCount > 99 ? '...' : cartCount}
                  </span>
                )}
              </Link>

              <Link
                href="/notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:text-purple-600 transition-colors"
                aria-label={t('nav.notifications')}
              >
                <Bell className="w-5 h-5 stroke-[2]" />
                {unread > 0 && (
                  <span className="absolute top-1 end-1 min-w-[17px] h-[17px] px-1 bg-[#ff3366] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-xs leading-none">
                    {unread > 99 ? '...' : unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>

              {/* Signed in: initials, first name and the account menu.
                  Signed out: one "Sign in" button that returns you here. */}
              <UserMenu className="ms-1" />

              {/* Mobile Menu Toggle Button — the sidebar is hidden below `lg` */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 active:bg-slate-100"
                aria-label={t('nav.menu')}
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>

          </div>

          {/* Mobile search sheet */}
          {searchOpen && (
            <div className="md:hidden pb-4 animate-in fade-in slide-in-from-top-1 duration-200">
              <form onSubmit={submitSearch} className="relative">
                <input
                  ref={mobileSearchRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('ui.searchPlaceholder')}
                  className="w-full min-h-11 pl-4 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                  aria-label={t('nav.search')}
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-xl text-purple-600"
                  aria-label={t('nav.search')}
                >
                  <Search className="w-4 h-4 stroke-[2.4]" />
                </button>
              </form>
              <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
                {QUICK_SEARCHES.map((term) => (
                  <Link
                    key={term}
                    href={`/search?q=${encodeURIComponent(term)}`}
                    onClick={() => setSearchOpen(false)}
                    className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[12px] font-bold text-slate-600 active:bg-slate-100"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Secondary Options Navigation Bar with ultra-smooth grid expansion/collapse */}
          {!minimal && !signedIn && (
            <div
              className="grid transition-[grid-template-rows,opacity,padding] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]"
              style={{
                gridTemplateRows: showOptionsBar ? '1fr' : '0fr',
                opacity: showOptionsBar ? 1 : 0,
                paddingBottom: showOptionsBar ? '0.75rem' : '0rem',
              }}
            >
              <div className="overflow-hidden">
                {/* Scrolls horizontally on phones instead of wrapping or clipping. */}
                <nav className="flex items-center gap-5 md:gap-8 pt-0.5 text-sm overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 md:overflow-visible">
                  {NAV_ITEMS.map((item) => {
                    const isActive = isNavItemActive(item.href);
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-colors',
                          isActive
                            ? 'text-purple-600 font-semibold'
                            : 'text-slate-600 hover:text-slate-900 font-medium'
                        )}
                      >
                        <span>{t(item.key)}</span>
                        {item.badge && (
                          <span className="px-2 py-0.5 text-[10px] font-bold text-white bg-[#ff3366] rounded-full shadow-xs">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </div>
          )}

        </div>
      </header>

      <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </>
  );
}
