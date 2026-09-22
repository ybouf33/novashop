import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { CollectionView } from '@/components/collections/CollectionView';
import { getCollectionBySlug, customerForToken } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_session')?.value;
  const customer = customerForToken(token);

  const collection = getCollectionBySlug(slug, customer?.id || null);
  if (!collection) return { title: 'Collection not found — VegasTech' };
  return {
    title: `${collection.name} — VegasTech`,
    description: collection.description,
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_session')?.value;
  const customer = customerForToken(token);

  const collection = getCollectionBySlug(slug, customer?.id || null);
  if (!collection) notFound();

  return <CollectionView collection={collection} initialCustomerId={customer?.id || null} />;
}
