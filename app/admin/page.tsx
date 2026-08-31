'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  MessageSquareQuote,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { AreaChart, BarChart, DonutChart, Sparkline } from '@/components/admin/charts/Charts';
import {
  AdminCard,
  AdminPageHeader,
  StatCard,
  StatusBadge,
  adminButton,
} from '@/components/admin/ui/AdminUI';
import {
  ACTIVITY,
  CATEGORY_SPLIT,
  KPIS,
  REVENUE_SERIES,
  SECONDARY_KPIS,
  SESSION_SERIES,
  lowStockProducts,
  recentOrders,
  topSellingProducts,
} from '@/lib/admin/data';
import { ORDER_STATUS_META, orderItemCount } from '@/lib/orders';
import { formatCompact, formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

const RANGES = ['7 days', '30 days', '12 months'] as const;

const KPI_ICON = {
  revenue: DollarSign,
  orders: ShoppingCart,
  customers: Users,
  conversion: Package,
} as const;

const ACTIVITY_TONE = {
  order: 'bg-purple-500',
  product: 'bg-sky-500',
  customer: 'bg-emerald-500',
  settings: 'bg-amber-500',
  review: 'bg-rose-500',
} as const;

function kpiValue(value: number, format: 'currency' | 'number' | 'percent') {
  if (format === 'currency') return formatCurrency(value);
  if (format === 'percent') return `${(value * 100).toFixed(2)}%`;
  return formatNumber(value);
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState<(typeof RANGES)[number]>('30 days');

  const orders = recentOrders(6);
  const lowStock = lowStockProducts(20).slice(0, 5);
  const bestSellers = topSellingProducts(5);

  // The demo series is monthly; the shorter ranges just take a tail of it so
  // the range switch does something visible without inventing new data.
  const months = range === '12 months' ? REVENUE_SERIES : REVENUE_SERIES.slice(-6);

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        subtitle="Store performance at a glance. All figures are demo data."
        actions={
          <>
            <div className="flex rounded-xl border border-slate-200 bg-white p-0.5">
              {RANGES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRange(option)}
                  className={cn(
                    'min-h-9 rounded-[10px] px-3 text-[12px] font-bold transition-colors',
                    range === option
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-500 hover:text-slate-900'
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <Link href="/admin/analytics" className={adminButton.secondary}>
              Full report
            </Link>
          </>
        }
      />

      {/* Primary KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => (
          <StatCard
            key={kpi.key}
            label={kpi.label}
            value={kpiValue(kpi.value, kpi.format)}
            delta={kpi.delta}
            hint={kpi.hint}
            icon={KPI_ICON[kpi.key as keyof typeof KPI_ICON]}
          />
        ))}
      </div>

      {/* Charts */}
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <AdminCard
          title="Revenue and orders"
          subtitle={`Last ${months.length} months`}
          className="lg:col-span-2"
          actions={
            <div className="hidden w-24 sm:block">
              <Sparkline values={SESSION_SERIES} />
            </div>
          }
        >
          <AreaChart
            labels={months.map((point) => point.month)}
            series={[
              { label: 'Revenue', values: months.map((p) => p.revenue), color: '#7c3aed' },
              { label: 'Orders', values: months.map((p) => p.orders), color: '#06b6d4' },
            ]}
            format={(value) => formatCompact(value)}
          />
        </AdminCard>

        <AdminCard title="Sales by category" subtitle="Share of units sold">
          <DonutChart
            slices={CATEGORY_SPLIT}
            centerValue="6"
            centerLabel="Categories"
            size={150}
          />
        </AdminCard>
      </div>

      {/* Secondary KPIs */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SECONDARY_KPIS.map((kpi) => (
          <StatCard
            key={kpi.key}
            label={kpi.label}
            value={kpiValue(kpi.value, kpi.format)}
            delta={kpi.delta}
            hint={kpi.hint}
            invertDelta={kpi.key === 'refunds' || kpi.key === 'cart'}
          />
        ))}
      </div>

      {/* Recent orders + low stock */}
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <AdminCard
          title="Recent orders"
          className="lg:col-span-2"
          bodyClassName="p-0"
          actions={
            <Link
              href="/admin/orders"
              className="flex items-center gap-1 text-[12px] font-bold text-purple-600 hover:text-purple-700"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-slate-100">
            {orders.map((order) => {
              const meta = ORDER_STATUS_META[order.status];
              return (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 sm:px-5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-[10.5px] font-black text-white">
                      {order.customer.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="text-[12.5px] font-black text-slate-900">{order.id}</span>
                        <StatusBadge label={meta.label} tone={meta.tone} />
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] font-medium text-slate-400">
                        {order.customer.name} · {orderItemCount(order)} items ·{' '}
                        {formatDate(order.placedAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12.5px] font-black text-slate-900">
                      {formatCurrency(order.total)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </AdminCard>

        <AdminCard
          title="Low stock"
          subtitle="At or below 20 units"
          bodyClassName="p-0"
          actions={
            <Link
              href="/admin/inventory"
              className="flex items-center gap-1 text-[12px] font-bold text-purple-600 hover:text-purple-700"
            >
              Restock
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-slate-100">
            {lowStock.map((product) => (
              <li key={product.id} className="flex items-center gap-3 px-4 py-3">
                <img
                  src={product.image}
                  alt=""
                  className="h-9 w-9 shrink-0 rounded-xl bg-slate-50 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-bold text-slate-900">
                    {product.title}
                  </span>
                  <span className="block text-[11px] font-medium text-slate-400">
                    {product.sku}
                  </span>
                </span>
                <span
                  className={cn(
                    'flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-black',
                    product.stock <= 5
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-amber-50 text-amber-700'
                  )}
                >
                  {product.stock <= 5 && <AlertTriangle className="h-3 w-3" />}
                  {product.stock}
                </span>
              </li>
            ))}
          </ul>
        </AdminCard>
      </div>

      {/* Best sellers + activity */}
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <AdminCard title="Best sellers" subtitle="Units sold, all time" className="lg:col-span-2">
          <BarChart
            labels={bestSellers.map((product) => product.brand)}
            values={bestSellers.map((product) => product.unitsSold)}
            format={(value) => formatCompact(value)}
          />
          <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
            {bestSellers.map((product, index) => (
              <li key={product.id} className="flex items-center gap-3">
                <span className="w-4 shrink-0 text-[11px] font-black text-slate-300">
                  {index + 1}
                </span>
                <Link
                  href={`/admin/products/${product.id}`}
                  className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-slate-700 hover:text-purple-600"
                >
                  {product.title}
                </Link>
                <span className="shrink-0 text-[12px] font-black text-slate-900">
                  {formatNumber(product.unitsSold)}
                </span>
              </li>
            ))}
          </ul>
        </AdminCard>

        <AdminCard title="Recent activity" bodyClassName="p-0">
          <ul className="divide-y divide-slate-100">
            {ACTIVITY.map((entry) => (
              <li key={entry.id} className="flex gap-3 px-4 py-3">
                <span
                  className={cn(
                    'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                    ACTIVITY_TONE[entry.tone]
                  )}
                />
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium leading-relaxed text-slate-600">
                    <span className="font-black text-slate-900">{entry.actor}</span>{' '}
                    {entry.action}{' '}
                    <span className="font-bold text-slate-800">{entry.target}</span>
                  </span>
                  <span className="mt-0.5 block text-[10.5px] font-bold text-slate-400">
                    {formatDate(entry.at)} · {entry.time}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 p-3">
            <Link
              href="/admin/reviews"
              className="flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-slate-50 text-[12px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
            >
              <MessageSquareQuote className="h-3.5 w-3.5" />
              Moderate reviews
            </Link>
          </div>
        </AdminCard>
      </div>
    </>
  );
}
