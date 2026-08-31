'use client';

import React from 'react';
import Link from 'next/link';
import { BestDeals } from '../../../components/shared/BestDeals';
import { TrustBadges } from '../../../components/shared/TrustBadges';
import { NewsletterBanner } from '../../../components/shared/NewsletterBanner';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useShop } from '@/context/ShopContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

export default function BagPage() {
  const { cartLines: items, updateQuantity, removeFromCart } = useShop();
  const { settings, formatCurrency: formatCurrencySettings } = useStoreSettings();
  const t = useT();

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const isFreeShipping = settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold;
  const shipping = subtotal === 0 ? 0 : (isFreeShipping ? 0 : settings.standardRate);
  const isTaxEnabled = settings.enableTax !== false && settings.taxRate > 0;
  const tax = isTaxEnabled && !settings.pricesIncludeTax ? subtotal * (settings.taxRate / 100) : 0;
  const total = subtotal === 0 ? 0 : (subtotal + shipping + tax);

  const itemUnit = items.length === 1 ? t('bag.itemSingular') : t('bag.itemPlural');

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-6">
        <Link href="/" className="hover:text-purple-600 transition-colors">{t('nav.home')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{t('bag.shoppingBag')}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">

        {/* Left: Bag Items */}
        <div className="flex-1 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
              {t('bag.title')}
              <span className="text-sm font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                {items.length} {itemUnit}
              </span>
            </h1>
          </div>

          {items.length > 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="divide-y divide-slate-100">
                <AnimatePresence mode="popLayout">
                  {items.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5"
                    >
                      {/* Product Image */}
                      <div className="w-24 h-24 sm:w-32 sm:h-32 bg-slate-50 rounded-2xl overflow-hidden shrink-0 border border-slate-100">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug hover:text-purple-600 transition-colors cursor-pointer">
                              {item.title}
                            </h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">{item.meta}</p>

                            <div className="flex flex-wrap gap-3 mt-2">
                              {item.submeta && (
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                                  {t('bag.size', { size: item.submeta })}
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-sm sm:text-base font-bold text-slate-900">
                            {formatCurrencySettings(item.price * item.quantity)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                          {/* Quantity Controls */}
                          <div className="flex items-center gap-1 bg-slate-50 rounded-xl p-1 border border-slate-100">
                            <button
                              onClick={() => updateQuantity(item.id, -1)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-900 transition-all shadow-xs"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold text-slate-900">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, 1)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-900 transition-all shadow-xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Remove Button */}
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('bag.remove')}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-dashed border-slate-200 py-20 px-8 text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <ShoppingBag className="w-8 h-8 text-slate-300" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">{t('bag.empty')}</h2>
              <p className="text-sm text-slate-500 max-w-xs mx-auto mb-8 leading-relaxed">
                {t('bag.emptySubtitle')}
              </p>
              <Link
                href="/"
                className="bg-purple-600 text-white px-8 py-3 rounded-full font-bold text-sm shadow-lg shadow-purple-100 hover:bg-purple-700 transition-all active:scale-95"
              >
                {t('bag.startShopping')}
              </Link>
            </div>
          )}
        </div>

        {/* Right: Summary */}
        <div className="w-full lg:w-[380px] shrink-0">
          <div className="sticky top-28 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-6">{t('bag.orderSummary')}</h2>

              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">{t('bag.subtotal')}</span>
                  <span className="text-slate-900 font-bold">{formatCurrencySettings(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">{t('bag.estimatedShipping')}</span>
                  <span className={cn("font-bold uppercase", shipping === 0 ? "text-emerald-500" : "text-slate-900")}>
                    {shipping === 0 ? t('bag.free') : formatCurrencySettings(shipping)}
                  </span>
                </div>
                {isTaxEnabled && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 font-medium">{t('bag.estimatedTax', { taxLabel: settings.taxLabel })}</span>
                    <span className="text-slate-900 font-bold">
                      {settings.pricesIncludeTax ? t('bag.free') || 'Included' : formatCurrencySettings(tax)}
                    </span>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex justify-between items-end">
                  <div>
                    <span className="text-base font-bold text-slate-900">{t('bag.total')}</span>
                    {isTaxEnabled && (
                      <p className="text-[10px] text-slate-400 font-medium">{t('bag.includesTax', { taxLabel: settings.taxLabel })}</p>
                    )}
                  </div>
                  <span className="text-2xl font-black text-purple-600 tracking-tight">
                    {formatCurrencySettings(total)}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className={items.length === 0 ? "pointer-events-none opacity-50" : ""}
              >
                <button
                  disabled={items.length === 0}
                  className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-sm mt-8 flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-[0.98] shadow-lg shadow-slate-200"
                >
                  <span>{t('bag.checkoutNow')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </Link>

              <div className="mt-6 flex items-center justify-center gap-4">
                <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" alt="Visa" className="h-4 opacity-40 grayscale hover:grayscale-0 transition-all" />
                <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-6 opacity-40 grayscale hover:grayscale-0 transition-all" />
                <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" alt="PayPal" className="h-4 opacity-40 grayscale hover:grayscale-0 transition-all" />
              </div>
            </div>

            {/* Promo Code Box */}
            <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
              <p className="text-xs font-bold text-slate-900 mb-3 px-1">{t('bag.promoCode')}</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={t('bag.enterCode')}
                  className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-all"
                />
                <button className="bg-slate-100 text-slate-900 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all">
                  {t('bag.apply')}
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Recommended Section */}
      <div className="mt-20">
        <BestDeals bare />
      </div>

      {/* Trust Badges */}
      <div className="mt-12">
        <TrustBadges bare />
      </div>

      {/* Newsletter */}
      <div className="mt-12">
        <NewsletterBanner />
      </div>
    </div>
  );
}
