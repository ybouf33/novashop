'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  Globe2,
  MonitorSmartphone,
  MousePointerClick,
  Users,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  StatCard,
  adminButton,
} from '@/components/admin/ui/AdminUI';
import { AreaChart, BarChart, DonutChart, Sparkline } from '@/components/admin/charts/Charts';
import {
  CATEGORY_SPLIT,
  REVENUE_SERIES,
  SECONDARY_KPIS,
  SESSION_SERIES,
  TOP_COUNTRIES,
  TRAFFIC_SOURCES,
  topSellingProducts,
} from '@/lib/admin/data';
import { formatCompact, formatCurrency, formatDelta, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Range = '7d' | '30d' | '12m';

const RANGES: { key: Range; label: string }[] = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '12m', label: '12 months' },
];

/**
 * The demo dataset is monthly plus a 14-day session series, so a range switch
 * slices what exists rather than inventing finer-grained numbers.
 */
function seriesFor(range: Range) {
  if (range === '12m') return REVENUE_SERIES;
  if (range === '30d') return REVENUE_SERIES.slice(-3);
  return REVENUE_SERIES.slice(-2);
}

/** Funnel figures consistent with the 3.42% conversion rate in the KPI set. */
const FUNNEL = [
  { label: 'Sessions', value: 101_824 },
  { label: 'Product views', value: 61_094 },
  { label: 'Added to bag', value: 18_328 },
  { label: 'Reached checkout', value: 7_128 },
  { label: 'Purchased', value: 3_482 },
];

const DEVICES = [
  { label: 'Mobile', value: 68, color: '#7c3aed' },
  { label: 'Desktop', value: 24, color: '#06b6d4' },
  { label: 'Tablet', value: 8, color: '#f59e0b' },
];

