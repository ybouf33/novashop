'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { productHref } from '@/lib/products';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useWishlist } from '@/context/WishlistContext';
import { cn } from '@/lib/utils';

export interface Product {
  id: number;
  title: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  discount?: string | null;
  rating: number;
  reviews: number;
  image: string;
}

interface DealsProductCardProps {
  product: Product;
  onAddToBag?: (product: Product) => void;
  onToggleLike?: (product: Product, state: boolean) => void;
  isLiked?: boolean;
  /** Replaces the default rose discount pill, e.g. a "New" or rank badge. */
  badge?: { label: string; className?: string };
  /** Detail-page URL. Resolved from the title when omitted. */
  href?: string;
}

export function DealsProductCard({
  product,
  onAddToBag,
  onToggleLike,
  isLiked: propLiked,
  badge,
  href
}: DealsProductCardProps) {
  const { formatCurrency } = useStoreSettings();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const cornerBadge = badge ?? (product.discount ? { label: product.discount } : null);
  const detailHref = href ?? productHref(product.title);

  const isLiked = propLiked !== undefined ? propLiked : isWishlisted(product.id);

  const handleToggleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleLike) {
      onToggleLike(product, !isLiked);
    } else {
      void toggleWishlist(product);
    }
  };

  return (
    <div className="group flex flex-col select-none">
      {/* Image Container */}
      <div className="relative aspect-square bg-[#f8f8fa] rounded-[2rem] overflow-hidden transition-all duration-300 group-hover:shadow-xl group-hover:shadow-slate-200/50 group-hover:-translate-y-1">

        {/* Product Image */}
        <img
          src={product.image}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Full-tile link. Kept as an overlay rather than a wrapper so the
            wishlist and add-to-bag buttons aren't nested inside an anchor. */}
        <Link
          href={detailHref}
          className="absolute inset-0 z-0"
          aria-label={`View ${product.title}`}
        />

        {/* Discount / custom badge */}
        {cornerBadge && (
          <div
            className={cn(
              'absolute top-4 left-4 z-10 px-3 py-1 text-white text-[11px] font-black rounded-full shadow-lg pointer-events-none',
              cornerBadge.className ?? 'bg-rose-500'
            )}
          >
            {cornerBadge.label}
          </div>
        )}

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleToggleLike}
          aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm shadow-md flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all hover:scale-110 active:scale-95"
        >
          <Heart className={cn("w-4 h-4 transition-colors", isLiked ? "fill-rose-500 text-rose-500" : "text-slate-400")} />
        </button>

        {/* Add to Bag Button (Circle). Always visible on touch, hover-in on desktop. */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddToBag?.(product);
          }}
          aria-label={`Add ${product.title} to bag`}
          className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 w-10 h-10 rounded-2xl bg-[#6e4cf0] text-white shadow-lg shadow-purple-200 flex items-center justify-center transition-all duration-300 hover:bg-purple-700 lg:transform lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
        >
          <ShoppingBag className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Info Section */}
      <div className="pt-3 sm:pt-4 px-1 space-y-1">
        <h3 className="text-[13px] sm:text-sm font-bold text-slate-900 truncate group-hover:text-purple-600 transition-colors">
          <Link href={detailHref}>{product.title}</Link>
        </h3>
        <p className="text-[11px] font-medium text-slate-400 truncate">
          {product.category}
        </p>

        <div className="flex items-center gap-2 sm:gap-3 pt-1">
          <span className="text-[15px] font-black text-slate-900">{formatCurrency(product.price)}</span>
          {product.originalPrice != null && (
            <span className="text-[11px] font-bold text-slate-300 line-through">{formatCurrency(product.originalPrice)}</span>
          )}
        </div>

        <div className="flex items-center gap-1 pt-1">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span className="text-[11px] font-bold text-slate-700">{product.rating}</span>
          <span className="text-[10px] font-medium text-slate-300">({product.reviews})</span>
        </div>
      </div>
    </div>
  );
}
