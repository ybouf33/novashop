'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { Ticket, Check, Copy, Clock, Sparkles } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

interface Coupon {
  code: string;
  title: string;
  description: string;
  value: string;
  minSpendValue: number;
  expires: string;
  accent: string;
  expired?: boolean;
}

function CouponCard({
  coupon,
  copied,
  onCopy,
}: {
  coupon: Coupon;
  copied: boolean;
  onCopy: (coupon: Coupon) => void;
}) {
  return (
    <div
      className={cn(
        'relative flex overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-sm transition-all',
        coupon.expired ? 'opacity-60' : 'hover:shadow-lg hover:shadow-slate-200/60'
      )}
    >
      {/* Value stub */}
      <div
        className={cn(
          'relative flex w-[112px] shrink-0 flex-col items-center justify-center gap-1 bg-gradient-to-br px-3 text-center text-white',
          coupon.accent
        )}
      >
        <Ticket className="h-5 w-5" />
        <span className="text-[13px] font-black leading-tight">{coupon.value}</span>
        {/* Perforation */}
        <span className="absolute -right-[7px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-white" />
      </div>

      <div className="min-w-0 flex-1 p-5">
        <h3 className="text-[15px] font-black text-slate-900">{coupon.title}</h3>
        <p className="mt-1 text-[12px] font-medium leading-relaxed text-slate-400">
          {coupon.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold text-slate-500">
          <span>
            {coupon.minSpendValue > 0
              ? `Min. spend ${formatCurrency(coupon.minSpendValue)}`
              : 'No minimum'}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {coupon.expires}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-1.5 text-[12px] font-black tracking-widest text-slate-900">
            {coupon.code}
          </span>
          {coupon.expired ? (
            <span className="text-[11px] font-bold text-slate-400">No longer valid</span>
          ) : (
            <button
              type="button"
              onClick={() => onCopy(coupon)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-black transition-all active:scale-95',
                copied
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-purple-600 text-white shadow-md shadow-purple-200 hover:bg-purple-700'
              )}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy code'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function CouponsView() {
  const { addToast } = useToast();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const AVAILABLE: Coupon[] = [
    {
      code: 'NOVA50',
      title: '50% off summer sale',
      description: 'Valid on all items in the Summer Sale collection.',
      value: '50% OFF',
      minSpendValue: 80,
      expires: 'Expires Sep 12, 2026',
      accent: 'from-purple-600 to-indigo-600',
    },
    {
      code: 'FREESHIP',
      title: 'Free express shipping',
      description: 'Next-day delivery on your entire order, no minimum.',
      value: 'FREE SHIP',
      minSpendValue: 0,
      expires: 'Expires Sep 30, 2026',
      accent: 'from-sky-500 to-cyan-500',
    },
    {
      code: 'BEAUTY25',
      title: `${formatCurrency(25).replace(/\.00$/, '')} off beauty & fragrance`,
      description: 'Applies to any product in Beauty, Skincare and Fragrance.',
      value: `${formatCurrency(25).replace(/\.00$/, '')} OFF`,
      minSpendValue: 120,
      expires: 'Expires Sep 8, 2026',
      accent: 'from-rose-500 to-pink-500',
    },
    {
      code: 'TECH15',
      title: '15% off electronics',
      description: 'Headphones, wearables, phones and smart home devices.',
      value: '15% OFF',
      minSpendValue: 200,
      expires: 'Expires Oct 4, 2026',
      accent: 'from-amber-500 to-orange-500',
    },
  ];

  const EXPIRED: Coupon[] = [
    {
      code: 'WELCOME10',
      title: '10% off your first order',
      description: 'One-time welcome discount for new accounts.',
      value: '10% OFF',
      minSpendValue: 40,
      expires: 'Expired Aug 1, 2026',
      accent: 'from-slate-400 to-slate-500',
      expired: true,
    },
    {
      code: 'SPRING30',
      title: '30% off spring collection',
      description: 'Seasonal promotion on last season’s apparel.',
      value: '30% OFF',
      minSpendValue: 60,
      expires: 'Expired Jun 21, 2026',
      accent: 'from-slate-400 to-slate-500',
      expired: true,
    },
  ];

  const handleCopy = async (coupon: Coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {
      // Clipboard can be blocked (insecure context / denied permission) — the
      // code stays visible on the card, so still confirm the action.
    }
    setCopiedCode(coupon.code);
    addToast({
      type: 'success',
      title: 'Coupon code copied',
      subtitle: `${coupon.code} — ${coupon.title}`,
      duration: 3000,
    });
    setTimeout(() => setCopiedCode((current) => (current === coupon.code ? null : current)), 2200);
  };

  return (
    <SidebarPageLayout
      title="Coupons"
      subtitle="Your available discount codes and past promotions"
      actions={
        <div className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-white px-4 py-2.5 shadow-sm">
          <Sparkles className="h-4 w-4 text-purple-600" />
          <span className="text-[13px] font-black text-slate-900">{AVAILABLE.length} active</span>
        </div>
      }
    >
      <section>
        <div className="mb-6 space-y-1">
          <h2 className="text-2xl font-black tracking-tight text-slate-900">Available Coupons</h2>
          <p className="text-sm font-medium text-slate-400">
            Copy a code and paste it at checkout to apply the discount
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {AVAILABLE.map((coupon) => (
            <CouponCard
              key={coupon.code}
              coupon={coupon}
              copied={copiedCode === coupon.code}
              onCopy={handleCopy}
            />
          ))}
        </div>
      </section>

      <section className="my-14">
        <div className="mb-6 space-y-1">
          <h2 className="text-2xl font-black tracking-tight text-slate-900">Expired</h2>
          <p className="text-sm font-medium text-slate-400">Kept here for your order history</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {EXPIRED.map((coupon) => (
            <CouponCard key={coupon.code} coupon={coupon} copied={false} onCopy={handleCopy} />
          ))}
        </div>
      </section>

      <section className="my-14 rounded-[2rem] border border-slate-100 bg-slate-50/70 p-8 text-center">
        <h3 className="text-base font-black text-slate-900">Looking for more savings?</h3>
        <p className="mx-auto mt-1 max-w-md text-[13px] font-medium text-slate-400">
          New coupons drop every week on the Deals page, alongside flash offers and
          limited-time bundles.
        </p>
        <Link
          href="/deals"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-purple-600 px-6 py-2.5 text-[13px] font-extrabold text-white shadow-md shadow-purple-200 transition-all hover:bg-purple-700"
        >
          Browse Deals
        </Link>
      </section>
    </SidebarPageLayout>
  );
}
