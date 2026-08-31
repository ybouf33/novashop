'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';

interface SidebarPageLayoutProps {
  title: string;
  subtitle: string;
  /** Current-page label in the breadcrumb trail. Defaults to `title`. */
  breadcrumb?: string;
  /** Intermediate crumbs between Home and the current page, e.g. `Account`. */
  trail?: { label: string; href: string }[];
  /** Optional controls rendered on the right of the page header. */
  actions?: React.ReactNode;
  showNewsletter?: boolean;
  children: React.ReactNode;
}

/**
 * Shared layout for sidebar-driven pages.
 * Note: Navbar and Sidebar are now handled by the parent (store) layout
 * to ensure persistence and shimmer-only content changes.
 */
export function SidebarPageLayout({
  title,
  subtitle,
  breadcrumb,
  trail = [],
  actions,
  showNewsletter = true,
  children,
}: SidebarPageLayoutProps) {
  const t = useT();

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400 mb-3 sm:mb-4">
        <Link href="/" className="hover:text-purple-600 transition-colors">
          {t('nav.home') || 'Home'}
        </Link>
        {trail.map((crumb) => (
          <React.Fragment key={crumb.href}>
            <ChevronRight className="w-3 h-3 shrink-0 rtl:rotate-180 text-slate-300" />
            <Link href={crumb.href} className="hover:text-purple-600 transition-colors">
              {crumb.label}
            </Link>
          </React.Fragment>
        ))}
        <ChevronRight className="w-3 h-3 shrink-0 rtl:rotate-180 text-slate-300" />
        <span className="text-slate-900 font-semibold truncate max-w-[200px] sm:max-w-none">{breadcrumb ?? title}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight mb-1 sm:mb-2">
            {title}
          </h1>
          <p className="text-[12.5px] sm:text-sm text-slate-400 font-medium">{subtitle}</p>
        </div>
        {actions && <div className="shrink-0 flex items-center">{actions}</div>}
      </div>

      {children}

      {showNewsletter && <NewsletterBanner />}
    </div>
  );
}
