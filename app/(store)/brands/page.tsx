'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { ArrowRight, Search, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Brand {
  name: string;
  category: string;
  products: number;
  rating: number;
  accent: string;
  featured?: boolean;
}

const BRANDS: Brand[] = [
  { name: 'Nike', category: 'Footwear & Sportswear', products: 428, rating: 4.8, accent: 'from-orange-100 to-rose-100', featured: true },
  { name: 'Apple', category: 'Electronics', products: 196, rating: 4.9, accent: 'from-slate-100 to-slate-200', featured: true },
  { name: 'Adidas', category: 'Footwear & Sportswear', products: 385, rating: 4.7, accent: 'from-sky-100 to-indigo-100', featured: true },
  { name: 'Chanel', category: 'Beauty & Fragrance', products: 142, rating: 4.8, accent: 'from-neutral-100 to-stone-200', featured: true },
  { name: 'Coach', category: 'Bags & Accessories', products: 219, rating: 4.6, accent: 'from-amber-100 to-orange-100' },
  { name: 'Dior', category: 'Beauty & Fragrance', products: 173, rating: 4.8, accent: 'from-purple-100 to-fuchsia-100' },
  { name: 'Gentle Monster', category: 'Eyewear', products: 88, rating: 4.7, accent: 'from-zinc-100 to-slate-200' },
  { name: 'Ninja', category: 'Home & Kitchen', products: 134, rating: 4.6, accent: 'from-teal-100 to-emerald-100' },
  { name: 'Samsung', category: 'Electronics', products: 311, rating: 4.7, accent: 'from-blue-100 to-cyan-100' },
  { name: 'Sony', category: 'Electronics & Audio', products: 264, rating: 4.8, accent: 'from-indigo-100 to-violet-100' },
  { name: 'The Ordinary', category: 'Skincare', products: 97, rating: 4.5, accent: 'from-lime-100 to-emerald-100' },
  { name: 'Zara', category: 'Fashion', products: 502, rating: 4.4, accent: 'from-rose-100 to-pink-100' },
];

export default function BrandsPage() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BRANDS;
    return BRANDS.filter(
      (b) => b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
    );
  }, [query]);

  const featured = BRANDS.filter((b) => b.featured);

  return (
    <SidebarPageLayout
      title="Brands"
      subtitle="Shop by the labels you already trust"
      actions={
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search brands..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-[13px] font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-all shadow-sm"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        </div>
      }
    >
      {/* Featured brands */}
      <section>
        <div className="space-y-1 mb-6">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Featured Brands</h2>
          <p className="text-sm text-slate-400 font-medium">Our most shopped labels this season</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((brand) => (
            <Link
              key={brand.name}
              href="/products"
              className="group relative overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60"
            >
              <div
                className={cn(
                  'absolute inset-x-0 top-0 h-24 bg-gradient-to-br opacity-70',
                  brand.accent
                )}
              />
              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center text-xl font-black text-slate-900">
                  {brand.name.charAt(0)}
                </div>
                <h3 className="mt-5 text-base font-black text-slate-900 group-hover:text-purple-600 transition-colors">
                  {brand.name}
                </h3>
                <p className="text-[11px] font-medium text-slate-400">{brand.category}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500">{brand.products} products</span>
                  <ArrowRight className="w-4 h-4 text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-purple-600" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* All brands */}
      <section className="my-16">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">All Brands</h2>
            <p className="text-sm text-slate-400 font-medium">
              {filtered.length} {filtered.length === 1 ? 'brand' : 'brands'}
              {query.trim() ? ` matching “${query.trim()}”` : ' available'}
            </p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-slate-200 bg-slate-50/60 py-16 text-center">
            <p className="text-sm font-bold text-slate-900">No brands found</p>
            <p className="mt-1 text-[13px] text-slate-400 font-medium">
              Try a different name or category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((brand) => (
              <Link
                key={brand.name}
                href="/products"
                className="group flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-4 transition-all hover:border-slate-200 hover:shadow-md"
              >
                <div
                  className={cn(
                    'w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br flex items-center justify-center text-base font-black text-slate-900',
                    brand.accent
                  )}
                >
                  {brand.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[13px] font-bold text-slate-900 truncate group-hover:text-purple-600 transition-colors">
                    {brand.name}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-400 truncate">{brand.category}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="text-[11px] font-bold text-slate-700">{brand.rating}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </SidebarPageLayout>
  );
}
