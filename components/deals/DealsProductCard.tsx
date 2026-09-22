'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Heart, ShoppingBag, Star, Truck } from 'lucide-react';
import { productHref } from '@/lib/products';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useWishlist } from '@/context/WishlistContext';
import { cn } from '@/lib/utils';

export interface Product {
  id: number;
  slug?: string;
  title: string;
  category: string;
  secondaryCategory?: string;
  price: number;
  originalPrice?: number | null;
  discount?: string | null;
  rating: number;
  reviews: number;
  image: string;
  isAffiliate?: boolean;
  affiliateUrl?: string;
  affiliateButtonText?: string;
  stock?: number;
}

interface DealsProductCardProps {
  product: Product;
  onAddToBag?: (product: Product) => void;
  onToggleLike?: (product: Product, state: boolean) => void;
  isLiked?: boolean;
  /** Replaces the default rose discount pill, e.g. a "New" or rank badge. */
  badge?: { label: string; className?: string };
  /** Detail-page URL. Resolved from the product slug/id or title when omitted. */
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
  const { formatCurrency, settings } = useStoreSettings();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const isOutOfStock = product.stock !== undefined && product.stock <= 0;

  // Real delivery fee calculation: strictly use configured city rates or standard rate
  const cityRates = (settings.cityDeliveryRates || {}) as Record<string, number>;
  const validCityRates = Object.values(cityRates)
    .map((r) => Number(r))
    .filter((r) => !isNaN(r) && r >= 0);
  const hasCityRates = validCityRates.length > 0;
  const minCityRate = hasCityRates ? Math.min(...validCityRates) : null;
  const standardRate = Number(settings.standardRate) || 0;
  const deliveryCost = minCityRate !== null ? minCityRate : standardRate;
  const isFreeDeliveryForProduct = deliveryCost === 0;

  const cornerBadge =
    badge ??
    (product.discount
      ? { label: product.discount }
      : product.isAffiliate
      ? { label: 'Partner', className: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-orange-500/20' }
      : null);
  const detailHref =
    href ??
    (product.slug
      ? `/products/${product.slug}`
      : product.id
        ? `/products/${product.id}`
        : productHref(product.title, product.id));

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

        {/* Discount / custom badge or Out of Stock */}
        {isOutOfStock ? (
          <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-10 px-2.5 py-1 text-white text-[10px] sm:text-[11px] font-black rounded-full shadow-lg bg-slate-900/90 backdrop-blur-xs border border-white/20 uppercase tracking-wide pointer-events-none">
            Out of Stock
          </div>
        ) : (
          cornerBadge && (
            <div
              className={cn(
                'absolute top-4 left-4 z-10 px-3 py-1 text-white text-[11px] font-black rounded-full shadow-lg pointer-events-none',
                cornerBadge.className ?? 'bg-rose-500'
              )}
            >
              {cornerBadge.label}
            </div>
          )
        )}

        {/* Out of stock subtle image desaturation overlay */}
        {isOutOfStock && <div className="absolute inset-0 bg-white/30 pointer-events-none z-[5]" />}

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleToggleLike}
          aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm shadow-md flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all hover:scale-110 active:scale-95"
        >
          <Heart className={cn("w-4 h-4 transition-colors", isLiked ? "fill-rose-500 text-rose-500" : "text-slate-400")} />
        </button>

        {/* Action Button: External Link for Affiliate vs Add to Bag for standard */}
        {product.isAffiliate ? (
          <a
            href={product.affiliateUrl || detailHref}
            target={product.affiliateUrl ? '_blank' : undefined}
            rel={product.affiliateUrl ? 'noopener noreferrer nofollow' : undefined}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Buy ${product.title} on partner site`}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 w-10 h-10 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-orange-500/25 flex items-center justify-center transition-all duration-300 hover:from-amber-600 hover:to-orange-600 lg:transform lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
          >
            <ExternalLink className="w-4.5 h-4.5" />
          </a>
        ) : (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => {
              e.stopPropagation();
              if (!isOutOfStock) onAddToBag?.(product);
            }}
            aria-label={isOutOfStock ? `${product.title} is out of stock` : `Add ${product.title} to bag`}
            className={cn(
              "absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300 lg:transform lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100",
              isOutOfStock
                ? "bg-slate-300/90 text-slate-500 cursor-not-allowed shadow-none"
                : "bg-[#6e4cf0] text-white shadow-lg shadow-purple-200 hover:bg-purple-700"
            )}
          >
            <ShoppingBag className="w-4.5 h-4.5" />
          </button>
        )}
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

        <div className="flex items-center justify-between gap-1 pt-1.5">
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-[11px] font-bold text-slate-700">{product.rating}</span>
            <span className="text-[10px] font-medium text-slate-300">({product.reviews})</span>
          </div>

          {isOutOfStock ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full border bg-rose-50 text-rose-600 border-rose-200 shrink-0">
              Out of Stock
            </span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                isFreeDeliveryForProduct
                  ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                  : "bg-purple-50 text-purple-700 border-purple-200/80"
              )}
              title={isFreeDeliveryForProduct ? "Free delivery on this product" : `Delivery: ${formatCurrency(deliveryCost)}`}
            >
              <Truck className={cn("w-3 h-3", isFreeDeliveryForProduct ? "text-emerald-600" : "text-purple-600")} />
              {isFreeDeliveryForProduct ? 'Free Delivery' : formatCurrency(deliveryCost)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
