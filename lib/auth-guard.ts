/**
 * Server-side gate for the `/profile` section.
 *
 * The session token lives in an httpOnly cookie, so the check happens here — on
 * the server, against the `sessions` table — rather than in a client component
 * that could be bypassed. A signed-out visitor never receives the page HTML at
 * all: they are redirected to `/login?next=…` and land back where they were
 * headed once they sign in.
 */

import { redirect } from 'next/navigation';
import { customerForToken, type DbCustomer } from '@/lib/db/queries';
import { publicCustomer, readSessionToken } from '@/lib/db/session';

/** The session shape safe to hand to client components. */
export type CustomerView = ReturnType<typeof publicCustomer>;

/** Resolves the signed-in customer, or `null` for a guest. */
export async function currentCustomer(): Promise<DbCustomer | null> {
  return customerForToken(await readSessionToken());
}

/**
 * Same as `currentCustomer`, but redirects guests to the sign-in page.
 * Pass the route you are guarding so `?next=` sends them back afterwards.
 */
export async function requireCustomer(next: string): Promise<DbCustomer> {
  const customer = await currentCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return customer;
}

/** Convenience wrapper for pages that pass the session down as a prop. */
export async function requireCustomerView(next: string): Promise<CustomerView> {
  return publicCustomer(await requireCustomer(next));
}
