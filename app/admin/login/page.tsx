import type { Metadata } from 'next';
import { AdminLoginView } from '@/components/admin/auth/AdminLoginView';

export const metadata: Metadata = {
  title: 'Admin Sign In — VegasTech',
  description: 'Staff sign-in for the VegasTech admin panel.',
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * `?next=` comes from the guard in `app/admin/layout.tsx`. Validating it here —
 * in the server shell — means the client view never has to touch
 * `useSearchParams`, which would otherwise need a Suspense boundary.
 */
export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = first(params.next);
  const safeNext = next && next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin';

  return <AdminLoginView redirectTo={safeNext} />;
}
