'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '@/lib/format';
import type { Order } from '@/lib/orders';

/**
 * The Items cell of an orders row that doubles as a row-wide popover: hovering
 * the order row (we listen on the enclosing `<tr>` so the whole row is the hot
 * area) floats a card with the line items — image, name, variant, quantity and
 * line price — above the order totals. The card is `pointer-events-none` so it
 * never blocks the links and buttons inside the row, appears after a short
 * settled hover to avoid flicker on quick sweeps, and flips away from the
 * viewport edges.
 */
export function OrderItemsPeek({ order, count }: { order: Order; count: React.ReactNode }) {
  const at = useAdminTranslation();
  const cellRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const [peek, setPeek] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const row = cellRef.current?.closest('tr') as HTMLTableRowElement | null;
    if (!row) return;
    let timer: number | null = null;
    const open = (event: MouseEvent) => {
      if (timer != null) window.clearTimeout(timer);
      timer = window.setTimeout(() => setPeek({ x: event.clientX, y: event.clientY }), 220);
    };
    const move = (event: MouseEvent) => {
      // Only refresh the position once the card is open; while closed the
      // delayed open keeps quick mouse sweeps from popping cards everywhere.
      setPeek(current => (current ? { x: event.clientX, y: event.clientY } : current));
    };
    const close = () => {
      if (timer != null) window.clearTimeout(timer);
      timer = null;
      setPeek(null);
    };
    row.addEventListener('mouseenter', open);
    row.addEventListener('mousemove', move);
    row.addEventListener('mouseleave', close);
    return () => {
      row.removeEventListener('mouseenter', open);
      row.removeEventListener('mousemove', move);
      row.removeEventListener('mouseleave', close);
      close();
    };
  }, []);

  useEffect(() => () => { if (timer.current != null) window.clearTimeout(timer.current); }, []);

  // Anchor just past the cursor, pushed down when the card would leave the screen.
  let style: React.CSSProperties | undefined;
  if (peek) {
    const width = 300;
    const height = cardRef.current?.offsetHeight ?? 260;
    const left = Math.min(Math.max(8, peek.x + 16), window.innerWidth - width - 12);
    const top = peek.y + height + 24 > window.innerHeight
      ? Math.max(8, peek.y - height - 16)
      : peek.y + 16;
    style = { left, top };
  }

  return (
    <>
      <span ref={cellRef}>{count}</span>
      {peek && (
        <div
          ref={cardRef}
          aria-hidden
          className="pointer-events-none fixed z-50 w-[300px] select-none"
          style={style}
        >
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xl shadow-slate-900/10">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                {at('Order')} {order.id}
              </span>
              <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-black text-slate-500">
                {order.items.reduce((sum, item) => sum + item.qty, 0)}
              </span>
            </div>
            <ul className="space-y-2.5 pt-2.5">
              {order.items.map((item) => (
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
                      {item.variant ? `${item.variant} · ` : ''}{at('Qty')} {item.qty}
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
                  <span>{at('Subtotal')}</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </p>
              )}
              {order.shipping > 0 && (
                <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span>{at('Shipping')}</span>
                  <span>{formatCurrency(order.shipping)}</span>
                </p>
              )}
              {order.discount > 0 && (
                <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span>{at('Discount')}</span>
                  <span>-{formatCurrency(order.discount)}</span>
                </p>
              )}
              {order.tax > 0 && (
                <p className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span>{at('Tax')}</span>
                  <span>{formatCurrency(order.tax)}</span>
                </p>
              )}
              <p className="flex items-center justify-between pt-0.5 text-[12px] font-black text-slate-900">
                <span>{at('Total')}</span>
                <span>{formatCurrency(order.total)}</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
