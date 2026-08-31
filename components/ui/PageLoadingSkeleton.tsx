import React from 'react';
import { cn } from '@/lib/utils';

export function PageLoadingSkeleton() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Navbar skeleton */}
      <div className="h-17 sm:h-18 border-b border-slate-100 flex items-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] mx-auto w-full flex items-center justify-between">
          <div className="w-32 h-6 rounded-lg shimmer" />
          <div className="hidden md:block w-96 h-10 rounded-full shimmer" />
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl shimmer" />
            <div className="w-10 h-10 rounded-xl shimmer" />
            <div className="w-10 h-10 rounded-xl shimmer" />
          </div>
        </div>
      </div>

      <div className="flex flex-1 max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8">
        {/* Sidebar skeleton */}
        <aside className="w-[280px] hidden lg:flex flex-col border-r border-slate-100 py-8 px-4 gap-6 shrink-0">
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="w-full h-10 rounded-xl shimmer" />
            ))}
          </div>
          <div className="pt-4 border-t border-slate-50 space-y-3">
             <div className="w-full h-10 rounded-xl shimmer" />
          </div>
          <div className="mt-4 w-full h-40 rounded-2xl shimmer" />
        </aside>

        {/* Main content skeleton */}
        <main className="flex-1 min-w-0 py-5 sm:py-8 lg:ps-8">
          <div className="space-y-8">
            {/* Breadcrumbs */}
            <div className="w-48 h-4 rounded shimmer" />

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="w-32 h-8 sm:h-10 rounded-lg shimmer" />
                <div className="w-64 h-4 rounded shimmer" />
              </div>
              <div className="w-32 h-10 rounded-2xl shimmer" />
            </div>

            {/* Grid of items */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="space-y-4">
                  <div className="aspect-square w-full rounded-[2rem] shimmer" />
                  <div className="space-y-2 px-2">
                    <div className="w-2/3 h-4 rounded shimmer" />
                    <div className="w-full h-3 rounded shimmer" />
                    <div className="w-1/3 h-5 rounded shimmer" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
