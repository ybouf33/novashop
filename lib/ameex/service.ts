import { getDb, checkpointDb } from '@/lib/db';
import { acceptOrder, getOrder, getStoreSettings } from '@/lib/db/queries';
import { AmeexError, citiesFromResponse, object, parcelCode, requestAmeex } from './client';
import { createHash } from 'node:crypto';

export interface ParcelRecord {
  order_id: string; city: string; comment: string; state: string; code: string; error: string; updated_at: string; sender?: string;
}

function db() {
  const connection = getDb();
  connection.exec(`CREATE TABLE IF NOT EXISTS ameex_settings (id INTEGER PRIMARY KEY CHECK(id=1), api_id TEXT NOT NULL, api_key TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0, sender TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS ameex_parcels (order_id TEXT PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE, city TEXT NOT NULL DEFAULT '', comment TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'draft', code TEXT NOT NULL DEFAULT '', error TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL, sender TEXT NOT NULL DEFAULT '');
    CREATE UNIQUE INDEX IF NOT EXISTS ameex_unique_code ON ameex_parcels(code) WHERE code != '';
    CREATE TABLE IF NOT EXISTS ameex_connection (id INTEGER PRIMARY KEY CHECK(id=1), fingerprint TEXT NOT NULL, linked INTEGER NOT NULL, checked_at TEXT NOT NULL, error TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS ameex_external_codes (code TEXT PRIMARY KEY, added_at TEXT NOT NULL);`);
  try { connection.exec(`ALTER TABLE ameex_settings ADD COLUMN sender TEXT NOT NULL DEFAULT ''`); } catch {}
  try { connection.exec(`ALTER TABLE ameex_parcels ADD COLUMN sender TEXT NOT NULL DEFAULT ''`); } catch {}
  return connection;
}

export function allKnownParcelCodes(): string[] {
  const connection = db();
  const fromParcels = (connection.prepare("SELECT code FROM ameex_parcels WHERE code != ''").all() as { code: string }[]).map(r => r.code);
  const fromOrders = (connection.prepare("SELECT tracking_number FROM orders WHERE tracking_number != ''").all() as { tracking_number: string }[]).map(r => r.tracking_number);
  let fromExternal: string[] = [];
  try {
    fromExternal = (connection.prepare("SELECT code FROM ameex_external_codes").all() as { code: string }[]).map(r => r.code);
  } catch {}
  return [...new Set([...fromParcels, ...fromOrders, ...fromExternal].map(c => c.trim()).filter(c => /^[A-Za-z0-9_-]{6,100}$/.test(c)))];
}

export function saveExternalParcelCodes(codes: string[]): string[] {
  const connection = db();
  const valid = [...new Set(codes.map(c => c.trim()).filter(c => /^[A-Za-z0-9_-]{6,100}$/.test(c)))];
  const now = new Date().toISOString();
  for (const code of valid) {
    connection.prepare('INSERT OR IGNORE INTO ameex_external_codes(code, added_at) VALUES(?, ?)').run(code, now);
  }
  return valid;
}

