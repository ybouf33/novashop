import DefaultPage from './DefaultPage';
import { publishedPage } from '@/lib/managed-pages';
import { getLocaleFromServer } from '@/lib/i18n/server';
import { ManagedPage } from '@/components/content/ManagedPage';
export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const page = publishedPage('/shipping', await getLocaleFromServer());
  return { title: page?.title || 'Shipping — VegasTech', description: page?.description, alternates: { canonical: 'https://www.vegastech.store/shipping' }, robots: { index: page?.indexable ?? true, follow: true } };
}
export default async function Page() {
  const page = publishedPage('/shipping', await getLocaleFromServer());
  return page ? <ManagedPage page={page} /> : <DefaultPage />;
}
