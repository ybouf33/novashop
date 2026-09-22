import type { Metadata } from 'next';
import { AccountSettingsView } from '@/components/account/AccountSettingsView';
import { requireCustomer } from '@/lib/auth-guard';
import { publicCustomer } from '@/lib/db/session';
import { listOrders, listAddresses } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'Account Settings — VegasTech',
  robots: { index: false, follow: false },
};

/** Reads the session cookie and the live database on every request. */
export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const customer = await requireCustomer('/profile');
  // Counted from the orders table rather than the denormalised customer column,
  // so an order placed a minute ago is included.
  const orders = listOrders({ email: customer.email });
  const addresses = listAddresses(customer.id);

  return (
    <AccountSettingsView
      customer={publicCustomer(customer)}
      orderCount={orders.length}
      addressCount={addresses.length}
    />
  );
}
