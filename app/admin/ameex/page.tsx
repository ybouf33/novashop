'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Package, Plus, RefreshCw, Search, Truck, X } from 'lucide-react';
import { AdminCard, AdminPageHeader, StatCard, adminButton, adminInput } from '@/components/admin/ui/AdminUI';
import { AmeexSettings } from '@/components/admin/ameex/AmeexSettings';
import { ORDER_STATUS_META, type Order } from '@/lib/orders';
import { DeliveryProgress } from '@/components/shared/DeliveryProgress';
import { OrderItemsFloating, usePeekPosition } from '@/components/shared/OrderItemsFloating';
import { StatusPill } from '@/components/ui/StatusPill';
import { deliveryStatus, parcelStatutKind, parcelStatutTone, type DeliveryTracking } from '@/lib/ameex/tracking';
import { object } from '@/lib/ameex/client';
import type { AmeexParcelApiInfo } from '@/lib/ameex/order-tracking';
import { cn } from '@/lib/utils';

type Parcel = { order_id: string; city: string; comment: string; state: string; code: string; error: string; updated_at: string; sender?: string };
type City = { id: string; name: string };
type SyncInfo = { source: 'all' | 'known-codes' | 'none'; requested: number; received: number; error: string };

async function api(action: string, fields?: Record<string, unknown>) {
  const response = await fetch(fields ? '/api/admin/ameex' : `/api/admin/ameex?action=${encodeURIComponent(action)}`, fields ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...fields }),
  } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Ameex request failed.');
  return data;
}
async function apiDashboard(fresh = false) {
  const url = fresh ? '/api/admin/ameex?fresh=1' : '/api/admin/ameex';
  const response = await fetch(url, { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not load Ameex dashboard.');
  return data;
}

export default function AmeexPage() {
  const at = useAdminTranslation();
  const lookupVersion = useRef(0);
  const [tab, setTab] = useState('Parcels');
  const [orders, setOrders] = useState<Order[]>([]);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [apiParcels, setApiParcels] = useState<AmeexParcelApiInfo[]>([]);
  const [syncedAt, setSyncedAt] = useState<string>('');
  const [viewMode, setViewMode] = useState<'orders' | 'apiParcels'>('orders');
  const [apiFilter, setApiFilter] = useState<'all' | 'progress' | 'delivered' | 'new' | 'other'>('all');
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncCodesInput, setSyncCodesInput] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState('');
  const [syncError, setSyncError] = useState('');
  const [syncInfo, setSyncInfo] = useState<SyncInfo | null>(null);

  const [cities, setCities] = useState<City[]>([]);
  const [statuses, setStatuses] = useState<unknown>(null);
  const [codes, setCodes] = useState('');
  const [result, setResult] = useState<unknown>(null);
  const [trackingResults, setTrackingResults] = useState<DeliveryTracking[]>([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async (fresh = false) => {
    setBusy(true); setError('');
    try {
      const data = await apiDashboard(fresh);
      setOrders(data.orders || []);
      setParcels(data.parcels || []);
      setApiParcels(data.apiParcels || []);
      if (data.syncedAt) setSyncedAt(data.syncedAt);
      setSyncInfo(data.sync ?? null);
      setLoaded(true);
      if (data.settings?.hasApiKey) {
        const results = await Promise.allSettled([api('cities'), api('statuses')]);
        if (results[0].status === 'fulfilled') setCities(results[0].value.cities || []);
        if (results[1].status === 'fulfilled') setStatuses(results[1].value.data || null);
        const failures = results.filter(r => r.status === 'rejected');
        if (failures.length) setError(failures.map(r => r.status === 'rejected' ? String(r.reason.message) : '').join(' '));
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not load Ameex.'); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const lookup = async (action: string, value = codes) => {
    const version = ++lookupVersion.current;
    setBusy(true); setError(''); setResult(null); setTrackingResults([]);
    try {
      const data = await api(action, { codes: value });
      if (version !== lookupVersion.current) return;
      if (action === 'massInfo') setResult(data.data);
      else setTrackingResults(data.tracking);
    } catch (error) { if (version === lookupVersion.current) setError(error instanceof Error ? error.message : 'Lookup failed.'); }
    finally { if (version === lookupVersion.current) setBusy(false); }
  };

  const visibleOrders = orders.filter(order => {
    const tracking = order.ameexTracking;
    const matches = `${order.id} ${order.customer.name} ${order.trackingNumber} ${tracking?.code || ''}`.toLowerCase().includes(query.toLowerCase());
    return matches && (filter === 'all' || (filter === 'unlinked' && !tracking) || (filter === 'delivered' && tracking?.status === 'DELIVERED') || (filter === 'progress' && tracking?.stage !== null && tracking?.stage !== undefined && tracking.stage < 4) || (filter === 'attention' && (tracking?.stale || (tracking && tracking.stage === null) || parcels.some(p => p.order_id === order.id && ['failed', 'uncertain', 'creating'].includes(p.state)))));
  });

  const visibleApiParcels = apiParcels.filter(p => {
    const q = query.toLowerCase();
    const matches = `${p.code} ${p.receiver || ''} ${p.phone || ''} ${p.city_name || ''} ${p.order_num || ''} ${p.statut_name || ''} ${p.address || ''}`.toLowerCase().includes(q);
    if (!matches) return false;
    const kind = parcelStatutKind(p.statut, p.statut_name);
    if (apiFilter === 'delivered') return kind === 'delivered';
    if (apiFilter === 'new') return kind === 'new';
    if (apiFilter === 'progress') return kind === 'transit';
    if (apiFilter === 'other') return kind === 'returned';
    return true;
  });

  return <>
    <AdminPageHeader
      title={at("Ameex delivery")}
      subtitle={at("Prepare deliveries, accept orders and follow your parcels across Morocco.")}
      actions={
        <div className="flex items-center gap-2">
          <button className={adminButton.secondary} disabled={busy} onClick={() => void load(true)}>
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
            {busy ? at("Syncing live…") : at("Sync with Ameex")}
          </button>
        </div>
      }
    />

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={at("All store orders")} value={String(orders.length)} icon={Package} hint={at("Orders placed in store")} />
      <StatCard label={at("Ameex parcels (API)")} value={String(apiParcels.length)} icon={Truck} hint={at("Fetched live from Ameex API")} />
      <StatCard label={at("In delivery")} value={String(apiParcels.filter(p => { const kind = parcelStatutKind(p.statut, p.statut_name); return kind !== 'delivered' && kind !== 'returned'; }).length || orders.filter(order => order.ameexTracking?.stage !== null && order.ameexTracking?.stage !== undefined && order.ameexTracking.stage < 4).length)} icon={Truck} hint={at("Dispatched and in transit")} />
      <StatCard label={at("Delivered by Ameex")} value={String(apiParcels.filter(p => parcelStatutKind(p.statut, p.statut_name) === 'delivered').length || orders.filter(order => order.ameexTracking?.status === 'DELIVERED').length)} icon={Package} hint={at("Confirmed delivered by Ameex")} />
    </div>

    <nav aria-label={at("Ameex sections")} className="my-5 flex gap-2 overflow-x-auto">
      {['Parcels', 'Tracking', 'Cities', 'Statuses', 'Settings'].map(name => (
        <button key={name} className={tab === name ? adminButton.primary : adminButton.secondary} onClick={() => { setTab(name); setQuery(''); }} aria-pressed={tab === name}>
          {name}
        </button>
      ))}
    </nav>

    {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {tab === 'Settings' && <AmeexSettings />}

    {tab === 'Parcels' && (
      <AdminCard
        title={at("Orders & parcels")}
        subtitle={at("All store orders and Ameex delivery parcels fetched live via the Ameex API. Keep your catalog and deliveries in sync.")}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              className={viewMode === 'orders' ? adminButton.primary : adminButton.secondary}
              onClick={() => { setViewMode('orders'); setQuery(''); }}
            >
              <Package size={15} />
              {at("Store orders")} ({orders.length})
            </button>
            <button
              className={viewMode === 'apiParcels' ? adminButton.primary : adminButton.secondary}
              onClick={() => { setViewMode('apiParcels'); setQuery(''); }}
            >
              <Truck size={15} />
              {at("All Ameex parcels (API)")} ({apiParcels.length})
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={adminButton.secondary}
              onClick={() => setShowSyncModal(true)}
              title={at("Add or sync external Ameex parcel codes")}
            >
              <Plus size={15} />
              {at("Sync / Add codes")}
            </button>
            <button
              className={adminButton.primary}
              disabled={busy}
              onClick={() => void load(true)}
              title={at("Fetch fresh live parcel data from Ameex API")}
            >
              <RefreshCw size={15} className={busy ? 'animate-spin' : ''} />
              {busy ? at("Syncing live…") : at("Sync live with Ameex")}
            </button>
          </div>
        </div>

        {syncInfo && (
          <p
            role="status"
            className={`mt-4 rounded-xl p-3 text-sm ${syncInfo.error ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}
          >
            {syncInfo.error
              ? `${at("Live sync could not read the full Ameex parcel list:")} ${syncInfo.error} ${syncInfo.received > 0
                  ? `${syncInfo.received} ${at("parcels this store already knows were still refreshed from Ameex.")}`
                  : at("Sandbox and test keys cannot list parcels — add codes with “Sync / Add codes”, or save a production Ameex key under Admin → Ameex.")}`
              : `${at("Live sync pulled every parcel from Ameex:")} ${syncInfo.received} ${at("parcels")}${syncInfo.source === 'known-codes' ? ` ${at("(the codes this store knows)")}` : ''} · ${syncedAt ? new Date(syncedAt).toLocaleTimeString() : ''}`}
          </p>
        )}

        {viewMode === 'orders' && (
          <>
            <input
              aria-label={at("Search orders or parcel codes")}
              className={adminInput}
              placeholder={at("Search order, customer or parcel code…")}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-2" aria-label={at("Filter delivery status")}>
              {[['all', 'All orders'], ['progress', 'In progress'], ['delivered', 'Delivered'], ['attention', 'Needs attention'], ['unlinked', 'Not linked']].map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={filter === value}
                  className={filter === value ? adminButton.primary : adminButton.secondary}
                  onClick={() => setFilter(value)}
                >
                  {at(label)}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <p>
                {visibleOrders.length} {at("of")} {orders.length} {at("orders · Delivery updates come from Ameex API; store order statuses are shown separately.")}
              </p>
              {syncedAt && (
                <p className="text-[11px] text-slate-400">
                  {at("Live synced:")} {new Date(syncedAt).toLocaleTimeString()}
                </p>
              )}
            </div>
            <div className="mt-4 space-y-3">
              {visibleOrders.map(order => (
                <ParcelRow
                  key={`${order.id}-${parcels.find(p => p.order_id === order.id)?.updated_at || ''}`}
                  order={order}
                  parcel={parcels.find(p => p.order_id === order.id)}
                  cities={cities}
                  onChange={load}
                  onTrack={code => { setTab('Tracking'); setCodes(code); void lookup('tracking', code); }}
                />
              ))}
            </div>
            {loaded && visibleOrders.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">{at("No orders match this view.")}</p>
            )}
          </>
        )}

        {viewMode === 'apiParcels' && (
          <>
            <input
              aria-label={at("Search Ameex parcels")}
              className={adminInput}
              placeholder={at("Search by Ameex code, recipient, phone, city or order reference…")}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {([['all', 'All parcels'], ['progress', 'In transit'], ['delivered', 'Delivered'], ['new', 'New'], ['other', 'Returned / Other']] as const).map(([val, label]) => (
                <button
                  key={val}
                  aria-pressed={apiFilter === val}
                  className={apiFilter === val ? adminButton.primary : adminButton.secondary}
                  onClick={() => setApiFilter(val)}
                >
                  {at(label)}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <p>
                {visibleApiParcels.length} {at("of")} {apiParcels.length} {at("parcels from Ameex API")}
              </p>
              {syncedAt && (
                <p className="text-[11px] text-slate-400">
                  {at("Live synced:")} {new Date(syncedAt).toLocaleTimeString()}
                </p>
              )}
            </div>

            {visibleApiParcels.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleApiParcels.map(p => {
                  const matchedOrder = orders.find(o => o.id === p.order_num || o.trackingNumber === p.code || parcels.some(pr => pr.order_id === o.id && pr.code === p.code));
                  return (
                    <ApiParcelCard
                      key={p.code}
                      parcel={p}
                      matchedOrder={matchedOrder}
                      onTrack={code => {
                        setTab('Tracking');
                        setCodes(code);
                        void lookup('tracking', code);
                      }}
                    />
                  );
                })}
              </div>
            ) : loaded ? (
              <div className="py-12 text-center">
                <Truck className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-2 text-sm font-bold text-slate-700">{at("No Ameex API parcels found")}</h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                  {at("Parcels are fetched live from Ameex for all known store and external parcel codes. Click below to fetch from Ameex or sync additional codes.")}
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button className={adminButton.primary} onClick={() => void load(true)} disabled={busy}>
                    <RefreshCw size={14} className={busy ? 'animate-spin' : ''} />
                    {at("Sync live from Ameex")}
                  </button>
                  <button className={adminButton.secondary} onClick={() => setShowSyncModal(true)}>
                    <Plus size={14} />
                    {at("Sync / Add codes")}
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </AdminCard>
    )}

    {showSyncModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900">{at("Sync Ameex Parcel Codes")}</h3>
            <button
              className="text-slate-400 hover:text-slate-600"
              onClick={() => { setShowSyncModal(false); setSyncError(''); setSyncSuccess(''); }}
            >
              <X size={18} />
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {at("Enter Ameex parcel tracking codes to fetch their full details from the Ameex API and automatically match them with your store orders.")}
          </p>
          <textarea
            rows={4}
            className={`${adminInput} mt-3 font-mono text-xs`}
            placeholder="AMX1234567, AMX7654321&#10;or one code per line..."
            value={syncCodesInput}
            onChange={e => setSyncCodesInput(e.target.value)}
            disabled={syncBusy}
          />
          {syncError && <p className="mt-2 text-xs text-rose-700" role="alert">{syncError}</p>}
          {syncSuccess && <p className="mt-2 text-xs font-semibold text-emerald-700">{syncSuccess}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button
              className={adminButton.secondary}
              onClick={() => { setShowSyncModal(false); setSyncError(''); setSyncSuccess(''); }}
              disabled={syncBusy}
            >
              {at("Cancel")}
            </button>
            <button
              className={adminButton.primary}
              disabled={syncBusy || !syncCodesInput.trim()}
              onClick={async () => {
                setSyncBusy(true); setSyncError(''); setSyncSuccess('');
                try {
                  const res = await api('syncCodes', { codes: syncCodesInput });
                  setSyncSuccess(at(`Synced ${res.count || 0} parcels from Ameex API successfully!`));
                  setSyncCodesInput('');
                  await load(true);
                  setTimeout(() => { setShowSyncModal(false); setSyncSuccess(''); }, 1500);
                } catch (err) {
                  setSyncError(err instanceof Error ? err.message : 'Sync failed');
                } finally {
                  setSyncBusy(false);
                }
              }}
            >
              {syncBusy ? at("Syncing from API…") : at("Fetch & Sync from Ameex")}
            </button>
          </div>
        </div>
      </div>
    )}

    {tab === 'Tracking' && (
      <div className="space-y-4">
        <AdminCard title={at("Track & inspect parcels")} subtitle={at("Enter one code for tracking, or up to 100 codes separated by commas or new lines.")}>
          <textarea aria-label={at("Parcel codes")} rows={4} className={adminInput} value={codes} onChange={e => setCodes(e.target.value)} placeholder={at("Ameex parcel codes")} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={busy || !codes.trim()} className={adminButton.primary} onClick={() => void lookup('tracking')}>
              <Search size={16} />{at("Track parcel")}
            </button>
            <button disabled={busy || !codes.trim()} className={adminButton.secondary} onClick={() => void lookup('massTracking')}>
              {at("Bulk tracking")}
            </button>
            <button disabled={busy || !codes.trim()} className={adminButton.secondary} onClick={() => void lookup('massInfo')}>
              {at("Bulk parcel info")}
            </button>
            <button className={adminButton.secondary} onClick={() => setCodes(orders.map(order => order.ameexTracking?.code).filter(Boolean).join('\n'))}>
              {at("Use store parcel codes")}
            </button>
          </div>
        </AdminCard>
        {trackingResults.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">{at("Tracking results")}</h2>
            {trackingResults.map(tracking => {
              const trackedOrder = orders.find(o => o.ameexTracking?.code === tracking.code || (o.trackingNumber && o.trackingNumber === tracking.code));
              return <DeliveryProgress key={tracking.code} tracking={tracking} order={trackedOrder} />;
            })}
          </div>
        )}
        {result !== null && <ParcelInformation value={result} onTrack={code => { setCodes(code); void lookup('tracking', code); }} />}
      </div>
    )}

    {tab === 'Cities' && (
      <AdminCard title={at("Delivery cities")} subtitle={at("City IDs used when creating parcels.")}>
        <input aria-label={at("Search cities")} className={adminInput} value={query} onChange={e => setQuery(e.target.value)} placeholder={at("Search a city or ID…")} />
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {cities.filter(city => `${city.name} ${city.id}`.toLowerCase().includes(query.toLowerCase())).map(city => (
            <div key={city.id} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
              <span className="font-bold">{city.name}</span>
              <span className="text-slate-500">#{city.id}</span>
            </div>
          ))}
        </div>
        {!cities.length && <p className="py-5 text-sm text-slate-500">{at("Save your credentials in Settings, then refresh to load cities.")}</p>}
      </AdminCard>
    )}

    {tab === 'Statuses' && (
      <AdminCard title={at("Delivery statuses")} subtitle={at("The complete status catalog returned by Ameex.")}>
        {statuses ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(object(object(object(statuses).data).status)).map(([code, value]) => {
              const status = deliveryStatus(code, String(object(value).name || code));
              return (
                <div key={code} className="rounded-xl border border-slate-100 p-3">
                  <StatusPill label={status.label} tone={status.tone} />
                  <p className="mt-2 text-xs text-slate-500">{String(object(value).name || code)}</p>
                  <p className="mt-1 text-xs text-slate-400">{status.description}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500">{at("Save credentials and refresh to load statuses.")}</p>
        )}
      </AdminCard>
    )}
  </>;
}

/**
 * One parcel card in the "All Ameex parcels (API)" view. The status pill picks
 * its color from the parcel's status (delivered green, new purple, returned
 * red, everything else in transit blue). When the parcel belongs to a store
 * order, resting the pointer on the card floats the order's line items —
 * image, name, quantity and price — plus its totals.
 */
function ApiParcelCard({ parcel, matchedOrder, onTrack }: {
  parcel: AmeexParcelApiInfo;
  matchedOrder?: Order;
  onTrack: (code: string) => void;
}) {
  const at = useAdminTranslation();
  const cardRef = useRef<HTMLDivElement>(null);
  const getCard = useCallback(() => cardRef.current, []);
  const peek = usePeekPosition(getCard);
  const statusLabel = parcel.statut_name || parcel.statut || at('Statut inconnu');

  return (
    <>
      <div
        ref={cardRef}
        className={cn(
          'flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow',
          matchedOrder && 'cursor-help hover:shadow-md'
        )}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-sm font-black text-slate-900">{parcel.code}</span>
              {matchedOrder ? (
                <div className="mt-0.5">
                  <Link href={`/admin/orders/${matchedOrder.id}`} className="text-xs font-semibold text-purple-700 hover:underline">
                    {at("Order")} #{matchedOrder.id}
                  </Link>
                </div>
              ) : parcel.order_num ? (
                <p className="mt-0.5 text-xs text-slate-500">{at("Ref:")} #{parcel.order_num}</p>
              ) : null}
            </div>
            <StatusPill
              label={statusLabel}
              tone={parcelStatutTone(parcel.statut, parcel.statut_name)}
            />
          </div>

          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <dt className="text-slate-400">{at("Recipient")}:</dt>
              <dd className="max-w-[150px] truncate text-right font-semibold">{parcel.receiver || '—'}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt className="text-slate-400">{at("Phone")}:</dt>
              <dd className="text-right font-semibold">{parcel.phone || '—'}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt className="text-slate-400">{at("City")}:</dt>
              <dd className="text-right font-semibold">{parcel.city_name || '—'}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt className="text-slate-400">{at("Cash on Delivery")}:</dt>
              <dd className="text-right font-bold text-emerald-700">{parcel.cod ? `${parcel.cod} MAD` : '0 MAD'}</dd>
            </div>
            {parcel.address && (
              <div className="truncate border-t border-slate-100 pt-1 text-[11px] text-slate-500" title={parcel.address}>
                {parcel.address}
              </div>
            )}
            {parcel.time_str && (
              <div className="pt-0.5 text-[10px] text-slate-400">
                {at("Ameex date:")} {parcel.time_str}
              </div>
            )}
            {matchedOrder && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-1 text-[11px] text-purple-600">
                <span>{at("Products in this order")}</span>
                <span className="font-black">{matchedOrder.items.length}</span>
              </div>
            )}

          </dl>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <button
            className={`${adminButton.secondary} w-full py-1.5 text-xs`}
            onClick={() => onTrack(parcel.code)}
          >
            <Truck size={14} />
            {at("Track parcel")}
          </button>
        </div>
      </div>

      {peek && matchedOrder && (
        <OrderItemsFloating
          order={matchedOrder}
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

function ParcelRow({ order, parcel, cities, onChange, onTrack }: { order: Order; parcel?: Parcel; cities: City[]; onChange: () => Promise<void>; onTrack: (code: string) => void }) {
  const at = useAdminTranslation();
  const [city, setCity] = useState(parcel?.city || '');
  const [comment, setComment] = useState(parcel?.comment || '');
  const [sender, setSender] = useState(parcel?.sender || '');
  const [code, setCode] = useState('');
  const [confirmedAbsent, setConfirmedAbsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const tracking = order.ameexTracking;
  const trackingCode = tracking?.code || parcel?.code;
  const editable = !parcel || ['draft', 'failed'].includes(parcel.state);
  const unresolved = parcel && ['creating', 'uncertain'].includes(parcel.state);
  const perform = async (operation: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await operation(); await onChange(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Request failed.'); }
    finally { setBusy(false); }
  };
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link className="font-bold text-purple-700" href={`/admin/orders/${order.id}`}>{order.id}</Link>
          <p className="text-sm font-semibold">{order.customer.name} · {order.customer.phone}</p>
          <p className="mt-1 text-xs text-slate-500">{order.shippingAddress.join(', ')}</p>
          <p className="mt-1 text-xs text-slate-500">{order.paymentMethod} {" " + at("· Order total:") + " "}{order.total.toFixed(2)}</p>
        </div>
        <div className="space-y-2 text-end">
          <p className="text-[10px] font-bold uppercase text-slate-400">{at("Store order")}</p>
          <StatusPill label={ORDER_STATUS_META[order.status].label} tone={ORDER_STATUS_META[order.status].tone} />
          <p className="text-[10px] font-bold uppercase text-slate-400">{at("Ameex delivery")}</p>
          <StatusPill label={tracking?.label || (parcel?.state === 'creating' ? 'Creating parcel' : 'Not linked')} tone={tracking?.tone || 'slate'} />
        </div>
      </div>

      {order.ameexParcel && (
        <div className="mt-3 rounded-xl border border-sky-100 bg-sky-50/70 p-3 text-xs text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/50 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-950">{at("Ameex Live Info")}</span>
              <span className="rounded border border-sky-200 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-sky-900">{order.ameexParcel.code}</span>
            </div>
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm"
              style={{ backgroundColor: order.ameexParcel.statut_color || '#0284c7' }}
            >
              {order.ameexParcel.statut_name || order.ameexParcel.statut}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div><span className="text-slate-400">{at("Recipient:")}</span> <span className="font-semibold text-slate-800">{order.ameexParcel.receiver || '—'}</span></div>
            <div><span className="text-slate-400">{at("Phone:")}</span> <span className="font-semibold text-slate-800">{order.ameexParcel.phone || '—'}</span></div>
            <div><span className="text-slate-400">{at("City:")}</span> <span className="font-semibold text-slate-800">{order.ameexParcel.city_name || '—'}</span></div>
            <div><span className="text-slate-400">{at("COD:")}</span> <span className="font-semibold text-slate-800">{order.ameexParcel.cod ? `${order.ameexParcel.cod} MAD` : '—'}</span></div>
          </div>
          {order.ameexParcel.time_str && <div className="mt-1.5 text-[11px] text-slate-400">{at("Created in Ameex:")} {order.ameexParcel.time_str}</div>}
        </div>
      )}

      {trackingCode && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className={adminButton.secondary} onClick={() => onTrack(trackingCode)}>
            <Truck size={15} />{at("Track") + " "}{trackingCode}
          </button>
          {tracking?.checkedAt && (
            <span className="text-xs text-slate-400">{at("Checked") + " "}{new Date(tracking.checkedAt).toLocaleString()}</span>
          )}
        </div>
      )}
      {tracking?.stale && <p className="mt-2 text-xs text-amber-700">{tracking.events.length ? at("Last saved update · ") : ''}{tracking.error}</p>}
      {editable && order.status === 'pending' && (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold">{at("Delivery city")}
            <select className={adminInput} value={city} onChange={e => setCity(e.target.value)} disabled={busy}>
              <option value="">{at("Match the checkout city automatically")}</option>
              {cities.map(c => <option key={c.id} value={c.id}>{c.name} (#{c.id})</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold">{at("Delivery comment")}
            <input className={adminInput} value={comment} maxLength={1000} onChange={e => setComment(e.target.value)} disabled={busy} placeholder={at("Optional instructions for the courier")} />
          </label>
          <label className="text-xs font-semibold">{at("Expéditeur (optionnel)")}
            <input className={adminInput} value={sender} onChange={e => setSender(e.target.value)} disabled={busy} placeholder={at("Nom/ID expéditeur Ameex")} />
          </label>
        </div>
      )}
      {parcel?.error && (
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">{parcel.error}</p>
          {/exp[eé]diteur/i.test(parcel.error) && (
            <p className="mt-1 text-xs text-amber-800">{at("Pour corriger cette erreur : définissez votre expéditeur par défaut sur ameex.app (Profil → Expéditeurs), ou saisissez votre expéditeur ci-dessus ou dans l'onglet Paramètres.")}</p>
          )}
        </div>
      )}
      {unresolved && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-amber-800">{at("Verify the order number in the Ameex dashboard. If a parcel exists, enter its code below to link it.")}</p>
          <label className="block text-xs font-semibold">{at("Existing Ameex parcel code")}
            <input className={adminInput} value={code} onChange={e => setCode(e.target.value)} placeholder={at("Code for this exact order")} />
          </label>
          <button disabled={busy || !code.trim()} className={adminButton.secondary} onClick={() => void perform(() => api('link', { orderId: order.id, code }))}>
            {at("Verify & link existing parcel")}
          </button>
          <label className="flex items-center gap-2 pt-3 text-xs">
            <input type="checkbox" checked={confirmedAbsent} onChange={e => setConfirmedAbsent(e.target.checked)} />
            {at("I checked Ameex and confirmed no parcel exists for") + " "}{order.id}.
          </label>
          <button disabled={busy || !confirmedAbsent} className={adminButton.secondary} onClick={() => void perform(() => api('verifiedRetry', { orderId: order.id, confirmedAbsent }))}>
            {at("Allow a new attempt")}
          </button>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-rose-700" role="alert">{error}</p>}
      {order.status === 'pending' && !unresolved && (
        <button
          className={`${adminButton.primary} mt-3`}
          disabled={busy}
          onClick={() => void perform(async () => {
            if (editable && (city || sender || comment)) await api('details', { orderId: order.id, city, comment, sender });
            if (editable && comment && !city) throw new Error('Choose a city to save delivery instructions.');
            const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'accept' }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
          })}
        >
          {busy ? at("Accepting…") : parcel?.code ? at("Accept order with linked parcel") : at("Accept order")}
        </button>
      )}
    </div>
  );
}

function ParcelInformation({ value, onTrack }: { value: unknown; onTrack: (code: string) => void }) {
  const at = useAdminTranslation();
  const parcels = Object.entries(object(object(value).parcels));
  return (
    <AdminCard title={at("Parcel information")} subtitle={at("Delivery details from Ameex")}>
      {!parcels.length ? (
        <p className="text-sm text-slate-500">{at("No matching parcels were returned by Ameex.")}</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {parcels.map(([key, raw]) => {
            const parcel = object(raw);
            const code = String(parcel.code || key);
            const status = deliveryStatus(String(parcel.statut || ''), String(parcel.statut_name || ''));
            return (
              <div key={code} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-bold">{code}</h3>
                  <StatusPill label={status.label} tone={status.tone} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3">
                  {[
                    ['Order', parcel.order_num],
                    ['Recipient', parcel.receiver],
                    ['Phone', parcel.phone],
                    ['City', parcel.city_name],
                    ['Cash to collect (MAD)', parcel.cod],
                    ['Address', parcel.address],
                  ].map(([label, text]) => (
                    <div key={String(label)}>
                      <dt className="text-xs text-slate-400">{String(label)}</dt>
                      <dd className="mt-1 break-words text-sm font-semibold">{text == null || text === '' ? '—' : String(text)}</dd>
                    </div>
                  ))}
                </dl>
                <button className={`${adminButton.secondary} mt-4`} onClick={() => onTrack(code)}>
                  <Truck size={15} />{at("View delivery progress")}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AdminCard>
  );
}
