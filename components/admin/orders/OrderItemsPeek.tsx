'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useRef } from 'react';
import { OrderItemsFloating, usePeekPosition } from '@/components/shared/OrderItemsFloating';
import type { Order } from '@/lib/orders';

/**
 * The Items cell of an orders row that doubles as a row-wide popover: hovering
 * the order row (we listen on the enclosing `<tr>` so the whole row is the hot
 * area) floats a card with the line items — image, name, variant, quantity and
 * line price — above the order totals. The card is `pointer-events-none`, so it
 * never blocks the links and buttons inside the row; it appears after a short
 * settled hover to avoid flicker on quick sweeps and flips away from the
 * viewport edges.
 */
export function OrderItemsPeek({ order, count }: { order: Order; count: React.ReactNode }) {
  const at = useAdminTranslation();
  const cellRef = useRef<HTMLSpanElement>(null);
  const getRow = useCallback(() => cellRef.current?.closest('tr') as HTMLTableRowElement | null, []);
  const peek = usePeekPosition(getRow);

  return (
    <>
      <span ref={cellRef}>{count}</span>
      {peek && (
        <OrderItemsFloating
          order={order}
          peek={peek}
          labels={{
            order: at('Order'),
            subtotal: at('Subtotal'),
            shipping: at('Shipping'),
            discount: at('Discount'),
            tax: at('Tax'),
            total: at('Total'),
            qty: qty => `${at('Qty')} ${qty}`,
          }}
        />
      )}
    </>
  );
}
