'use client';

import React from 'react';
import Link from 'next/link';
import { DealsProductCard, Product } from '@/components/deals/DealsProductCard';
import { ChevronRight, Heart, ShoppingBag, Loader2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useWishlist } from '@/context/WishlistContext';
import { useT } from '@/context/LocaleContext';
import { BestDeals } from '@/components/shared/BestDeals';

export function WishlistView() {
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const { wishlistItems, wishlistCount, loading, moveAllToBag } = useWishlist();
  const t = useT();

  const handleAddToBag = (p: any) => {
    addToCart(p, p.category || '', undefined, 1, p.image);
    showBagToast({ title: p.title, price: p.price, image: p.image, category: p.category });
  };

  const handleMoveAll = () => {
    if (wishlistItems.length === 0) return;
    const movedCount = moveAllToBag(addToCart);
    if (movedCount > 0) {
      showBagToast({
        title: t('wishlist.allMovedToBag'),
        price: 0,
        category: `${movedCount} items`,
      });
    }
  };

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-8">
        <Link href="/" className="hover:text-purple-600 transition-colors">{t('nav.home')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{t('wishlist.title')}</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            {t('wishlist.title')}
            {!loading && (
              <span className="text-sm font-bold text-rose-500 bg-rose-50 px-3 py-1 rounded-full">
                {wishlistCount} {wishlistCount === 1 ? t('wishlist.itemSingular') : t('wishlist.itemPlural')}
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-400 font-medium">{t('wishlist.subtitle')}</p>
        </div>

        {wishlistItems.length > 0 && (
          <button
            onClick={handleMoveAll}
            className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-2xl font-bold text-[13px] hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 active:scale-95"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('wishlist.moveAllToBag')}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-square rounded-[2rem] bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : wishlistItems.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
          <AnimatePresence mode="popLayout">
            {wishlistItems.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
              >
                <DealsProductCard
                  product={item as Product}
                  onAddToBag={() => handleAddToBag(item)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] border border-dashed border-slate-200 py-24 text-center flex flex-col items-center justify-center">
          <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-[2rem] flex items-center justify-center mb-6">
            <Heart className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">{t('wishlist.emptyTitle')}</h2>
          <p className="text-sm text-slate-400 max-w-xs mx-auto mb-8 font-medium leading-relaxed">
            {t('wishlist.emptyBody')}
          </p>
          <Link
            href="/deals"
            className="bg-purple-600 text-white px-10 py-4 rounded-2xl font-bold text-sm shadow-xl shadow-purple-100 hover:bg-purple-700 transition-all active:scale-95"
          >
            {t('wishlist.exploreDeals')}
          </Link>
        </div>
      )}

      {/* Recommended Best Deals Section */}
      <div className="mt-24 pt-16 border-t border-slate-100">
        <BestDeals
          title={t('wishlist.recommendationsTitle')}
          viewAllHref="/deals"
          sectionId="recommended"
          columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
        />
      </div>
    </div>
  );
}
