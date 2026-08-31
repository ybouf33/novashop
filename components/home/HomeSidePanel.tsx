'use client';

/**
 * The signed-in home page's right rail.
 *
 * A live cart summary, two suggestion strips and the club promo — the panel a
 * shopper keeps half an eye on while browsing the feed. Cart state is owned by
 * `HomeDashboard` and passed down, so the navbar bag badge and this panel can
 * never disagree.
 *
 * Only rendered from `xl` up: below that the rail would squeeze the product feed,
 * and phones already have the bottom tab bar's Bag tab.
 */

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { PaymentMarks } from '@/components/shared/PaymentMarks';
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { formatCurrency } from '@/lib/format';
import { productPathById } from '@/lib/products';
import type { CatalogProduct } from '@/lib/products';
import { cn } from '@/lib/utils';

export interface CartLine {
  id: number;
  title: string;
  /** Small grey line under the title — variant, size or category. */
  meta: string;
  /** Second grey line, e.g. the chosen size. */
  submeta?: string;
  price: number;
  image: string;
  quantity: number;
}

interface HomeSidePanelProps {
  lines: CartLine[];
  onQuantityChange: (id: number, delta: number) => void;
  onRemove: (id: number) => void;
  onAdd: (product: CatalogProduct) => void;
  /** Suggestion strip under the cart. */
  suggestions: CatalogProduct[];
  /** Thumbnail strip at the bottom. */
  recentlyViewed: CatalogProduct[];
}

/** Flat demo discount, applied when a promo code is accepted. */
const PROMO_RATE = 0.1;
const VALID_PROMO = 'NOVA10';

/** Height of the sticky navbar + border. */
const NAV_OFFSET = 73;

