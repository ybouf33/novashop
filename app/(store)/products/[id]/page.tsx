import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/components/products/ProductDetailView';
import { getProductBy, listRelatedProducts } from '@/lib/db/queries';
import { getServerLocale } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const locale = await getServerLocale();

  const product = getProductBy(id, { locale });
  if (!product) return { title: 'Product not found — VegasTech' };
  return {
    title: `${product.title} — VegasTech`,
    description: product.description,
    openGraph: { images: [product.image] },
  };
}

/**
 * `getProductBy` accepts a slug or a numeric id, so older links that carry a
 * catalog id (order history, for instance) still resolve here.
 */
export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const locale = await getServerLocale();

  const product = getProductBy(id, { locale });
  if (!product) notFound();

  const related = listRelatedProducts(product, 4, { locale });

  return <ProductDetailView product={product} initialRelated={related} />;
}
