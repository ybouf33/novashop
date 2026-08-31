import type { Metadata } from 'next';
import { ProductForm } from '@/components/admin/products/ProductForm';

export const metadata: Metadata = {
  title: 'New Product — NovaShop Admin',
  robots: { index: false, follow: false },
};

export default function AdminNewProductPage() {
  return <ProductForm />;
}
