import { createHash } from 'node:crypto';
import { getDb } from '@/lib/db';
import type { Order } from '@/lib/orders';
import { credentials, getParcel } from './service';
import { object, requestAmeex, type JsonObject } from './client';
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

export interface AmeexParcelApiInfo {
  code: string;
  statut: string;
  statut_name: string;
  statut_color?: string;
  statut_s?: string;
  statut_s_name?: string;
  receiver?: string;
  phone?: string;
  city?: number | string;
  city_name?: string;
  address?: string;
  cod?: string;
  product?: string;
  order_num?: string;
  time_str?: string;
  source?: string;
  sandbox?: number;
}

/**
 * Parse a single row from the Parcels/Json DataTables response into AmeexParcelApiInfo.
 * The API returns an array of raw row objects (not the same shape as MassInfo parcels)
 * and uses French field names on some accounts, so every field has a fallback.
 */
function parseParcelListRow(row: unknown): AmeexParcelApiInfo | null {
  const p = object(row);
  // The API may return a "code" field directly, or as "colis_code", "parcel_code", etc.
  const resolvedCode = String(
    p.code || p.colis_code || p.parcel_code || p.barcode || ''
  ).trim();
  if (!resolvedCode || !/^[A-Za-z0-9_-]{4,100}$/.test(resolvedCode)) return null;
  return {
    code: resolvedCode,
    statut: String(p.statut ?? p.status ?? ''),
    statut_name: String(p.statut_name ?? p.status_name ?? p.etat ?? ''),
    statut_color: String(p.statut_color ?? p.status_color ?? ''),
    statut_s: String(p.statut_s ?? ''),
    statut_s_name: String(p.statut_s_name ?? ''),
    receiver: String(p.receiver ?? p.destinataire ?? p.recipient ?? ''),
    phone: String(p.phone ?? p.telephone ?? ''),
    city: (p.city !== undefined ? p.city : p.city_id) as number | string | undefined,
    city_name: String(p.city_name ?? p.ville ?? ''),
    address: String(p.address ?? p.adresse ?? ''),
    cod: String(p.cod ?? p.cash_on_delivery ?? ''),
    product: String(p.product ?? p.produit ?? ''),
    order_num: String(p.order_num ?? p.commande ?? p.order_id ?? ''),
    time_str: String(p.time_str ?? p.date ?? p.created_at ?? ''),
    source: String(p.source ?? ''),
    sandbox: Number(p.sandbox ?? 0),
  };
}

/** Locate the parcel rows in a Parcels/Json response, whatever shape Ameex used. */
function parcelListRows(body: JsonObject): unknown[] | null {
  if (Array.isArray(body.data)) return body.data as unknown[];
  if (Array.isArray(body.aaData)) return body.aaData as unknown[];
  if (Array.isArray(body.rows)) return body.rows as unknown[];
  if (Array.isArray(body.parcels)) return body.parcels as unknown[];
  const nested = object(body.data);
  if (Array.isArray(nested.data)) return nested.data as unknown[];
  if (Object.keys(nested).length) return Object.values(nested);
  const parcels = object(body.parcels);
  if (Object.keys(parcels).length) return Object.values(parcels);
  return null;
}

export interface ParcelListResult {
  parcels: AmeexParcelApiInfo[];
  /** Number of pages requested from Ameex; 0 when nothing was asked for. */
  pages: number;
  /** Why the list is empty or incomplete. Empty when the full list was received. */
  error: string;
}

/**
 * Fetch every parcel in the Ameex account from the documented Parcels/Json list
 * endpoint: the same filters the Ameex dashboard sends, `all_data=1`, and paging
 * until Ameex stops returning rows. Failures are reported rather than swallowed —
 * a sandbox key, an expired key or an outage must never look like "no parcels".
 */
