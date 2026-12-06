import type { Metadata } from 'next';
import { CatalogView } from '@/components/products/CatalogView';
import { type SortKey } from '@/lib/products';
import { getFilterMetadata, listProducts } from '@/lib/db/queries';
import { getServerLocale } from '@/lib/i18n/server';

export const metadata: Metadata = {
  title: 'All Products — VegasTech',
  description:
    'Browse the complete VegasTech catalog. Filter by category, brand, price and rating.',
};

/** Accepts a single value or a repeated query param and normalises to one string. */
function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const SORT_KEYS: SortKey[] = ['featured', 'newest', 'price-asc', 'price-desc', 'rating', 'popular'];

/**
 * Server shell. Reading `searchParams` here rather than with `useSearchParams`
 * in the view means the catalog needs no Suspense boundary, and links like
 * `/products?group=Shoes` land pre-filtered.
 */
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = await getServerLocale();

  const metadata = getFilterMetadata(locale);

  const rawGroup = first(params.group) || first(params.category);
  const groups: string[] = metadata.categories
    .filter((c) => c.name.toLowerCase() === rawGroup?.toLowerCase())
    .map((c) => c.name);

  const rawSort = first(params.sort) as SortKey | undefined;
  const initialQuery = first(params.q) ?? '';

  const initialProducts = listProducts({
    groups: groups.length > 0 ? groups : undefined,
    query: initialQuery || undefined,
    status: 'active',
    locale,
  });

  return (
    <CatalogView
      initialProducts={initialProducts}
      initialQuery={initialQuery}
      initialGroups={groups}
      initialSaleOnly={first(params.sale) === '1' || first(params.sale) === 'true'}
      initialSort={rawSort && SORT_KEYS.includes(rawSort) ? rawSort : 'featured'}
      brands={metadata.brands}
      categories={metadata.categories}
      priceBounds={metadata.priceBounds}
    />
  );
}