export function credentials() {
  const row = db().prepare('SELECT * FROM ameex_settings WHERE id=1').get() as { api_id?: string; api_key?: string; enabled?: number; sender?: string } | undefined;
  return row ? { apiId: String(row.api_id || ''), apiKey: String(row.api_key || ''), enabled: Boolean(row.enabled), sender: String(row.sender || '') }
    : { apiId: process.env.AMEEX_API_ID || '', apiKey: process.env.AMEEX_API_KEY || '', enabled: process.env.AMEEX_ENABLED === 'true', sender: process.env.AMEEX_SENDER || '' };
}
export function publicSettings() {
  const value = credentials();
  const connection = db().prepare('SELECT * FROM ameex_connection WHERE id=1').get() as { fingerprint?: string; linked?: number; checked_at?: string; error?: string } | undefined;
  const current = connection?.fingerprint === credentialFingerprint(value);
  return { apiId: value.apiId, sender: value.sender, hasApiKey: Boolean(value.apiKey), enabled: value.enabled, sandbox: value.apiKey.startsWith('test_'),
    linked: current && Boolean(connection.linked), checkedAt: current ? String(connection.checked_at) : null,
    connectionError: current ? String(connection.error) : '' };
}
function credentialFingerprint(value: { apiId: string; apiKey: string; sender?: string }) {
  return createHash('sha256').update(`${value.apiId}\0${value.apiKey}`).digest('hex');
}
function recordConnection(value: { apiId: string; apiKey: string }, linked: boolean, error = '') {
  db().prepare(`INSERT INTO ameex_connection VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET fingerprint=excluded.fingerprint,linked=excluded.linked,checked_at=excluded.checked_at,error=excluded.error`)
    .run(credentialFingerprint(value), linked ? 1 : 0, new Date().toISOString(), error);
}
export async function checkConnection() {
  const value = credentials();
  if (!value.apiId || !value.apiKey) return publicSettings();
  try { await requestAmeex(value, 'Cities'); recordConnection(value, true); }
  catch (error) { recordConnection(value, false, error instanceof AmeexError ? error.message : 'Could not verify the Ameex connection.'); }
  return publicSettings();
}
export async function saveAndVerifySettings(input: { apiId: string; apiKey?: string; enabled: boolean; sender?: string }) {
  const saved = credentials();
  const sender = input.sender !== undefined ? input.sender.trim() : (saved.sender || '');
  const value = { apiId: input.apiId.trim(), apiKey: input.apiKey?.trim() || saved.apiKey, sender };
  // Always allow stopping automatic submissions, even during a provider outage.
  if (!input.enabled && saved.enabled && credentialFingerprint(value) === credentialFingerprint(saved)) return saveSettings({ ...input, ...value });
  // Reject invalid credentials before replacing a working connection.
  await requestAmeex(value, 'Cities');
  saveSettings({ ...input, ...value });
  recordConnection(value, true);
  return publicSettings();
}
export function saveSettings(input: { apiId: string; apiKey?: string; enabled: boolean; sender?: string }) {
  const current = credentials();
  const apiKey = input.apiKey?.trim() || current.apiKey;
  const sender = input.sender !== undefined ? input.sender.trim() : (current.sender || '');
  if (input.enabled && (!input.apiId.trim() || !apiKey)) throw new AmeexError('API ID and API key are required.');
  db().prepare('INSERT INTO ameex_settings (id, api_id, api_key, enabled, sender) VALUES (1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET api_id=excluded.api_id, api_key=excluded.api_key, enabled=excluded.enabled, sender=excluded.sender')
    .run(input.apiId.trim(), apiKey, input.enabled ? 1 : 0, sender);
  return publicSettings();
}
export function listParcels(): ParcelRecord[] { return db().prepare('SELECT * FROM ameex_parcels ORDER BY updated_at DESC').all() as ParcelRecord[]; }
export function getParcel(id: string): ParcelRecord | undefined { return db().prepare('SELECT * FROM ameex_parcels WHERE order_id=?').get(id) as ParcelRecord | undefined; }
export function saveParcelDetails(id: string, city: string, comment: string, sender = '') {
  if (!getOrder(id)) throw new AmeexError('Order not found.');
  const current = getParcel(id);
  if (current && !['draft', 'failed'].includes(current.state)) throw new AmeexError('This parcel was already submitted; its delivery details cannot be changed here.');
  db().prepare(`INSERT INTO ameex_parcels(order_id,city,comment,sender,updated_at) VALUES(?,?,?,?,?)
    ON CONFLICT(order_id) DO UPDATE SET city=excluded.city,comment=excluded.comment,sender=excluded.sender,updated_at=excluded.updated_at`).run(id, city, comment, sender, new Date().toISOString());
}
export async function cities() { return citiesFromResponse(await requestAmeex(credentials(), 'Cities')); }

const normalizeCityText = (value: string) => value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cityTokens = (value: string) => normalizeCityText(value).split(/[^a-z0-9]+/).filter(Boolean);

/**
 * Pick the Ameex delivery city that best matches a checkout address.
 *
 * Checkout addresses are free-form: a line can carry the city on its own
 * ("Imzouren"), with a postal code ("Oujda, 60000"), and more than one line can
 * name a real Ameex city (a commune and its province). Requiring a single exact
 * match left those orders without a parcel, so the strongest match wins instead:
 * an exact line first, then a line that starts with the city followed by digits,
 * and between equal candidates the later address line and the longer, more
 * specific city name. The merchant can still override the city in Admin → Ameex.
 */
