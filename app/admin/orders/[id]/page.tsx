import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdminOrderDetail } from '@/components/admin/orders/AdminOrderDetail';
import { getOrder } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'Order — VegasTech Admin',
  robots: { index: false, follow: false },
};

/** Reads the live database row so accepted orders show their new status. */
export const dynamic = 'force-dynamic';

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = getOrder(id);
  if (!order) notFound();

  return <AdminOrderDetail order={order} />;
}
