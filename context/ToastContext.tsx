'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, ShoppingBag, CheckCircle, X, Sparkles } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreSettingsContext';

export interface ToastItem {
  id: string;
  type: 'bag' | 'wishlist-add' | 'wishlist-remove' | 'success' | 'info';
  title: string;
  subtitle?: string;
  productImage?: string;
  price?: number;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
  showBagToast: (product: { title: string; price: number; image?: string; category?: string }) => void;
  showWishlistToast: (product: { title: string; price?: number; image?: string }, isAdded: boolean) => void;
  showToast: (title: string, subtitle?: string, type?: 'success' | 'info') => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { formatCurrency } = useStoreSettings();

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const duration = toast.duration ?? 4000;

      const newToast: ToastItem = { ...toast, id, duration };

      setToasts((prev) => [...prev.slice(-3), newToast]); // keep max 4 toasts

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const showBagToast = useCallback(
    (product: { title: string; price: number; image?: string; category?: string }) => {
      addToast({
        type: 'bag',
        title: 'Added to Bag!',
        subtitle: product.title,
        price: product.price,
        productImage: product.image,
        duration: 3800,
      });
    },
    [addToast]
  );

  const showWishlistToast = useCallback(
    (product: { title: string; price?: number; image?: string }, isAdded: boolean) => {
      addToast({
        type: isAdded ? 'wishlist-add' : 'wishlist-remove',
        title: isAdded ? 'Saved to Wishlist' : 'Removed from Wishlist',
        subtitle: product.title,
        price: product.price,
        productImage: product.image,
        duration: 3400,
      });
    },
    [addToast]
  );

  const showToast = useCallback(
    (title: string, subtitle?: string, type: 'success' | 'info' = 'success') => {
      addToast({
        type,
        title,
        subtitle,
        duration: 3500,
      });
    },
    [addToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toasts,
        addToast,
        removeToast,
        showBagToast,
        showWishlistToast,
        showToast,
      }}
    >
      {children}

      {/* Toast Notification Container (Top of screen on mobile, bottom-right on desktop) */}
      <div 
        className="fixed top-4 inset-x-0 mx-auto sm:top-auto sm:bottom-6 sm:right-6 sm:inset-x-auto sm:mx-0 z-[100] flex flex-col gap-2.5 max-w-[92vw] sm:max-w-md w-full pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: -15, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="pointer-events-auto relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-md border border-slate-100/90 shadow-xl shadow-slate-900/10 p-3.5 sm:p-4 text-slate-800"
            >
              {/* Top Accent Progress line */}
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: (toast.duration || 4000) / 1000, ease: 'linear' }}
                className={`absolute top-0 left-0 h-1 ${
                  toast.type === 'bag'
                    ? 'bg-gradient-to-r from-purple-500 to-indigo-600'
                    : toast.type === 'wishlist-add'
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                    : toast.type === 'wishlist-remove'
                    ? 'bg-gradient-to-r from-slate-400 to-slate-500'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                }`}
              />

              <div className="flex items-center justify-between gap-3">
                {/* Left Visual Icon / Product Thumbnail */}
                <div className="flex items-center gap-3 min-w-0">
                  {toast.productImage ? (
                    <div className="relative w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={toast.productImage}
                        alt=""
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                      <div
                        className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white border-2 border-white shadow-xs ${
                          toast.type === 'bag'
                            ? 'bg-purple-600'
                            : toast.type === 'wishlist-add'
                            ? 'bg-rose-500'
                            : 'bg-slate-500'
                        }`}
                      >
                        {toast.type === 'bag' && <ShoppingBag className="w-2.5 h-2.5 stroke-[2.5]" />}
                        {toast.type === 'wishlist-add' && <Heart className="w-2.5 h-2.5 fill-white stroke-none" />}
                        {toast.type === 'wishlist-remove' && <Heart className="w-2.5 h-2.5 stroke-[2.5]" />}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        toast.type === 'bag'
                          ? 'bg-purple-100 text-purple-600'
                          : toast.type === 'wishlist-add'
                          ? 'bg-rose-100 text-rose-500'
                          : toast.type === 'wishlist-remove'
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-emerald-100 text-emerald-600'
                      }`}
                    >
                      {toast.type === 'bag' && <ShoppingBag className="w-5 h-5" />}
                      {toast.type === 'wishlist-add' && <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />}
                      {toast.type === 'wishlist-remove' && <Heart className="w-5 h-5" />}
                      {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
                      {toast.type === 'info' && <Sparkles className="w-5 h-5" />}
                    </div>
                  )}

                  {/* Text Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                        {toast.title}
                      </span>
                    </div>
                    {toast.subtitle && (
                      <p className="text-xs text-slate-600 font-medium truncate max-w-[200px] sm:max-w-[240px] mt-0.5">
                        {toast.subtitle}
                      </p>
                    )}
                    {toast.price !== undefined && (
                      <p className="text-[11px] font-bold text-purple-600 mt-0.5">
                        {formatCurrency(toast.price)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Close Button */}
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