export function resolveCity(address: string[], availableCities: { id: string; name: string }[]): string {
  const lines = address.map(normalizeCityText);
  const candidates: { id: string; score: number; line: number; length: number }[] = [];
  for (const city of availableCities) {
    const name = normalizeCityText(city.name);
    const expected = cityTokens(city.name);
    if (!name || !expected.length) continue;
    lines.forEach((line, index) => {
      const actual = cityTokens(line);
      if (!actual.length) return;
      const sameWords = actual.length === expected.length && expected.every((word, position) => actual[position] === word);
      const postalSuffix = !sameWords && actual.length > expected.length
        && expected.every((word, position) => actual[position] === word)
        && actual.slice(expected.length).every(word => /^\d+$/.test(word));
      const score = line === name || sameWords ? 3 : postalSuffix ? 2 : 0;
      if (score) candidates.push({ id: city.id, score, line: index, length: name.length });
    });
  }
  const best = candidates.sort((a, b) => b.score - a.score || b.line - a.line || b.length - a.length || Number(a.id) - Number(b.id))[0];
  return best ? best.id : '';
}

/**
 * Ameex's answer about a saved parcel code: it is still there for this order,
 * it no longer exists, it belongs to another order, or it could not be checked.
 * Sandbox parcels and parcels deleted in Ameex disappear, and accepting against
 * a code Ameex does not have would ship an order with a tracking number that
 * never existed.
 */
async function remoteParcelStatus(code: string, orderId: string): Promise<'present' | 'missing' | 'mismatch' | 'unknown'> {
  try {
    const info = await requestAmeex(credentials(), 'Parcels/MassInfo', { codes: code });
    const remote = object(object(info.parcels)[code]);
    if (remote.code == null || String(remote.code).trim() === '') return 'missing';
    const owner = typeof remote.order_num === 'string' ? remote.order_num.trim() : '';
    return owner && owner !== orderId ? 'mismatch' : 'present';
  } catch { return 'unknown'; }
}

