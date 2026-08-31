'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { ArrowRight, Search, Star, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';
import type { DbBrand } from '@/lib/db/queries';

export default function BrandsPage() {
  const { locale } = useLocale();
  const [brands, setBrands] = useState<DbBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadBrands() {
      setLoading(true);
      try {
        const res = await fetch(`/api/brands?locale=${encodeURIComponent(locale)}`);
        const data = await res.json();
        if (!cancelled && data.brands) {
          setBrands(data.brands);
        }
      } catch (err) {
        console.error('Failed to load brands from database:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadBrands();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.description && b.description.toLowerCase().includes(q))
    );
  }, [brands, query]);

  const featured = useMemo(() => brands.filter((b) => b.featured), [brands]);

  return (
    <SidebarPageLayout
      title="Brands"
      subtitle="Shop by the authentic labels and creators you already trust"
      actions={
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search brands..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-[13px] font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-all shadow-xs"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        </div>
      }
    >
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : (
        <>
          {/* Featured brands rail */}
          {featured.length > 0 && !query.trim() && (
            <section>
              <div className="space-y-1 mb-6">
                <div className="flex items-center gap-2 text-slate-900">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                  <h2 className="text-2xl font-black tracking-tight">Featured Brands</h2>
                </div>
                <p className="text-sm text-slate-400 font-medium">Our most shopped labels this season</p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {featured.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/products?brand=${encodeURIComponent(brand.name)}`}
                    className="group relative overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60"
                  >
                    <div
                      className={cn(
                        'absolute inset-x-0 top-0 h-24 bg-gradient-to-br opacity-70',
                        brand.accent || 'from-orange-100 to-rose-100'
                      )}
                    />
                    <div className="relative z-10">
                      <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center text-xl font-black text-slate-900 border border-slate-100 overflow-hidden">
                        {brand.logo ? (
                          <img src={brand.logo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          brand.name.charAt(0)
                        )}
                      </div>
                      <h3 className="mt-5 text-base font-black text-slate-900 group-hover:text-purple-600 transition-colors">
                        {brand.name}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-400 truncate">{brand.category}</p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500">
                          {brand.productCount > 0 ? `${brand.productCount} products` : 'Explore catalog'}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-purple-600" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* All brands */}
          <section className={cn('my-12', featured.length > 0 && !query.trim() && 'mt-16')}>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div className="space-y-1">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">All Brands</h2>
                <p className="text-sm text-slate-400 font-medium">
                  {filtered.length} {filtered.length === 1 ? 'brand' : 'brands'}
                  {query.trim() ? ` matching “${query.trim()}”` : ' available in our catalog'}
                </p>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-[2rem] border border-dashed border-slate-200 bg-slate-50/60 py-16 text-center">
                <p className="text-sm font-bold text-slate-900">No brands found</p>
                <p className="mt-1 text-[13px] text-slate-400 font-medium">
                  Try searching with a different keyword or category.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/products?brand=${encodeURIComponent(brand.name)}`}
                    className="group flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-4 transition-all hover:border-slate-200 hover:shadow-md"
                  >
                    <div
                      className={cn(
                        'w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br flex items-center justify-center text-base font-black text-slate-900 border border-slate-100 overflow-hidden',
                        brand.accent || 'from-orange-100 to-rose-100'
                      )}
                    >
                      {brand.logo ? (
                        <img src={brand.logo} alt="" className="w-full h-full object-cover" />
                      ) : (
                        brand.name.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13px] font-bold text-slate-900 truncate group-hover:text-purple-600 transition-colors">
                        {brand.name}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-400 truncate">{brand.category}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-[11px] font-bold text-slate-700">{brand.rating || '4.8'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </SidebarPageLayout>
  );
}
