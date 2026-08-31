'use client';

import React from 'react';
import { CategoryDetailedGrid } from '@/components/categories/CategoryDetailedGrid';
import { BestDeals } from '@/components/shared/BestDeals';
import { TrustBadges } from '@/components/shared/TrustBadges';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { ChevronRight, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function CategoriesPage() {
  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-4">
        <Link href="/" className="hover:text-purple-600 cursor-pointer transition-colors">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-slate-900 font-semibold">Categories</span>
      </div>

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-2">
            Categories
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            Browse our wide range of products across all categories
          </p>
        </div>

        {/* Sort Dropdown Placeholder */}
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-slate-400 font-medium">Sort by:</span>
          <button className="flex items-center gap-8 px-4 py-2 bg-white border border-slate-100 rounded-xl font-bold text-slate-900 shadow-sm hover:border-slate-200 transition-all">
            <span>Popular</span>
            <ChevronRight className="w-4 h-4 rotate-90" />
          </button>
        </div>
      </div>

      {/* Detailed Categories Grid */}
      <CategoryDetailedGrid />

      {/* Promotional Banner */}
      <div className="my-12 relative rounded-[2rem] overflow-hidden bg-gradient-to-r from-purple-500 to-indigo-600 p-8 sm:p-12 shadow-xl shadow-purple-100">
         <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-md text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold text-white uppercase tracking-wider border border-white/20 mb-4">
                Limited Time Offer
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4 leading-tight">
                Big Deals on Top Categories! <span className="inline-block animate-pulse">✨</span>
              </h2>
              <p className="text-purple-100 text-sm sm:text-base font-medium mb-6">
                Don't miss out on amazing discounts across all categories. Limited stock available!
              </p>
              <button className="bg-white text-purple-700 px-6 py-3 rounded-full font-bold text-sm shadow-lg hover:bg-slate-50 transition-all flex items-center gap-2 mx-auto md:mx-0">
                <span>Shop Deals Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Visual assets */}
            <div className="flex items-center -space-x-8 sm:-space-x-12 opacity-90">
              <img
                src="https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=80&w=400"
                alt="Promo"
                className="w-48 h-48 sm:w-64 sm:h-64 object-cover rounded-2xl rotate-[-6deg] shadow-2xl border-4 border-white/20"
              />
              <img
                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400"
                alt="Promo"
                className="w-48 h-48 sm:w-64 sm:h-64 object-cover rounded-2xl rotate-[6deg] shadow-2xl border-4 border-white/20 mt-12"
              />
            </div>
         </div>

         {/* Background Decorative Blobs */}
         <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
         <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-400/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
      </div>

      {/* Best Selling Section */}
      <div className="mb-12">
         <BestDeals bare />
      </div>

      {/* Trust Badges */}
      <div className="mb-12">
        <TrustBadges bare />
      </div>

      {/* Newsletter */}
      <NewsletterBanner />
    </div>
  );
}