export function HomeSidePanel({
  lines,
  onQuantityChange,
  onRemove,
  onAdd,
  suggestions,
  recentlyViewed,
}: HomeSidePanelProps) {
  const asideRef = useRef<HTMLElement>(null);
  const [stickyTop, setStickyTop] = useState(NAV_OFFSET);

  /**
   * "Sticky bottom" logic mirrored from `Sidebar.tsx`. The rail scrolls with
   * the feed until its bottom edge reaches the viewport, then pins.
   */
  useEffect(() => {
    const element = asideRef.current;
    if (!element) return;

    const measure = () => {
      const overflow = element.offsetHeight + NAV_OFFSET - window.innerHeight;
      setStickyTop(overflow > 0 ? NAV_OFFSET - overflow : NAV_OFFSET);
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <aside
      ref={asideRef}
      style={{ top: stickyTop }}
      className="hidden xl:block w-[340px] shrink-0 self-start sticky py-5 ps-6"
    >
      <div className="flex flex-col gap-5">
        <CartCard
          lines={lines}
          onQuantityChange={onQuantityChange}
          onRemove={onRemove}
        />
        {suggestions.length > 0 && <SuggestionCard products={suggestions} onAdd={onAdd} />}
        {recentlyViewed.length > 0 && <RecentlyViewedCard products={recentlyViewed} />}
        <ClubCard />
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ cart --- */

function CartCard({
  lines,
  onQuantityChange,
  onRemove,
}: Pick<HomeSidePanelProps, 'lines' | 'onQuantityChange' | 'onRemove'>) {
  const t = useT();
  const [collapsed, setCollapsed] = useState(false);
  const [promo, setPromo] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState(false);

  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const subtotal = lines.reduce((total, line) => total + line.price * line.quantity, 0);
  const discount = appliedPromo ? subtotal * PROMO_RATE : 0;
  const total = subtotal - discount;

  const applyPromo = (event: React.FormEvent) => {
    event.preventDefault();
    const code = promo.trim().toUpperCase();
    if (code === VALID_PROMO) {
      setAppliedPromo(code);
      setPromoError(false);
      return;
    }
    // Wrong or empty code: say so rather than silently doing nothing.
    setAppliedPromo(null);
    setPromoError(true);
  };

  return (
    <section className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
      <header className="flex items-center justify-between">
        <h2 className="text-[15px] font-black tracking-tight text-slate-900">
          {t('home.myCart', { count })}
        </h2>
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className="-me-1 flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600"
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Show cart items' : 'Hide cart items'}
        >
          <X className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-45')} />
        </button>
      </header>

      {lines.length === 0 ? (
        <div className="py-8 text-center">
          <ShoppingCart className="mx-auto h-8 w-8 text-slate-200" />
          <p className="mt-3 text-[13px] font-bold text-slate-900">{t('bag.empty')}</p>
          <p className="mt-1 text-[11.5px] font-medium text-slate-400">{t('bag.emptyBody')}</p>
        </div>
      ) : (
        <>
          {!collapsed && (
            <ul className="mt-4 space-y-4">
              {lines.map((line) => (
                <li key={line.id} className="flex gap-3">
                  <Link
                    href={productPathById(line.id)}
                    className="relative h-[74px] w-[62px] shrink-0 overflow-hidden rounded-2xl bg-slate-50"
                  >
                    <img
                      src={line.image}
                      alt={line.title}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={productPathById(line.id)}
                      className="block truncate text-[12.5px] font-bold leading-snug text-slate-900 hover:text-purple-600"
                    >
                      {line.title}
                    </Link>
                    <p className="truncate text-[11px] font-medium text-slate-400">{line.meta}</p>
                    {line.submeta && (
                      <p className="truncate text-[11px] font-medium text-slate-400">
                        {line.submeta}
                      </p>
                    )}
                    <p className="mt-1 text-[12.5px] font-black text-slate-900">
                      {formatCurrency(line.price)}
                    </p>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <StepperButton
                          onClick={() => onQuantityChange(line.id, -1)}
                          label={`Decrease quantity of ${line.title}`}
                          /* One is the floor — removing is the trash button's job,
                             so a stray tap can't silently empty the line. */
                          disabled={line.quantity <= 1}
                        >
                          <Minus className="h-3 w-3" />
                        </StepperButton>
                        <span className="min-w-4 text-center text-[12px] font-black text-slate-900">
                          {line.quantity}
                        </span>
                        <StepperButton
                          onClick={() => onQuantityChange(line.id, 1)}
                          label={`Increase quantity of ${line.title}`}
                        >
                          <Plus className="h-3 w-3" />
                        </StepperButton>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(line.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
                        aria-label={`${t('bag.remove')}: ${line.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Promo code */}
          <form onSubmit={applyPromo} className="mt-5 flex gap-2">
            <input
              value={promo}
              onChange={(event) => {
                setPromo(event.target.value);
                setPromoError(false);
              }}
              placeholder={t('bag.promoCode')}
              aria-label={t('bag.promoCode')}
              aria-invalid={promoError}
              className={cn(
                'min-w-0 flex-1 rounded-xl border bg-slate-50 px-3.5 py-2.5 text-[12px] font-bold text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2',
                promoError
                  ? 'border-rose-200 ring-rose-500/10'
                  : 'border-slate-100 focus:ring-purple-600/10'
              )}
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-purple-600 px-4 text-[12px] font-bold text-white transition-colors hover:bg-purple-700"
            >
              {t('ui.apply')}
            </button>
          </form>
          {promoError && (
            <p className="mt-1.5 text-[11px] font-bold text-rose-500">
              {t('home.invalidPromo', { code: VALID_PROMO })}
            </p>
          )}
          {appliedPromo && (
            <p className="mt-1.5 text-[11px] font-bold text-emerald-600">
              {t('home.promoApplied', { code: appliedPromo })}
            </p>
          )}

          {/* Totals */}
          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-[12.5px]">
            <Row label={t('bag.subtotal')} value={formatCurrency(subtotal)} />
            {discount > 0 && (
              <Row
                label={t('bag.discount')}
                value={`- ${formatCurrency(discount)}`}
                valueClass="text-rose-500"
              />
            )}
            <Row
              label={t('bag.shipping')}
              value={t('bag.free')}
              valueClass="text-emerald-600"
            />
            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <dt className="text-[13px] font-black text-slate-900">{t('bag.total')}</dt>
              <dd className="text-lg font-black tracking-tight text-slate-900">
                {formatCurrency(total)}
              </dd>
            </div>
          </dl>

          <Link
            href="/checkout"
            className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-purple-600 text-[13px] font-bold text-white shadow-lg shadow-purple-200 transition-colors hover:bg-purple-700"
          >
            <ShoppingCart className="h-4 w-4" />
            {t('bag.checkout')} ({count})
          </Link>

          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="shrink-0 text-[10px] font-medium text-slate-400">We accept</span>
            <PaymentMarks size="sm" />
          </div>
        </>
      )}
    </section>
  );
}

function Row({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className="font-medium text-slate-400">{label}</dt>
      <dd className={cn('font-bold text-slate-900', valueClass)}>{value}</dd>
    </div>
  );
}

function StepperButton({
  onClick,
  label,
  disabled = false,
  children,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-purple-300 hover:text-purple-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-600"
    >
      {children}
    </button>
  );
}

/* ----------------------------------------------------------- suggestions --- */

function SuggestionCard({
  products,
  onAdd,
}: {
  products: CatalogProduct[];
  onAdd: (product: CatalogProduct) => void;
}) {
  const t = useT();
  const { formatCurrency } = useStoreSettings();

  return (
    <section className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="text-[15px] font-black tracking-tight text-slate-900">
        {t('product.related')}
      </h2>

      <ul className="mt-4 space-y-4">
        {products.map((product) => (
          <li key={product.id} className="flex items-center gap-3">
            <Link
              href={productPathById(product.id)}
              className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-2xl bg-slate-50"
            >
              <img
                src={product.image}
                alt={product.title}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            </Link>

            <div className="min-w-0 flex-1">
              <Link
                href={productPathById(product.id)}
                className="block truncate text-[12.5px] font-bold text-slate-900 hover:text-purple-600"
              >
                {product.title}
              </Link>
              <p className="truncate text-[11px] font-medium text-slate-400">{product.category}</p>
              <p className="mt-0.5 text-[12.5px] font-black text-slate-900">
                {formatCurrency(product.price)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onAdd(product)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-600 text-white transition-colors hover:bg-purple-700"
              aria-label={`${t('product.addToBag')}: ${product.title}`}
            >
              <Plus className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RecentlyViewedCard({ products }: { products: CatalogProduct[] }) {
  const t = useT();
  return (
    <section className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="text-[15px] font-black tracking-tight text-slate-900">{t('home.recentlyViewed')}</h2>

      <ul className="mt-4 grid grid-cols-4 gap-2.5">
        {products.map((product) => (
          <li key={product.id}>
            <Link
              href={productPathById(product.id)}
              title={product.title}
              className="block aspect-square overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-transparent transition-all hover:ring-purple-200"
            >
              <img
                src={product.image}
                alt={product.title}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ClubCard() {
  const t = useT();
  return (
    <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-purple-500 to-indigo-600 p-5 text-white shadow-lg shadow-purple-200">
      <div className="relative z-10">
        <h2 className="text-[15px] font-black tracking-tight">{t('home.joinClub')}</h2>
        <p className="mt-1 max-w-[13rem] text-[11.5px] font-medium leading-relaxed text-purple-100">
          {t('home.clubSubtitle')}
        </p>
        <Link
          href="/gift-cards"
          className="mt-3.5 inline-flex min-h-9 items-center rounded-full bg-white px-4 text-[11.5px] font-bold text-purple-600 transition-colors hover:bg-purple-50"
        >
          {t('home.joinNow')}
        </Link>
      </div>

      {/* Decorative crown-and-bag mark, mirrored in RTL so it stays in the corner. */}
      <ShoppingCart
        className="absolute -bottom-3 end-2 h-20 w-20 rotate-12 text-white/20"
        aria-hidden="true"
      />
    </section>
  );
}
