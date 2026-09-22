import type { Metadata } from 'next';
import { CouponsView } from '@/components/account/CouponsView';
import { requireCustomer } from '@/lib/auth-guard';

export const metadata: Metadata = {
  title: 'My Coupons — VegasTech',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function ProfileCouponsPage() {
  await requireCustomer('/profile/coupons');
  return <CouponsView />;
}