export async function fetchAllParcelsFromApi(): Promise<ParcelListResult> {
  const config = credentials();
  if (!config.apiId || !config.apiKey) return { parcels: [], pages: 0, error: 'Save your Ameex API ID and API key in Admin → Ameex first.' };
  const redact = (message: string) => message.split(config.apiKey).join('[redacted]').split(config.apiId).join('[redacted]');
  const pageSize = 1000;
  const maxPages = 25;
  const result: Record<string, AmeexParcelApiInfo> = {};
  const rawRows: JsonObject[] = [];
  let start = 0;
  let pages = 0;
  let total: number | null = null;
  let error = '';

  while (pages < maxPages) {
    const form = new URLSearchParams({
      'search[value]': '',
      'search[regex]': 'false',
      business: '',
      team: '',
      city: '',
      situation: '',
      statut: '',
      statut_s: '',
      type: '',
      date_type: '',
      'date[from]': '',
      'date[to]': '',
      all_data: '1',
      start: String(start),
      length: String(pageSize),
    });
    let response: Response;
    try {
      response = await fetch('https://api.ameex.app/customer/Delivery/Parcels/Json', {
        method: 'POST',
        headers: {
          'C-Api-Id': config.apiId,
          'C-Api-Key': config.apiKey,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
        cache: 'no-store',
        signal: AbortSignal.timeout(60_000),
        redirect: 'error',
      });
    } catch {
      error = 'Ameex did not respond while listing parcels. Try the sync again.';
      break;
    }

    let payload: JsonObject;
    try { payload = object(await response.json()); }
    catch { error = `Ameex returned an unreadable parcel list (${response.status}).`; break; }

    // Auth failures and sandbox-restricted endpoints answer with api.type = "error".
    // The production list endpoint answers without any login wrapper, so a
    // recognizable body must not be rejected for that.
    const api = object(payload.api);
    if (payload.login === 'error' || payload.login === 'failed' || api.type === 'error' || !response.ok) {
      const message = typeof api.msg === 'string' && api.msg.trim() ? api.msg.trim() : `Ameex returned HTTP ${response.status} for the parcel list on this key.`;
      error = redact(message);
      break;
    }

    const body = api.type === 'success' ? api : payload;
    const rows = parcelListRows(body) ?? parcelListRows(payload);
    if (!rows) {
      const fields = [...new Set([...Object.keys(payload), ...Object.keys(api)])].join(', ');
      error = redact(`Ameex returned an unrecognized parcel list (fields: ${fields}), so nothing was imported.`);
      break;
    }
    if (rawRows.length === 0) rawRows.push(...rows.slice(0, 1) as JsonObject[]);
    pages++;
    for (const row of rows) {
      const parsed = parseParcelListRow(row);
      if (parsed) result[parsed.code] = parsed;
    }
    if (total === null) {
      const declared = Number(body.iTotalRecords ?? body.iTotalDisplayRecords ?? body.recordsTotal ?? body.recordsFiltered
        ?? payload.iTotalRecords ?? payload.iTotalDisplayRecords ?? payload.recordsTotal ?? payload.recordsFiltered ?? NaN);
      if (Number.isFinite(declared)) total = declared;
    }
    if (rows.length === 0) break;
    start += rows.length;
    if (total !== null && start >= total) break;
    if (rows.length < pageSize && total === null) break;
  }

  if (!error && total !== null && total > 0 && Object.keys(result).length === 0) {
    const fields = rawRows.length ? [...new Set(rawRows.flatMap(row => Object.keys(object(row))))].join(', ') : '';
    error = redact(`Ameex says it holds ${total} parcels, but the list answered in columns this store cannot read${fields ? ` (fields: ${fields})` : ''}. No parcel was imported.`);
  }
  if (!error && total !== null && start < total) {
    error = redact(`Ameex returned the first ${start} of ${total} parcels. Sync again to continue from there.`);
  }
  return { parcels: Object.values(result), pages, error };
}

export async function parcelsInfoForCodes(codes: string[]): Promise<Record<string, AmeexParcelApiInfo>> {
  const config = credentials();
  if (!config.apiId || !config.apiKey) return {};
  const unique = [...new Set(codes.map(c => c.trim()).filter(c => /^[A-Za-z0-9_-]{6,100}$/.test(c)))];
  if (!unique.length) return {};
  const result: Record<string, AmeexParcelApiInfo> = {};
  for (let offset = 0; offset < unique.length; offset += 100) {
    const batch = unique.slice(offset, offset + 100);
    try {
      const response = await requestAmeex(config, 'Parcels/MassInfo', { codes: batch.join(',') });
      const parcelsObj = object(response.parcels);
      for (const [code, raw] of Object.entries(parcelsObj)) {
        const p = object(raw);
        const resolvedCode = String(p.code || code || '').trim();
        if (resolvedCode) {
          result[resolvedCode] = {
            code: resolvedCode,
            statut: String(p.statut || ''),
            statut_name: String(p.statut_name || ''),
            statut_color: String(p.statut_color || ''),
            statut_s: String(p.statut_s || ''),
            statut_s_name: String(p.statut_s_name || ''),
            receiver: String(p.receiver || ''),
            phone: String(p.phone || ''),
            city: p.city as number | string,
            city_name: String(p.city_name || ''),
            address: String(p.address || ''),
            cod: String(p.cod || ''),
            product: String(p.product || ''),
            order_num: String(p.order_num || ''),
            time_str: String(p.time_str || ''),
            source: String(p.source || ''),
            sandbox: Number(p.sandbox || 0),
          };
        }
      }
    } catch {
      // Allow partial batch completion
    }
  }
  return result;
}

export function syncParcelsWithOrders(apiParcels: Record<string, AmeexParcelApiInfo>) {
  const db = getDb();
  for (const [code, info] of Object.entries(apiParcels)) {
    if (!info.order_num) continue;
    const orderId = info.order_num.trim();
    try {
      const orderRow = db.prepare('SELECT id, carrier, tracking_number FROM orders WHERE id=?').get(orderId) as { id: string; carrier: string; tracking_number: string } | undefined;
      if (orderRow) {
        if (orderRow.carrier !== 'Ameex' || orderRow.tracking_number !== code) {
          db.prepare("UPDATE orders SET carrier='Ameex', tracking_number=? WHERE id=?").run(code, orderId);
        }
        db.prepare(`INSERT INTO ameex_parcels (order_id, code, state, updated_at) VALUES (?, ?, 'created', ?)
          ON CONFLICT(order_id) DO UPDATE SET code=excluded.code, state='created', updated_at=excluded.updated_at WHERE code='' OR state IN ('draft','failed','creating','uncertain')`)
          .run(orderId, code, new Date().toISOString());
      }
    } catch {
      // Continue sync for remaining parcels
    }
  }
}
