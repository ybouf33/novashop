'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Check,
  CreditCard,
  Mail,
  MapPin,
  PackageSearch,
  Printer,
  Truck,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { orderItemCount, type Order } from '@/lib/orders';
import { productPathById } from '@/lib/products';

export function OrderConfirmationView({ order }: { order: Order }) {
  const { settings, formatCurrency } = useStoreSettings();
  const t = useT();
  const itemCount = orderItemCount(order);

  const nextSteps = [
    {
      icon: Mail,
      title: t('checkout.nextStep1Title'),
      body: t('checkout.nextStep1Body'),
    },
    {
      icon: Truck,
      title: t('checkout.nextStep2Title'),
      body: t('checkout.nextStep2Body'),
    },
    {
      icon: PackageSearch,
      title: t('checkout.nextStep3Title'),
      body: t('checkout.nextStep3Body'),
    },
  ];

  /** Confetti-free celebration: the tick scales in once, after mount. */
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntered(true), 60);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col bg-[#fcfcfd]">
      <main className="mx-auto w-full max-w-[840px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Success header */}
        <section className="rounded-3xl border border-slate-100 bg-white p-5 text-center sm:p-8">
          <span
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500 text-white transition-transform duration-500 ${
              entered ? 'scale-100' : 'scale-75'
            }`}
          >
            <Check className="h-8 w-8 stroke-[3]" />
          </span>

          <p className="mt-5 text-[11px] font-black uppercase tracking-[0.2em] text-emerald-600">
            {t('checkout.orderConfirmed')}
          </p>
          <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {t('checkout.thankYou', { name: order.customer.name.split(' ')[0] })}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-[13px] font-medium leading-relaxed text-slate-400">
            {t('checkout.confirmationEmailNotice', { email: order.customer.email })}
          </p>

          <dl className="mt-6 grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3">
            <div>
              <dt className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                {t('checkout.orderNumber')}
              </dt>
              <dd className="mt-0.5 text-[13.5px] font-black text-slate-900">{order.id}</dd>
            </div>
            <div>
              <dt className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                {t('checkout.totalPaid')}
              </dt>
              <dd className="mt-0.5 text-[13.5px] font-black text-slate-900">
                {formatCurrency(order.total)}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                {t('checkout.estimatedDelivery')}
              </dt>
              <dd className="mt-0.5 text-[13.5px] font-black text-slate-900">
                {formatDate(order.estimatedDelivery)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              href={`/track?ref=${encodeURIComponent(order.id)}`}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 text-[13px] font-extrabold text-white transition-colors hover:bg-purple-700"
            >
              <PackageSearch className="h-4 w-4" />
              {t('checkout.trackThisOrder')}
            </Link>
            <Link
              href="/products"
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              {t('checkout.keepShopping')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>
        </section>

        {/* What happens next */}
        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          {nextSteps.map((step, index) => (
            <article
              key={step.title}
              className="rounded-3xl border border-slate-100 bg-white p-4"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <step.icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                {t('checkout.step', { step: index + 1 })}
              </p>
              <h2 className="mt-0.5 text-[13.5px] font-black tracking-tight text-slate-900">
                {step.title}
              </h2>
              <p className="mt-1 text-[12px] font-medium leading-relaxed text-slate-400">
                {step.body}
              </p>
            </article>
          ))}
        </section>

        {/* Order detail */}
        <section className="mt-5 overflow-hidden rounded-3xl border border-slate-100 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <h2 className="text-sm font-black tracking-tight text-slate-900">
              {itemCount === 1
                ? t('checkout.itemOrdered', { count: itemCount })
                : t('checkout.itemsOrdered', { count: itemCount })}
            </h2>
            <span className="text-[11.5px] font-bold text-slate-400">
              {t('checkout.placedDate', { date: formatDate(order.placedAt) })}
            </span>
          </div>

          <ul className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <li key={`${item.productId}-${item.variant}`} className="px-4 py-3.5 sm:px-5">
                <Link href={productPathById(item.productId)} className="flex items-center gap-3.5">
                  <img
                    src={item.image}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-xl bg-slate-50 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-slate-900">
                      {item.title}
                    </span>
                    <span className="block truncate text-[11.5px] font-medium text-slate-400">
                      {item.variant} · Qty {item.qty}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] font-black text-slate-900">
                    {formatCurrency(item.price * item.qty)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 border-t border-slate-100 px-4 py-4 sm:px-5">
            <Row label={t('bag.subtotal')} value={formatCurrency(order.subtotal)} />
            <Row
              label={t('bag.shipping')}
              value={order.shipping === 0 ? t('checkout.deliveryFree') : formatCurrency(order.shipping)}
            />
            {order.discount > 0 && (
              <Row
                label={order.discountCode ? `${t('bag.discount')} (${order.discountCode})` : t('bag.discount')}
                value={`−${formatCurrency(order.discount)}`}
                tone="emerald"
              />
            )}
            {order.discount === 0 && order.discountCode && (
              <Row
                label={t('bag.promoCode')}
                value={`${order.discountCode} (${t('bag.free')})`}
                tone="emerald"
              />
            )}
            <Row label={settings.taxLabel} value={formatCurrency(order.tax)} />
            <div className="flex items-baseline justify-between border-t border-slate-100 pt-2.5">
              <dt className="text-[13.5px] font-black text-slate-900">{t('bag.total')}</dt>
              <dd className="text-base font-black text-slate-900">
                {formatCurrency(order.total)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Delivery + payment */}
        <section className="mt-5 grid gap-3 sm:grid-cols-2">
          <article className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-black tracking-tight text-slate-900">
              <MapPin className="h-4 w-4 text-purple-600" />
              {t('checkout.deliveringTo')}
            </h2>
            <address className="mt-2.5 space-y-0.5 text-[12.5px] font-medium not-italic leading-relaxed text-slate-500">
              {order.shippingAddress.filter(Boolean).map((line, index) => (
                <span key={`${line}-${index}`} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-3 flex items-center gap-2 text-[12px] font-bold text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              {order.carrier} · {t('order.deliveryEstimate', { date: formatDate(order.estimatedDelivery) })}
            </p>
          </article>

          <article className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-black tracking-tight text-slate-900">
              <CreditCard className="h-4 w-4 text-purple-600" />
              {t('checkout.paidWith')}
            </h2>
            <p className="mt-2.5 text-[12.5px] font-medium text-slate-500">
              {order.paymentMethod}
            </p>
            <p className="mt-1 text-[12px] font-medium leading-relaxed text-slate-400">
              {t('checkout.chargedNotice', {
                amount: formatCurrency(order.total),
                date: formatDate(order.placedAt),
              })}
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-3.5 flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-50 px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
            >
              <Printer className="h-3.5 w-3.5" />
              {t('checkout.printReceipt')}
            </button>
          </article>
        </section>

        <p className="mt-6 text-center text-[12px] font-medium text-slate-400">
          {t('checkout.needToChange')}{' '}
          <Link
            href={`/profile/orders/${order.id}`}
            className="font-bold text-purple-600 hover:text-purple-700"
          >
            {t('checkout.yourOrderPage')}
          </Link>{' '}
          {t('checkout.untilPacked')}{' '}
          <Link href="/help" className="font-bold text-purple-600 hover:text-purple-700">
            {t('checkout.contactSupport')}
          </Link>
          .
        </p>
      </main>
    </div>
  );
}

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'emerald';
}) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-[12.5px] font-medium text-slate-400">{label}</dt>
      <dd
        className={`text-[12.5px] font-bold ${
          tone === 'emerald' ? 'text-emerald-600' : 'text-slate-700'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
