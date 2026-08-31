'use client';

/**
 * Catalog view. Client-side so filters, sort and pagination all respond
 * instantly against the in-memory catalog, but now fetches initial data
 * and updates from the database via API.
 */

import React, { useMemo, useState, useEffect } from 'react';
import {
  Loader2,
  LayoutGrid,
  List,
  PackageSearch,
  SlidersHorizontal,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { DealsProductCard } from '@/components/deals/DealsProductCard';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT, useLocale } from '@/context/LocaleContext';
import {
  SORT_OPTIONS,
  type CatalogProduct,
  type SortKey,
} from '@/lib/products';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const PAGE_SIZE = 12;

interface FilterState {
  groups: string[];
  brands: string[];
  priceMax: number;
  minRating: number;
  onSaleOnly: boolean;
  inStockOnly: boolean;
  sort: SortKey;
}

interface CatalogViewProps {
  initialProducts: CatalogProduct[];
  initialQuery?: string;
  initialGroups?: string[];
  initialSaleOnly?: boolean;
  initialSort?: SortKey;
  brands: string[];
  categories: { name: string; displayName: string }[];
  priceBounds: { min: number; max: number };
}

export function CatalogView({
  initialProducts,
  initialQuery = '',
  initialGroups = [],
  initialSaleOnly = false,
  initialSort = 'featured',
  brands: availableBrands,
  categories: availableCategories,
  priceBounds,
}: CatalogViewProps) {
  const { t, locale } = useLocale();
  const { showBagToast } = useToast();
  const { addToCart } = useShop();
  const { formatCurrency } = useStoreSettings();

  const RATING_CHOICES = [
    { value: 0, label: t('catalog.anyRating') },
    { value: 4.5, label: t('catalog.ratingAndUp', { rating: 4.5 }) },
    { value: 4, label: t('catalog.ratingAndUp', { rating: '4.0' }) },
    { value: 3.5, label: t('catalog.ratingAndUp', { rating: 3.5 }) },
  ];

  const [products, setProducts] = useState<CatalogProduct[]>(initialProducts);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    groups: initialGroups,
    brands: [],
    priceMax: priceBounds.max,
    minRating: 0,
    onSaleOnly: initialSaleOnly,
    inStockOnly: false,
    sort: initialSort,
  });
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);

  const update = (patch: Partial<FilterState>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const toggleGroup = (group: string) =>
    update({
      groups: filters.groups.includes(group)
        ? filters.groups.filter((g) => g !== group)
        : [...filters.groups, group],
    });

  const toggleBrand = (brand: string) =>
    update({
      brands: filters.brands.includes(brand)
        ? filters.brands.filter((b) => b !== brand)
        : [...filters.brands, brand],
    });

  const reset = () => {
    setFilters({
      groups: [],
      brands: [],
      priceMax: priceBounds.max,
      minRating: 0,
      onSaleOnly: false,
      inStockOnly: false,
      sort: filters.sort,
    });
    setPage(1);
  };

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      const params = new URLSearchParams();
      if (initialQuery) params.set('q', initialQuery);
      filters.groups.forEach(g => params.append('groups', g));
      filters.brands.forEach(b => params.append('brands', b));
      if (filters.priceMax < priceBounds.max) params.set('priceMax', filters.priceMax.toString());
      if (filters.minRating > 0) params.set('minRating', filters.minRating.toString());
      if (filters.onSaleOnly) params.set('onSaleOnly', 'true');
      if (filters.inStockOnly) params.set('inStockOnly', 'true');
      params.set('status', 'active');
      params.set('locale', locale);

      try {
        const response = await fetch(`/api/products?${params.toString()}`);
        const data = await response.json();
        if (data.products) {
          let results = [...data.products];
          switch (filters.sort) {
            case 'newest':
              results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              break;
            case 'price-asc':
              results.sort((a, b) => a.price - b.price);
              break;
            case 'price-desc':
              results.sort((a, b) => b.price - a.price);
              break;
            case 'rating':
              results.sort((a, b) => b.rating - a.rating);
              break;
            case 'popular':
              results.sort((a, b) => b.unitsSold - a.unitsSold);
              break;
          }
          setProducts(results);
        }
      } catch (err) {
        console.error('Failed to fetch products', err);
      } finally {
        setLoading(false);
      }
    }

    const isInitialState =
      filters.groups.length === initialGroups.length &&
      filters.groups.every(g => initialGroups.includes(g)) &&
      !filters.brands.length &&
      filters.priceMax === priceBounds.max &&
      filters.minRating === 0 &&
      filters.onSaleOnly === initialSaleOnly &&
      !filters.inStockOnly &&
      filters.sort === initialSort;

    if (!isInitialState || products !== initialProducts) {
      void fetchProducts();
    }
  }, [filters, initialQuery]);

  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = products.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const activeCount =
    filters.groups.length +
    filters.brands.length +
    (filters.priceMax < priceBounds.max ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.onSaleOnly ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0);

  const addToBag = (product: CatalogProduct) => {
    addToCart(product, product.category);
    showBagToast({
      title: product.title,
      price: product.price,
      image: product.image,
      category: product.category,
    });
  };

  const rail = (
    <FilterRail
      filters={filters}
      activeCount={activeCount}
      onToggleGroup={toggleGroup}
      onToggleBrand={toggleBrand}
      onUpdate={update}
      onReset={reset}
      availableBrands={availableBrands}
      availableCategories={availableCategories}
      priceBounds={priceBounds}
      ratingChoices={RATING_CHOICES}
    />
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {initialQuery ? t('catalog.resultsFor', { query: initialQuery }) : t('catalog.title')}
          </h1>
          <p className="mt-1 text-[13px] sm:text-sm text-slate-400 font-medium">
            {t('catalog.itemsFound', { count: products.length })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {loading && <Loader2 className="h-5 w-5 animate-spin text-purple-600 mr-2" />}
          <label className="relative flex items-center">
            <span className="sr-only">{t('ui.sortBy')}</span>
            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as SortKey })}
              className="min-h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-[13px] font-bold text-slate-700 focus:border-purple-600 focus:outline-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {t(`catalog.sort.${option.key}` as any)}
                </option>
              ))}
            </select>
            <SlidersHorizontal className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
          </label>

          <div className="hidden rounded-xl border border-slate-200 bg-white p-1 sm:flex">
            {(
              [
                { key: 'grid', icon: LayoutGrid, label: t('catalog.gridView') },
                { key: 'list', icon: List, label: t('catalog.listView') },
              ] as const
            ).map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setView(option.key)}
                aria-label={option.label}
                aria-pressed={view === option.key}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                  view === option.key
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-400 hover:text-slate-600'
                )}
              >
                <option.icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-7">
        <aside className="hidden w-[236px] shrink-0 xl:block">
          <div className="sticky top-24">{rail}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center gap-2 xl:hidden">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-[13px] font-bold text-slate-700 transition-colors hover:border-purple-200 sm:flex-none sm:px-5"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {t('catalog.filtersTitle')}
              {activeCount > 0 && (
                <span className="rounded-full bg-purple-600 px-1.5 text-[10px] font-black text-white ms-1">
                  {activeCount}
                </span>
              )}
            </button>
          </div>

          {activeCount > 0 && (
            <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              {filters.groups.map((group) => {
                const cat = availableCategories.find(c => c.name === group);
                return (
                  <Chip
                    key={group}
                    label={cat?.displayName || group}
                    onRemove={() => toggleGroup(group)}
                  />
                );
              })}
              {filters.brands.map((brand) => (
                <Chip key={brand} label={brand} onRemove={() => toggleBrand(brand)} />
              ))}
              {filters.priceMax < priceBounds.max && (
                <Chip
                  label={t('catalog.underPrice', { amount: formatCurrency(filters.priceMax) })}
                  onRemove={() => update({ priceMax: priceBounds.max })}
                />
              )}
              {filters.minRating > 0 && (
                <Chip
                  label={t('catalog.ratingAndUp', { rating: filters.minRating })}
                  onRemove={() => update({ minRating: 0 })}
                />
              )}
              {filters.onSaleOnly && (
                <Chip label={t('catalog.onSaleOnly')} onRemove={() => update({ onSaleOnly: false })} />
              )}
              {filters.inStockOnly && (
                <Chip label={t('catalog.inStockOnly')} onRemove={() => update({ inStockOnly: false })} />
              )}
              <button
                type="button"
                onClick={reset}
                className="shrink-0 self-center px-1 text-[12px] font-bold text-purple-600 hover:text-purple-700"
              >
                {t('ui.clearAll')}
              </button>
            </div>
          )}

          <p className="mb-5 hidden text-[12.5px] font-medium text-slate-400 xl:block">
            {t('catalog.showing', {
              start: visible.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1,
              end: (current - 1) * PAGE_SIZE + visible.length,
              total: products.length
            })}
          </p>

          {products.length === 0 && !loading ? (
            <NoProducts onReset={reset} />
          ) : view === 'grid' ? (
            <div className={cn("grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3", loading && "opacity-50")}>
              {visible.map((product) => (
                <DealsProductCard
                  key={product.id}
                  product={product}
                  href={`/products/${product.slug}`}
                  onAddToBag={() => addToBag(product)}
                />
              ))}
            </div>
          ) : (
            <ul className={cn("space-y-3", loading && "opacity-50")}>
              {visible.map((product) => (
                <li key={product.id}>
                  <ProductRow product={product} onAddToBag={() => addToBag(product)} />
                </li>
              ))}
            </ul>
          )}

          {pageCount > 1 && (
            <Pagination current={current} pageCount={pageCount} onChange={setPage} />
          )}
        </div>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button
            type="button"
            aria-label={t('nav.close')}
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white pb-safe animate-in slide-in-from-bottom duration-300">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <h2 className="text-base font-black tracking-tight text-slate-900">{t('catalog.filtersTitle')}</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-50"
                aria-label={t('nav.close')}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="px-5 py-5">{rail}</div>
            <div className="sticky bottom-0 border-t border-slate-100 bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-purple-600 text-sm font-bold text-white transition-colors hover:bg-purple-700"
              >
                {t('catalog.itemsFound', { count: products.length })}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- filter rail */

