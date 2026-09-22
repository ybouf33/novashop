import type { Metadata } from 'next';
import { AddressesView } from '@/components/account/AddressesView';
import { requireCustomer } from '@/lib/auth-guard';

export const metadata: Metadata = {
  title: 'My Addresses — VegasTech',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function ProfileAddressesPage() {
  await requireCustomer('/profile/addresses');
  return <AddressesView />;
}
