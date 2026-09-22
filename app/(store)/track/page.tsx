import type { Metadata } from 'next';
import { OrderTracker } from '@/components/content/OrderTracker';

export const metadata: Metadata = {
  title: 'Track Your Order — VegasTech',
  description:
    'Follow your VegasTech parcel in real time. Enter your order number or the carrier tracking number to see every scan from packing to doorstep.',
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * `?ref=` is set by the "Track" buttons in order history, so arriving from there
 * shows the shipment straight away instead of an empty form.
 */
export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <OrderTracker initialReference={first(params.ref) ?? ''} />;
}