export async function acceptWithAmeex(id: string) {
  const config = credentials();
  let existing = getParcel(id);
  // A previously submitted request must be resolved even if the integration is later disabled.
  if (!config.enabled && !existing?.code && !['creating', 'uncertain'].includes(existing?.state || '')) return acceptOrder(id);
  const order = getOrder(id);
  if (!order) throw new AmeexError('Order not found.');
  if (order.status !== 'pending') return { ok: false as const, error: `Order is already ${order.status}.` };
  if (existing && ['creating', 'uncertain'].includes(existing.state)) throw new AmeexError('This request needs verification. Open Admin → Ameex and link the existing parcel before accepting again.');
  if (existing?.code) {
    // The saved code is only trusted while Ameex still has it for this order.
    const status = await remoteParcelStatus(existing.code, id);
    if (status === 'mismatch') throw new AmeexError('The saved Ameex parcel belongs to another order. Reconcile it in Admin → Ameex before accepting this order.');
    if (status === 'missing') {
      const connection = db();
      connection.prepare("UPDATE ameex_parcels SET state='failed',code='',error='Ameex no longer has this parcel, so a new one will be created.',updated_at=? WHERE order_id=?").run(new Date().toISOString(), id);
      connection.prepare("UPDATE orders SET carrier='',tracking_number='' WHERE id=? AND tracking_number=?").run(id, existing.code);
      existing = getParcel(id);
    }
  }
  if (!existing?.code) {
    const availableCities = await cities();
    const city = existing?.city || resolveCity(order.shippingAddress, availableCities);
    if (!availableCities.some(c => c.id === city)) throw new AmeexError('Choose an Ameex delivery city in Admin → Ameex before accepting this order.');
    if (!order.customer.name.trim() || !order.customer.phone.trim() || !order.shippingAddress.some(line => line.trim())) throw new AmeexError('Receiver, phone and shipping address are required for Ameex.');
    const cod = /^(cash on delivery|cod)$/i.test(order.paymentMethod.trim()) ? order.total : 0;
    if (!Number.isFinite(cod) || cod < 0) throw new AmeexError('The order has an invalid collection amount.');
    if (cod && getStoreSettings()?.currency !== 'MAD') throw new AmeexError('Ameex collects MAD. Set the store currency to MAD and verify this order’s amount before creating its parcel.');
    const connection = db();
    connection.prepare('INSERT OR IGNORE INTO ameex_parcels(order_id,city,updated_at) VALUES(?,?,?)').run(id, city, new Date().toISOString());
    const claim = connection.prepare("UPDATE ameex_parcels SET state='creating', city=?, error='', updated_at=? WHERE order_id=? AND state IN ('draft','failed') AND code='' AND EXISTS (SELECT 1 FROM orders WHERE orders.id=ameex_parcels.order_id AND orders.status='pending')").run(city, new Date().toISOString(), id);
    if (!Number(claim.changes)) throw new AmeexError('Another acceptance request is already handling this parcel. Refresh the Ameex page.');
    try {
      const parcelSender = (existing?.sender || config.sender || '').trim();
      const payload: Record<string, string> = {
        type: 'SIMPLE',
        // Ameex picks the expéditeur from `business` — the sender/business id on
        // the account (here the API id itself). Without it every submission is
        // refused with « Veuillez choisir l'expéditeur », whatever sender
        // fields accompany it.
        business: config.apiId,
        receiver: order.customer.name, phone: order.customer.phone, city,
        cod: cod.toFixed(2), address: order.shippingAddress.filter(Boolean).join(', '),
        product: order.items.map(item => `${item.title}${item.variant ? ` (${item.variant})` : ''} × ${item.qty}`).join('; '),
        comment: existing?.comment || '', order_num: order.id,
      };
      if (parcelSender) {
        // A store-set sender name labels the parcel; Ameex keeps its own
        // business profile as the expéditeur either way.
        payload.sender = parcelSender;
        payload.expediteur = parcelSender;
      }
      const result = await requestAmeex(config, 'Parcels/Action/Type/Add', payload);
      const code = parcelCode(result);
      if (!code) throw new AmeexError('Ameex accepted the request but returned no recognized parcel code. Link the parcel from the Ameex dashboard; do not submit it again.', true);
      connection.prepare("UPDATE ameex_parcels SET state='created',code=?,updated_at=? WHERE order_id=?").run(code, new Date().toISOString(), id);
    } catch (error) {
      const failure = error instanceof AmeexError ? error : new AmeexError('Could not save the Ameex result. Verify the parcel in Ameex.', true);
      connection.prepare('UPDATE ameex_parcels SET state=?,error=?,updated_at=? WHERE order_id=?').run(failure.uncertain ? 'uncertain' : 'failed', failure.message, new Date().toISOString(), id);
      throw failure;
    }
  }
  const connection = db();
  connection.exec('BEGIN IMMEDIATE');
  try {
    const result = acceptOrder(id, { checkpoint: false });
    if (result.ok) connection.prepare("UPDATE orders SET carrier='Ameex', tracking_number=? WHERE id=?").run(getParcel(id)!.code, id);
    connection.exec('COMMIT');
    checkpointDb();
    return result.ok ? { ok: true as const, order: getOrder(id)! } : result;
  } catch (error) { connection.exec('ROLLBACK'); throw error; }
}

export async function linkParcel(id: string, code: string) {
  const record = getParcel(id);
  if (!record || !['creating', 'uncertain'].includes(record.state)) throw new AmeexError('Only unresolved requests can be linked.');
  if (record.state === 'creating' && Date.now() - Date.parse(record.updated_at) < 60_000) throw new AmeexError('The request is still running. Wait one minute before linking.');
  const info = await requestAmeex(credentials(), 'Parcels/MassInfo', { codes: code });
  const remote = object(object(info.parcels)[code]);
  if (remote.code !== code || remote.order_num !== id) throw new AmeexError('That Ameex parcel does not match this order number. Check the code in Ameex.');
  db().prepare("UPDATE ameex_parcels SET code=?,state='created',error='',updated_at=? WHERE order_id=? AND state IN ('creating','uncertain')").run(code, new Date().toISOString(), id);
}

export function allowVerifiedRetry(id: string) {
  const record = getParcel(id);
  if (!record || !['creating', 'uncertain'].includes(record.state) || record.code) throw new AmeexError('Only unresolved requests can be retried after verification.');
  if (Date.now() - Date.parse(record.updated_at) < 60_000) throw new AmeexError('Wait at least one minute for the previous request to finish.');
  db().prepare("UPDATE ameex_parcels SET state='failed',error='Admin verified no parcel exists in Ameex; ready to retry.',updated_at=? WHERE order_id=? AND code='' AND state IN ('creating','uncertain')").run(new Date().toISOString(), id);
}
