import { ORDER_STATUS_META, type Order } from '@/lib/orders';

/** Carrier status for display/filtering; fulfilment actions still use the saved store status. */
export function orderStatusView(order: Order) {
  const tracking = order.ameexTracking;
  if (!tracking) return { ...ORDER_STATUS_META[order.status], filterStatus: order.status };
  return {
    label: tracking.stale && tracking.events.length ? `${tracking.label} · last saved` : tracking.label,
    tone: tracking.stale ? 'amber' as const : tracking.tone,
    filterStatus: tracking.orderStatus || order.status,
  };
}
