import type { Metadata } from 'next';
import { WishlistView } from '@/components/account/WishlistView';
import { requireCustomer } from '@/lib/auth-guard';

export const metadata: Metadata = {
  title: 'Wishlist — VegasTech',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function ProfileWishlistPage() {
  await requireCustomer('/profile/wishlist');
  return <WishlistView />;
}
