'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RotateCcw,
  Search,
  Tag,
  Truck,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ContentPage, ContentSectionBlock } from '@/components/ui/ContentPage';
import { Accordion } from '@/components/ui/Accordion';
import { HELP_TOPICS, type HelpTopic } from '@/lib/content';
import { formatTextCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

const TOPIC_ICONS: Record<HelpTopic['icon'], LucideIcon> = {
  package: Package,
  truck: Truck,
  rotate: RotateCcw,
  'credit-card': CreditCard,
  user: User,
  tag: Tag,
};

const CONTACT_CHANNELS = [
  {
    icon: MessageCircle,
    title: 'Live chat',
    detail: 'Mon–Sat, 8am–9pm',
    action: 'Start a chat',
    href: '/contact',
  },
  {
    icon: Mail,
    title: 'Email us',
    detail: 'Replies within 12 hours',
    action: 'help@novashop.example',
    href: 'mailto:help@novashop.example',
  },
  {
    icon: Phone,
    title: 'Call us',
    detail: 'Mon–Fri, 9am–6pm',
    action: '+62 21 5000 1234',
    href: 'tel:+622150001234',
  },
  {
    icon: MapPin,
    title: 'Visit a store',
    detail: '14 branches nationwide',
    action: 'Find your nearest',
    href: '/stores',
  },
];

const QUICK_LINKS = [
  { label: 'Track an order', href: '/track' },
  { label: 'Start a return', href: '/returns' },
  { label: 'Shipping rates', href: '/shipping' },
  { label: 'My orders', href: '/profile/orders' },
  { label: 'Gift cards', href: '/gift-cards' },
];

export function HelpCenter() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>(HELP_TOPICS[0].id);

  const trimmed = query.trim().toLowerCase();

  /** Searching spans every topic; browsing shows one topic at a time. */
  const matches = useMemo(() => {
    if (!trimmed) return [];
    return HELP_TOPICS.flatMap((group) =>
      group.faqs
        .filter(
          (faq) =>
            faq.question.toLowerCase().includes(trimmed) ||
            faq.answer.toLowerCase().includes(trimmed)
        )
        .map((faq) => ({ ...faq, topic: group.label }))
    );
  }, [trimmed]);

  const activeTopic = HELP_TOPICS.find((group) => group.id === topic) ?? HELP_TOPICS[0];

  return (
    <ContentPage
      title="How can we help?"
      subtitle="Search the answers our shoppers ask for most, or talk to a human — whichever is faster for you."
      eyebrow="Customer Service"
      icon={LifeBuoy}
      breadcrumb="Help Center"
      hero={
        <div className="rounded-2xl bg-white/12 p-2 backdrop-blur-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help articles..."
              aria-label="Search help articles"
              className="min-h-12 w-full rounded-xl border-0 bg-white pl-11 pr-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/60"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar px-1 pb-1">
            {QUICK_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-[11.5px] font-bold text-white transition-colors hover:bg-white/25"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      }
    >
      {trimmed ? (
        /* ------------------------------------------------------- search mode */
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
              {matches.length} {matches.length === 1 ? 'answer' : 'answers'} for “{query.trim()}”
            </h2>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[12.5px] font-bold text-purple-600 hover:text-purple-700"
            >
              Clear search
            </button>
          </div>

          {matches.length === 0 ? (
            <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
                <Search className="h-6 w-6 text-slate-300" />
              </div>
              <h3 className="mt-4 text-lg font-black tracking-tight text-slate-900">
                No articles match that
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-[13px] font-medium text-slate-400">
                Try a shorter phrase, or send it straight to our support team — they answer within
                12 hours.
              </p>
              <Link
                href="/contact"
                className="mt-5 inline-flex min-h-11 items-center rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
              >
                Contact support
              </Link>
            </div>
          ) : (
            <Accordion
              items={matches.map((match) => ({
                question: `${match.topic} · ${match.question}`,
                answer: formatTextCurrency(match.answer),
              }))}
              defaultOpen={0}
            />
          )}
        </section>
      ) : (
        /* ------------------------------------------------------- browse mode */
        <div className="space-y-11">
          <section>
            <h2 className="mb-4 text-base font-black tracking-tight text-slate-900 sm:text-lg">
              Browse by topic
            </h2>

            {/* Topic picker: scrolling cards on phones, a grid on desktop */}
            <div className="-mx-4 flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
              {HELP_TOPICS.map((group) => {
                const Icon = TOPIC_ICONS[group.icon];
                const isActive = group.id === activeTopic.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setTopic(group.id)}
                    aria-pressed={isActive}
                    className={cn(
                      'flex w-[104px] shrink-0 flex-col items-center gap-2 rounded-2xl border p-3.5 transition-all sm:w-auto',
                      isActive
                        ? 'border-purple-600 bg-purple-50/60 shadow-sm'
                        : 'border-slate-100 bg-white hover:border-purple-200'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-xl transition-colors',
                        isActive ? 'bg-purple-600 text-white' : 'bg-slate-50 text-slate-400'
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span
                      className={cn(
                        'text-[12px] font-bold',
                        isActive ? 'text-purple-700' : 'text-slate-600'
                      )}
                    >
                      {group.label}
                    </span>
                    <span className="text-[10.5px] font-bold text-slate-300">
                      {group.faqs.length} articles
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <Accordion
                key={activeTopic.id}
                items={activeTopic.faqs.map((faq) => ({
                  question: faq.question,
                  answer: formatTextCurrency(faq.answer),
                }))}
                defaultOpen={0}
              />
            </div>
          </section>

          <ContentSectionBlock
            id="contact"
            title="Still stuck? Talk to us"
            description="Four ways to reach a person. Live chat is fastest during opening hours."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CONTACT_CHANNELS.map((channel) => (
                <a
                  key={channel.title}
                  href={channel.href}
                  className="group rounded-3xl border border-slate-100 bg-white p-4 transition-all hover:border-purple-200 hover:shadow-md"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 transition-colors group-hover:bg-purple-600 group-hover:text-white">
                    <channel.icon className="h-4.5 w-4.5" />
                  </span>
                  <h3 className="mt-3 text-[13.5px] font-black tracking-tight text-slate-900">
                    {channel.title}
                  </h3>
                  <p className="mt-0.5 text-[11.5px] font-bold text-slate-400">{channel.detail}</p>
                  <p className="mt-2 break-words text-[12.5px] font-bold text-purple-600">
                    {channel.action}
                  </p>
                </a>
              ))}
            </div>
          </ContentSectionBlock>

          {/* Sizing anchor — product pages link here from "Size guide" */}
          <ContentSectionBlock
            id="sizing"
            title="Size guide"
            description="Measure in the evening, when your feet and body are at their largest, and use the larger of the two sides."
          >
            <div className="overflow-hidden rounded-3xl border border-slate-100">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead className="bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Chest (cm)</th>
                      <th className="px-4 py-3">Waist (cm)</th>
                      <th className="px-4 py-3">EU shoe</th>
                      <th className="px-4 py-3">Foot (mm)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[12.5px] font-bold text-slate-700">
                    {[
                      ['XS', '84–88', '68–72', '38', '240'],
                      ['S', '89–94', '73–78', '39–40', '245–250'],
                      ['M', '95–100', '79–84', '41–42', '255–265'],
                      ['L', '101–107', '85–91', '43–44', '270–280'],
                      ['XL', '108–115', '92–99', '45–46', '285–295'],
                    ].map((row) => (
                      <tr key={row[0]}>
                        {row.map((cell, index) => (
                          <td
                            key={index}
                            className={cn('px-4 py-3', index === 0 && 'text-purple-600')}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="mt-3 text-[12px] font-medium text-slate-400">
              Brand fit notes are on each product page — terrace sneakers run narrow, chunky runners
              often run long.
            </p>
          </ContentSectionBlock>
        </div>
      )}
    </ContentPage>
  );
}
