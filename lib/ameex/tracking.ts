import type { OrderStatus, StatusTone } from '@/lib/orders';
import { object } from './client';

export interface DeliveryEvent {
  status: string; substatus: string; label: string; providerLabel: string; detail: string; comment: string;
  time: number; date: string;
}
export interface DeliveryTracking {
  code: string; status: string; label: string; description: string; tone: StatusTone;
  stage: number | null; orderStatus?: OrderStatus; events: DeliveryEvent[];
  checkedAt: string | null; stale: boolean; error?: string; sandbox: boolean;
}
export const DELIVERY_STEPS = ['Parcel created', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];
const STATUS: Record<string, { label: string; description: string; stage: number | null; tone: StatusTone; orderStatus?: OrderStatus }> = {
  DRAFT: { label: 'Parcel prepared', description: 'The parcel is being prepared for Ameex.', stage: 0, tone: 'purple', orderStatus: 'processing' },
  NEW_PARCEL: { label: 'Parcel created', description: 'Ameex has received the delivery request. Pickup is the next step.', stage: 0, tone: 'purple', orderStatus: 'processing' },
  WAITING_PICKUP: { label: 'Awaiting pickup', description: 'The parcel is waiting for an Ameex courier to collect it.', stage: 0, tone: 'amber', orderStatus: 'processing' },
  PICKED_UP: { label: 'Picked up', description: 'Ameex has collected the parcel.', stage: 1, tone: 'sky', orderStatus: 'shipped' },
  RECEIVED: { label: 'At the delivery hub', description: 'The parcel has arrived at an Ameex delivery hub.', stage: 2, tone: 'sky', orderStatus: 'shipped' },
  SENT: { label: 'In transit', description: 'The parcel is travelling through the delivery network.', stage: 2, tone: 'sky', orderStatus: 'shipped' },
  IN_SHIPMENT: { label: 'In transit', description: 'The parcel is on its way to the destination area.', stage: 2, tone: 'sky', orderStatus: 'shipped' },
  DISTRIBUTION: { label: 'Out for delivery', description: 'The parcel is out for delivery with the courier.', stage: 3, tone: 'sky', orderStatus: 'shipped' },
  DISPOSITION: { label: 'Available for collection', description: 'The parcel is available for collection. Check the carrier instructions.', stage: null, tone: 'amber' },
  DELIVERED: { label: 'Delivered', description: 'Ameex reports that the parcel has been delivered.', stage: 4, tone: 'emerald', orderStatus: 'delivered' },
  RETURNED: { label: 'Returned', description: 'Ameex reports that the parcel has been returned. Contact the store for the next step.', stage: null, tone: 'rose' },
  CANCELED: { label: 'Delivery cancelled', description: 'The carrier delivery was cancelled. Contact the store for assistance.', stage: null, tone: 'rose' },
  CANCELED_TEAM: { label: 'Delivery cancelled', description: 'The carrier delivery was cancelled. Contact the store for assistance.', stage: null, tone: 'rose' },
  NO_ANSWER: { label: 'Delivery attempt: no answer', description: 'The courier could not reach the recipient. Please contact the store or courier.', stage: null, tone: 'amber' },
  NO_ANSWER_SMS: { label: 'Delivery attempt: no answer', description: 'The courier could not reach the recipient and sent a message.', stage: null, tone: 'amber' },
  REFUSED: { label: 'Delivery refused', description: 'The carrier reported that delivery was refused.', stage: null, tone: 'rose' },
  POSTPONED: { label: 'Delivery postponed', description: 'Delivery has been postponed. Await a new update from Ameex.', stage: null, tone: 'amber' },
  // Carrier settlement is not a customer refund; never map REFUNDED to refunded.
  REFUNDED: { label: 'Carrier settlement recorded', description: 'Ameex recorded a settlement update. This does not indicate a customer refund.', stage: null, tone: 'slate' },
};
const string = (value: unknown) => typeof value === 'string' ? value.trim() : '';
export function deliveryStatus(status: string, providerLabel = '') {
  return STATUS[status] || { label: providerLabel || status.replaceAll('_', ' ').toLowerCase() || 'Status unavailable', description: 'Latest update reported by Ameex. See the shipment history for details.', stage: null, tone: 'slate' as StatusTone };
}
/**
 * Parcels listed by `Parcels/Json` identify their status differently per
 * account: numeric codes, Ameex status keys (`DELIVERED`, `NEW_PARCEL`, …) or
 * only the French label. Resolve all three into one of the store's status
 * families so filters, counters and colors agree everywhere.
 */
