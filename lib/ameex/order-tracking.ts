import { createHash } from 'node:crypto';
import { getDb } from '@/lib/db';
import type { Order } from '@/lib/orders';
import { credentials, getParcel } from './service';
import { object, requestAmeex } from './client';
import { normalizeTrackingResponse, unavailableTracking, type DeliveryTracking } from './tracking';

function cacheDb() {
  const db = getDb();
  db.exec('CREATE TABLE IF NOT EXISTS ameex_tracking_cache (cache_key TEXT PRIMARY KEY, result TEXT NOT NULL)');
  return db;
}
type Credentials = ReturnType<typeof credentials>;
function key(code: string, config: Credentials) {
  return createHash('sha256').update(`${config.apiId}\0${config.apiKey}\0${code}`).digest('hex');
}
function cached(code: string, config: Credentials): DeliveryTracking | undefined {
  const row = cacheDb().prepare('SELECT result FROM ameex_tracking_cache WHERE cache_key=?').get(key(code, config));
  if (!row) return;
  try { return JSON.parse(String(row.result)) as DeliveryTracking; } catch { return; }
}
function save(tracking: DeliveryTracking, config: Credentials) {
  if (tracking.stale || !tracking.events.length) return;
  cacheDb().prepare('INSERT INTO ameex_tracking_cache VALUES (?,?) ON CONFLICT(cache_key) DO UPDATE SET result=excluded.result').run(key(tracking.code, config), JSON.stringify(tracking));
}
export function orderParcelCode(order: Order): string {
  const code = getParcel(order.id)?.code || (/^ameex(?:\.ma)?$/i.test(order.carrier.trim()) ? order.trackingNumber.trim() : '');
  return /^[A-Za-z0-9_-]{6,100}$/.test(code) ? code : '';
}

export async function trackingForOrders(orders: Order[], fresh = false): Promise<Map<string, DeliveryTracking>> {
  const result = new Map<string, DeliveryTracking>();
  const linked = orders.map(order => ({ order, code: orderParcelCode(order) })).filter(item => item.code);
  const legacy = linked.filter(item => getParcel(item.order.id)?.code !== item.code);
  const invalid = new Set<string>();
  for (let offset = 0; offset < legacy.length; offset += 100) {
    const batch = legacy.slice(offset, offset + 100);
    try {
      const info = await requestAmeex(credentials(), 'Parcels/MassInfo', { codes: [...new Set(batch.map(item => item.code))].join(',') });
      batch.forEach(({ order, code }) => {
        if (object(object(info.parcels)[code]).order_num !== order.id) {
          invalid.add(order.id);
          result.set(order.id, unavailableTracking(code, 'The carrier reference could not be verified for this order. Please contact the store.'));
        }
      });
    } catch {
      batch.forEach(({ order, code }) => { invalid.add(order.id); result.set(order.id, unavailableTracking(code)); });
    }
  }
  const allowed = linked.filter(item => !invalid.has(item.order.id));
  const byCode = new Map((await trackingForCodes(allowed.map(item => item.code), fresh)).map(item => [item.code, item]));
  allowed.forEach(({ order, code }) => result.set(order.id, byCode.get(code) || unavailableTracking(code)));
  return result;
}

/** Codes are explicitly supplied by the server/admin; never infer a match by array position. */
export async function trackingForCodes(codes: string[], fresh = false): Promise<DeliveryTracking[]> {
  const config = credentials();
  const unique = [...new Set(codes)];
  const results = new Map<string, DeliveryTracking>();
  const missing: string[] = [];
  unique.forEach(code => {
    const previous = cached(code, config);
    if (!fresh && previous?.checkedAt && Date.now() - Date.parse(previous.checkedAt) < 30_000) results.set(code, previous);
    else missing.push(code);
  });
  for (let offset = 0; offset < missing.length; offset += 100) {
    const batch = missing.slice(offset, offset + 100);
    try {
      const response = batch.length === 1
        ? await requestAmeex(config, `Parcels/Tracking/ParcelCode/${encodeURIComponent(batch[0])}`)
        : await requestAmeex(config, 'Parcels/MassTracking', { codes: batch.join(',') });
      for (const tracking of normalizeTrackingResponse(response, batch)) {
        if (tracking.stale) {
          const previous = cached(tracking.code, config);
          results.set(tracking.code, previous ? { ...previous, stale: true, error: tracking.error } : tracking);
        } else { save(tracking, config); results.set(tracking.code, tracking); }
      }
    } catch {
      batch.forEach(code => {
        const unavailable = unavailableTracking(code);
        const previous = cached(code, config);
        results.set(code, previous ? { ...previous, stale: true, error: unavailable.error } : unavailable);
      });
    }
  }
  return codes.map(code => results.get(code) || unavailableTracking(code));
}

export async function withOrderTracking<T extends Order>(order: T, fresh = false): Promise<T> {
  const tracking = (await trackingForOrders([order], fresh)).get(order.id);
  if (!tracking) return order;
  const customerTracking = { ...tracking, events: tracking.events.map(event => ({ ...event, comment: '' })) };
  return { ...order, ameexTracking: customerTracking,
    // Read-only display update: carrier events must not reserve stock or issue refunds.
    status: !tracking.stale && tracking.orderStatus && !['pending', 'cancelled', 'refunded'].includes(order.status) ? tracking.orderStatus : order.status,
  };
}
