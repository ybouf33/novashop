'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export function TopDealsDay() {
  const DEALS = [
    {
      title: 'Fashion Deals',
      subtitle: 'Up to 50% Off',
      bg: 'bg-[#fef2f2]',
      image: 'https://images.unsplash.com/photo-1591360236630-449db3532f67?auto=format&fit=crop&q=80&w=400',
      accent: 'text-rose-500',
    },
    {
      title: 'Electronics Deals',
      subtitle: 'Up to 40% Off',
      bg: 'bg-[#f8fafc]',
      image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&q=80&w=400',
      accent: 'text-blue-500',
    },
    {
      title: 'Beauty Deals',
      subtitle: 'Up to 45% Off',
      bg: 'bg-[#fdf2f8]',
      image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400',
      accent: 'text-pink-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {DEALS.map((deal, idx) => (
        <motion.div
          key={idx}
          whileHover={{ y: -5 }}
          className={`relative h-56 rounded-[2.5rem] ${deal.bg} p-8 flex overflow-hidden group cursor-pointer border border-white/50 shadow-sm hover:shadow-md transition-all`}
        >
          <div className="relative z-10 flex flex-col justify-between max-w-[60%] h-full">
            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 leading-tight">{deal.title}</h3>
              <p className={`text-sm font-bold ${deal.accent}`}>{deal.subtitle}</p>
            </div>
            <button className="flex items-center gap-2 text-xs font-black text-slate-900 group-hover:gap-3 transition-all">
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute right-[-10%] bottom-[-10%] w-[65%] h-[90%] transform group-hover:scale-110 transition-transform duration-500">
            <img
              src={deal.image}
              alt={deal.title}
              className="w-full h-full object-contain drop-shadow-2xl"
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
