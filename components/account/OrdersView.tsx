'use client';

import { ameexOrderLabel } from '@/lib/ameex/localize';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Download,
  MapPin,
  PackageOpen,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { AccountTabs } from '@/components/account/AccountTabs';
import { StatusPill } from '@/components/ui/StatusPill';
import { useToast } from '@/context/ToastContext';
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { formatDate } from '@/lib/format';
import { productPathById } from '@/lib/products';
import {
  ORDER_STATUS_META,
  orderItemCount,
  type Order,
  type OrderStatus,
} from '@/lib/orders';
import { orderStatusView } from '@/lib/ameex/order-status';
import { cn } from '@/lib/utils';

type Tab = OrderStatus | 'all';

export function OrdersView({ orders: allOrders }: { orders: Order[] }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('all');

  const tabs: { key: Tab; label: string }[] = useMemo(() => [
    { key: 'all', label: t('order.tabAll') },
    { key: 'pending', label: t('order.status.pending') },
    { key: 'processing', label: t('order.status.processing') },
    { key: 'shipped', label: t('order.status.shipped') },
    { key: 'delivered', label: t('order.status.delivered') },
    { key: 'cancelled', label: t('order.status.cancelled') },
    { key: 'refunded', label: t('order.status.refunded') },
  ], [t]);

  /** Tab counts come from the customer's own orders, not the whole store. */
  const counts = useMemo(() => {
    const tally = { all: allOrders.length } as Record<Tab, number>;
    (Object.keys(ORDER_STATUS_META) as OrderStatus[]).forEach((status) => {
      tally[status] = allOrders.filter((order) => orderStatusView(order).filterStatus === status).length;
    });
    return tally;
  }, [allOrders]);

  const orders = useMemo(
    () => (tab === 'all' ? allOrders : allOrders.filter((order) => orderStatusView(order).filterStatus === tab)),
    [tab, allOrders]
  );

  return (
    <SidebarPageLayout
      title={t('order.title')}
      subtitle={t('order.subtitle', { count: allOrders.length })}
      breadcrumb={t('order.title')}
      trail={[{ label: t('nav.account'), href: '/profile' }]}
    >
      <AccountTabs />

      {/* Status filter — scrolls horizontally on phones */}
      <div
        role="tablist"
        aria-label={t('order.filterByStatus')}
        className="mb-6 flex gap-2 overflow-x-auto no-scrollbar py-1 w-full max-w-full"
      >
        {tabs.map((entry) => {
          const count = counts[entry.key] ?? 0;
          const isActive = tab === entry.key;
          return (
            <button
              key={entry.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(entry.key)}
              className={cn(
                'flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[12.5px] font-bold transition-all active:scale-95',
                isActive
                  ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              )}
            >
              <span className="whitespace-nowrap">{entry.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] font-black',
                  isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <EmptyOrders status={tab} />
      ) : (
        <ul className="space-y-4 w-full max-w-full">
          {orders.map((order) => (
            <li key={order.id}>
              <OrderCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </SidebarPageLayout>
  );
}

function OrderCard({ order }: { order: Order }) {
  const t = useT();
  const { addToast } = useToast();
  const { formatCurrency } = useStoreSettings();
  const meta = orderStatusView(order);
  const itemCount = orderItemCount(order);
  const canTrack = order.status === 'processing' || order.status === 'shipped';

  const localizedStatus = order.ameexTracking ? ameexOrderLabel(t, order.ameexTracking) : t(`order.status.${order.status}` as any) || meta.label;

  const reorder = () =>
    addToast({
      type: 'bag',
      title: t('order.reorderSuccess', { count: itemCount }),
      subtitle: t('order.reorderSubtitle', { id: order.id }),
      duration: 3600,
    });

  const downloadInvoice = () =>
    addToast({
      type: 'success',
      title: t('order.invoiceReady'),
      subtitle: t('order.invoiceSubtitle', { id: order.id, email: order.customer.email }),
      duration: 3600,
    });

  return (
    <article className="overflow-hidden rounded-3xl border border-slate-100 bg-white transition-shadow hover:shadow-md w-full max-w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-black tracking-tight text-slate-900">{order.id}</h3>
            <StatusPill label={localizedStatus} tone={meta.tone} />
          </div>
          <p className="mt-0.5 text-[11.5px] font-medium text-slate-400">
            {t('order.placedDetails', {
              date: formatDate(order.placedAt),
              count: itemCount,
              payment: order.paymentMethod,
            })}
          </p>
        </div>

        <Link
          href={`/profile/orders/${order.id}`}
          className="flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-purple-600 hover:text-purple-700"
        >
          <span>{t('order.details')}</span>
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>

      {/* Items */}
      <div className="px-4 py-4 sm:px-5">
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={`${order.id}-${item.productId}-${item.variant}`} className="flex items-center gap-3">
              <img
                src={item.image}
                alt=""
                className="h-14 w-14 shrink-0 rounded-2xl bg-slate-50 object-cover sm:h-16 sm:w-16"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-slate-900">{item.title}</p>
                <p className="truncate text-[11px] font-medium text-slate-400">{item.variant}</p>
                <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">
                  {formatCurrency(item.price)} × {item.qty}
                </p>
              </div>
              <Link
                href={productPathById(item.productId)}
                className="hidden shrink-0 rounded-xl border border-slate-200 px-3 py-1.5 text-[11.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 sm:block active:scale-95"
              >
                {t('order.buyAgain')}
              </Link>
            </li>
          ))}
        </ul>

        {/* Delivery line */}
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-3">
          {canTrack ? (
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
          ) : (
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          )}
          <p className="text-[11.5px] font-medium leading-relaxed text-slate-500">
            {canTrack ? (
              <>
                <span className="font-bold text-slate-700">{order.carrier}</span> ·{' '}
                {order.trackingNumber} · {t('order.arriving', { date: formatDate(order.estimatedDelivery) })}
              </>
            ) : (
              <>
                <span className="font-bold text-slate-700">{order.shippingAddress[0]}</span>
                {order.shippingAddress.length > 1 && `, ${order.shippingAddress[1]}`}
              </>
            )}
          </p>
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-[13px] font-medium text-slate-400">
          {t('order.orderTotal')}{' '}
          <span className="text-[15px] font-black text-slate-900">
            {formatCurrency(order.total)}
          </span>
        </p>

        <div className="flex flex-wrap gap-2">
          {canTrack && (
            <Link
              href={`/track?ref=${encodeURIComponent(order.id)}`}
              className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700 sm:flex-none shadow-2xs active:scale-95"
            >
              <Truck className="h-3.5 w-3.5" />
              <span>{t('order.track')}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={reorder}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 sm:flex-none shadow-2xs active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('order.reorder')}</span>
          </button>
          <button
            type="button"
            onClick={downloadInvoice}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 sm:flex-none shadow-2xs active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t('order.invoice')}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function EmptyOrders({ status }: { status: Tab }) {
  const t = useT();
  const statusLabel = status === 'all' ? '' : (t(`order.status.${status}` as any) || status);

  return (
    <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-12 text-center sm:py-16">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
        <PackageOpen className="h-6 w-6 text-purple-600" />
      </div>
      <h2 className="mt-4 text-lg font-black tracking-tight text-slate-900">
        {status === 'all'
          ? t('order.noOrders')
          : t('order.noOrdersStatus', { status: statusLabel })}
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-[13px] font-medium text-slate-400">
        {status === 'all'
          ? t('order.noOrdersBody')
          : t('order.noOrdersStatusBody')}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link
          href="/products"
          className="flex min-h-11 items-center rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700 shadow-md active:scale-95"
        >
          {t('order.startShopping')}
        </Link>
        <Link
          href="/collections"
          className="flex min-h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 shadow-2xs active:scale-95"
        >
          {t('order.exploreCollections')}
        </Link>
      </div>
    </div>
  );
}
