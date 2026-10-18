'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, Download, Eye, RefreshCw, ShoppingCart } from 'lucide-react';
import {
  AdminPageHeader,
  DataTable,
  EmptyState,
  Modal,
  StatCard,
  StatusBadge,
  adminButton,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { orderStatusView } from '@/lib/ameex/order-status';
import { OrderItemsPeek } from '@/components/admin/orders/OrderItemsPeek';
import { orderItemCount, type Order, type OrderStatus } from '@/lib/orders';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Orders, live from the SQLite database.
 *
 * Accepting an order is a real write: `PATCH /api/orders/[id]` with
 * `{ action: 'accept' }` moves it from `pending` to `processing`, stamps
 * `accepted_at`, ticks the "Order accepted" timeline step and decrements the
 * stock of every line item. Refreshing the page shows the new state.
 */

interface ApiOrder extends Order {
  acceptedAt: string | null;
  customerId: number | null;
}

const FILTERS: { key: OrderStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'refunded', label: 'Refunded' },
];

export default function AdminOrdersPage() {
  const at = useAdminTranslation();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Order awaiting confirmation in the accept dialog. */
  const [confirming, setConfirming] = useState<ApiOrder | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setError(null);
    try {
      const response = await fetch('/api/orders', { cache: 'no-store' });
      const data = (await response.json()) as { orders?: ApiOrder[]; error?: string };
      if (version !== loadVersion.current) return;
      if (data.orders) setOrders(data.orders);
      else setError(data.error ?? 'Could not load orders.');
    } catch {
      if (version === loadVersion.current) setError('Could not reach the database.');
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const refresh = () => { if (document.visibilityState === 'visible') void load(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      ++loadVersion.current;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  const counts = useMemo(() => {
    const base = { all: orders.length } as Record<OrderStatus | 'all', number>;
    FILTERS.forEach((filter) => {
      if (filter.key !== 'all') base[filter.key] = 0;
    });
    orders.forEach((order) => {
      const displayStatus = orderStatusView(order).filterStatus;
      base[displayStatus] = (base[displayStatus] ?? 0) + 1;
    });
    return base;
  }, [orders]);

  const rows = useMemo(
    () => (status === 'all' ? orders : orders.filter((order) => orderStatusView(order).filterStatus === status)),
    [orders, status]
  );

  const revenue = orders
    .filter((order) => order.status !== 'cancelled' && order.status !== 'refunded')
    .reduce((sum, order) => sum + order.total, 0);
  const units = orders.reduce((sum, order) => sum + orderItemCount(order), 0);
  const pending = orders.filter(order => order.status === 'pending').length;

  const accept = async (order: ApiOrder) => {
    setBusyId(order.id);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept' }),
      });
      const data = (await response.json()) as { order?: ApiOrder; error?: string };
      if (!response.ok || !data.order) {
        setError(data.error ?? 'Could not accept the order.');
      } else {
        // Swap the row in place so the table updates without a full reload.
        const accepted = data.order;
        setOrders((current) =>
          current.map((entry) => (entry.id === accepted.id ? accepted : entry))
        );
        setNotice(`${order.id} accepted — now processing, and stock has been reserved.`);
        void load();
      }
    } catch {
      setError('Could not reach the database.');
    } finally {
      setBusyId(null);
      setConfirming(null);
    }
  };

  const columns: Column<ApiOrder>[] = [
    {
      key: 'id',
      header: 'Order',
      sortValue: (order) => order.id,
      render: (order) => (
        <Link
          href={`/admin/orders/${order.id}`}
          className="font-black text-slate-900 hover:text-purple-600"
        >
          {order.id}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      sortValue: (order) => order.customer.name,
      render: (order) => (
        <span className="block">
          <span className="block font-bold text-slate-800">{order.customer.name}</span>
          <span className="block truncate text-[11px] text-slate-400">{order.customer.email}</span>
        </span>
      ),
    },
    {
      key: 'placedAt',
      header: 'Date',
      sortValue: (order) => order.placedAt,
      hideOnMobile: true,
      render: (order) => formatDate(order.placedAt),
    },
    {
      key: 'items',
      header: 'Items',
      sortValue: (order) => orderItemCount(order),
      hideOnMobile: true,
      className: 'cursor-help',
      render: (order) => <OrderItemsPeek order={order} count={orderItemCount(order)} />,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (order) => orderStatusView(order).label,
      render: (order) => {
        const meta = orderStatusView(order);
        return <span className="inline-flex flex-col items-start gap-1"><StatusBadge label={at(meta.label)} tone={meta.tone} dot />{order.ameexTracking && <span className="text-[10px] font-semibold text-slate-400">{at("Ameex ·") + " "}{order.ameexTracking.code}</span>}</span>;
      },
    },
    {
      key: 'total',
      header: 'Total',
      sortValue: (order) => order.total,
      align: 'right',
      render: (order) => (
        <span className="font-black text-slate-900">{formatCurrency(order.total)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (order) => (
        <span className="flex items-center justify-end gap-1.5">
          {order.status === 'pending' && (
            <button
              type="button"
              onClick={() => setConfirming(order)}
              disabled={busyId === order.id}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11.5px] font-black text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {busyId === order.id ? at("Accepting…") : at("Accept")}
            </button>
          )}
          <Link
            href={`/admin/orders/${order.id}`}
            aria-label={`Open order ${order.id}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Orders")}
        subtitle={
          loading ? at("Reading the database…") : `${orders.length} orders · Linked parcel statuses from Ameex.`
        }
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/api/admin/database/download"
              download="novashop.db"
              className={adminButton.secondary}
              title={at("Download novashop.db with all orders")}
            >
              <Download className="h-4 w-4" />
              {at("Download novashop.db")}</a>
            <button
              type="button"
              onClick={() => void load()}
              className={adminButton.secondary}
              disabled={loading}
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {at("Refresh")}</button>
          </div>
        }
      />

      {error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          <AlertCircle className="mt-px h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mb-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold text-emerald-700">
          {notice}
        </p>
      )}

      {pending > 0 && (
        <button
          type="button"
          onClick={() => setStatus('pending')}
          className="mb-3 flex w-full items-center gap-2.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-3 text-start transition-colors hover:bg-purple-100"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-600 text-[12px] font-black text-white">
            {pending}
          </span>
          <span className="text-[12.5px] font-bold text-purple-900">
            {pending === 1 ? at("order is") : at("orders are")} {at("waiting to be accepted — review and accept to start fulfilment.")}</span>
        </button>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={at("Net revenue")}
          value={formatCurrency(revenue)}
          hint={at("excludes cancelled and refunded")}
        />
        <StatCard label={at("Units ordered")} value={formatNumber(units)} hint={at("across all orders")} />
        <StatCard label={at("Awaiting acceptance")} value={formatNumber(pending)} hint={at("pending orders")} />
      </div>

      {/* Status filter — a scroll row on phones rather than a cramped wrap */}
      <div className="-mx-4 mt-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => setStatus(filter.key)}
            aria-pressed={status === filter.key}
            className={cn(
              'flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              status === filter.key
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
            )}
          >
            {at(filter.label)}
            <span
              className={cn(
                'rounded-full px-1.5 text-[10px] font-black',
                status === filter.key ? 'bg-white/25' : 'bg-slate-100 text-slate-500'
              )}
            >
              {counts[filter.key] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(order) => order.id}
        searchable={(order) =>
          `${order.id} ${order.customer.name} ${order.customer.email} ${order.trackingNumber}`
        }
        searchPlaceholder={at("Search by order, customer or tracking…")}
        initialSort={{ key: 'placedAt', dir: 'desc' }}
        href={(order) => `/admin/orders/${order.id}`}
        empty={
          <EmptyState
            icon={ShoppingCart}
            title={loading ? at("Reading orders…") : at("No orders in this status")}
            body={at("Switch the filter above, or clear the search.")}
          />
        }
        mobileRow={(order) => {
          const meta = orderStatusView(order);
          return (
            <div className="flex items-start gap-3">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-black text-slate-900">{order.id}</span>
                  <StatusBadge label={at(meta.label)} tone={meta.tone} />
                  {order.ameexTracking && <span className="text-[10px] font-semibold text-slate-400">{at("Ameex ·") + " "}{order.ameexTracking.code}</span>}
                </span>
                <span className="mt-0.5 block truncate text-[12px] font-bold text-slate-600">
                  {order.customer.name}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-slate-400">
                  {formatDate(order.placedAt)} · {orderItemCount(order)} {at("items")}</span>
                {order.status === 'pending' && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      // The whole card is a link — keep the tap on the button.
                      event.preventDefault();
                      event.stopPropagation();
                      setConfirming(order);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setConfirming(order);
                      }
                    }}
                    className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[12px] font-black text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {at("Accept order")}</span>
                )}
              </span>
              <span className="shrink-0 text-[13px] font-black text-slate-900">
                {formatCurrency(order.total)}
              </span>
            </div>
          );
        }}
      />

      <Modal
        open={confirming != null}
        onClose={() => setConfirming(null)}
        title={`Accept ${confirming?.id ?? 'order'}?`}
        subtitle={at("Confirms the order and starts fulfilment.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={() => confirming && void accept(confirming)}
              disabled={busyId != null}
              className={adminButton.primary}
            >
              <Check className="h-4 w-4" />
              {busyId != null ? at("Accepting…") : at("Accept order")}
            </button>
          </>
        }
      >
        {confirming && (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[13px] font-black text-slate-900">{confirming.customer.name}</p>
              <p className="text-[11.5px] font-medium text-slate-500">{confirming.customer.email}</p>
              <p className="mt-2 text-[12.5px] font-bold text-slate-700">
                {orderItemCount(confirming)} {" " + at("item(s) ·") + " "}{formatCurrency(confirming.total)}
              </p>
            </div>
            <p className="text-xs text-slate-500">{at("When Ameex is enabled, acceptance creates its parcel automatically.") + " "}<Link href="/admin/ameex" className="font-bold text-purple-600 underline">{at("Choose a delivery city or review Ameex requests")}</Link>.</p>
            <ul className="space-y-2">
              {confirming.items.map((item) => (
                <li key={`${item.productId}-${item.variant}`} className="flex items-center gap-2.5">
                  <img
                    src={item.image}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-lg bg-slate-100 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-slate-800">
                      {item.title}
                    </span>
                    <span className="block text-[11px] font-medium text-slate-400">
                      {item.variant} · ×{item.qty}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11.5px] font-medium leading-relaxed text-slate-500">
              {at("Accepting moves the order to")}<strong>{at("Processing")}</strong>{at(", records the acceptance time and reduces stock by the quantities above.")}</p>
          </div>
        )}
      </Modal>
    </>
  );
}
