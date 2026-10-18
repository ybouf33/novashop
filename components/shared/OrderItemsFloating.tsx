'use client';

/**
 * A floating "what's inside the parcel" card that follows the pointer, shared
 * by the admin tables, the Ameex parcel cards and the tracking pages. Populated
 * from the order's line items (image, name, variant, quantity, line price) with
 * the order totals underneath. It never captures pointer events, so links and
 * buttons under it keep working.
 */

import React, { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '@/lib/format';
import type { Order } from '@/lib/orders';

export type PeekPosition = { x: number; y: number };

export interface OrderItemsLabels {
  /** Shown before the order id in the card header (e.g. "Order"). */
  order?: string;
  subtotal?: string;
  shipping?: string;
  discount?: string;
  tax?: string;
  total?: string;
  /** Per-item quantity text, e.g. "Qty 2" or "الكمية 2". */
  qty?: (qty: number) => string;
}

/**
 * Hover watcher for any element: once the pointer settles on the target for a
 * moment it reports the cursor position, follows it while it moves inside, and
 * clears the instant the pointer leaves. `getTarget` runs when the effect mounts
 * and must return the element to listen on (a card, the enclosing `<tr>`, …).
 */
export function usePeekPosition(getTarget: () => HTMLElement | null) {
  const [peek, setPeek] = useState<PeekPosition | null>(null);
  useEffect(() => {
    const target = getTarget();
    if (!target) return;
    let timer: number | null = null;
    const open = (event: MouseEvent) => {
      if (timer != null) window.clearTimeout(timer);
      timer = window.setTimeout(() => setPeek({ x: event.clientX, y: event.clientY }), 220);
    };
    const move = (event: MouseEvent) => {
      setPeek(current => (current ? { x: event.clientX, y: event.clientY } : current));
    };
    const close = () => {
      if (timer != null) window.clearTimeout(timer);
      timer = null;
      setPeek(null);
    };
    target.addEventListener('mouseenter', open);
    target.addEventListener('mousemove', move);
    target.addEventListener('mouseleave', close);
    return () => {
      target.removeEventListener('mouseenter', open);
      target.removeEventListener('mousemove', move);
      target.removeEventListener('mouseleave', close);
      close();
    };
  }, [getTarget]);
  return peek;
}

export function OrderItemsFloating({ order, peek, labels = {}, className }: {
  order: Order;
  peek: PeekPosition | null;
  labels?: OrderItemsLabels;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  if (!peek) return null;

  // Anchor just past the cursor, flipped away from the viewport edges.
  const width = 300;
  const height = cardRef.current?.offsetHeight ?? 260;
  const left = Math.min(Math.max(8, peek.x + 16), window.innerWidth - width - 12);
  const top = peek.y + height + 24 > window.innerHeight
    ? Math.max(8, peek.y - height - 16)
    : peek.y + 16;
  const qtyText = (qty: number) => (labels.qty ? labels.qty(qty) : `× ${qty}`);

  return (
    <div
      ref={cardRef}
      aria-hidden
      className={`pointer-events-none fixed z-50 w-[300px] select-none ${className || ''}`}
      style={{ left, top }}
    >
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xl shadow-slate-900/10">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
            {labels.order ? `${labels.order} ` : ''}{order.id}
          </span>
          <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-black text-slate-500">
            {order.items.reduce((sum, item) => sum + item.qty, 0)}
          </span>
        </div>
        <ul className="space-y-2.5 pt-2.5">
          {order.items.map(item => (
            <li key={`${item.productId}-${item.variant}`} className="flex items-center gap-2.5">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image}
                  alt=""
                  loading="lazy"
                  className="h-9 w-9 shrink-0 rounded-lg bg-slate-100 object-cover ring-1 ring-slate-200/70"
                />
              ) : (
                <span className="h-9 w-9 shrink-0 rounded-lg bg-slate-100 ring-1 ring-slate-200/70" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-bold text-slate-800">
                  {item.title}
                </span>
                <span className="block truncate text-[11px] font-medium text-slate-400">
                  {item.variant ? `${item.variant} · ` : ''}{qtyText(item.qty)}
                </span>
              </span>
              <span className="shrink-0 text-[12px] font-black text-slate-900">
                {formatCurrency(item.price * item.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2.5 space-y-1 border-t border-slate-100 pt-2">
          {order.subtotal !== order.total && (
            <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>{labels.subtotal || 'Subtotal'}</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </p>
          )}
          {order.shipping > 0 && (
            <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>{labels.shipping || 'Shipping'}</span>
              <span>{formatCurrency(order.shipping)}</span>
            </p>
          )}
          {order.discount > 0 && (
            <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>{labels.discount || 'Discount'}</span>
              <span>-{formatCurrency(order.discount)}</span>
            </p>
          )}
          {order.tax > 0 && (
            <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>{labels.tax || 'Tax'}</span>
              <span>{formatCurrency(order.tax)}</span>
            </p>
          )}
          <p className="flex items-center justify-between pt-0.5 text-[12px] font-black text-slate-900">
            <span>{labels.total || 'Total'}</span>
            <span>{formatCurrency(order.total)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
