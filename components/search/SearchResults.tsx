'use client';

/**
 * Search results view. Kept client-side so the query box, filters and sort all
 * respond instantly against the in-memory catalog; the URL is the source of
 * truth for the initial query (see `app/search/page.tsx`).
 */

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { DealsProductCard } from '@/components/deals/DealsProductCard';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import {
  CATEGORY_GROUPS,
  SORT_OPTIONS,
  filterProducts,
  productHref,
  searchProducts,
  type CatalogProduct,
  type CategoryGroup,
  type SortKey,
} from '@/lib/products';
import { cn } from '@/lib/utils';
import type { TranslationKey } from '@/lib/i18n/dictionaries';

const SUGGESTIONS = ['Sneakers', 'Headphones', 'Perfume', 'Shoulder bag', 'Coat', 'Desk lamp'] as const;

const SUGGESTION_KEYS: Record<string, TranslationKey> = {
  Sneakers: 'search.suggestion.Sneakers',
  Headphones: 'search.suggestion.Headphones',
  Perfume: 'search.suggestion.Perfume',
  'Shoulder bag': 'search.suggestion.ShoulderBag',
  Coat: 'search.suggestion.Coat',
  'Desk lamp': 'search.suggestion.DeskLamp',
};

interface SearchResultsProps {
  initialQuery: string;
}

