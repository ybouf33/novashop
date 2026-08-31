'use client';

import React from 'react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { Trophy, Sparkles, ChevronRight } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';

const JUST_DROPPED: Product[] = [
  { id: 101, title: 'Nike Dunk Low Retro', category: 'Panda Black/White', price: 115.0, rating: 4.8, reviews: 142, image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=85&w=600' },
  { id: 102, title: 'Aesop Resurrection', category: 'Aromatique Hand Balm', price: 33.0, rating: 4.9, reviews: 98, image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=85&w=600' },
  { id: 103, title: 'Apple AirPods Max', category: 'Space Gray', price: 479.0, rating: 4.7, reviews: 310, image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&q=85&w=600' },
  { id: 104, title: 'Le Labo Santal 33', category: 'Eau de Parfum 50ml', price: 230.0, rating: 4.9, reviews: 204, image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=85&w=600' },
  { id: 105, title: 'Sony WF-C700N', category: 'Noise Cancelling', price: 99.0, rating: 4.6, reviews: 87, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=85&w=600' },
  { id: 106, title: 'Woven Tote Bag', category: 'Natural Straw', price: 78.0, rating: 4.7, reviews: 51, image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&q=85&w=600' },
];

const THIS_MONTH: Product[] = [
  { id: 107, title: 'Ceramic Table Lamp', category: 'Warm White', price: 89.0, rating: 4.5, reviews: 24, image: 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&q=85&w=600' },
  { id: 108, title: 'Retro Round Sunglasses', category: 'Tortoise Shell', price: 145.0, rating: 4.6, reviews: 38, image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=85&w=600' },
  { id: 109, title: 'iPhone 15 Pro', category: 'Blue Titanium', price: 1099.0, rating: 4.9, reviews: 402, image: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba3f21?auto=format&fit=crop&q=85&w=600' },
  { id: 110, title: 'Cold Brew Coffee Maker', category: '1.5L Glass', price: 45.0, rating: 4.4, reviews: 61, image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&q=85&w=600' },
  { id: 111, title: 'Adidas Samba OG', category: 'Cloud White', price: 100.0, rating: 4.8, reviews: 176, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=85&w=600' },
  { id: 112, title: 'Structured Shoulder Bag', category: 'Espresso Brown', price: 189.0, rating: 4.7, reviews: 29, image: 'https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=85&w=600' },
];

export default function NewArrivalsPage() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();

  const handleAddToBag = (p: Product) => {
    addToCart(p as any, p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  return (
    <SidebarPageLayout
      title="New Arrivals"
      subtitle="Fresh drops added to the catalog every week"
      actions={
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-slate-400 font-bold">Sort by:</span>
          <button className="flex items-center gap-8 px-4 py-2 bg-white border border-slate-100 rounded-2xl font-black text-slate-900 shadow-sm hover:border-slate-200 transition-all">
            <span>Newest First</span>
            <ChevronRight className="w-4 h-4 rotate-90" />
          </button>
        </div>
      }
    >
      {/* Highlight banner */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#4f46e5] via-[#6d5cf6] to-[#a78bfa] px-6 sm:px-9 lg:px-10 py-8 shadow-lg shadow-indigo-100">
        <div className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold text-white uppercase tracking-wider border border-white/20">
            <Sparkles className="w-3 h-3" />
            Just Landed
          </div>
          <h2 className="text-[26px] sm:text-[28px] font-black leading-[1.15] tracking-tight text-white">
            48 new pieces this week
          </h2>
          <p className="mt-2 text-[13px] font-medium text-indigo-100">
            Be first to shop the newest styles across fashion, tech and beauty.
          </p>
        </div>
      </section>

      <section className="my-12">
        <div className="flex items-end justify-between gap-6 mb-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Sparkles className="w-6 h-6 text-purple-600" />
              <h2 className="text-2xl font-black tracking-tight">Just Dropped</h2>
            </div>
            <p className="text-sm text-slate-400 font-medium ml-8">Added in the last 7 days</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {JUST_DROPPED.map((p) => (
            <DealsProductCard
              key={p.id}
              product={p}
              onAddToBag={handleAddToBag}
              badge={{ label: 'New', className: 'bg-purple-600' }}
            />
          ))}
        </div>
      </section>

      <section className="my-16">
        <div className="space-y-1 mb-8">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">New This Month</h2>
          <p className="text-sm text-slate-400 font-medium">Everything that arrived in the last 30 days</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {THIS_MONTH.map((p) => (
            <DealsProductCard
              key={p.id}
              product={p}
              onAddToBag={handleAddToBag}
              badge={{ label: 'New', className: 'bg-purple-600' }}
            />
          ))}
        </div>
      </section>

      <div className="my-12">
        <DealsTrustBadges />
      </div>
    </SidebarPageLayout>
  );
}
