'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * Admin navigation model + dark sidebar.
 *
 * The route list lives here and is re-exported for `AdminMobileNav` and
 * `AdminTopbar` (breadcrumbs), so there is exactly one place that knows the
 * admin route tree — the same arrangement the public `Sidebar` uses.
 */

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgePercent,
  Mail,
  Truck,
  ClipboardList,
  Shapes,
  Award,
  Image as ImageIcon,
  Boxes,
  FileText,
  LayoutDashboard,
  Layers,
  type LucideIcon,
  Megaphone,
  MessageSquareQuote,
  Newspaper,
  Package,
  Palette,
  Plug,
  Settings,
  Store,
  Users,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminNavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Rendered as a count pill; string so "12" and "New" both work. */
  badge?: string;
}

export interface AdminNavSection {
  title: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavSection[] = [
  {
    title: 'Store',
    items: [
      { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
      { name: 'Ameex', href: '/admin/ameex', icon: Truck },
      { name: 'Orders', href: '/admin/orders', icon: ClipboardList },
      { name: 'Products', href: '/admin/products', icon: Package },
      { name: 'Categories', href: '/admin/categories', icon: Shapes },
      { name: 'Brands', href: '/admin/brands', icon: Award },
      { name: 'Customers', href: '/admin/customers', icon: Users },
      { name: 'Discounts', href: '/admin/discounts', icon: BadgePercent },
      { name: 'Reviews', href: '/admin/reviews', icon: MessageSquareQuote },
      { name: 'Inventory', href: '/admin/inventory', icon: Boxes },
    ],
  },
  {
    title: 'Content',
    items: [
      { name: 'Store sections', href: '/admin/settings/home-sections', icon: Palette },
      { name: 'Collections', href: '/admin/collections', icon: Layers },
      { name: 'Pages', href: '/admin/content/pages', icon: FileText },
      { name: 'Blog', href: '/admin/content/blog', icon: Newspaper },
    ],
  },
  {
    title: 'Growth',
    items: [
      { name: 'Newsletter', href: '/admin/newsletter', icon: Mail },
      { name: 'Marketing', href: '/admin/marketing', icon: Megaphone },
      { name: 'Hero Slider', href: '/admin/settings/hero', icon: ImageIcon },
      { name: 'Promo Cards', href: '/admin/settings/promos', icon: Palette },
      { name: 'Top Deals Cards', href: '/admin/settings/top-deals', icon: Zap },
      { name: 'Integrations', href: '/admin/integrations', icon: Plug },
    ],
  },
  {
    title: 'System',
    items: [{ name: 'Settings', href: '/admin/settings', icon: Settings }],
  },
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV.flatMap((section) => section.items);

const ALL_HREFS = ADMIN_NAV_ITEMS.map((item) => item.href);

/**
 * Longest matching prefix wins, so `/admin/products/12` highlights **Products**
 * while `/admin` alone only matches the dashboard.
 */
export function resolveAdminActiveHref(pathname: string) {
  return ALL_HREFS.filter((href) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`)
  ).sort((a, b) => b.length - a.length)[0];
}

/** Human label for the current route — used by the topbar breadcrumb. */
export function adminRouteLabel(pathname: string) {
  const active = resolveAdminActiveHref(pathname);
  return ADMIN_NAV_ITEMS.find((item) => item.href === active)?.name ?? 'Admin';
}

export function AdminSidebar() {
  const at = useAdminTranslation();
  const pathname = usePathname() ?? '';
  const activeHref = resolveAdminActiveHref(pathname);

  const asideRef = useRef<HTMLElement>(null);
  const [stickyTop, setStickyTop] = useState(0);

  /**
   * "Sticky bottom" logic from the public storefront: if the sidebar is taller
   * than the viewport, it scrolls until its bottom edge is visible then stays
   * there. If shorter, it stays pinned to the top.
   */
  useEffect(() => {
    const element = asideRef.current;
    if (!element) return;

    const measure = () => {
      const overflow = element.offsetHeight - window.innerHeight;
      setStickyTop(overflow > 0 ? -overflow : 0);
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <aside
      ref={asideRef}
      style={{ top: stickyTop }}
      className="sticky self-start hidden w-[248px] shrink-0 flex-col bg-slate-900 lg:flex min-h-screen"
    >
      <div className="flex h-16 items-center gap-2.5 px-5 shrink-0">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-600 text-[13px] font-black text-white">
          N
        </span>
        <span className="text-[15px] font-black tracking-tight text-white">{at("VegasTech")}</span>
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-slate-300">
          {at("Admin")}</span>
      </div>

      <nav className="flex-1 px-3 pb-6">
        {ADMIN_NAV.map((section) => (
          <div key={section.title} className="mt-5 first:mt-1">
            <p className="px-3 pb-2 text-[9.5px] font-black uppercase tracking-[0.14em] text-slate-500">
              {at(section.title)}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.href}>
                  <AdminNavLink item={item} active={item.href === activeHref} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/5 p-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-bold text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <Store className="h-4 w-4" />
          {at("View storefront")}</Link>
      </div>
    </aside>
  );
}

export function AdminNavLink({
  item,
  active,
  onNavigate,
}: {
  item: AdminNavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const at = useAdminTranslation();
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-[12.5px] font-bold transition-colors',
        active
          ? 'bg-purple-600 text-white'
          : 'text-slate-400 hover:bg-white/5 hover:text-white'
      )}
    >
      <item.icon size={18} strokeWidth={1.8} aria-hidden="true" className={cn('shrink-0', active ? 'text-white' : 'text-slate-400 group-hover:text-white')} />
      <span className="flex-1 truncate">{at(item.name)}</span>
      {item.badge && (
        <span
          className={cn(
            'rounded-full px-1.5 py-0.5 text-[9.5px] font-black',
            active ? 'bg-white/25 text-white' : 'bg-slate-800 text-slate-300'
          )}
        >
          {item.badge}
        </span>
      )}
    </Link>
  );
}
