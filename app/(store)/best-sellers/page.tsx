'use client';

import React from 'react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { Trophy, Flame, ChevronRight } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';

const TOP_SELLERS: Product[] = [
  { id: 201, title: 'Air Max 270 React', category: "Women's Shoes", price: 129.99, originalPrice: 199.0, discount: '-35%', rating: 4.8, reviews: 12400, image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=85&w=600' },
  { id: 202, title: 'Sony WH-1000XM5', category: 'Wireless Headphones', price: 299.0, originalPrice: 399.0, discount: '-25%', rating: 4.9, reviews: 9820, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=85&w=600' },
  { id: 203, title: 'Apple Watch Series 9', category: '41mm Midnight', price: 359.0, originalPrice: 429.0, discount: '-16%', rating: 4.9, reviews: 8710, image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&q=85&w=600' },
  { id: 204, title: 'Chanel Chance Eau', category: 'Tendre EDP 100ml', price: 89.99, originalPrice: 120.0, discount: '-25%', rating: 4.7, reviews: 7455, image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=85&w=600' },
  { id: 205, title: 'Minimalist Shoulder Bag', category: 'Olive Green', price: 39.99, originalPrice: 59.0, discount: '-32%', rating: 4.8, reviews: 6903, image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&q=85&w=600' },
  { id: 206, title: 'Adidas Ultraboost 22', category: "Men's Running Shoes", price: 119.0, originalPrice: 170.0, discount: '-30%', rating: 4.7, reviews: 6120, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=85&w=600' },
];

const ALSO_LOVED: Product[] = [
  { id: 207, title: 'iPhone 14 128GB', category: 'Midnight', price: 599.0, originalPrice: 999.0, discount: '-40%', rating: 4.9, reviews: 5840, image: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba3f21?auto=format&fit=crop&q=85&w=600' },
  { id: 208, title: 'Dior Sauvage Eau', category: 'de Parfum 100ml', price: 69.99, originalPrice: 139.99, discount: '-50%', rating: 4.8, reviews: 5210, image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=85&w=600' },
  { id: 209, title: 'Coach Tabby Shoulder', category: 'Bag 26', price: 129.0, originalPrice: 235.0, discount: '-45%', rating: 4.7, reviews: 4980, image: 'https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=85&w=600' },
  { id: 210, title: 'Ninja Professional', category: 'Blender 1000W', price: 89.99, originalPrice: 139.0, discount: '-35%', rating: 4.6, reviews: 4402, image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&q=85&w=600' },
  { id: 211, title: 'Gentle Monster', category: 'Lilit 01 Sunglasses', price: 199.0, originalPrice: 259.0, discount: '-23%', rating: 4.7, reviews: 3971, image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=85&w=600' },
  { id: 212, title: 'Smart LED Desk Lamp', category: 'Dimmable', price: 29.99, originalPrice: 39.99, discount: '-25%', rating: 4.5, reviews: 3480, image: 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&q=85&w=600' },
];

const STATS = [
  { label: 'Units sold this month', value: '48,912' },
  { label: 'Average rating', value: '4.8 / 5' },
  { label: 'Repeat buyers', value: '72%' },
];

export default function BestSellersPage() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();

  const handleAddToBag = (p: Product) => {
    addToCart(p as any, p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  return (
    <SidebarPageLayout
      title="Best Sellers"
      subtitle="The products our customers buy and rate the most"
      actions={
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-slate-400 font-bold">Sort by:</span>
          <button className="flex items-center gap-8 px-4 py-2 bg-white border border-slate-100 rounded-2xl font-black text-slate-900 shadow-sm hover:border-slate-200 transition-all">
            <span>Most Popular</span>
            <ChevronRight className="w-4 h-4 rotate-90" />
          </button>
        </div>
      }
    >
      {/* Stats strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-amber-500" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-black text-slate-900 leading-none">{stat.value}</p>
              <p className="text-[11px] font-medium text-slate-400 mt-1 truncate">{stat.label}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="my-12">
        <div className="space-y-1 mb-8">
          <div className="flex items-center gap-2 text-slate-900">
            <Flame className="w-6 h-6 text-rose-500 fill-rose-500" />
            <h2 className="text-2xl font-black tracking-tight">Top 6 This Week</h2>
          </div>
          <p className="text-sm text-slate-400 font-medium ml-8">Ranked by units sold in the last 7 days</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {TOP_SELLERS.map((p, idx) => (
            <DealsProductCard
              key={p.id}
              product={p}
              onAddToBag={handleAddToBag}
              badge={{ label: `#${idx + 1}`, className: 'bg-amber-500' }}
            />
          ))}
        </div>
      </section>

      <section className="my-16">
        <div className="space-y-1 mb-8">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Also Loved</h2>
          <p className="text-sm text-slate-400 font-medium">Consistent top performers across every category</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {ALSO_LOVED.map((p) => (
            <DealsProductCard key={p.id} product={p} onAddToBag={handleAddToBag} />
          ))}
        </div>
      </section>

      <div className="my-12">
        <DealsTrustBadges />
      </div>
    </SidebarPageLayout>
  );
}
