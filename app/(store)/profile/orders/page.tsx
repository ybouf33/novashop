import type { Metadata } from 'next';
import { OrdersView } from '@/components/account/OrdersView';
import { requireCustomer } from '@/lib/auth-guard';
import { listOrders } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'My Orders — VegasTech',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function ProfileOrdersPage() {
  const customer = await requireCustomer('/profile/orders');
  // Only this shopper's orders — the table holds every customer's.
  const orders = listOrders({ email: customer.email });

  return <OrdersView orders={orders} />;
}
