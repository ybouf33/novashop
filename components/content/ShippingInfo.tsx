'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Globe2, PackageCheck, Truck } from 'lucide-react';
import { ContentPage, ContentSectionBlock } from '@/components/ui/ContentPage';
import { Accordion } from '@/components/ui/Accordion';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { formatCurrency, formatTextCurrency } from '@/lib/format';
import { HELP_TOPICS, SHIPPING_METHODS, SHIPPING_ZONES } from '@/lib/content';

const SECTIONS = [
  { id: 'methods', label: 'Delivery options' },
  { id: 'zones', label: 'International' },
  { id: 'timing', label: 'Cut-off times' },
  { id: 'faq', label: 'Questions' },
];

const HERO_STATS = [
  { value: '98.4%', label: 'On-time delivery' },
  { value: '42', label: 'Countries served' },
  { value: '2pm', label: 'Same-day cut-off' },
];

const shippingFaqs =
  HELP_TOPICS.find((topic) => topic.id === 'shipping')?.faqs ?? [];

export function ShippingInfo() {
  const { settings } = useStoreSettings();

  const methods = SHIPPING_METHODS.map((m) => {
    let cost = formatTextCurrency(m.cost);
    if (m.name === 'Standard') {
      cost =
        settings.freeShippingThreshold > 0
          ? `Free over ${formatCurrency(settings.freeShippingThreshold)}, otherwise ${formatCurrency(
              settings.standardRate
            )}`
          : formatCurrency(settings.standardRate);
    } else if (m.name === 'Express') {
      cost = formatCurrency(settings.expressRate);
    }
    return { ...m, cost, note: formatTextCurrency(m.note) };
  });

  return (
    <ContentPage
      title="Shipping information"
      subtitle="What each delivery option costs, how long it really takes, and where in the world we can send it."
      eyebrow="Customer Service"
      icon={Truck}
      breadcrumb="Shipping Info"
      sections={SECTIONS}
      hero={
        <ul className="grid grid-cols-3 gap-2">
          {HERO_STATS.map((stat) => (
            <li
              key={stat.label}
              className="rounded-2xl bg-white/12 px-3 py-3.5 text-center backdrop-blur-sm"
            >
              <p className="text-lg font-black tracking-tight text-white sm:text-xl">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[10.5px] font-bold leading-tight text-purple-100">
                {stat.label}
              </p>
            </li>
          ))}
        </ul>
      }
    >
      <div className="space-y-11">
        <ContentSectionBlock
          id="methods"
          title="Delivery options"
          description={`Prices are per order, not per item. Free standard delivery applies once your bag reaches ${formatCurrency(settings.freeShippingThreshold)}.`}
        >
          {/* Cards on phones, table from sm — a 4-column table is unreadable at 375px */}
          <div className="grid gap-3 sm:hidden">
            {methods.map((method) => (
              <article
                key={method.name}
                className="rounded-3xl border border-slate-100 bg-white p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[14px] font-black tracking-tight text-slate-900">
                    {method.name}
                  </h3>
                  <span className="shrink-0 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-black text-purple-700">
                    {method.cost}
                  </span>
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-bold text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {method.speed}
                </p>
                <p className="mt-1.5 text-[12px] font-medium leading-relaxed text-slate-400">
                  {method.note}
                </p>
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-3xl border border-slate-100 sm:block">
            <table className="w-full text-left">
              <thead className="bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Delivery time</th>
                  <th className="px-5 py-3.5">Cost</th>
                  <th className="px-5 py-3.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {methods.map((method) => (
                  <tr key={method.name} className="align-top">
                    <td className="px-5 py-4 text-[13px] font-black text-slate-900">
                      {method.name}
                    </td>
                    <td className="px-5 py-4 text-[12.5px] font-bold text-slate-600">
                      {method.speed}
                    </td>
                    <td className="px-5 py-4 text-[12.5px] font-bold text-purple-600">
                      {method.cost}
                    </td>
                    <td className="px-5 py-4 text-[12.5px] font-medium leading-relaxed text-slate-400">
                      {method.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ContentSectionBlock>

        <ContentSectionBlock
          id="zones"
          title="International zones"
          description="Duties and import tax are calculated at checkout for most destinations, so the total you see is the total you pay."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {SHIPPING_ZONES.map((zone) => (
              <article
                key={zone.zone}
                className="rounded-3xl border border-slate-100 bg-white p-4 transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[13.5px] font-black tracking-tight text-slate-900">
                    {zone.zone}
                  </h3>
                  <span className="shrink-0 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-black text-slate-600">
                    from {formatTextCurrency(zone.from)}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] font-medium leading-relaxed text-slate-400">
                  {zone.countries}
                </p>
                <p className="mt-2.5 flex items-center gap-1.5 text-[12px] font-bold text-slate-600">
                  <Globe2 className="h-3.5 w-3.5 text-purple-600" />
                  {zone.time}
                </p>
              </article>
            ))}
          </div>
        </ContentSectionBlock>

        <ContentSectionBlock
          id="timing"
          title="Cut-off times and processing"
          description="Two things decide when a parcel arrives: when we pick it, and how fast the carrier moves."
        >
          <ol className="relative space-y-6 pl-8">
            <span
              className="absolute left-[11px] top-2 bottom-2 w-0.5 rounded-full bg-slate-100"
              aria-hidden="true"
            />
            {[
              {
                title: 'Order placed',
                body: 'You get a confirmation email with your order number within five minutes.',
              },
              {
                title: 'Picked and packed — same day before 2pm',
                body: 'Orders placed after 2pm, at a weekend or on a public holiday are packed the next business day.',
              },
              {
                title: 'Handed to the carrier',
                body: 'You get a tracking number by email as soon as the parcel is scanned. Multi-warehouse orders get one number per parcel.',
              },
              {
                title: 'Out for delivery',
                body: 'Most carriers send a delivery window on the morning of delivery. You can reschedule from their tracking page.',
              },
            ].map((step, index) => (
              <li key={step.title} className="relative">
                <span
                  className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-[11px] font-black text-white ring-4 ring-white"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                  {step.title}
                </p>
                <p className="mt-0.5 text-[12.5px] font-medium leading-relaxed text-slate-400">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-col gap-3 rounded-3xl bg-purple-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-purple-600" />
              <div>
                <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                  Already ordered?
                </p>
                <p className="mt-0.5 text-[12.5px] font-medium text-slate-500">
                  Enter your order number to see exactly where your parcel is.
                </p>
              </div>
            </div>
            <Link
              href="/track"
              className="flex min-h-11 items-center justify-center rounded-xl bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
            >
              Track my order
            </Link>
          </div>
        </ContentSectionBlock>

        <ContentSectionBlock id="faq" title="Shipping questions">
          <Accordion items={shippingFaqs.map((faq) => ({ question: faq.question, answer: formatTextCurrency(faq.answer) }))} />
          <p className="mt-4 text-[12.5px] font-medium text-slate-400">
            Not covered here?{' '}
            <Link href="/help" className="font-bold text-purple-600 hover:text-purple-700">
              Search the help center
            </Link>{' '}
            or{' '}
            <Link href="/contact" className="font-bold text-purple-600 hover:text-purple-700">
              contact support
            </Link>
            .
          </p>
        </ContentSectionBlock>
      </div>
    </ContentPage>
  );
}