export type ParcelStatutKind = 'delivered' | 'new' | 'returned' | 'transit' | 'unknown';

export function parcelStatutKind(statut: string, statutName = ''): ParcelStatutKind {
  const code = statut.trim();
  const name = statutName.toLowerCase();
  if (/^(DELIVERED|LIVRE)$/i.test(code) || code === '10' || /livr|deliv/.test(name)) return 'delivered';
  if (/^(NEW_PARCEL|DRAFT)$/i.test(code) || code === '1' || /nouveau|\bnew\b/.test(name)) return 'new';
  if (/^(RETURNED|CANCELED|CANCELED_TEAM|REFUSED)$/i.test(code) || ['9', '11'].includes(code) || /retour|annul|return|cancel/.test(name)) return 'returned';
  if (!code && !name) return 'unknown';
  return 'transit';
}

export function parcelStatutTone(statut: string, statutName = ''): StatusTone {
  const kind = parcelStatutKind(statut, statutName);
  switch (kind) {
    case 'delivered': return 'emerald';
    case 'new': return 'purple';
    case 'returned': return 'rose';
    case 'unknown': return 'slate';
    default: return STATUS[statut.trim().toUpperCase()]?.tone || 'sky';
  }
}

export function normalizeTracking(code: string, rows: unknown, sandbox = false, checkedAt = new Date().toISOString()): DeliveryTracking {
  const events = (Array.isArray(rows) ? rows : Object.values(object(rows))).map(object).filter(row => string(row.statut)).map(row => {
    const status = string(row.statut);
    const providerLabel = string(row.statut_name);
    const numeric = Number(row.sorting_time || row.time);
    const time = Number.isFinite(numeric) && numeric > 0 ? numeric * 1000 : Date.parse(string(row.time_str).replace(' ', 'T') + '+01:00') || 0;
    return { status, substatus: string(row.statut_s), label: deliveryStatus(status, providerLabel).label, providerLabel, detail: string(row.statut_s_name), comment: string(row.comment), time, date: string(row.time_str) };
  }).sort((a, b) => b.time - a.time);
  const latest = events[0];
  if (!latest) return unavailableTracking(code, 'No shipment updates have been returned by Ameex yet.');
  // Sub-status exceptions (e.g. NO_ANSWER) override the normal progress indicator.
  const substatus = latest.substatus;
  const effectiveStatus = substatus && STATUS[substatus] ? substatus : latest.status;
  return { code, status: effectiveStatus, ...deliveryStatus(effectiveStatus, latest.providerLabel), events, checkedAt, stale: false, sandbox };
}
export function unavailableTracking(code: string, error = 'Ameex tracking is temporarily unavailable. Please try again shortly.'): DeliveryTracking {
  return { code, status: 'UNAVAILABLE', label: 'Tracking unavailable', description: error, tone: 'slate', stage: null, events: [], checkedAt: null, stale: true, error, sandbox: false };
}
export function normalizeTrackingResponse(api: Record<string, unknown>, codes: string[]): DeliveryTracking[] {
  return codes.map(code => normalizeTracking(code, Array.isArray(api.tracking) && codes.length === 1 ? api.tracking : object(api.tracking)[code], api.sandbox === 1));
}
