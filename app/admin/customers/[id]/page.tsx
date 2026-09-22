import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdminCustomerDetail } from '@/components/admin/customers/AdminCustomerDetail';
import { getCustomerById, listOrders, listAllReviews } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Customer — VegasTech Admin',
  robots: { index: false, follow: false },
};

export default async function AdminCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = getCustomerById(id);
  if (!customer) notFound();

  // Load real customer orders and reviews from database
  const orders = listOrders({ email: customer.email });
  const allDbReviews = listAllReviews();
  const reviews = allDbReviews.filter(
    (review) =>
      review.author === customer.name ||
      (review.authorEmail && review.authorEmail.toLowerCase() === customer.email.toLowerCase())
  );

  return <AdminCustomerDetail customer={customer as any} orders={orders} reviews={reviews as any} />;
}
