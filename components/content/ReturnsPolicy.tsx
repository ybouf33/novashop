'use client';

import React from 'react';
import Link from 'next/link';
import { Check, RotateCcw, X } from 'lucide-react';
import { ContentPage, ContentSectionBlock } from '@/components/ui/ContentPage';
import { Accordion } from '@/components/ui/Accordion';
import { formatTextCurrency } from '@/lib/format';
import { HELP_TOPICS, RETURN_ELIGIBILITY, RETURN_STEPS } from '@/lib/content';

const SECTIONS = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'eligibility', label: 'What we accept' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'faq', label: 'Questions' },
];

const returnFaqs = HELP_TOPICS.find((topic) => topic.id === 'returns')?.faqs ?? [];

const REFUND_ROWS = [
  { method: 'Card (Visa, Mastercard, Amex)', timing: '3–5 business days after we refund' },
  { method: 'PayPal', timing: 'Within 24 hours after we refund' },
  { method: 'Apple Pay / Google Pay', timing: '3–5 business days to the underlying card' },
  { method: 'Gift card or store credit', timing: 'Instant, back onto the same card' },
  { method: 'Instalment plan', timing: 'Remaining instalments cancelled, paid amounts refunded' },
];

export function ReturnsPolicy() {
  return (
    <ContentPage
      title="Returns & refunds"
      subtitle="30 days to change your mind, free return shipping at home, and a refund within two business days of your parcel reaching us."
      eyebrow="Customer Service"
      icon={RotateCcw}
      breadcrumb="Returns & Refunds"
      sections={SECTIONS}
      hero={
        <div className="rounded-2xl bg-white/12 p-4 backdrop-blur-sm">
          <p className="text-[12.5px] font-bold text-purple-100">
            Already know what you are sending back?
          </p>
          <Link
            href="/profile/orders"
            className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-white text-[13px] font-extrabold text-purple-600 transition-shadow hover:shadow-lg"
          >
            Start a return from My Orders
          </Link>
          <p className="mt-2.5 text-[11.5px] font-medium text-purple-100">
            You will get a prepaid label by email straight away.
          </p>
        </div>
      }
    >
      <div className="space-y-11">
        <ContentSectionBlock
          id="how-it-works"
          title="Four steps, about a minute of work"
          description="No phone calls, no forms to print, and no need to explain yourself beyond picking a reason."
        >
          <ol className="grid gap-3 sm:grid-cols-2">
            {RETURN_STEPS.map((step, index) => (
              <li
                key={step.title}
                className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 text-[13px] font-black text-white">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-[13.5px] font-black tracking-tight text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1 text-[12.5px] font-medium leading-relaxed text-slate-400">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </ContentSectionBlock>

        <ContentSectionBlock
          id="eligibility"
          title="What we can and cannot take back"
          description="Anything faulty, damaged or not as described is always returnable, whatever the category — the exclusions below only apply to change-of-mind returns."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl border border-emerald-100 bg-emerald-50/40 p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-[13.5px] font-black tracking-tight text-emerald-800">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
                Returnable
              </h3>
              <ul className="mt-3 space-y-2.5">
                {RETURN_ELIGIBILITY.yes.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-[12.5px] font-medium leading-relaxed text-slate-600"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 stroke-[3]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-rose-100 bg-rose-50/40 p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-[13.5px] font-black tracking-tight text-rose-800">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white">
                  <X className="h-3.5 w-3.5 stroke-[3]" />
                </span>
                Not returnable
              </h3>
              <ul className="mt-3 space-y-2.5">
                {RETURN_ELIGIBILITY.no.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-[12.5px] font-medium leading-relaxed text-slate-600"
                  >
                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500 stroke-[3]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ContentSectionBlock>

        <ContentSectionBlock
          id="refunds"
          title="When the money arrives"
          description="We refund to your original payment method within two business days of the parcel arriving. After that the timing is your bank's, not ours."
        >
          <div className="overflow-hidden rounded-3xl border border-slate-100">
            <ul className="divide-y divide-slate-100">
              {REFUND_ROWS.map((row) => (
                <li
                  key={row.method}
                  className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <span className="text-[13px] font-bold text-slate-900">{row.method}</span>
                  <span className="text-[12.5px] font-bold text-slate-400">{row.timing}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-[12px] font-medium leading-relaxed text-slate-400">
            Exchanges ship as soon as we scan your return, so you do not wait for the refund cycle.
            Delivery charges are refunded only when the whole order goes back or the item was faulty.
          </p>
        </ContentSectionBlock>

        <ContentSectionBlock id="faq" title="Return questions">
          <Accordion items={returnFaqs.map((faq) => ({ question: faq.question, answer: formatTextCurrency(faq.answer) }))} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/profile/orders"
              className="flex min-h-11 items-center rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
            >
              Start a return
            </Link>
            <Link
              href="/help"
              className="flex min-h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              Help center
            </Link>
          </div>
        </ContentSectionBlock>
      </div>
    </ContentPage>
  );
}
