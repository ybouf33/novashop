import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RegisterView } from '@/components/auth/RegisterView';
import { currentCustomer } from '@/lib/auth-guard';

export const metadata: Metadata = {
  title: 'Create Account — VegasTech',
  description:
    'Create a VegasTech account for faster checkout, order tracking, easy returns and member-only prices.',
};

/** Reads the session cookie, so it cannot be prerendered. */
export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  // No point offering a sign-up form to someone who is already signed in.
  if (await currentCustomer()) redirect('/profile');

  return <RegisterView />;
}
