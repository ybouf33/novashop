import DefaultPage from './DefaultPage';
import { publishedPage } from '@/lib/managed-pages';
import { getLocaleFromServer } from '@/lib/i18n/server';
import { ManagedPage } from '@/components/content/ManagedPage';
export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const page = publishedPage('/careers', await getLocaleFromServer());
  return { title: page?.title || 'Careers — VegasTech', description: page?.description, alternates: { canonical: 'https://www.vegastech.store/careers' }, robots: { index: page?.indexable ?? true, follow: true } };
}
export default async function Page() {
  const page = publishedPage('/careers', await getLocaleFromServer());
  return page ? <ManagedPage page={page} /> : <DefaultPage />;
}
