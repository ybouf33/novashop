'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CreditCard,
  Gift,
  Loader2,
  Mail,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { Accordion } from '@/components/ui/Accordion';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

const AMOUNTS = [25, 50, 75, 100, 150, 250];

const DESIGNS = [
  {
    id: 'aurora',
    name: 'Aurora',
    className: 'bg-gradient-to-br from-[#8155f5] via-[#8f5cf7] to-[#b183fa]',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    className: 'bg-gradient-to-br from-slate-900 via-slate-800 to-purple-900',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    className: 'bg-gradient-to-br from-orange-400 via-rose-400 to-purple-500',
  },
  {
    id: 'mint',
    name: 'Mint',
    className: 'bg-gradient-to-br from-emerald-400 via-teal-400 to-sky-400',
  },
];

const PERKS = [
  { icon: Mail, title: 'Delivered by email', body: 'Instantly, or scheduled for a date you choose.' },
  { icon: Wallet, title: 'No expiry, no fees', body: 'Balances stay valid and never shrink over time.' },
  { icon: Sparkles, title: 'Works on sale items', body: 'Usable on everything, including discounted lines.' },
];

const FAQS = [
  {
    question: 'How is the gift card delivered?',
    answer:
      'By email, with the code and a printable PDF. Choose "Send later" and we deliver it at 9am in the recipient timezone on the date you pick.',
  },
  {
    question: 'Can it be used across several orders?',
    answer:
      'Yes. Any unused balance stays on the card and appears automatically at checkout while you are signed in.',
  },
  {
    question: 'What if the order costs more than the card?',
    answer:
      'The balance is applied first and you pay the difference with a card, PayPal or wallet — nothing is wasted.',
  },
  {
    question: 'Are gift cards refundable?',
    answer:
      'Unused cards can be refunded within 14 days of purchase to the original payment method. Once part of a balance has been spent, the remainder is non-refundable.',
  },
  {
    question: 'Can I use a gift card and a coupon together?',
    answer:
      'Yes. Coupons apply to the order total first, then the gift card balance covers what is left.',
  },
];

/** Demo balances so the redeem panel can succeed as well as fail. */
const KNOWN_CARDS: Record<string, number> = {
  'NOVA-GIFT-1234': 75,
  'NOVA-GIFT-5678': 12.5,
  'NOVA-GIFT-0000': 0,
};

