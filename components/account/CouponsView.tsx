'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { Ticket, Check, Copy, Clock, Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface ApiDiscount {
  id: number;
  code: string;
  description: string;
  type: 'percent' | 'fixed' | 'shipping';
  value: number;
  minSpend: number;
  limit: number;
  used: number;
  startsAt: string;
  endsAt: string;
  appliesTo: 'all' | 'products';
  productNames?: string[];
  active: boolean;
  expired: boolean;
  scheduled: boolean;
}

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

const ACCENTS = [
  'from-purple-600 to-indigo-600',
  'from-sky-500 to-cyan-500',
  'from-rose-500 to-pink-500',
  'from-amber-500 to-orange-500',
  'from-emerald-500 to-teal-500',
];

function CouponCard({
  coupon,
  copied,
  onCopy,
}: {
  coupon: Coupon;
  copied: boolean;
  onCopy: (coupon: Coupon) => void;
}) {
  const { formatCurrency } = useStoreSettings();
  const t = useT();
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
              ? t('coupons.minSpend', { amount: formatCurrency(coupon.minSpendValue) })
              : t('coupons.noMinimum')}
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
            <span className="text-[11px] font-bold text-slate-400">{t('coupons.noLongerValid')}</span>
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
              <span>{copied ? t('coupons.copied') : t('coupons.copyCode')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function CouponsView() {
  const { addToast } = useToast();
  const { formatCurrency } = useStoreSettings();
  const t = useT();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [discounts, setDiscounts] = useState<ApiDiscount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/discounts', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.discounts)) setDiscounts(data.discounts);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const { available, expired } = useMemo(() => {
    const mapToCard = (d: ApiDiscount, idx: number): Coupon => {
      const valueStr =
        d.type === 'percent'
          ? `${d.value}% ${t('deals.off')}`
          : d.type === 'fixed'
          ? `${formatCurrency(d.value).replace(/\.00$/, '')} ${t('deals.off')}`
          : t('bag.free');

      const extraCount = d.productNames && d.productNames.length > 3 ? ` ${t('coupons.moreCount', { count: d.productNames.length - 3 })}` : '';
      const scopeLabel =
        d.appliesTo === 'products' && d.productNames?.length
          ? t('coupons.appliesTo', { items: `${d.productNames.slice(0, 3).join(', ')}${extraCount}` })
          : t('coupons.allProducts');

      const title =
        d.description ||
        (d.type === 'shipping' ? t('coupons.freeShippingOffer') : t('coupons.discountLabel', { value: valueStr }));

      const expires = d.scheduled
        ? t('coupons.startsAt', { date: formatDate(d.startsAt) })
        : d.endsAt
        ? d.expired
          ? t('coupons.expiredAt', { date: formatDate(d.endsAt) })
          : t('coupons.expiresAt', { date: formatDate(d.endsAt) })
        : t('coupons.noExpiration');

      return {
        code: d.code,
        title,
        description: scopeLabel,
        value: valueStr,
        minSpendValue: d.minSpend,
        expires,
        accent: d.expired ? 'from-slate-400 to-slate-500' : ACCENTS[idx % ACCENTS.length],
        expired: d.expired,
      };
    };

    const availList: Coupon[] = [];
    const expList: Coupon[] = [];
    discounts.forEach((d, idx) => {
      const card = mapToCard(d, idx);
      if (d.expired) expList.push(card);
      else if (!d.scheduled) availList.push(card);
      else availList.push(card);
    });
    return { available: availList, expired: expList };
  }, [discounts, formatCurrency, t]);

  const handleCopy = async (coupon: Coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {}
    setCopiedCode(coupon.code);
    addToast({
      type: 'success',
      title: t('coupons.copiedTitle'),
      subtitle: `${coupon.code} — ${coupon.title}`,
      duration: 3000,
    });
    setTimeout(() => setCopiedCode((current) => (current === coupon.code ? null : current)), 2200);
  };

  return (
    <SidebarPageLayout
      title={t('coupons.title')}
      subtitle={t('coupons.subtitle')}
      actions={
        <div className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-white px-4 py-2.5 shadow-sm">
          <Sparkles className="h-4 w-4 text-purple-600" />
          <span className="text-[13px] font-black text-slate-900">{t('coupons.activeBadge', { count: available.length })}</span>
        </div>
      }
    >
      <section>
        <div className="mb-6 space-y-1">
          <h2 className="text-2xl font-black tracking-tight text-slate-900">{t('coupons.availableTitle')}</h2>
          <p className="text-sm font-medium text-slate-400">
            {t('coupons.availableSubtitle')}
          </p>
        </div>

        {loading ? (
          <div className="flex h-36 items-center justify-center rounded-3xl border border-slate-100 bg-white">
            <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
          </div>
        ) : available.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-bold text-slate-700">{t('coupons.emptyTitle')}</p>
            <p className="mt-1 text-xs text-slate-400">{t('coupons.emptyBody')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {available.map((coupon) => (
              <CouponCard
                key={coupon.code}
                coupon={coupon}
                copied={copiedCode === coupon.code}
                onCopy={handleCopy}
              />
            ))}
          </div>
        )}
      </section>

      {expired.length > 0 && (
        <section className="my-14">
          <div className="mb-6 space-y-1">
            <h2 className="text-2xl font-black tracking-tight text-slate-900">{t('coupons.expiredTitle')}</h2>
            <p className="text-sm font-medium text-slate-400">{t('coupons.expiredSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {expired.map((coupon) => (
              <CouponCard key={coupon.code} coupon={coupon} copied={false} onCopy={handleCopy} />
            ))}
          </div>
        </section>
      )}

      <section className="my-14 rounded-[2rem] border border-slate-100 bg-slate-50/70 p-8 text-center">
        <h3 className="text-base font-black text-slate-900">{t('coupons.moreSavingsTitle')}</h3>
        <p className="mx-auto mt-1 max-w-md text-[13px] font-medium text-slate-400">
          {t('coupons.moreSavingsBody')}
        </p>
        <Link
          href="/deals"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-purple-600 px-6 py-2.5 text-[13px] font-extrabold text-white shadow-md shadow-purple-200 transition-all hover:bg-purple-700"
        >
          {t('coupons.browseDeals')}
        </Link>
      </section>
    </SidebarPageLayout>
  );
}