export default function AdminAnalyticsPage() {
  const at = useAdminTranslation();
  const [range, setRange] = useState<Range>('12m');

  const series = useMemo(() => seriesFor(range), [range]);
  const revenue = series.reduce((sum, point) => sum + point.revenue, 0);
  const orders = series.reduce((sum, point) => sum + point.orders, 0);
  const sessions = SESSION_SERIES.reduce((sum, value) => sum + value, 0);

  return (
    <>
      <AdminPageHeader
        title={at("Analytics")}
        subtitle={at("Traffic, conversion and revenue for the storefront.")}
        actions={
          <div className="flex rounded-xl border border-slate-200 bg-white p-0.5">
            {RANGES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setRange(option.key)}
                aria-pressed={range === option.key}
                className={cn(
                  'min-h-9 rounded-[10px] px-3 text-[12px] font-bold transition-colors',
                  range === option.key
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-500 hover:text-purple-600'
                )}
              >
                {at(option.label)}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SECONDARY_KPIS.map((kpi) => (
          <StatCard
            key={kpi.key}
            label={kpi.label}
            value={
              kpi.format === 'currency'
                ? formatCurrency(kpi.value)
                : kpi.format === 'percent'
                  ? `${(kpi.value * 100).toFixed(2)}%`
                  : formatNumber(kpi.value)
            }
            delta={kpi.delta}
            hint={kpi.hint}
          />
        ))}
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <AdminCard
          title={at("Revenue and orders")}
          subtitle={`${formatCurrency(revenue)} from ${formatNumber(orders)} orders`}
          className="xl:col-span-2"
        >
          <AreaChart
            labels={series.map((point) => point.month)}
            series={[
              {
                label: 'Revenue',
                values: series.map((point) => point.revenue),
                color: '#7c3aed',
              },
              {
                label: 'Orders',
                values: series.map((point) => point.orders * 60),
                color: '#06b6d4',
              },
            ]}
            format={(value) => formatCompact(value)}
          />
          <p className="mt-2 text-[11px] font-medium leading-relaxed text-slate-400">
            {at("Orders are scaled ×60 so both lines share one axis — the tooltip figures are the scaled values, not raw order counts.")}</p>
        </AdminCard>

        <AdminCard title={at("Traffic sources")} subtitle={at("Share of sessions")}>
          <div className="flex flex-col items-center gap-4">
            <DonutChart
              slices={TRAFFIC_SOURCES}
              centerLabel="Sessions"
              centerValue={formatCompact(sessions)}
            />
            <ul className="w-full space-y-1.5">
              {TRAFFIC_SOURCES.map((source) => (
                <li key={source.label} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: source.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-slate-600">
                    {source.label}
                  </span>
                  <span className="shrink-0 text-[12px] font-black text-slate-900">
                    {source.value}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </AdminCard>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <AdminCard
          title={at("Sessions")}
          subtitle={at("Last 14 days, oldest first")}
          className="xl:col-span-2"
        >
          <BarChart
            labels={SESSION_SERIES.map((_, index) => `D${index + 1}`)}
            values={SESSION_SERIES}
            format={(value) => formatCompact(value)}
          />
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-[11.5px] font-bold text-slate-400">{at("Trend")}</span>
            <span className="w-32">
              <Sparkline values={SESSION_SERIES} />
            </span>
            <span className="flex items-center gap-1 text-[12px] font-black text-emerald-600">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {formatDelta(
                SESSION_SERIES[SESSION_SERIES.length - 1] / SESSION_SERIES[0] - 1
              )}
            </span>
          </div>
        </AdminCard>

        <AdminCard title={at("Devices")} subtitle={at("Share of sessions")}>
          <div className="flex flex-col items-center gap-4">
            <DonutChart slices={DEVICES} centerLabel="Mobile" centerValue="68%" />
            <ul className="w-full space-y-2">
              {DEVICES.map((device) => (
                <li key={device.label} className="flex items-center gap-2.5">
                  <MonitorSmartphone className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-slate-600">
                    {device.label}
                  </span>
                  <span className="shrink-0 text-[12px] font-black text-slate-900">
                    {device.value}%
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] font-medium leading-relaxed text-slate-400">
              {at("Mobile is more than two thirds of traffic, which is why the storefront is built phone-first.")}</p>
          </div>
        </AdminCard>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <AdminCard title={at("Conversion funnel")} subtitle={at("Sessions through to purchase")}>
          <ol className="space-y-3">
            {FUNNEL.map((step, index) => {
              const share = step.value / FUNNEL[0].value;
              const previous = index === 0 ? null : FUNNEL[index - 1];
              const dropOff = previous ? 1 - step.value / previous.value : 0;
              return (
                <li key={step.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[12.5px] font-bold text-slate-700">{step.label}</span>
                    <span className="shrink-0 text-[12.5px] font-black text-slate-900">
                      {formatNumber(step.value)}
                      <span className="ms-1.5 font-bold text-slate-400">
                        {(share * 100).toFixed(1)}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-600 to-purple-400"
                      style={{ width: `${share * 100}%` }}
                    />
                  </div>
                  {previous && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-rose-500">
                      <ArrowDownRight className="h-3 w-3" />
                      {(dropOff * 100).toFixed(1)}{at("% drop from") + " "}{previous.label.toLowerCase()}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </AdminCard>

        <AdminCard title={at("Revenue by category")} subtitle={at("Share of the last 30 days")}>
          <ul className="space-y-3">
            {CATEGORY_SPLIT.map((slice) => (
              <li key={slice.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12.5px] font-bold text-slate-700">{slice.label}</span>
                  <span className="shrink-0 text-[12.5px] font-black text-slate-900">
                    {slice.value}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${slice.value}%`,
                      backgroundColor: slice.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </AdminCard>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <AdminCard
          title={at("Top countries")}
          subtitle={at("Sessions and revenue")}
          bodyClassName="p-0"
        >
          <ul className="divide-y divide-slate-100">
            {TOP_COUNTRIES.map((row) => (
              <li key={row.country} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Globe2 className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-black text-slate-900">
                    {row.country}
                  </span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full bg-purple-600"
                      style={{ width: `${row.share * 100}%` }}
                    />
                  </span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block text-[12.5px] font-black text-slate-900">
                    {formatCompact(row.sessions)}
                  </span>
                  <span className="block text-[11px] font-bold text-slate-400">
                    {formatCompact(row.revenue)} {at("rev")}</span>
                </span>
              </li>
            ))}
          </ul>
        </AdminCard>

        <AdminCard
          title={at("Best performing products")}
          subtitle={at("By units sold")}
          bodyClassName="p-0"
          actions={
            <Link href="/admin/products" className={adminButton.secondary}>
              {at("All products")}</Link>
          }
        >
          <ul className="divide-y divide-slate-100">
            {topSellingProducts(6).map((product, index) => (
              <li key={product.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="w-4 shrink-0 text-[12px] font-black text-slate-300">
                  {index + 1}
                </span>
                <img
                  src={product.image}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                  loading="lazy"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-black text-slate-900">
                    {product.title}
                  </span>
                  <span className="block truncate text-[11px] font-bold text-slate-400">
                    {product.brand} · {product.group}
                  </span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block text-[12.5px] font-black text-slate-900">
                    {formatNumber(product.unitsSold)}
                  </span>
                  <span className="block text-[11px] font-bold text-slate-400">
                    {formatCompact(product.unitsSold * product.price)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </AdminCard>
      </div>

      <AdminCard title={at("Where these numbers come from")} className="mt-3">
        <ul className="grid gap-3 sm:grid-cols-3">
          <SourceNote
            icon={Users}
            title={at("Demo dataset")}
            body={at("Every figure on this page is static data in lib/admin/data.ts, so charts stay identical between server and client render.")}
          />
          <SourceNote
            icon={MousePointerClick}
            title={at("Real analytics")}
            body={at("Connect GA4 or Plausible on the Integrations page and the storefront starts sending live events.")}
          />
          <SourceNote
            icon={Globe2}
            title={at("Search performance")}
            body={at("Search Console needs the verification token from Integrations plus the generated /sitemap.xml.")}
          />
        </ul>
      </AdminCard>
    </>
  );
}

function SourceNote({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  const at = useAdminTranslation();
  return (
    <li className="rounded-xl bg-slate-50 p-3.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-purple-600">
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-2 text-[12.5px] font-black text-slate-900">{at(title)}</p>
      <p className="mt-1 text-[11.5px] font-medium leading-relaxed text-slate-400">{at(body)}</p>
    </li>
  );
}
