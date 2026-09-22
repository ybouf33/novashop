import type { Metadata } from 'next';
import { SearchResults } from '@/components/search/SearchResults';

export const metadata: Metadata = {
  title: 'Search — VegasTech',
  description: 'Search the VegasTech catalog by product, brand or category.',
};

/**
 * Server shell so `?q=` is read without a `useSearchParams` Suspense boundary.
 * The `key` resets the client view's local state when the query changes from
 * outside (e.g. the navbar search box on another page).
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q) ?? '';

  return <SearchResults key={query} initialQuery={query} />;
}