export function SearchResults({ initialQuery }: SearchResultsProps) {
  const router = useRouter();
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const t = useT();

  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [group, setGroup] = useState<CategoryGroup | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('featured');

  const results = useMemo(
    () =>
      filterProducts({
        query: query.trim() || undefined,
        groups: group === 'all' ? [] : [group],
        sort,
      }),
    [query, group, sort]
  );

  /** Which category chips are worth showing: only those with hits. */
  const availableGroups = useMemo(() => {
    const base = query.trim() ? searchProducts(query) : [];
    if (!base.length) return [];
    return CATEGORY_GROUPS.filter((g) => base.some((p) => p.group === g));
  }, [query]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    submitSearch();
  };

  const submitSearch = () => {
    const next = input.trim();
    setQuery(next);
    setGroup('all');
    router.replace(next ? `/search?q=${encodeURIComponent(next)}` : '/search');
  };

  const runSuggestion = (term: string) => {
    setInput(term);
    setQuery(term);
    setGroup('all');
    router.replace(`/search?q=${encodeURIComponent(term)}`);
  };

  const addToBag = (product: any) => {
    addToCart(product, product.category || '', undefined, 1, product.image);
    showBagToast({
      title: product.title,
      price: product.price,
      image: product.image,
      category: product.category,
    });
  };

  const hasQuery = query.trim().length > 0;

  const resultLabel = results.length === 1 ? t('search.resultSingular') : t('search.resultPlural');

  return (
    <SidebarPageLayout
      title={t('search.title')}
      subtitle={
        hasQuery
          ? t('search.subtitleQuery', { count: results.length, results: resultLabel, query: query.trim() })
          : t('search.subtitle')
      }
      breadcrumb={t('search.breadcrumb')}
      showNewsletter={!hasQuery}
    >
      {/* Query box */}
      <form onSubmit={submit} className="relative mb-5">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('search.inputPlaceholder')}
          aria-label={t('search.ariaInput')}
          className="w-full min-h-12 rounded-2xl border border-slate-200 bg-white pl-11 pr-28 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/15"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {input && (
            <button
              type="button"
              onClick={() => setInput('')}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:text-slate-600"
              aria-label={t('search.ariaClear')}
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="min-h-9 rounded-xl bg-purple-600 px-4 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            {t('search.submit')}
          </button>
        </div>
      </form>

      {/* Filters: horizontal scroll on phones, inline on desktop */}
      {hasQuery && availableGroups.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              type="button"
              onClick={() => setGroup('all')}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-[12.5px] font-bold transition-colors',
                group === 'all'
                  ? 'border-purple-600 bg-purple-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              )}
            >
              {t('search.all')}
            </button>
            {availableGroups.map((g) => {
              const catKey = `category.${g}` as TranslationKey;
              const label = t(catKey) || g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroup(g)}
                  className={cn(
                    'shrink-0 rounded-full border px-4 py-2 text-[12.5px] font-bold transition-colors',
                    group === g
                      ? 'border-purple-600 bg-purple-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <label className="relative flex shrink-0 items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            <span className="sr-only">{t('search.sortAria')}</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="min-h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-[13px] font-bold text-slate-700 focus:border-purple-600 focus:outline-none"
            >
              {SORT_OPTIONS.map((option) => {
                const sortKey = `catalog.sort.${option.key}` as TranslationKey;
                return (
                  <option key={option.key} value={option.key}>
                    {t(sortKey) || option.label}
                  </option>
                );
              })}
            </select>
          </label>
        </div>
      )}

      {/* Results */}
      {!hasQuery ? (
        <EmptyPrompt onPick={runSuggestion} />
      ) : results.length === 0 ? (
        <NoResults query={query.trim()} onPick={runSuggestion} />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((product) => (
            <DealsProductCard
              key={product.id}
              product={product}
              href={`/products/${product.slug}`}
              onAddToBag={() => addToBag(product)}
            />
          ))}
        </div>
      )}
    </SidebarPageLayout>
  );
}

function EmptyPrompt({ onPick }: { onPick: (term: string) => void }) {
  const t = useT();

  return (
    <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-10 text-center sm:py-14">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
        <Search className="h-6 w-6 text-purple-600" />
      </div>
      <h2 className="mt-4 text-lg font-black tracking-tight text-slate-900">
        {t('search.emptyPromptTitle')}
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-[13px] font-medium text-slate-400">
        {t('search.emptyPromptSubtitle')}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((term) => {
          const transKey = SUGGESTION_KEYS[term];
          const label = transKey ? t(transKey) : term;
          return (
            <button
              key={term}
              type="button"
              onClick={() => onPick(label)}
              className="min-h-10 rounded-full border border-slate-200 bg-white px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NoResults({ query, onPick }: { query: string; onPick: (term: string) => void }) {
  const t = useT();
  const { formatCurrency } = useStoreSettings();

  /** Loosen the query to its longest single word so we can still show something. */
  const fallback: CatalogProduct[] = useMemo(() => {
    const words = query.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
    for (const word of words) {
      const hits = searchProducts(word);
      if (hits.length) return hits.slice(0, 4);
    }
    return filterProducts({ sort: 'popular' }).slice(0, 4);
  }, [query]);

  return (
    <div>
      <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-10 text-center sm:py-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
          <Search className="h-6 w-6 text-slate-300" />
        </div>
        <h2 className="mt-4 text-lg font-black tracking-tight text-slate-900">
          {t('search.noMatchesTitle', { query })}
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-[13px] font-medium text-slate-400">
          {t('search.noMatchesSubtitle')}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            href="/products"
            className="flex min-h-10 items-center rounded-full bg-purple-600 px-5 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            {t('search.browseAllProducts')}
          </Link>
          {SUGGESTIONS.slice(0, 3).map((term) => {
            const transKey = SUGGESTION_KEYS[term];
            const label = transKey ? t(transKey) : term;
            return (
              <button
                key={term}
                type="button"
                onClick={() => onPick(label)}
                className="min-h-10 rounded-full border border-slate-200 bg-white px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <h3 className="mt-10 mb-4 text-base font-black tracking-tight text-slate-900">
        {t('search.youMightLike')}
      </h3>
      <ul className="grid gap-3 sm:grid-cols-2">
        {fallback.map((product) => (
          <li key={product.id}>
            <Link
              href={productHref(product.title)}
              className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 transition-colors hover:border-purple-200"
            >
              <img
                src={product.image}
                alt=""
                className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-slate-900">
                  {product.title}
                </span>
                <span className="block truncate text-[11px] font-medium text-slate-400">
                  {product.category}
                </span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="text-[13px] font-black text-slate-900">
                    {formatCurrency(product.price)}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {product.rating}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
