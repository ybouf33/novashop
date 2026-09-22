import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginView } from '@/components/auth/LoginView';
import { currentCustomer } from '@/lib/auth-guard';

export const metadata: Metadata = {
  title: 'Sign In — VegasTech',
  description: 'Sign in to your VegasTech account to track orders, manage returns and check out faster.',
};

/** Reads the session cookie, so it cannot be prerendered. */
export const dynamic = 'force-dynamic';

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** `?next=` is honoured only for in-app paths, so it cannot be used as an open redirect. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = first(params.next);
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/profile';

  // Already signed in? Skip the form and go where they were headed.
  if (await currentCustomer()) redirect(safeNext);

  return <LoginView redirectTo={safeNext} />;
}
