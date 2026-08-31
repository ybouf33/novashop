'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Search,
  Store as StoreIcon,
} from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import {
  STORES,
  STORE_CITIES,
  STORE_SERVICES,
  dayName,
  formatDayHours,
  isOpenAt,
  type StoreLocation,
} from '@/lib/stores';
import { cn } from '@/lib/utils';

export function StoreLocator() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('All cities');
  const [service, setService] = useState<string | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  /** Clock captured after mount so "open now" cannot break hydration. */
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return STORES.filter((store) => {
      if (city !== 'All cities' && store.city !== city) return false;
      if (service && !store.services.includes(service)) return false;
      if (openOnly && (!now || !isOpenAt(store, now))) return false;
      if (!needle) return true;
      return [store.name, store.city, store.region, ...store.address]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [query, city, service, openOnly, now]);

  const openCount = now ? STORES.filter((store) => isOpenAt(store, now)).length : 0;

  return (
    <SidebarPageLayout
      title="Find a store"
      subtitle={`${STORES.length} stores across Indonesia for click & collect, returns and styling appointments.`}
      breadcrumb="Store Locator"
      actions={
        now && (
          <span className="flex min-h-10 items-center gap-2 rounded-full bg-emerald-50 px-4 text-[12.5px] font-bold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {openCount} open right now
          </span>
        )
      }
    >
      {/* Search + filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by store, city or street"
            aria-label="Search stores"
            className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-[13.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-300 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-50"
          />
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <div className="relative shrink-0">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-label="Filter by city"
              className="min-h-9 appearance-none rounded-full border border-slate-200 bg-white pl-3.5 pr-8 text-[12.5px] font-bold text-slate-600 focus:border-purple-400 focus:outline-none"
            >
              {STORE_CITIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            onClick={() => setOpenOnly((v) => !v)}
            aria-pressed={openOnly}
            className={cn(
              'flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              openOnly
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-200 hover:text-emerald-600'
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            Open now
          </button>

          {STORE_SERVICES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setService((current) => (current === option ? null : option))}
              aria-pressed={service === option}
              className={cn(
                'min-h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
                service === option
                  ? 'border-purple-600 bg-purple-600 text-white'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-[12px] font-bold text-slate-400">
        {results.length} {results.length === 1 ? 'store' : 'stores'}
        {city !== 'All cities' && ` in ${city}`}
      </p>

      {results.length ? (
        <ul className="mt-3 grid gap-3 lg:grid-cols-2">
          {results.map((store) => (
            <StoreCard
              key={store.id}
              store={store}
              now={now}
              expanded={expanded === store.id}
              onToggle={() => setExpanded((current) => (current === store.id ? null : store.id))}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
            <StoreIcon className="h-6 w-6 text-slate-300" />
          </div>
          <h2 className="mt-4 text-base font-black tracking-tight text-slate-900">
            No stores match that
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] font-medium leading-relaxed text-slate-400">
            Try a different city, or clear the filters. Every store also handles
            online returns, whichever one you bought from.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCity('All cities');
              setService(null);
              setOpenOnly(false);
            }}
            className="mt-5 min-h-11 rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Click & collect explainer */}
      <section className="mt-8 flex flex-col gap-4 rounded-3xl bg-purple-50/70 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
            Order online, pick up in an hour
          </h2>
          <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-slate-500">
            Choose click &amp; collect at checkout and we hold your parcel at the
            counter for seven days. It is free on every order, whatever the total.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href="/products"
            className="flex min-h-11 items-center justify-center rounded-xl bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            Start shopping
          </Link>
          <Link
            href="/shipping"
            className="flex min-h-11 items-center justify-center rounded-xl bg-white px-5 text-[13px] font-bold text-purple-600 transition-shadow hover:shadow-md"
          >
            Delivery options
          </Link>
        </div>
      </section>
    </SidebarPageLayout>
  );
}

/* -------------------------------------------------------------------- card */

function StoreCard({
  store,
  now,
  expanded,
  onToggle,
}: {
  store: StoreLocation;
  now: Date | null;
  expanded: boolean;
  onToggle: () => void;
}) {
  const open = now ? isOpenAt(store, now) : null;
  const todayIndex = now?.getDay() ?? 1;
  const today = store.hours[todayIndex];

  const directions = `https://www.google.com/maps/dir/?api=1&destination=${store.coords.lat},${store.coords.lng}`;

  return (
    <li className="flex flex-col rounded-3xl border border-slate-100 bg-white p-4 transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14.5px] font-black tracking-tight text-slate-900">
              {store.name}
            </h3>
            {store.flagship && (
              <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10.5px] font-black text-purple-700">
                Flagship
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11.5px] font-bold text-slate-400">
            {store.city} · {store.region}
          </p>
        </div>

        {open !== null && (
          <span
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-black',
              open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            )}
          >
            <span
              className={cn('h-1.5 w-1.5 rounded-full', open ? 'bg-emerald-500' : 'bg-slate-400')}
            />
            {open ? 'Open' : 'Closed'}
          </span>
        )}
      </div>

      <address className="mt-3 flex gap-2.5 text-[12.5px] font-medium not-italic leading-relaxed text-slate-500">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
        <span>
          {store.address.filter(Boolean).map((line, index) => (
            <span key={`${line}-${index}`} className="block">
              {line}
            </span>
          ))}
        </span>
      </address>

      <p className="mt-2 flex items-center gap-2.5 text-[12.5px] font-medium text-slate-500">
        <Clock className="h-3.5 w-3.5 shrink-0 text-purple-600" />
        <span>
          <span className="font-bold text-slate-700">Today</span> {formatDayHours(today)}
        </span>
      </p>

      <a
        href={`tel:${store.phone.replace(/\s+/g, '')}`}
        className="mt-2 flex items-center gap-2.5 text-[12.5px] font-medium text-slate-500 hover:text-purple-600"
      >
        <Phone className="h-3.5 w-3.5 shrink-0 text-purple-600" />
        {store.phone}
      </a>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {store.services.map((item) => (
          <li
            key={item}
            className="rounded-full bg-slate-50 px-2.5 py-1 text-[10.5px] font-bold text-slate-500"
          >
            {item}
          </li>
        ))}
      </ul>

      {/* Full week — collapsed by default so eight cards stay scannable */}
      {expanded && (
        <div className="animate-in fade-in slide-in-from-top-1 duration-200 mt-3.5 rounded-2xl bg-slate-50 p-3.5">
          <p className="mb-2 text-[10.5px] font-black uppercase tracking-wider text-slate-400">
            Opening hours
          </p>
          <dl className="space-y-1">
            {store.hours.map((hours, index) => (
              <div
                key={index}
                className={cn(
                  'flex items-baseline justify-between gap-3 text-[12px]',
                  index === todayIndex ? 'font-black text-slate-900' : 'font-medium text-slate-500'
                )}
              >
                <dt>{dayName(index)}</dt>
                <dd>{formatDayHours(hours)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="mt-4 flex flex-1 items-end gap-2">
        <a
          href={directions}
          target="_blank"
          rel="noreferrer noopener"
          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-600 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700"
        >
          <Navigation className="h-3.5 w-3.5" />
          Directions
        </a>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
        >
          {expanded ? 'Hide hours' : 'All hours'}
          <ChevronDown
            className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')}
          />
        </button>
      </div>
    </li>
  );
}
