'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  ChevronRight,
  Loader2,
  MapPin,
  Package,
  PackageSearch,
  Search,
  Truck,
} from 'lucide-react';
import { ContentPage } from '@/components/ui/ContentPage';
import { StatusPill } from '@/components/ui/StatusPill';
import { formatCurrency, formatDate } from '@/lib/format';
import {
  ORDER_STATUS_META,
  orderItemCount,
  type Order,
} from '@/lib/orders';
import { productPathById } from '@/lib/products';
import { cn } from '@/lib/utils';

interface OrderTrackerProps {
  /** Seeded from `?ref=` so "Track" links from order history resolve immediately. */
  initialReference?: string;
}

export function OrderTracker({ initialReference = '' }: OrderTrackerProps) {
  const [reference, setReference] = useState(initialReference);
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<Order | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const fetchOrder = async (ref: string, mail?: string) => {
    if (!ref.trim()) return;
    console.log('Fetching order:', { ref, mail });
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ ref });
      if (mail?.trim()) params.set('email', mail);

      const response = await fetch(`/api/orders/lookup?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      console.log('Lookup response:', { status: response.status, ok: response.ok, hasOrder: !!data.order });

      if (response.ok) {
        setOrder(data.order);
      } else {
        console.error('Order lookup error:', data.error);
        setOrder(undefined);
        setError(
          data.error === 'Order not found'
            ? 'We could not find an order with that reference. Check the number, and if you entered an email make sure it matches the one used at checkout.'
            : data.error
        );
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  useEffect(() => {
    if (initialReference) {
      void fetchOrder(initialReference);
    }
  }, [initialReference]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void fetchOrder(reference, email);
  };

  return (
    <ContentPage
      title="Track your order"
      subtitle="Enter your order number — or the carrier's tracking number — to see exactly where your parcel is."
      eyebrow="Customer Service"
      icon={PackageSearch}
      breadcrumb="Track Order"
      hero={
        <form onSubmit={submit} className="rounded-2xl bg-white/12 p-3 backdrop-blur-sm">
          <div className="space-y-2">
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="NS-24106"
              aria-label="Order or tracking number"
              className="min-h-12 w-full rounded-xl border-0 bg-white px-4 text-sm font-bold uppercase tracking-wide text-slate-900 placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/60"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email used at checkout (optional)"
              aria-label="Email used at checkout"
              className="min-h-12 w-full rounded-xl border-0 bg-white px-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/60"
            />
            <button
              type="submit"
              disabled={loading || !reference.trim()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-[13px] font-extrabold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Track order
            </button>
          </div>
          <p className="mt-2.5 text-[11px] font-medium leading-relaxed text-purple-100">
            Enter your order ID (e.g. <span className="font-bold text-white">NS-24135</span>) or tracking number.
          </p>
        </form>
      }
    >
      {loading && !order ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : order ? (
        <TrackedOrder order={order} />
      ) : searched ? (
        <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
            <PackageSearch className="h-6 w-6 text-slate-300" />
          </div>
          <h2 className="mt-4 text-lg font-black tracking-tight text-slate-900">
            No order found
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] font-medium leading-relaxed text-slate-400">
            {error}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/profile/orders"
              className="flex min-h-11 items-center rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
            >
              See my orders
            </Link>
            <Link
              href="/help"
              className="flex min-h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              Get help
            </Link>
          </div>
        </div>
      ) : (
        <EmptyTrackerPrompt />
      )}
    </ContentPage>
  );
}

/* --------------------------------------------------------------- tracked view */

function TrackedOrder({ order }: { order: Order }) {
  const meta = ORDER_STATUS_META[order.status];
  const itemCount = orderItemCount(order);
  const inTransit = order.status === 'processing' || order.status === 'shipped';
  const doneCount = order.timeline.filter((event) => event.done).length;
  const progress = Math.round((doneCount / order.timeline.length) * 100);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 space-y-5">
      {/* Summary strip */}
      <section className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                {order.id}
              </h2>
              <StatusPill label={meta.label} tone={meta.tone} />
            </div>
            <p className="mt-1 text-[12px] font-medium text-slate-400">
              Placed {formatDate(order.placedAt)} · {itemCount}{' '}
              {itemCount === 1 ? 'item' : 'items'} · {formatCurrency(order.total)}
            </p>
          </div>
          <Link
            href={`/profile/orders/${order.id}`}
            className="flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-purple-600 hover:text-purple-700"
          >
            Full order detail
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-600 to-purple-400 transition-[width] duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-[11.5px] font-bold text-slate-400">
            {progress}% complete ·{' '}
            {inTransit
              ? `estimated delivery ${formatDate(order.estimatedDelivery)}`
              : meta.label.toLowerCase()}
          </p>
        </div>

        {inTransit && (
          <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
            {[
              { label: 'Carrier', value: order.carrier, icon: Truck },
              { label: 'Tracking number', value: order.trackingNumber, icon: Package },
              { label: 'Delivering to', value: order.shippingAddress[1] ?? order.shippingAddress[0], icon: MapPin },
            ].map((field) => (
              <div key={field.label} className="flex items-start gap-2.5">
                <field.icon className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
                <div className="min-w-0">
                  <dt className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                    {field.label}
                  </dt>
                  <dd className="truncate text-[12.5px] font-bold text-slate-800">
                    {field.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Timeline */}
        <section className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
          <h3 className="mb-4 text-sm font-black tracking-tight text-slate-900">
            Shipment history
          </h3>
          <ol className="relative space-y-5 pl-8">
            <span
              className="absolute left-[11px] top-1 bottom-1 w-0.5 rounded-full bg-slate-100"
              aria-hidden="true"
            />
            {order.timeline.map((event, index) => (
              <li
                key={event.label}
                className="animate-in fade-in slide-in-from-left-1 fill-mode-backwards relative"
                style={{ animationDelay: `${index * 70}ms`, animationDuration: '400ms' }}
              >
                <span
                  className={cn(
                    'absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white',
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
                  {event.label}
                </p>
                <p className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
                  {event.description}
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-slate-400">
                  {formatDate(event.date)}
                  {event.time !== '—' && ` · ${event.time}`}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Parcel contents */}
        <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white">
          <h3 className="border-b border-slate-100 px-4 py-3.5 text-sm font-black tracking-tight text-slate-900 sm:px-5">
            In this parcel
          </h3>
          <ul className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <li key={`${item.productId}-${item.variant}`} className="px-4 py-3.5 sm:px-5">
                <Link href={productPathById(item.productId)} className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl bg-slate-50 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-slate-900">
                      {item.title}
                    </span>
                    <span className="block truncate text-[11px] font-medium text-slate-400">
                      {item.variant} · Qty {item.qty}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Delivery address
            </p>
            <address className="mt-1.5 space-y-0.5 text-[12.5px] font-medium not-italic leading-relaxed text-slate-600">
              {order.shippingAddress.filter(Boolean).map((line, index) => (
                <span key={`${line}-${index}`} className="block">
                  {line}
                </span>
              ))}
            </address>
            <Link
              href="/help"
              className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-slate-50 text-[12.5px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
            >
              Something wrong? Get help
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyTrackerPrompt() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        {
          icon: Search,
          title: 'Find your order number',
          body: 'It starts with NOVA- and is in your confirmation email, or on the order in My Orders.',
        },
        {
          icon: Truck,
          title: 'Or use the carrier number',
          body: 'The tracking number from your dispatch email works here too — no need to look up the order.',
        },
        {
          icon: MapPin,
          title: 'Signed in already?',
          body: 'My Orders shows live status for every order without typing anything.',
        },
      ].map((card) => (
        <article key={card.title} className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <card.icon className="h-4.5 w-4.5" />
          </span>
          <h2 className="mt-3 text-[13.5px] font-black tracking-tight text-slate-900">
            {card.title}
          </h2>
          <p className="mt-1 text-[12.5px] font-medium leading-relaxed text-slate-400">
            {card.body}
          </p>
        </article>
      ))}
    </div>
  );
}
