'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { DealsHero } from '@/components/deals/DealsHero';
import { DealsTrustBadges } from '@/components/deals/DealsTrustBadges';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { TopDealsDay } from '@/components/deals/TopDealsDay';
import { ChevronRight, Zap, ListFilter } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';

export default function DealsPage() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const [timeLeft, setTimeLeft] = useState({ hours: 2, mins: 45, secs: 18 });
  const [activeTab, setActiveTab] = useState('All Deals');

  // Countdown timer logic
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.secs > 0) return { ...prev, secs: prev.secs - 1 };
        if (prev.mins > 0) return { ...prev, mins: prev.mins - 1, secs: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, mins: 59, secs: 59 };
        return { hours: 2, mins: 45, secs: 18 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const format = (n: number) => n.toString().padStart(2, '0');

  const FLASH_PRODUCTS: Product[] = [
    { id: 1, title: 'Air Max 270 React', category: "Women's Shoes", price: 129.99, originalPrice: 199.00, discount: '-35%', rating: 4.8, reviews: 704, image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=85&w=600' },
    { id: 2, title: 'Apple Watch Series 9', category: '41mm Midnight', price: 359.00, originalPrice: 510.00, discount: '-30%', rating: 4.9, reviews: 998, image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&q=85&w=600' },
    { id: 3, title: 'Chanel Chance Eau', category: 'Tendre EDP 100ml', price: 89.99, originalPrice: 120.00, discount: '-25%', rating: 4.7, reviews: 856, image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=85&w=600' },
    { id: 4, title: 'Sony WH-1000XM5', category: 'Wireless Headphones', price: 299.00, originalPrice: 399.00, discount: '-20%', rating: 4.9, reviews: 702, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=85&w=600' },
    { id: 5, title: 'Minimalist Shoulder Bag', category: 'Olive Green', price: 39.99, originalPrice: 59.00, discount: '-15%', rating: 4.8, reviews: 543, image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&q=85&w=600' },
    { id: 6, title: 'Gentle Monster', category: 'Lilit 01 Sunglasses', price: 199.00, originalPrice: 259.00, discount: '-20%', rating: 4.7, reviews: 321, image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=85&w=600' },
  ];

  const MORE_PRODUCTS: Product[] = [
    { id: 7, title: 'Dior Sauvage Eau', category: 'de Parfum 100ml', price: 69.99, originalPrice: 139.99, discount: '-50%', rating: 4.8, reviews: 456, image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=85&w=600' },
    { id: 8, title: 'Coach Tabby Shoulder', category: 'Bag 26', price: 129.00, originalPrice: 235.00, discount: '-45%', rating: 4.7, reviews: 332, image: 'https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=85&w=600' },
    { id: 9, title: 'iPhone 14 128GB', category: 'Midnight', price: 599.00, originalPrice: 999.00, discount: '-40%', rating: 4.9, reviews: 1200, image: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba3f21?auto=format&fit=crop&q=85&w=600' },
    { id: 10, title: 'Ninja Professional', category: 'Blender 1000W', price: 89.99, originalPrice: 139.00, discount: '-35%', rating: 4.6, reviews: 214, image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&q=85&w=600' },
    { id: 11, title: 'Adidas Ultraboost 22', category: "Men's Running Shoes", price: 119.00, originalPrice: 170.00, discount: '-30%', rating: 4.7, reviews: 321, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=85&w=600' },
    { id: 12, title: 'Smart LED Desk Lamp', category: 'Dimmable', price: 29.99, originalPrice: 39.99, discount: '-25%', rating: 4.5, reviews: 154, image: 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&q=85&w=600' },
  ];

  const handleAddToBag = (p: Product) => {
    addToCart(p as any, p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  const tabs = ['All Deals', 'Fashion', 'Electronics', 'Beauty', 'Home & Living', 'Sports', 'More'];

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-4">
        <Link href="/" className="hover:text-purple-600 transition-colors">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-slate-900 font-semibold">Deals</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Deals</h1>
          <p className="text-sm text-slate-400 font-medium">Amazing deals and discounts on your favorite products</p>
        </div>
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-slate-400 font-bold">Sort by:</span>
          <button className="flex items-center gap-8 px-4 py-2 bg-white border border-slate-100 rounded-2xl font-black text-slate-900 shadow-sm hover:border-slate-200 transition-all">
            <span>Featured</span>
            <ChevronRight className="w-4 h-4 rotate-90" />
          </button>
        </div>
      </div>

      {/* Hero */}
      <DealsHero />

      {/* Trust Badges */}
      <div className="my-8">
        <DealsTrustBadges />
      </div>

      {/* Flash Deals Section */}
      <section className="my-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Zap className="w-6 h-6 text-amber-500 fill-amber-500" />
              <h2 className="text-2xl font-black tracking-tight">Flash Deals</h2>
            </div>
            <p className="text-sm text-slate-400 font-medium ml-8">Limited time offers. Grab them before they're gone!</p>
          </div>

          <div className="flex items-center gap-8">
             {/* Countdown */}
             <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-black text-rose-500">{format(timeLeft.hours)}</span>
                  <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Hours</span>
                </div>
                <span className="text-2xl font-black text-slate-200 mb-4">:</span>
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-black text-rose-500">{format(timeLeft.mins)}</span>
                  <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Mins</span>
                </div>
                <span className="text-2xl font-black text-slate-200 mb-4">:</span>
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-black text-rose-500">{format(timeLeft.secs)}</span>
                  <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Secs</span>
                </div>
             </div>
             <button className="px-5 py-2 text-xs font-black text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-full border border-slate-100 transition-all">
              View All
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {FLASH_PRODUCTS.map(p => (
            <DealsProductCard key={p.id} product={p} onAddToBag={handleAddToBag} />
          ))}
        </div>
      </section>

      {/* Top Deals of the Day */}
      <section className="my-16">
        <div className="flex items-center justify-between mb-8">
           <div className="space-y-1">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Top Deals of the Day</h2>
              <p className="text-sm text-slate-400 font-medium">Handpicked deals just for you</p>
           </div>
           <button className="px-5 py-2 text-xs font-black text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-full border border-slate-100 transition-all">
              View All
           </button>
        </div>
        <TopDealsDay />
      </section>

      {/* More Amazing Deals */}
      <section className="my-16">
        <div className="flex flex-col space-y-6 mb-8">
           <h2 className="text-2xl font-black text-slate-900 tracking-tight">More Amazing Deals</h2>

           <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              {/* Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2 md:pb-0">
                 {tabs.map(tab => (
                   <button
                     key={tab}
                     onClick={() => setActiveTab(tab)}
                     className={`px-5 py-2 rounded-full text-[13px] font-bold transition-all whitespace-nowrap ${
                       activeTab === tab
                       ? 'bg-purple-600 text-white shadow-lg shadow-purple-100'
                       : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                     }`}
                   >
                     {tab}
                   </button>
                 ))}
              </div>

              <div className="flex items-center gap-3">
                 <ListFilter className="w-4 h-4 text-slate-400" />
                 <span className="text-xs font-bold text-slate-400">Sort by:</span>
                 <button className="flex items-center gap-6 px-4 py-2 bg-white border border-slate-100 rounded-xl font-bold text-xs text-slate-900 shadow-sm">
                    <span>Discount: High to Low</span>
                    <ChevronRight className="w-3 h-3 rotate-90" />
                 </button>
              </div>
           </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {MORE_PRODUCTS.map(p => (
            <DealsProductCard key={p.id} product={p} onAddToBag={handleAddToBag} />
          ))}
        </div>
      </section>

      <NewsletterBanner />
    </div>
  );
}
