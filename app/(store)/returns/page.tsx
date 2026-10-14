import DefaultPage from './DefaultPage';
import { publishedPage } from '@/lib/managed-pages';
import { getLocaleFromServer } from '@/lib/i18n/server';
import { ManagedPage } from '@/components/content/ManagedPage';
export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const page = publishedPage('/returns', await getLocaleFromServer());
  return { title: page?.title || 'Returns — VegasTech', description: page?.description, alternates: { canonical: 'https://www.vegastech.store/returns' }, robots: { index: page?.indexable ?? true, follow: true } };
}
export default async function Page() {
  const page = publishedPage('/returns', await getLocaleFromServer());
  return page ? <ManagedPage page={page} /> : <DefaultPage />;
}
