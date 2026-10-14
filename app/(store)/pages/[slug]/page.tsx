import { notFound } from 'next/navigation';
import { publishedPage } from '@/lib/managed-pages';
import { getLocaleFromServer } from '@/lib/i18n/server';
import { ManagedPage } from '@/components/content/ManagedPage';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const path = `/pages/${(await params).slug}`;
  const page = publishedPage(path, await getLocaleFromServer());
  return page ? { title: page.title, description: page.description, alternates: { canonical: `https://www.vegastech.store${path}` }, robots: { index: page.indexable, follow: true } } : { robots: { index: false } };
}
export default async function Page({ params }: Props) {
  const page = publishedPage(`/pages/${(await params).slug}`, await getLocaleFromServer());
  if (!page) notFound();
  return <ManagedPage page={page} />;
}
