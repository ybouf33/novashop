import { withOrderTracking } from '@/lib/ameex/order-tracking';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderDetailView } from '@/components/account/OrderDetailView';
import { requireCustomer } from '@/lib/auth-guard';
import { getOrder } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'Order — VegasTech',
  robots: { index: false, follow: false },
};

/** Reads the live order row, and the session cookie that authorises it. */
export const dynamic = 'force-dynamic';

export default async function ProfileOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await requireCustomer(`/profile/orders/${id}`);
  const order = getOrder(id);

  // A 404 rather than a 403 for someone else's order: confirming that an order
  // id exists would leak the store's numbering to anyone who guesses.
  if (!order || order.customer.email.toLowerCase() !== customer.email.toLowerCase()) {
    notFound();
  }

  return <OrderDetailView order={await withOrderTracking(order)} />;
}
