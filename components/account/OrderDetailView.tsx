'use client';

import { ameexOrderLabel } from '@/lib/ameex/localize';
import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Download,
  MapPin,
  Phone,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { DeliveryProgress } from '@/components/shared/DeliveryProgress';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { StatusPill } from '@/components/ui/StatusPill';
import { useToast } from '@/context/ToastContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { formatDate } from '@/lib/format';
import { ORDER_STATUS_META, orderItemCount, type Order } from '@/lib/orders';
import { productPathById } from '@/lib/products';
import { localizeTimelineLabel, localizeTimelineDesc } from '@/components/content/OrderTracker';
import { cn } from '@/lib/utils';

export function OrderDetailView({ order }: { order: Order }) {
  const t = useT();
  const { addToast } = useToast();
  const { settings, formatCurrency } = useStoreSettings();
  const meta = ORDER_STATUS_META[order.status];
  const itemCount = orderItemCount(order);
  const canTrack = order.status === 'processing' || order.status === 'shipped';

  const localizedStatus = order.ameexTracking ? ameexOrderLabel(t, order.ameexTracking) : t(`order.status.${order.status}` as any) || meta.label;

  return (
    <SidebarPageLayout
      title={t('order.orderNumber', { id: order.id })}
      subtitle={`${t('order.placedOn', { date: formatDate(order.placedAt) })} · ${t('order.items', { count: itemCount })} · ${formatCurrency(order.total)}`}
      breadcrumb={order.id}
      trail={[
        { label: t('nav.account'), href: '/profile' },
        { label: t('order.title'), href: '/profile/orders' },
      ]}
      showNewsletter={false}
      actions={<StatusPill label={localizedStatus} tone={order.ameexTracking?.tone || meta.tone} className="text-[12px]" />}
    >
      <Link
        href="/profile/orders"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-slate-500 hover:text-purple-600 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
        <span>{t('order.allOrdersLink')}</span>
      </Link>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        {/* Left column */}
        <div className="space-y-5">
          {/* Timeline */}
          {order.ameexTracking ? <div className="space-y-3"><DeliveryProgress tracking={order.ameexTracking} order={order} /><Link href={`/track?ref=${encodeURIComponent(order.id)}`} className="inline-flex text-sm font-bold text-purple-600">Refresh shipment tracking</Link></div> : <section className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
            <h2 className="mb-4 text-sm font-black tracking-tight text-slate-900">
              {t('order.deliveryProgress')}
            </h2>
            <ol className="relative space-y-5 ps-8">
              {/* Rail behind the markers */}
              <span
                className="absolute start-[11px] top-1 bottom-1 w-0.5 rounded-full bg-slate-100"
                aria-hidden="true"
              />
              {order.timeline.map((event) => (
                <li key={event.label} className="relative">
                  <span
                    className={cn(
                      'absolute -start-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white',
                      event.done ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-400'
                    )}
                    aria-hidden="true"
                  >
                    {event.done ? (
                      <Check className="h-3 w-3 stroke-[3]" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </span>
                  <p
                    className={cn(
                      'text-[13px] font-black tracking-tight',
                      event.done ? 'text-slate-900' : 'text-slate-400'
                    )}
                  >
                    {localizeTimelineLabel(event.label, t)}
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
                    {localizeTimelineDesc(event.description, t)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-slate-400">
                    {formatDate(event.date)}
                    {event.time !== '—' && ` · ${event.time}`}
                  </p>
                </li>
              ))}
            </ol>

            {canTrack && (
              <Link
                href={`/track?ref=${encodeURIComponent(order.id)}`}
                className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13px] font-bold text-white transition-colors hover:bg-purple-700 shadow-sm active:scale-95"
              >
                <Truck className="h-4 w-4" />
                <span>{t('order.trackThisShipment')}</span>
              </Link>
            )}
          </section>

          }

          {/* Items */}
          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white">
            <h2 className="border-b border-slate-100 px-4 py-3.5 text-sm font-black tracking-tight text-slate-900 sm:px-5">
              {t('order.items', { count: itemCount })}
            </h2>
            <ul className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <li
                  key={`${item.productId}-${item.variant}`}
                  className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
                >
                  <img
                    src={item.image}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-2xl bg-slate-50 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={productPathById(item.productId)}
                      className="block truncate text-[13px] font-bold text-slate-900 hover:text-purple-600 transition-colors"
                    >
                      {item.title}
                    </Link>
                    <p className="truncate text-[11px] font-medium text-slate-400">
                      {item.variant}
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">
                      {t('order.qty', { qty: item.qty })}
                    </p>
                  </div>
                  <p className="shrink-0 text-[14px] font-black text-slate-900">
                    {formatCurrency(item.price * item.qty)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Summary */}
          <section className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-black tracking-tight text-slate-900">{t('order.orderSummary')}</h2>
            <dl className="space-y-2 text-[12.5px] font-medium">
              <Row label={t('bag.subtotal')} value={formatCurrency(order.subtotal)} />
              {order.discount > 0 && (
                <Row
                  label={order.discountCode ? `${t('bag.discount')} (${order.discountCode})` : t('bag.discount')}
                  value={`−${formatCurrency(order.discount)}`}
                  valueClass="text-emerald-600"
                />
              )}
              {order.discount === 0 && order.discountCode && (
                <Row
                  label={t('bag.promoCode')}
                  value={`${order.discountCode} (${t('bag.free')})`}
                  valueClass="text-emerald-600"
                />
              )}
              <Row
                label={t('bag.shipping')}
                value={order.shipping === 0 ? t('bag.free') : formatCurrency(order.shipping)}
              />
              <Row label={`${settings.taxLabel} (${settings.taxRate}%)`} value={formatCurrency(order.tax)} />
              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                <dt className="text-[13px] font-black text-slate-900">{t('bag.total')}</dt>
                <dd className="text-[17px] font-black text-slate-900">
                  {formatCurrency(order.total)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() =>
                  addToast({
                    type: 'success',
                    title: t('order.invoiceReady'),
                    subtitle: t('order.invoiceSubtitle', { id: order.id, email: order.customer.email }),
                    duration: 3600,
                  })
                }
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 shadow-2xs active:scale-95"
              >
                <Download className="h-4 w-4" />
                <span>{t('order.downloadInvoice')}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  addToast({
                    type: 'bag',
                    title: t('order.reorderSuccess', { count: itemCount }),
                    subtitle: t('order.reorderSubtitle', { id: order.id }),
                    duration: 3600,
                  })
                }
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 shadow-2xs active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t('order.reorderEverything')}</span>
              </button>
            </div>
          </section>

          {/* Shipping address */}
          <section className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black tracking-tight text-slate-900">
              <MapPin className="h-4 w-4 text-purple-600" />
              <span>{t('order.shippingAddress')}</span>
            </h2>
            <p className="text-[12.5px] font-bold text-slate-900">{order.customer.name}</p>
            <address className="mt-1 space-y-0.5 text-[12.5px] font-medium not-italic leading-relaxed text-slate-500">
              {order.shippingAddress.filter(Boolean).map((line, index) => (
                <span key={`${line}-${index}`} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              <span dir="ltr">{order.customer.phone}</span>
            </p>
          </section>

          {/* Payment */}
          <section className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black tracking-tight text-slate-900">
              <CreditCard className="h-4 w-4 text-purple-600" />
              <span>{t('order.payment')}</span>
            </h2>
            <p className="text-[12.5px] font-bold text-slate-900">{order.paymentMethod}</p>
            <p className="mt-1 text-[12px] font-medium text-slate-400">
              {t('order.chargedOn', {
                amount: formatCurrency(order.total),
                date: formatDate(order.placedAt),
              })}
            </p>
          </section>

          <Link
            href="/help"
            className="flex min-h-11 items-center justify-center rounded-xl bg-slate-50 text-[13px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
          >
            {t('order.needHelp')}
          </Link>
        </div>
      </div>
    </SidebarPageLayout>
  );
}

function Row({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-slate-400">{label}</dt>
      <dd className={cn('font-bold text-slate-700', valueClass)}>{value}</dd>
    </div>
  );
}