export function GiftCardsView() {
  const [tab, setTab] = useState<'buy' | 'redeem'>('buy');

  return (
    <SidebarPageLayout
      title="Gift cards"
      subtitle="Let them pick. Delivered by email in seconds, valid on everything, and it never expires."
      breadcrumb="Gift Cards"
      actions={
        <div className="flex rounded-full bg-slate-100 p-1">
          {(['buy', 'redeem'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTab(option)}
              aria-pressed={tab === option}
              className={cn(
                'min-h-9 rounded-full px-4 text-[12.5px] font-bold capitalize transition-colors',
                tab === option
                  ? 'bg-white text-purple-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {option === 'buy' ? 'Buy a card' : 'Check balance'}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'buy' ? <BuyPanel /> : <RedeemPanel />}

      <section className="mt-8">
        <h2 className="text-lg font-black tracking-tight text-slate-900">
          Gift card questions
        </h2>
        <div className="mt-4">
          <Accordion items={FAQS} />
        </div>
      </section>
    </SidebarPageLayout>
  );
}

/* --------------------------------------------------------------------- buy */

function BuyPanel() {
  const { addToast } = useToast();

  const [design, setDesign] = useState(DESIGNS[0]);
  const [amount, setAmount] = useState(50);
  const [custom, setCustom] = useState('');
  const [recipient, setRecipient] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sender, setSender] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  /** A custom amount wins when it parses to something inside the allowed range. */
  const value = useMemo(() => {
    const parsed = Number.parseFloat(custom);
    if (!custom.trim() || Number.isNaN(parsed)) return amount;
    return Math.min(1000, Math.max(10, Math.round(parsed * 100) / 100));
  }, [custom, amount]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    if (!recipientEmail.trim()) {
      addToast({
        type: 'info',
        title: 'Recipient email needed',
        subtitle: 'We need somewhere to send the card.',
      });
      return;
    }

    setPending(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    setPending(false);

    addToast({
      type: 'bag',
      title: `${formatCurrency(value)} gift card`,
      subtitle: `Added to your bag · ${design.name} design`,
      price: value,
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      {/* Form */}
      <form onSubmit={submit} className="space-y-6">
        <Fieldset legend="Choose a design">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {DESIGNS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setDesign(option)}
                aria-pressed={design.id === option.id}
                className={cn(
                  'overflow-hidden rounded-2xl border-2 p-1 transition-colors',
                  design.id === option.id ? 'border-purple-600' : 'border-transparent'
                )}
              >
                <span
                  className={cn(
                    'flex aspect-[8/5] items-end justify-start rounded-xl p-2',
                    option.className
                  )}
                >
                  <span className="text-[10.5px] font-black text-white/90">
                    {option.name}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Fieldset>

        <Fieldset legend="Amount">
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {AMOUNTS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setAmount(option);
                  setCustom('');
                }}
                aria-pressed={!custom.trim() && amount === option}
                className={cn(
                  'min-h-12 rounded-xl border text-[13.5px] font-black transition-colors',
                  !custom.trim() && amount === option
                    ? 'border-purple-600 bg-purple-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:text-purple-600'
                )}
              >
                {formatCurrency(option).replace(/\.00$/, '')}
              </button>
            ))}
          </div>
          <div className="mt-2.5">
            <label
              htmlFor="gift-custom"
              className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500"
            >
              Or a custom amount ({formatCurrency(10).replace(/\.00$/, '')} – {formatCurrency(1000).replace(/\.00$/, '')})
            </label>
            <input
              id="gift-custom"
              type="number"
              min={10}
              max={1000}
              step={5}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="e.g. 120"
              className={inputClass}
            />
          </div>
        </Fieldset>

        <Fieldset legend="Who is it for?">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Recipient name" htmlFor="gift-name">
              <input
                id="gift-name"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Alex"
                className={inputClass}
              />
            </Field>
            <Field label="Recipient email" htmlFor="gift-email">
              <input
                id="gift-email"
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="alex@example.com"
                className={inputClass}
              />
            </Field>
            <Field label="From" htmlFor="gift-from">
              <input
                id="gift-from"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Your name"
                className={inputClass}
              />
            </Field>
            <Field label="Message (optional)" htmlFor="gift-message">
              <input
                id="gift-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={120}
                placeholder="Happy birthday!"
                className={inputClass}
              />
            </Field>
          </div>
        </Fieldset>

        <button
          type="submit"
          disabled={pending}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70 sm:w-auto sm:px-8"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Adding…
            </>
          ) : (
            <>
              <Gift className="h-4 w-4" />
              Add {formatCurrency(value)} card to bag
            </>
          )}
        </button>
      </form>

      {/* Live preview */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div
          className={cn(
            'relative overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-6',
            design.className
          )}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10.5px] font-black uppercase tracking-[0.2em] text-white/70">
                  NovaShop
                </p>
                <p className="mt-0.5 text-[13px] font-black tracking-tight">Gift card</p>
              </div>
              <Gift className="h-6 w-6 text-white/80" />
            </div>

            <p className="mt-8 text-3xl font-black tracking-tight sm:text-4xl">
              {formatCurrency(value)}
            </p>

            <div className="mt-6 space-y-0.5 text-[12px] font-medium">
              <p className="text-white/80">
                To <span className="font-bold text-white">{recipient.trim() || 'your recipient'}</span>
              </p>
              <p className="text-white/80">
                From <span className="font-bold text-white">{sender.trim() || 'you'}</span>
              </p>
            </div>

            {message.trim() && (
              <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-[12px] font-medium leading-relaxed backdrop-blur-sm">
                “{message.trim()}”
              </p>
            )}

            <p className="mt-5 text-[10.5px] font-bold uppercase tracking-wider text-white/60">
              No expiry · Valid on everything
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5">
          {PERKS.map((perk) => (
            <li
              key={perk.title}
              className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-3.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <perk.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[12.5px] font-black tracking-tight text-slate-900">
                  {perk.title}
                </p>
                <p className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
                  {perk.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ redeem */

function RedeemPanel() {
  const { addToast } = useToast();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ balance: number } | { error: string } | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setResult(null);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setPending(false);

    const normalised = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!normalised) {
      setResult({ error: 'Enter the 14-character code from your gift card email.' });
      return;
    }

    const balance = KNOWN_CARDS[normalised];
    if (balance === undefined) {
      setResult({
        error: 'We could not find that card. Check for typos — codes look like NOVA-GIFT-1234.',
      });
      return;
    }

    setResult({ balance });
    if (balance > 0) {
      addToast({
        type: 'success',
        title: 'Card applied',
        subtitle: `${formatCurrency(balance)} will come off your next order.`,
      });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <form onSubmit={submit} className="rounded-3xl border border-slate-100 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-black tracking-tight text-slate-900">
          <CreditCard className="h-4.5 w-4.5 text-purple-600" />
          Check a balance or add a card
        </h2>
        <p className="mt-1.5 text-[12.5px] font-medium leading-relaxed text-slate-400">
          Adding a card to your account applies its balance automatically at
          checkout until it runs out.
        </p>

        <div className="mt-5">
          <label
            htmlFor="gift-code"
            className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500"
          >
            Gift card code
          </label>
          <input
            id="gift-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="NOVA-GIFT-1234"
            className={cn(inputClass, 'font-bold uppercase tracking-wide')}
          />
          <p className="mt-1.5 text-[11.5px] font-medium text-slate-400">
            Demo codes:{' '}
            {Object.keys(KNOWN_CARDS).map((demo, index) => (
              <React.Fragment key={demo}>
                {index > 0 && ', '}
                <button
                  type="button"
                  onClick={() => setCode(demo)}
                  className="font-bold text-purple-600 hover:text-purple-700"
                >
                  {demo}
                </button>
              </React.Fragment>
            ))}
          </p>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70 sm:w-auto sm:px-8"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking…
            </>
          ) : (
            <>
              <Wallet className="h-4 w-4" />
              Check balance
            </>
          )}
        </button>

        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 mt-5">
            {'error' in result ? (
              <p className="rounded-2xl bg-rose-50 px-4 py-3 text-[12.5px] font-bold leading-relaxed text-rose-700">
                {result.error}
              </p>
            ) : result.balance > 0 ? (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-4">
                <p className="flex items-center gap-2 text-[12px] font-black uppercase tracking-wider text-emerald-700">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                  Card found
                </p>
                <p className="mt-1.5 text-2xl font-black tracking-tight text-slate-900">
                  {formatCurrency(result.balance)}
                </p>
                <p className="mt-1 text-[12px] font-medium text-slate-500">
                  Available now · no expiry date
                </p>
                <Link
                  href="/products"
                  className="mt-3.5 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  Start shopping
                </Link>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-[13px] font-black tracking-tight text-slate-900">
                  This card has been fully used
                </p>
                <p className="mt-1 text-[12px] font-medium leading-relaxed text-slate-500">
                  Nothing left on it — but it stays on your account in case a
                  refund needs to go back to it.
                </p>
              </div>
            )}
          </div>
        )}
      </form>

      <aside className="rounded-3xl bg-purple-50/70 p-5 sm:p-6">
        <h2 className="text-base font-black tracking-tight text-slate-900">
          How balances work
        </h2>
        <ul className="mt-4 space-y-3">
          {[
            'Balances apply automatically at checkout while you are signed in.',
            'You can hold as many cards as you like — we spend the oldest first.',
            'If your order costs more, pay the difference by card or wallet.',
            'Refunds for gift-card orders go back onto the card, not your bank.',
          ].map((point) => (
            <li
              key={point}
              className="flex gap-2.5 text-[12.5px] font-medium leading-relaxed text-slate-600"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600 stroke-[3]" />
              {point}
            </li>
          ))}
        </ul>
        <Link
          href="/help"
          className="mt-5 flex min-h-11 items-center justify-center rounded-xl bg-white text-[13px] font-bold text-purple-600 transition-shadow hover:shadow-md"
        >
          More in the help center
        </Link>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------- pieces */

const inputClass =
  'min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-[13.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-300 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-50';

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-black tracking-tight text-slate-900">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
