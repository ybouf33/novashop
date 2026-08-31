'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Mail,
  MapPin,
  Package,
  Phone,
  Printer,
  Truck,
  User,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  FormField,
  Modal,
  StatusBadge,
  adminButton,
  adminInput,
} from '@/components/admin/ui/AdminUI';
import {
  ORDER_STATUS_META,
  orderItemCount,
  type Order,
  type OrderStatus,
} from '@/lib/orders';
import { formatCurrency, formatDate } from '@/lib/format';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { productPathById } from '@/lib/products';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: OrderStatus[] = [
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export function AdminOrderDetail({ order }: { order: Order }) {
  const { settings } = useStoreSettings();
  /**
   * Status changes are real writes to the SQLite database via
   * `PATCH /api/orders/[id]`. Accepting a pending order is a distinct action —
   * it also stamps `accepted_at`, ticks the timeline and reserves stock — so it
   * gets its own button rather than being one of the status options.
   */
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState(order.total.toFixed(2));
  const [note, setNote] = useState('');

  const meta = ORDER_STATUS_META[status];

  const patch = async (body: Record<string, unknown>, success: string) => {
    setBusy(true);
    setFailure(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { order?: Order; error?: string };
      if (!response.ok || !data.order) {
        setFailure(data.error ?? 'The database rejected the change.');
        return false;
      }
      setStatus(data.order.status);
      setNotice(success);
      return true;
    } catch {
      setFailure('Could not reach the database.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link
        href="/admin/orders"
        className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All orders
      </Link>

      <AdminPageHeader
        title={order.id}
        subtitle={`Placed ${formatDate(order.placedAt)} · ${orderItemCount(order)} items · ${formatCurrency(order.total)}`}
        actions={
          <>
            <button type="button" onClick={() => window.print()} className={adminButton.secondary}>
              <Printer className="h-4 w-4" />
              Invoice
            </button>
            {status === 'pending' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void patch(
                    { action: 'accept' },
                    'Order accepted — now processing, and stock has been reserved.'
                  )
                }
                className={adminButton.primary}
              >
                <Check className="h-4 w-4" />
                {busy ? 'Accepting…' : 'Accept order'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRefundOpen(true)}
                className={adminButton.danger}
              >
                Refund
              </button>
            )}
          </>
        }
      />

      {status === 'pending' && (
        <div className="mb-3 flex flex-col gap-2.5 rounded-2xl border border-purple-200 bg-purple-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] font-bold leading-relaxed text-purple-900">
            This order is waiting to be accepted. Accepting confirms it with the customer,
            starts fulfilment and reduces stock by the quantities below.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void patch(
                { action: 'accept' },
                'Order accepted — now processing, and stock has been reserved.'
              )
            }
            className={cn(adminButton.primary, 'shrink-0 justify-center')}
          >
            <Check className="h-4 w-4" />
            {busy ? 'Accepting…' : 'Accept order'}
          </button>
        </div>
      )}

      {failure && (
        <p className="animate-in fade-in mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-bold text-rose-700 duration-150">
          {failure}
        </p>
      )}

      {notice && !failure && (
        <p className="animate-in fade-in mb-3 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12px] font-bold text-emerald-800 duration-150">
          <Check className="h-4 w-4 shrink-0" />
          {notice}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        {/* Left: items and timeline */}
        <div className="space-y-3 lg:col-span-2">
          <AdminCard title="Items" bodyClassName="p-0">
            <ul className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variant}`} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                  <img
                    src={item.image}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl bg-slate-50 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={productPathById(item.productId)}
                      className="block truncate text-[12.5px] font-bold text-slate-900 hover:text-purple-600"
                    >
                      {item.title}
                    </Link>
                    <p className="text-[11.5px] font-medium text-slate-400">
                      {item.variant} · {formatCurrency(item.price)} each
                    </p>
                  </div>
                  <span className="w-10 shrink-0 text-center text-[12px] font-bold text-slate-500">
                    ×{item.qty}
                  </span>
                  <span className="shrink-0 text-[12.5px] font-black text-slate-900">
                    {formatCurrency(item.price * item.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="space-y-2 border-t border-slate-100 px-4 py-4 sm:px-5">
              <Row label="Subtotal" value={formatCurrency(order.subtotal)} />
              <Row
                label="Shipping"
                value={order.shipping === 0 ? 'Free' : formatCurrency(order.shipping)}
              />
              {order.discount > 0 && (
                <Row label="Discount" value={`−${formatCurrency(order.discount)}`} tone="emerald" />
              )}
              <Row label={settings.taxLabel} value={formatCurrency(order.tax)} />
              <div className="flex items-baseline justify-between border-t border-slate-100 pt-2.5">
                <dt className="text-[13px] font-black text-slate-900">Total</dt>
                <dd className="text-[15px] font-black text-slate-900">
                  {formatCurrency(order.total)}
                </dd>
              </div>
            </dl>
          </AdminCard>

          <AdminCard title="Fulfilment timeline">
            <ol className="relative space-y-4 pl-7">
              <span className="absolute left-[11px] top-1 bottom-1 w-0.5 rounded-full bg-slate-100" />
              {order.timeline.map((event) => (
                <li key={event.label} className="relative">
                  <span
                    className={cn(
                      'absolute -left-7 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white',
                      event.done ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-400'
                    )}
                  >
                    {event.done ? (
                      <Check className="h-3 w-3 stroke-[3]" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  <p
                    className={cn(
                      'text-[12.5px] font-black',
                      event.done ? 'text-slate-900' : 'text-slate-400'
                    )}
                  >
                    {event.label}
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
                    {event.description}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    {formatDate(event.date)} · {event.time}
                  </p>
                </li>
              ))}
            </ol>
          </AdminCard>

          <AdminCard title="Internal note" subtitle="Visible to staff only">
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              placeholder="e.g. customer asked to leave the parcel with the concierge"
              className={cn(adminInput, 'min-h-24 resize-y py-2.5 leading-relaxed')}
            />
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                disabled={!note.trim()}
                onClick={() => setNote('')}
                className={adminButton.primary}
              >
                Save note
              </button>
            </div>
          </AdminCard>
        </div>

        {/* Right: status, customer, shipping, payment */}
        <div className="space-y-3">
          <AdminCard title="Status">
            <StatusBadge label={meta.label} tone={meta.tone} dot className="text-[11.5px]" />
            <div className="mt-3 space-y-1.5">
              {STATUS_OPTIONS.map((option) => {
                const optionMeta = ORDER_STATUS_META[option];
                const active = option === status;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={busy || active}
                    onClick={() =>
                      void patch(
                        { status: option },
                        `Status saved as “${optionMeta.label}”.`
                      )
                    }
                    className={cn(
                      'flex min-h-10 w-full items-center gap-2.5 rounded-xl border px-3 text-[12.5px] font-bold capitalize transition-colors disabled:cursor-default',
                      active
                        ? 'border-purple-600 bg-purple-50 text-purple-700'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
                    )}
                  >
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        active ? 'bg-purple-600' : 'bg-slate-300'
                      )}
                    />
                    {optionMeta.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11px] font-medium leading-relaxed text-slate-400">
              Saved to the database as soon as you pick one.
            </p>
          </AdminCard>

          <AdminCard title="Customer">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-[12px] font-black text-white">
                {order.customer.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-black text-slate-900">
                  {order.customer.name}
                </p>
                <Link
                  href="/admin/customers"
                  className="text-[11.5px] font-bold text-purple-600 hover:text-purple-700"
                >
                  View profile
                </Link>
              </div>
            </div>
            <ul className="mt-3.5 space-y-2 border-t border-slate-100 pt-3.5">
              <IconRow icon={Mail} value={order.customer.email} />
              <IconRow icon={Phone} value={order.customer.phone} />
              <IconRow icon={User} value={`Account since ${formatDate('2024-11-02')}`} />
            </ul>
          </AdminCard>

          <AdminCard title="Shipping">
            <address className="flex gap-2.5 text-[12px] font-medium not-italic leading-relaxed text-slate-500">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
              <span>
                {order.shippingAddress.filter(Boolean).map((line, index) => (
                  <span key={`${line}-${index}`} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </address>
            <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3">
              <IconRow icon={Truck} value={order.carrier} />
              <IconRow icon={Package} value={order.trackingNumber} />
            </ul>
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[11.5px] font-bold text-slate-500">
              Estimated delivery {formatDate(order.estimatedDelivery)}
            </p>
          </AdminCard>

          <AdminCard title="Payment">
            <ul className="space-y-2">
              <IconRow icon={CreditCard} value={order.paymentMethod} />
            </ul>
            <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-[11.5px] font-bold text-emerald-700">
              {formatCurrency(order.total)} captured
            </p>
          </AdminCard>
        </div>
      </div>

      <Modal
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        title={`Refund ${order.id}`}
        subtitle="Marks the order refunded in the database. No payment provider is connected, so no money moves."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRefundOpen(false)}
              className={adminButton.secondary}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const ok = await patch(
                  { status: 'refunded' },
                  `Order marked refunded for ${formatCurrency(Number(refundAmount) || order.total)}.`
                );
                if (ok) setRefundOpen(false);
              }}
              className={adminButton.primary}
            >
              {busy ? 'Saving…' : 'Issue refund'}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormField label="Amount" hint={`Order total is ${formatCurrency(order.total)}.`}>
            <input
              value={refundAmount}
              onChange={(event) => setRefundAmount(event.target.value)}
              inputMode="decimal"
              className={adminInput}
            />
          </FormField>
          <FormField label="Reason">
            <select className={adminInput} defaultValue="damaged">
              <option value="damaged">Item arrived damaged</option>
              <option value="wrong">Wrong item sent</option>
              <option value="late">Delivered too late</option>
              <option value="goodwill">Goodwill gesture</option>
            </select>
          </FormField>
          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11.5px] font-medium leading-relaxed text-slate-500">
            The customer would normally receive an email confirming the refund and
            see it on {order.paymentMethod} within 5–10 business days.
          </p>
        </div>
      </Modal>
    </>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'emerald' }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-[12px] font-medium text-slate-400">{label}</dt>
      <dd
        className={cn(
          'text-[12px] font-bold',
          tone === 'emerald' ? 'text-emerald-600' : 'text-slate-700'
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function IconRow({
  icon: Icon,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
}) {
  return (
    <li className="flex items-center gap-2.5 text-[12px] font-medium text-slate-500">
      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span className="truncate">{value}</span>
    </li>
  );
}
