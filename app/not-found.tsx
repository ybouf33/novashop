import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Flame,
  Grid3x3,
  HelpCircle,
  Home,
  Search,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Page not found — VegasTech',
  description: 'That page has moved or never existed. Search the catalog or pick up from a popular section.',
};

const DESTINATIONS = [
  { href: '/products', label: 'All products', hint: 'The full catalog', icon: Grid3x3 },
  { href: '/deals', label: "Today's deals", hint: 'Up to 70% off', icon: Flame },
  { href: '/categories', label: 'Categories', hint: 'Browse by department', icon: Tag },
  { href: '/new-arrivals', label: 'New arrivals', hint: 'Added this week', icon: Sparkles },
  { href: '/best-sellers', label: 'Best sellers', hint: 'What everyone is buying', icon: TrendingUp },
  { href: '/help', label: 'Help center', hint: 'Orders, returns, shipping', icon: HelpCircle },
];

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar minimal />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-24 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-32">
        <div className="mx-auto max-w-2xl text-center">
          {/* The numeral itself carries the page — no illustration to load. */}
          <p
            aria-hidden="true"
            className="bg-gradient-to-br from-purple-600 via-purple-500 to-fuchsia-500 bg-clip-text text-[88px] font-black leading-none tracking-tighter text-transparent sm:text-[128px]"
          >
            404
          </p>

          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            We couldn&apos;t find that page
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-sm font-medium leading-relaxed text-slate-500">
            The link may be out of date, or the product could have sold out and been
            retired. Everything below still works.
          </p>

          {/* A plain GET form, so search works even before JavaScript loads. */}
          <form action="/search" method="get" className="mx-auto mt-6 flex max-w-md gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
              <input
                type="search"
                name="q"
                placeholder="Search the catalog…"
                aria-label="Search products"
                className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-semibold text-slate-900 placeholder:font-medium placeholder:text-slate-400 transition-colors focus:border-purple-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="flex h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-purple-600 px-5 text-sm font-bold text-white transition-colors hover:bg-purple-700"
            >
              Search
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/"
              className="flex min-h-11 items-center gap-1.5 rounded-2xl border border-slate-200 px-4 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              <Home className="h-4 w-4" />
              Back to home
            </Link>
            <Link
              href="/stores"
              className="flex min-h-11 items-center gap-1.5 rounded-2xl border border-slate-200 px-4 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              <Store className="h-4 w-4" />
              Find a store
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-3xl sm:mt-12">
          <h2 className="mb-3 text-center text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
            Popular sections
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DESTINATIONS.map((destination) => {
              const Icon = destination.icon;
              return (
                <li key={destination.href}>
                  <Link
                    href={destination.href}
                    className="group flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-[0_8px_24px_-12px_rgba(124,58,237,0.35)]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 transition-colors group-hover:bg-purple-600 group-hover:text-white">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-black text-slate-900">
                        {destination.label}
                      </span>
                      <span className="block truncate text-[11.5px] font-medium text-slate-400">
                        {destination.hint}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-purple-600" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </main>

      <Footer />
    </div>
  );
}
