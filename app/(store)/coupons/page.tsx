import { redirect } from 'next/navigation';

/** Moved into the account area at `/profile/coupons`. */
export default function CouponsRedirect() {
  redirect('/profile/coupons');
}
