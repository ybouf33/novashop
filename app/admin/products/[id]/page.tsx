import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/products/ProductForm';
import { getProductBy } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'Edit Product — VegasTech Admin',
  robots: { index: false, follow: false },
};

/** Reads the live database row, so newly created products are editable too. */
export const dynamic = 'force-dynamic';

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = getProductBy(id, true);
  if (!product) notFound();

  return <ProductForm product={product} />;
}
