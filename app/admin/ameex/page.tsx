'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Package, RefreshCw, Search, Truck } from 'lucide-react';
import { AdminCard, AdminPageHeader, StatCard, adminButton, adminInput } from '@/components/admin/ui/AdminUI';
import { AmeexSettings } from '@/components/admin/ameex/AmeexSettings';
import { ORDER_STATUS_META, type Order } from '@/lib/orders';
import { DeliveryProgress } from '@/components/shared/DeliveryProgress';
import { StatusPill } from '@/components/ui/StatusPill';
import { deliveryStatus, type DeliveryTracking } from '@/lib/ameex/tracking';
import { object } from '@/lib/ameex/client';

type Parcel = { order_id: string; city: string; comment: string; state: string; code: string; error: string; updated_at: string };
type City = { id: string; name: string };
async function api(action: string, fields?: Record<string, unknown>) {
  const response = await fetch(fields ? '/api/admin/ameex' : `/api/admin/ameex?action=${action}`, fields ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...fields }),
  } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Ameex request failed.');
  return data;
}

export default function AmeexPage() {
  const at = useAdminTranslation();
  const lookupVersion = useRef(0);
  const [tab, setTab] = useState('Parcels');
  const [orders, setOrders] = useState<Order[]>([]);
  const [parcels, setParcels] = useState<Parcel[]>([]);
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
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const data = await api('dashboard'); setOrders(data.orders); setParcels(data.parcels); setLoaded(true);
      if (data.settings.hasApiKey) {
        const results = await Promise.allSettled([api('cities'), api('statuses')]);
        if (results[0].status === 'fulfilled') setCities(results[0].value.cities);
        if (results[1].status === 'fulfilled') setStatuses(results[1].value.data);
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
  return <>
    <AdminPageHeader title={at("Ameex delivery")} subtitle={at("Prepare deliveries, accept orders and follow your parcels across Morocco.")} actions={<button className={adminButton.secondary} disabled={busy} onClick={() => void load()}><RefreshCw size={16} />{busy ? at("Loading…") : at("Refresh")}</button>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={at("All store orders")} value={String(orders.length)} icon={Package} hint={at("Every order, including unlinked")} />
      <StatCard label={at("Parcels created")} value={String(orders.filter(order => order.ameexTracking).length)} icon={Package} hint={at("Linked to store orders")} />
      <StatCard label={at("Needs attention")} value={String(orders.filter(order => order.ameexTracking?.stale || (order.ameexTracking && order.ameexTracking.stage === null) || parcels.some(p => p.order_id === order.id && ['failed', 'uncertain', 'creating'].includes(p.state))).length)} icon={Truck} hint={at("Review before retrying")} />
      <StatCard label={at("Delivered by Ameex")} value={String(orders.filter(order => order.ameexTracking?.status === 'DELIVERED').length)} hint={at("Latest available carrier updates")} />
    </div>
    <nav aria-label={at("Ameex sections")} className="my-5 flex gap-2 overflow-x-auto">{['Parcels', 'Tracking', 'Cities', 'Statuses', 'Settings'].map(name => <button key={name} className={tab === name ? adminButton.primary : adminButton.secondary} onClick={() => { setTab(name); setQuery(''); }} aria-pressed={tab === name}>{name}</button>)}</nav>
    {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {tab === 'Settings' && <AmeexSettings />}
    {tab === 'Parcels' && <AdminCard title={at("Orders & parcels")} subtitle={at("All store orders, with the latest Ameex delivery status for linked parcels. Refresh to check for updates.")}>
      <input aria-label={at("Search orders or parcel codes")} className={adminInput} placeholder={at("Search order, customer or parcel code…")} value={query} onChange={e => setQuery(e.target.value)} />
      <div className="mt-3 flex flex-wrap gap-2" aria-label={at("Filter delivery status")}>{[['all', 'All orders'], ['progress', 'In progress'], ['delivered', 'Delivered'], ['attention', 'Needs attention'], ['unlinked', 'Not linked']].map(([value, label]) => <button key={value} aria-pressed={filter === value} className={filter === value ? adminButton.primary : adminButton.secondary} onClick={() => setFilter(value)}>{at(label)}</button>)}</div>
      <p className="mt-3 text-xs text-slate-500">{visibleOrders.length} {" " + at("of") + " "}{orders.length} {" " + at("orders · Delivery updates come from Ameex; store order statuses are shown separately.")}</p>
      <div className="mt-4 space-y-3">{visibleOrders.map(order => <ParcelRow key={`${order.id}-${parcels.find(p => p.order_id === order.id)?.updated_at || ''}`} order={order} parcel={parcels.find(p => p.order_id === order.id)} cities={cities} onChange={load} onTrack={code => { setTab('Tracking'); setCodes(code); void lookup('tracking', code); }} />)}</div>
      {loaded && visibleOrders.length === 0 && <p className="py-8 text-center text-sm text-slate-500">{at("No orders match this view.")}</p>}
    </AdminCard>}
    {tab === 'Tracking' && <div className="space-y-4"><AdminCard title={at("Track & inspect parcels")} subtitle={at("Enter one code for tracking, or up to 100 codes separated by commas or new lines.")}>
      <textarea aria-label={at("Parcel codes")} rows={4} className={adminInput} value={codes} onChange={e => setCodes(e.target.value)} placeholder={at("Ameex parcel codes")} />
      <div className="mt-3 flex flex-wrap gap-2"><button disabled={busy || !codes.trim()} className={adminButton.primary} onClick={() => void lookup('tracking')}><Search size={16} />{at("Track parcel")}</button><button disabled={busy || !codes.trim()} className={adminButton.secondary} onClick={() => void lookup('massTracking')}>{at("Bulk tracking")}</button><button disabled={busy || !codes.trim()} className={adminButton.secondary} onClick={() => void lookup('massInfo')}>{at("Bulk parcel info")}</button><button className={adminButton.secondary} onClick={() => setCodes(orders.map(order => order.ameexTracking?.code).filter(Boolean).join('\n'))}>{at("Use store parcel codes")}</button></div>
    </AdminCard>{trackingResults.length > 0 && <div className="space-y-4"><h2 className="text-base font-bold">{at("Tracking results")}</h2>{trackingResults.map(tracking => <DeliveryProgress key={tracking.code} tracking={tracking} />)}</div>}{result !== null && <ParcelInformation value={result} onTrack={code => { setCodes(code); void lookup('tracking', code); }} />}</div>}
    {tab === 'Cities' && <AdminCard title={at("Delivery cities")} subtitle={at("City IDs used when creating parcels.")}><input aria-label={at("Search cities")} className={adminInput} value={query} onChange={e => setQuery(e.target.value)} placeholder={at("Search a city or ID…")} /><div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{cities.filter(city => `${city.name} ${city.id}`.toLowerCase().includes(query.toLowerCase())).map(city => <div key={city.id} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm"><span className="font-bold">{city.name}</span><span className="text-slate-500">#{city.id}</span></div>)}</div>{!cities.length && <p className="py-5 text-sm text-slate-500">{at("Save your credentials in Settings, then refresh to load cities.")}</p>}</AdminCard>}
    {tab === 'Statuses' && <AdminCard title={at("Delivery statuses")} subtitle={at("The complete status catalog returned by Ameex.")}>{statuses ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(object(object(object(statuses).data).status)).map(([code, value]) => { const status = deliveryStatus(code, String(object(value).name || code)); return <div key={code} className="rounded-xl border border-slate-100 p-3"><StatusPill label={status.label} tone={status.tone} /><p className="mt-2 text-xs text-slate-500">{String(object(value).name || code)}</p><p className="mt-1 text-xs text-slate-400">{status.description}</p></div>; })}</div> : <p className="text-sm text-slate-500">{at("Save credentials and refresh to load statuses.")}</p>}</AdminCard>}
  </>;
}

function ParcelRow({ order, parcel, cities, onChange, onTrack }: { order: Order; parcel?: Parcel; cities: City[]; onChange: () => Promise<void>; onTrack: (code: string) => void }) {
  const at = useAdminTranslation();
  const [city, setCity] = useState(parcel?.city || '');
  const [comment, setComment] = useState(parcel?.comment || '');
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
  return <div className="rounded-2xl border border-slate-200 p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><Link className="font-bold text-purple-700" href={`/admin/orders/${order.id}`}>{order.id}</Link><p className="text-sm font-semibold">{order.customer.name} · {order.customer.phone}</p><p className="mt-1 text-xs text-slate-500">{order.shippingAddress.join(', ')}</p><p className="mt-1 text-xs text-slate-500">{order.paymentMethod} {" " + at("· Order total:") + " "}{order.total.toFixed(2)}</p></div><div className="space-y-2 text-end"><p className="text-[10px] font-bold uppercase text-slate-400">{at("Store order")}</p><StatusPill label={ORDER_STATUS_META[order.status].label} tone={ORDER_STATUS_META[order.status].tone} /><p className="text-[10px] font-bold uppercase text-slate-400">{at("Ameex delivery")}</p><StatusPill label={tracking?.label || (parcel?.state === 'creating' ? 'Creating parcel' : 'Not linked')} tone={tracking?.tone || 'slate'} /></div></div>
    {trackingCode && <div className="mt-3 flex flex-wrap items-center gap-3"><button className={adminButton.secondary} onClick={() => onTrack(trackingCode)}><Truck size={15} />{at("Track") + " "}{trackingCode}</button>{tracking?.checkedAt && <span className="text-xs text-slate-400">{at("Checked") + " "}{new Date(tracking.checkedAt).toLocaleString()}</span>}</div>}{tracking?.stale && <p className="mt-2 text-xs text-amber-700">{tracking.events.length ? at("Last saved update · ") : ''}{tracking.error}</p>}
    {editable && order.status === 'pending' && <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">{at("Delivery city")}<select className={adminInput} value={city} onChange={e => setCity(e.target.value)} disabled={busy}><option value="">{at("Match the checkout city automatically")}</option>{cities.map(c => <option key={c.id} value={c.id}>{c.name} (#{c.id})</option>)}</select></label><label className="text-xs font-semibold">{at("Delivery comment")}<input className={adminInput} value={comment} maxLength={1000} onChange={e => setComment(e.target.value)} disabled={busy} placeholder={at("Optional instructions for the courier")} /></label></div>}
    {parcel?.error && <p className="mt-3 text-sm text-amber-800">{parcel.error}</p>}
    {unresolved && <div className="mt-3 space-y-2"><p className="text-sm text-amber-800">{at("Verify the order number in the Ameex dashboard. If a parcel exists, enter its code below to link it.")}</p><label className="block text-xs font-semibold">{at("Existing Ameex parcel code")}<input className={adminInput} value={code} onChange={e => setCode(e.target.value)} placeholder={at("Code for this exact order")} /></label><button disabled={busy || !code.trim()} className={adminButton.secondary} onClick={() => void perform(() => api('link', { orderId: order.id, code }))}>{at("Verify & link existing parcel")}</button><label className="flex items-center gap-2 pt-3 text-xs"><input type="checkbox" checked={confirmedAbsent} onChange={e => setConfirmedAbsent(e.target.checked)} />{at("I checked Ameex and confirmed no parcel exists for") + " "}{order.id}.</label><button disabled={busy || !confirmedAbsent} className={adminButton.secondary} onClick={() => void perform(() => api('verifiedRetry', { orderId: order.id, confirmedAbsent }))}>{at("Allow a new attempt")}</button></div>}
    {error && <p className="mt-3 text-sm text-rose-700" role="alert">{error}</p>}
    {order.status === 'pending' && !unresolved && <button className={`${adminButton.primary} mt-3`} disabled={busy} onClick={() => void perform(async () => {
      if (editable && city) await api('details', { orderId: order.id, city, comment });
      if (editable && comment && !city) throw new Error('Choose a city to save delivery instructions.');
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'accept' }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
    })}>{busy ? at("Accepting…") : parcel?.code ? at("Accept order with linked parcel") : at("Accept order")}</button>}
  </div>;
}

function ParcelInformation({ value, onTrack }: { value: unknown; onTrack: (code: string) => void }) {
  const at = useAdminTranslation();
  const parcels = Object.entries(object(object(value).parcels));
  return <AdminCard title={at("Parcel information")} subtitle={at("Delivery details from Ameex")}>{!parcels.length ? <p className="text-sm text-slate-500">{at("No matching parcels were returned by Ameex.")}</p> : <div className="grid gap-3 lg:grid-cols-2">{parcels.map(([key, raw]) => {
    const parcel = object(raw); const code = String(parcel.code || key);
    const status = deliveryStatus(String(parcel.statut || ''), String(parcel.statut_name || ''));
    return <div key={code} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{code}</h3><StatusPill label={status.label} tone={status.tone} /></div><dl className="mt-4 grid grid-cols-2 gap-3">{[['Order', parcel.order_num], ['Recipient', parcel.receiver], ['Phone', parcel.phone], ['City', parcel.city_name], ['Cash to collect (MAD)', parcel.cod], ['Address', parcel.address]].map(([label, text]) => <div key={String(label)}><dt className="text-xs text-slate-400">{String(label)}</dt><dd className="mt-1 break-words text-sm font-semibold">{text == null || text === '' ? '—' : String(text)}</dd></div>)}</dl><button className={`${adminButton.secondary} mt-4`} onClick={() => onTrack(code)}><Truck size={15} />{at("View delivery progress")}</button></div>;
  })}</div>}</AdminCard>;
}
