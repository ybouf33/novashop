import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderConfirmationView } from '@/components/checkout/OrderConfirmationView';
import { getOrder } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'Order Confirmed — VegasTech',
  description: 'Your VegasTech order is confirmed. Track the parcel, review the items and see when it arrives.',
  robots: { index: false, follow: false },
};

/** Accepts a single value or a repeated query param and normalises to one string. */
function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Checkout pushes here with `?ref=<order id>`.
 */
export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const ref = first(params.ref);
  const order = ref ? getOrder(ref) : null;

  if (!order) {
    notFound();
  }

  return <OrderConfirmationView order={order} />;
}
