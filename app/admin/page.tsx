'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Check, DollarSign, Package, RefreshCw, ShoppingCart, Star, Users, X } from 'lucide-react';
import { AreaChart, BarChart, DonutChart } from '@/components/admin/charts/Charts';
import { AdminCard, AdminPageHeader, StatCard, StatusBadge, adminButton } from '@/components/admin/ui/AdminUI';
import type { DashboardData, DashboardRange } from '@/lib/admin/dashboard-data';
import { ORDER_STATUS_META } from '@/lib/orders';
import { formatCompact, formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

const RANGES: DashboardRange[] = ['7 days', '30 days', '12 months'];
function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-8 text-center text-sm text-slate-500">{children}</p>;
}

export default function AdminDashboardPage() {
  const at = useAdminTranslation();
  const [range, setRange] = useState<DashboardRange>('30 days');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [reviewBusyId, setReviewBusyId] = useState<number | null>(null);

  const handleReviewDecision = async (reviewId: number, status: 'approved' | 'rejected') => {
    setReviewBusyId(reviewId);
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setRefresh((value) => value + 1);
      }
    } finally {
      setReviewBusyId(null);
    }
  };
  useEffect(() => {
    let controller: AbortController;
    setData(null);
    const load = async () => {
      controller?.abort();
      const request = new AbortController(); controller = request;
      setLoading(true); setError('');
      try {
        const response = await fetch(`/api/admin/dashboard?range=${encodeURIComponent(range)}`, { signal: request.signal, cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load statistics.');
        if (!request.signal.aborted) setData(result.dashboard);
      } catch (error) {
        if (!request.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load statistics.');
      } finally { if (!request.signal.aborted) setLoading(false); }
    };
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 60_000);
    const onFocus = () => { void load(); };
    window.addEventListener('focus', onFocus);
    return () => { controller?.abort(); window.clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, [range, refresh]);
  const money = (value: number) => formatCurrency(value, data?.currency, data?.locale);
  const primary = data ? [
    { label: 'Accepted sales', ...data.metrics.revenue, format: money, icon: DollarSign },
    { label: 'Orders placed', ...data.metrics.orders, format: formatNumber, icon: ShoppingCart },
    { label: 'New customers', ...data.metrics.customers, format: formatNumber, icon: Users },
    { label: 'Average accepted order', ...data.metrics.averageOrder, format: money, icon: Package },
  ] : [];
  return <>
    <AdminPageHeader title={at("Dashboard")} subtitle={at("Live store statistics from your orders, customers and inventory.")} actions={<>
      <div className="flex rounded-xl border border-slate-200 bg-white p-0.5">{RANGES.map(option => <button key={option} onClick={() => setRange(option)} aria-pressed={range === option} className={cn('min-h-9 rounded-[10px] px-3 text-xs font-bold', range === option ? 'bg-purple-600 text-white' : 'text-slate-500 hover:text-slate-900')}>{option}</button>)}</div>
      <button disabled={loading} onClick={() => setRefresh(value => value + 1)} className={adminButton.secondary}><RefreshCw size={16} className={loading ? 'animate-spin' : ''} />{at("Refresh")}</button>
    </>} />
    {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {!data && !error && <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{at("Loading live statistics…")}</div>}
    {data && !error && <>
      <p className="mb-4 text-xs text-slate-500">{formatDate(data.period.start)} – {formatDate(data.period.today)} · {data.timezone} {" " + at("· Updated") + " "}{new Date(data.updatedAt).toLocaleTimeString(data.locale, { hour: '2-digit', minute: '2-digit', timeZone: data.timezone })}{loading ? at(" · Refreshing…") : ''}</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{primary.map(kpi => <StatCard key={kpi.label} label={kpi.label} value={kpi.format(kpi.value)} delta={kpi.delta ?? undefined} hint={kpi.delta === null ? at("No prior-period baseline") : at("vs. prior comparison period")} icon={kpi.icon} />)}</div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">{at("Accepted sales include processing, shipped and delivered orders placed in this period, including shipping and tax. Pending, cancelled and refunded orders are excluded. This is order value, not confirmed payment receipts. Comparisons:") + " "}{formatDate(data.period.previousStart)} {" " + at("through") + " "}{formatDate(new Date(Date.parse(data.period.previousEnd) - 86_400_000).toISOString().slice(0, 10))}.</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <AdminCard title={at("Accepted sales")} subtitle={`By ${range === '12 months' ? 'month' : 'day'} · ${data.currency}`}><AreaChart labels={data.series.map(point => point.label)} series={[{ label: 'Accepted sales', values: data.series.map(point => point.revenue), color: '#7c3aed' }]} format={value => formatCompact(value)} /></AdminCard>
        <AdminCard title={at("Orders placed")} subtitle={at("All order statuses")}><AreaChart labels={data.series.map(point => point.label)} series={[{ label: 'Orders', values: data.series.map(point => point.orders), color: '#06b6d4' }]} format={value => formatNumber(value)} /></AdminCard>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={at("Pending orders")} value={formatNumber(data.metrics.pending)} hint={at("Placed in selected period")} />
        <StatCard label={at("Delivered orders")} value={formatNumber(data.metrics.delivered)} hint={at("Placed in selected period")} />
        <StatCard label={at("Refunded orders")} value={formatNumber(data.metrics.refunded)} hint={at("Placed in selected period")} />
        <StatCard label={at("Units sold")} value={formatNumber(data.metrics.unitsSold)} hint={at("From accepted orders")} />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <AdminCard title={at("Recent orders")} subtitle={at("Placed in selected period")} className="lg:col-span-2" bodyClassName="p-0" actions={<Link href="/admin/orders" className="flex items-center gap-1 text-xs font-bold text-purple-600">{at("View all") + " "}<ArrowRight size={14} /></Link>}>
          {!data.recentOrders.length ? <Empty>{at("No orders in this period.")}</Empty> : <ul className="divide-y divide-slate-100">{data.recentOrders.map(order => <li key={order.id}><Link href={`/admin/orders/${encodeURIComponent(order.id)}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-black text-white">{order.customerName.split(' ').map(part => part[0]).join('').slice(0, 2)}</span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold">{order.id}</span><StatusBadge label={ORDER_STATUS_META[order.status].label} tone={ORDER_STATUS_META[order.status].tone} /></span><span className="mt-1 block truncate text-xs text-slate-500">{order.customerName} · {order.itemCount} {" " + at("items ·") + " "}{formatDate(order.placedAt)}</span></span><span className="shrink-0 text-sm font-bold">{money(order.total)}</span></Link></li>)}</ul>}
        </AdminCard>
        <AdminCard title={at("Low stock")} subtitle={`Current inventory · at or below ${data.stockThreshold} units`} bodyClassName="p-0" actions={<Link href="/admin/inventory" className="text-xs font-bold text-purple-600">{at("Restock")}</Link>}>
          {!data.lowStock.length ? <Empty>{at("No active products below the stock threshold.")}</Empty> : <ul className="divide-y divide-slate-100">{data.lowStock.map(product => <li key={product.id}><Link href={`/admin/products/${product.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50"><Package className="h-8 w-8 shrink-0 text-slate-400" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{product.title}</span><span className="text-xs text-slate-500">{product.sku}</span></span><span className={cn('flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold', product.stock <= 5 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>{product.stock <= 5 && <AlertTriangle size={12} />}{product.stock}</span></Link></li>)}</ul>}
        </AdminCard>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <AdminCard title={at("Best sellers")} subtitle={at("Units from accepted orders in selected period")} className="lg:col-span-2">
          {!data.bestSellers.length ? <Empty>{at("No accepted sales in this period.")}</Empty> : <><BarChart labels={data.bestSellers.map((_, i) => `#${i + 1}`)} values={data.bestSellers.map(product => product.unitsSold)} format={formatNumber} /><ul className="mt-4 space-y-3 border-t border-slate-100 pt-4">{data.bestSellers.map((product, i) => <li key={`${product.id}-${product.title}`} className="flex gap-3 text-sm"><span className="text-slate-400">{i + 1}</span>{product.id ? <Link href={`/admin/products/${product.id}`} className="min-w-0 flex-1 truncate font-semibold text-purple-700">{product.title}</Link> : <span className="min-w-0 flex-1 truncate">{product.title}</span>}<span className="font-bold">{formatNumber(product.unitsSold)}</span></li>)}</ul></>}
        </AdminCard>
        <AdminCard title={at("Sales by category")} subtitle={at("Share of accepted units in selected period")}>{data.categories.length ? <DonutChart slices={data.categories} centerValue={String(data.categoryCount)} centerLabel="Categories" size={150} /> : <Empty>{at("No category sales in this period.")}</Empty>}</AdminCard>
      </div>
      <AdminCard
        title={at("Customer reviews")}
        subtitle={`${formatNumber(data.reviews?.pendingCount ?? 0)} pending · ${formatNumber(data.reviews?.totalCount ?? 0)} total in database`}
        className="mt-3"
        bodyClassName="p-0"
        actions={<Link href="/admin/reviews" className="flex items-center gap-1 text-xs font-bold text-purple-600">{at("Manage reviews") + " "}<ArrowRight size={14} /></Link>}
      >
        {!data.reviews?.recent?.length ? (
          <Empty>{at("No customer reviews posted yet.")}</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.reviews.recent.map((review) => (
              <li key={review.id} className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }, (_, idx) => (
                        <Star
                          key={idx}
                          size={12}
                          className={idx < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                        />
                      ))}
                    </span>
                    <span className="text-xs font-bold text-slate-900 truncate">{review.title}</span>
                    <StatusBadge
                      label={at(review.status === 'approved' ? 'Approved' : review.status === 'rejected' ? 'Rejected' : 'Pending')}
                      tone={review.status === 'approved' ? 'emerald' : review.status === 'rejected' ? 'rose' : 'amber'}
                      dot
                    />
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">{review.body}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {review.author} · <Link href={`/admin/reviews`} className="font-semibold text-purple-600 hover:underline">{review.productTitle || `Product #${review.productId}`}</Link> · {formatDate(review.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {review.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={reviewBusyId === review.id}
                      onClick={() => void handleReviewDecision(review.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Check size={12} />
                      {at("Approve")}
                    </button>
                  )}
                  {review.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={reviewBusyId === review.id}
                      onClick={() => void handleReviewDecision(review.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-rose-200 hover:text-rose-600 disabled:opacity-50"
                    >
                      <X size={12} />
                      {at("Reject")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
      <AdminCard title={at("Recent activity")} subtitle={at("Store notifications in selected period")} className="mt-3" bodyClassName="p-0">
        {!data.activity.length ? <Empty>{at("No activity recorded in this period.")}</Empty> : <ul className="divide-y divide-slate-100">{data.activity.map(entry => <li key={entry.id} className="flex gap-3 px-4 py-3"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-purple-500" /><div><p className="text-sm font-bold">{entry.href?.startsWith('/admin') ? <Link href={entry.href} className="hover:text-purple-700">{entry.title}</Link> : entry.title}</p><p className="text-xs text-slate-500">{entry.body}</p><p className="mt-1 text-xs text-slate-400">{formatDate(entry.at)}</p></div></li>)}</ul>}
      </AdminCard>
    </>}
  </>;
}
