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
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useShop } from '@/context/ShopContext';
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

export function GiftCardsView() {
  const t = useT();
  const [tab, setTab] = useState<'buy' | 'redeem'>('buy');

  const faqs = [
    {
      question: t('giftCards.faq1.q'),
      answer: t('giftCards.faq1.a'),
    },
    {
      question: t('giftCards.faq2.q'),
      answer: t('giftCards.faq2.a'),
    },
    {
      question: t('giftCards.faq3.q'),
      answer: t('giftCards.faq3.a'),
    },
    {
      question: t('giftCards.faq4.q'),
      answer: t('giftCards.faq4.a'),
    },
    {
      question: t('giftCards.faq5.q'),
      answer: t('giftCards.faq5.a'),
    },
  ];

  return (
    <SidebarPageLayout
      title={t('giftCards.title')}
      subtitle={t('giftCards.subtitle')}
      breadcrumb={t('giftCards.breadcrumb')}
      actions={
        <div className="flex rounded-full bg-slate-100 p-1">
          {(['buy', 'redeem'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTab(option)}
              aria-pressed={tab === option}
              className={cn(
                'min-h-9 rounded-full px-4 text-[12.5px] font-bold transition-colors',
                tab === option
                  ? 'bg-white text-purple-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {option === 'buy' ? t('giftCards.tabBuy') : t('giftCards.tabCheck')}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'buy' ? <BuyPanel /> : <RedeemPanel />}

      <section className="mt-8">
        <h2 className="text-lg font-black tracking-tight text-slate-900">
          {t('giftCards.faqsTitle')}
        </h2>
        <div className="mt-4">
          <Accordion items={faqs} />
        </div>
      </section>
    </SidebarPageLayout>
  );
}

/* --------------------------------------------------------------------- buy */

function BuyPanel() {
  const t = useT();
  const { addToast, showBagToast } = useToast();
  const { formatCurrency, settings } = useStoreSettings();
  const { addToCart } = useShop();

  const [design, setDesign] = useState(DESIGNS[0]);
  const [amount, setAmount] = useState(50);
  const [custom, setCustom] = useState('');
  const [recipient, setRecipient] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sender, setSender] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  const perks = [
    { icon: Mail, title: t('giftCards.perk.email'), body: t('giftCards.perk.emailBody') },
    { icon: Wallet, title: t('giftCards.perk.noExpiry'), body: t('giftCards.perk.noExpiryBody') },
    { icon: Sparkles, title: t('giftCards.perk.sale'), body: t('giftCards.perk.saleBody') },
  ];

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
        title: t('giftCards.recipientEmail'),
        subtitle: t('giftCards.perk.emailBody'),
      });
      return;
    }

    setPending(true);
    try {
      // Add digital gift card item to bag
      const giftCardProduct = {
        id: 999999, // Virtual product ID for gift cards
        title: `${settings.storeName} Gift Card (${formatCurrency(value)})`,
        price: value,
        image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=800',
        category: 'Gift Cards',
        group: 'Accessories' as const,
        brand: settings.storeName,
        stock: 999,
        sku: `GC-${design.id.toUpperCase()}-${value}`,
        status: 'active' as const,
        description: message.trim() || `Gift card for ${recipient.trim() || recipientEmail}`,
        slug: 'gift-cards',
        rating: 5,
        reviews: 1,
        unitsSold: 1,
        createdAt: new Date().toISOString(),
        images: [],
        features: [],
        specs: [],
        colors: [],
        sizes: [],
        tags: ['gift-card'],
      };

      addToCart(
        giftCardProduct,
        `${design.name} (${recipient.trim() || recipientEmail})`,
        undefined,
        1,
        giftCardProduct.image
      );

      showBagToast({
        title: giftCardProduct.title,
        price: giftCardProduct.price,
        image: giftCardProduct.image,
      });
    } catch {
      addToast({
        type: 'info',
        title: 'Error',
        subtitle: 'Failed to add gift card to bag.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      {/* Form */}
      <form onSubmit={submit} className="space-y-6">
        <Fieldset legend={t('giftCards.chooseDesign')}>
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

        <Fieldset legend={t('giftCards.amount')}>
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
              {t('giftCards.customAmountHint', {
                min: formatCurrency(10).replace(/\.00$/, ''),
                max: formatCurrency(1000).replace(/\.00$/, ''),
              })}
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

        <Fieldset legend={t('giftCards.whoIsItFor')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('giftCards.recipientName')} htmlFor="gift-name">
              <input
                id="gift-name"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Alex"
                className={inputClass}
              />
            </Field>
            <Field label={t('giftCards.recipientEmail')} htmlFor="gift-email">
              <input
                id="gift-email"
                type="email"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="alex@example.com"
                className={inputClass}
              />
            </Field>
            <Field label={t('giftCards.yourName')} htmlFor="gift-from">
              <input
                id="gift-from"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Your name"
                className={inputClass}
              />
            </Field>
            <Field label={t('giftCards.message')} htmlFor="gift-message">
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
              <span>...</span>
            </>
          ) : (
            <>
              <Gift className="h-4 w-4" />
              <span>{t('giftCards.addToBag', { amount: formatCurrency(value) })}</span>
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
                  {settings.storeName}
                </p>
                <p className="mt-0.5 text-[13px] font-black tracking-tight">{t('giftCards.cardLabel')}</p>
              </div>
              <Gift className="h-6 w-6 text-white/80" />
            </div>

            <p className="mt-8 text-3xl font-black tracking-tight sm:text-4xl">
              {formatCurrency(value)}
            </p>

            <div className="mt-6 space-y-0.5 text-[12px] font-medium">
              <p className="text-white/80">
                {t('giftCards.to')}{' '}
                <span className="font-bold text-white">
                  {recipient.trim() || t('giftCards.yourRecipient')}
                </span>
              </p>
              <p className="text-white/80">
                {t('giftCards.from')}{' '}
                <span className="font-bold text-white">
                  {sender.trim() || t('giftCards.you')}
                </span>
              </p>
            </div>

            {message.trim() && (
              <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-[12px] font-medium leading-relaxed backdrop-blur-sm">
                “{message.trim()}”
              </p>
            )}

            <p className="mt-5 text-[10.5px] font-bold uppercase tracking-wider text-white/60">
              {t('giftCards.noExpiryTag')}
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5">
          {perks.map((perk) => (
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
  const t = useT();
  const { addToast } = useToast();
  const { formatCurrency } = useStoreSettings();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<
    | { ok: true; card: { code: string; balance: number; initialBalance: number; currency: string; status: string } }
    | { ok: false; error: string }
    | null
  >(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    const normalised = code.trim().toUpperCase();
    if (!normalised) {
      setResult({ ok: false, error: t('giftCards.codeLabel') + ' required' });
      return;
    }

    setPending(true);
    setResult(null);

    try {
      const res = await fetch(`/api/gift-cards/balance?code=${encodeURIComponent(normalised)}`);
      const data = await res.json();

      if (res.ok && data.card) {
        setResult({ ok: true, card: data.card });
        if (data.card.balance > 0) {
          addToast({
            type: 'success',
            title: t('giftCards.currentBalance'),
            subtitle: `${formatCurrency(data.card.balance)} (${data.card.code})`,
          });
        }
      } else {
        setResult({ ok: false, error: data.error || t('giftCards.notFound') });
      }
    } catch {
      setResult({ ok: false, error: t('giftCards.notFound') });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <form onSubmit={submit} className="rounded-3xl border border-slate-100 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-black tracking-tight text-slate-900">
          <CreditCard className="h-4.5 w-4.5 text-purple-600" />
          {t('giftCards.checkBalanceTitle')}
        </h2>
        <p className="mt-1.5 text-[12.5px] font-medium leading-relaxed text-slate-400">
          {t('giftCards.checkBalanceSubtitle')}
        </p>

        <div className="mt-5">
          <label
            htmlFor="gift-code"
            className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500"
          >
            {t('giftCards.codeLabel')}
          </label>
          <input
            id="gift-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t('giftCards.codePlaceholder')}
            className={cn(inputClass, 'font-bold uppercase tracking-wide')}
          />
        </div>

        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70 sm:w-auto sm:px-8"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>...</span>
            </>
          ) : (
            <>
              <Wallet className="h-4 w-4" />
              <span>{t('giftCards.checkButton')}</span>
            </>
          )}
        </button>

        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 mt-5">
            {!result.ok ? (
              <p className="rounded-2xl bg-rose-50 px-4 py-3 text-[12.5px] font-bold leading-relaxed text-rose-700">
                {result.error}
              </p>
            ) : result.card.balance > 0 ? (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-4 space-y-2">
                <p className="flex items-center gap-2 text-[12px] font-black uppercase tracking-wider text-emerald-700">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                  {t('giftCards.statusActive')}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black tracking-tight text-slate-900">
                    {formatCurrency(result.card.balance)}
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    / {formatCurrency(result.card.initialBalance)}
                  </span>
                </div>
                <p className="text-[12px] font-medium text-slate-500">
                  {t('giftCards.redeemHint')}
                </p>
                <Link
                  href="/products"
                  className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  {t('order.startShopping')}
                </Link>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 px-4 py-4 space-y-1">
                <p className="text-[13px] font-black tracking-tight text-slate-900">
                  {t('giftCards.statusDepleted')}
                </p>
                <p className="text-[12px] font-medium leading-relaxed text-slate-500">
                  {t('giftCards.redeemHint')}
                </p>
              </div>
            )}
          </div>
        )}
      </form>

      <aside className="rounded-3xl bg-purple-50/70 p-5 sm:p-6">
        <h2 className="text-base font-black tracking-tight text-slate-900">
          {t('giftCards.faqsTitle')}
        </h2>
        <ul className="mt-4 space-y-3">
          {[
            t('giftCards.faq2.a'),
            t('giftCards.faq3.a'),
            t('giftCards.faq4.a'),
            t('giftCards.faq5.a'),
          ].map((point, index) => (
            <li
              key={index}
              className="flex gap-2.5 text-[12.5px] font-medium leading-relaxed text-slate-600"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600 stroke-[3]" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
        <Link
          href="/help"
          className="mt-5 flex min-h-11 items-center justify-center rounded-xl bg-white text-[13px] font-bold text-purple-600 transition-shadow hover:shadow-md"
        >
          {t('tracker.getHelp')}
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