interface FilterRailProps {
  filters: FilterState;
  activeCount: number;
  onToggleGroup: (group: string) => void;
  onToggleBrand: (brand: string) => void;
  onUpdate: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  availableBrands: string[];
  availableCategories: { name: string; displayName: string }[];
  priceBounds: { min: number; max: number };
  ratingChoices: { value: number; label: string }[];
}

function FilterRail({
  filters,
  activeCount,
  onToggleGroup,
  onToggleBrand,
  onUpdate,
  onReset,
  availableBrands,
  availableCategories,
  priceBounds,
  ratingChoices,
}: FilterRailProps) {
  const t = useT();
  const { formatCurrency } = useStoreSettings();
  return (
    <div className="space-y-6">
      {activeCount > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-slate-50 text-[12.5px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" />
          {t('catalog.clearActiveFilters', {
            count: activeCount,
            filter: activeCount === 1 ? t('catalog.filter') : t('catalog.filters')
          })}
        </button>
      )}

      <FilterGroup title={t('catalog.category')}>
        <div className="space-y-2.5">
          {availableCategories.map((group) => (
            <CheckRow
              key={group.name}
              label={group.displayName}
              checked={filters.groups.includes(group.name)}
              onChange={() => onToggleGroup(group.name)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title={t('catalog.price')}>
        <input
          type="range"
          min={priceBounds.min}
          max={priceBounds.max}
          step={10}
          value={filters.priceMax}
          onChange={(e) => onUpdate({ priceMax: Number(e.target.value) })}
          aria-label={t('catalog.price')}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-purple-600"
        />
        <div className="mt-2 flex items-center justify-between text-[12px] font-bold text-slate-500">
          <span>{formatCurrency(priceBounds.min)}</span>
          <span className="text-purple-600">{t('catalog.upToPrice', { amount: formatCurrency(filters.priceMax) })}</span>
        </div>
      </FilterGroup>

      <FilterGroup title={t('product.reviews')}>
        <div className="space-y-2.5">
          {ratingChoices.map((choice) => (
            <label
              key={choice.value}
              className="flex cursor-pointer items-center gap-2.5 text-[12.5px] font-medium text-slate-600"
            >
              <input
                type="radio"
                name="min-rating"
                checked={filters.minRating === choice.value}
                onChange={() => onUpdate({ minRating: choice.value })}
                className="h-4 w-4 border-slate-300 accent-purple-600"
              />
              <span className="flex items-center gap-1">
                {choice.value > 0 && (
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                )}
                {choice.label}
              </span>
            </label>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title={t('catalog.brand')}>
        <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
          {availableBrands.map((brand) => (
            <CheckRow
              key={brand}
              label={brand}
              checked={filters.brands.includes(brand)}
              onChange={() => onToggleBrand(brand)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title={t('catalog.availability')}>
        <div className="space-y-2.5">
          <CheckRow
            label={t('catalog.onSaleOnly')}
            checked={filters.onSaleOnly}
            onChange={() => onUpdate({ onSaleOnly: !filters.onSaleOnly })}
          />
          <CheckRow
            label={t('catalog.inStockOnly')}
            checked={filters.inStockOnly}
            onChange={() => onUpdate({ inStockOnly: !filters.inStockOnly })}
          />
        </div>
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-[11px] font-black uppercase tracking-wider text-slate-900">
        {title}
      </h3>
      {children}
    </section>
  );
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] font-medium text-slate-600">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300 accent-purple-600"
      />
      <span className={cn(checked && 'font-bold text-slate-900')}>{label}</span>
    </label>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-purple-50 py-1.5 pl-3 pr-2 text-[12px] font-bold text-purple-700">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="flex h-4 w-4 items-center justify-center rounded-full bg-purple-200/70 text-purple-700 hover:bg-purple-300"
      >
        <X className="h-2.5 w-2.5 stroke-[3]" />
      </button>
    </span>
  );
}

/* -------------------------------------------------------------------- results */

function ProductRow({
  product,
  onAddToBag,
}: {
  product: CatalogProduct;
  onAddToBag: () => void;
}) {
  const t = useT();
  const { formatCurrency } = useStoreSettings();
  return (
    <article className="flex gap-3.5 rounded-3xl border border-slate-100 bg-white p-3 transition-shadow hover:shadow-md sm:gap-5 sm:p-4">
      <Link
        href={`/products/${product.slug}`}
        className="relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-50 sm:h-36 sm:w-32"
      >
        <img
          src={product.image}
          alt={product.title}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
        />
        {product.discount && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-[#ec4899] px-2 py-0.5 text-[10px] font-black text-white">
            {product.discount}
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[11px] font-bold uppercase tracking-wide text-purple-600">
          {product.brand}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-0.5 line-clamp-2 text-sm font-black tracking-tight text-slate-900 hover:text-purple-600 sm:text-[15px]"
        >
          {product.title}
        </Link>
        <p className="mt-1 hidden text-[12px] font-medium leading-relaxed text-slate-400 sm:line-clamp-2">
          {product.description}
        </p>

        <div className="mt-1.5 flex items-center gap-2 text-[11.5px] font-bold text-slate-500">
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {product.rating}
          </span>
          <span className="text-slate-300">·</span>
          <span>{t('product.reviewCount', { count: product.reviews.toLocaleString() })}</span>
          {product.stock > 0 ? (
            <span className="hidden text-emerald-600 sm:inline">· {t('product.inStock')}</span>
          ) : (
            <span className="hidden text-rose-500 sm:inline">· {t('product.outOfStock')}</span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
          <p className="flex items-baseline gap-1.5">
            <span className="text-base font-black text-slate-900 sm:text-lg">
              {formatCurrency(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-[12px] font-bold text-slate-300 line-through">
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onAddToBag}
            className="flex min-h-9 items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            <Tag className="h-3.5 w-3.5" />
            {t('product.addToBag')}
          </button>
        </div>
      </div>
    </article>
  );
}

function NoProducts({ onReset }: { onReset: () => void }) {
  const t = useT();
  return (
    <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-12 text-center sm:py-16">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
        <PackageSearch className="h-6 w-6 text-purple-600" />
      </div>
      <h2 className="mt-4 text-lg font-black tracking-tight text-slate-900">
        {t('catalog.noResults')}
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-[13px] font-medium text-slate-400">
        {t('catalog.noResultsBody')}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onReset}
          className="flex min-h-11 items-center rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
        >
          {t('catalog.clearFilters')}
        </button>
        <Link
          href="/collections"
          className="flex min-h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
        >
          {t('catalog.browseCollections')}
        </Link>
      </div>
    </div>
  );
}

function Pagination({
  current,
  pageCount,
  onChange,
}: {
  current: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  const t = useT();
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <nav
      aria-label="Catalog pages"
      className="mt-9 flex items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        className="min-h-10 rounded-xl border border-slate-200 px-3.5 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-600"
      >
        {t('catalog.prev')}
      </button>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onChange(page)}
          aria-current={page === current ? 'page' : undefined}
          className={cn(
            'h-10 w-10 rounded-xl text-[12.5px] font-bold transition-colors',
            page === current
              ? 'bg-purple-600 text-white'
              : 'border border-slate-200 text-slate-600 hover:border-purple-200 hover:text-purple-600'
          )}
        >
          {page}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(current + 1)}
        disabled={current === pageCount}
        className="min-h-10 rounded-xl border border-slate-200 px-3.5 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-600"
      >
        {t('catalog.next')}
      </button>
    </nav>
  );
}
