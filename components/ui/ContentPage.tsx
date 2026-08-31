'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useShop } from '@/context/ShopContext';

export interface ContentSection {
  /** DOM id used by the table of contents anchor. */
  id: string;
  label: string;
}

interface ContentPageProps {
  title: string;
  subtitle: string;
  /** Small label above the title, e.g. "Customer Service". */
  eyebrow?: string;
  breadcrumb?: string;
  icon?: LucideIcon;
  /** Right side of the hero band — a search box, a form, a stat row. */
  hero?: React.ReactNode;
  /** Renders a sticky table of contents at `lg` and a scrolling chip row below it. */
  sections?: ContentSection[];
  /** Freshness line for policy pages. */
  updatedAt?: string;
  /** Narrower measure for long prose; wider for card grids. */
  width?: 'prose' | 'wide';
  children: React.ReactNode;
}

/**
 * Shell for informational pages (help, shipping, returns, careers, legal, blog).
 * These maintain their own full-width layout (no site sidebar).
 */
export function ContentPage({
  title,
  subtitle,
  eyebrow,
  breadcrumb,
  icon: Icon,
  hero,
  sections = [],
  updatedAt,
  width = 'wide',
  children,
}: ContentPageProps) {
  const { cartCount, wishlistCount } = useShop();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      {/* Hero band */}
      <header className="relative overflow-hidden bg-gradient-to-r from-[#8155f5] via-[#8f5cf7] to-[#b183fa]">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-radial from-white/12 to-transparent" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-white/5 blur-3xl" />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          {/* Breadcrumbs */}
          <nav className="mb-4 flex items-center gap-2 text-[11.5px] font-bold text-purple-100">
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="truncate text-white">{breadcrumb ?? title}</span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <div className="min-w-0 max-w-xl">
              {eyebrow && (
                <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white backdrop-blur-sm">
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  {eyebrow}
                </p>
              )}
              <h1 className="animate-in fade-in slide-in-from-bottom-2 duration-500 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl lg:text-[34px]">
                {title}
              </h1>
              <p className="animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100 fill-mode-backwards mt-2 text-[13px] font-medium leading-relaxed text-purple-100 sm:text-sm">
                {subtitle}
              </p>
              {updatedAt && (
                <p className="mt-3 text-[11.5px] font-bold text-purple-200">
                  Last updated {updatedAt}
                </p>
              )}
            </div>

            {hero && <div className="w-full shrink-0 lg:max-w-md">{hero}</div>}
          </div>
        </div>
      </header>

      {/* Section chips */}
      {sections.length > 0 && (
        <nav
          aria-label="Page sections"
          className="sticky top-17 z-30 border-b border-slate-100 bg-white/90 backdrop-blur-md sm:top-18 lg:hidden"
        >
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-3">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="shrink-0 rounded-full border border-slate-200 px-3.5 py-1.5 text-[12px] font-bold text-slate-600 transition-colors active:bg-slate-50"
              >
                {section.label}
              </a>
            ))}
          </div>
        </nav>
      )}

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-8 sm:px-6 sm:py-11 lg:px-8">
        <div className={cn('flex gap-10', sections.length > 0 && 'lg:gap-14')}>
          {/* Sticky table of contents */}
          {sections.length > 0 && (
            <aside className="hidden w-[200px] shrink-0 lg:block">
              <div className="sticky top-24">
                <p className="mb-3 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  On this page
                </p>
                <ul className="space-y-1 border-l border-slate-100">
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-[12.5px] font-bold text-slate-500 transition-colors hover:border-purple-600 hover:text-purple-600"
                      >
                        {section.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}

          <div className={cn('min-w-0 flex-1', width === 'prose' && 'max-w-3xl')}>{children}</div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export function ContentSectionBlock({
  id,
  title,
  description,
  children,
  className,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn('scroll-mt-32 pt-2 first:pt-0', className)}>
      <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">{title}</h2>
      {description && (
        <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-slate-400">
          {description}
        </p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function LegalBody({
  clauses,
}: {
  clauses: { heading: string; body: (string | string[])[] }[];
}) {
  return (
    <div className="space-y-9">
      {clauses.map((clause, index) => (
        <section
          key={clause.heading}
          id={`clause-${index + 1}`}
          className="scroll-mt-32"
        >
          <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
            <span className="mr-2 text-purple-600">{index + 1}.</span>
            {clause.heading}
          </h2>
          <div className="mt-2.5 space-y-3">
            {clause.body.map((block, blockIndex) =>
              Array.isArray(block) ? (
                <ul key={blockIndex} className="space-y-1.5 pl-1">
                  {block.map((point) => (
                    <li
                      key={point}
                      className="flex gap-2.5 text-[13px] font-medium leading-relaxed text-slate-500"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-300" />
                      {point}
                    </li>
                  ))}
                </ul>
              ) : (
                <p
                  key={blockIndex}
                  className="text-[13px] font-medium leading-relaxed text-slate-500"
                >
                  {block}
                </p>
              )
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
