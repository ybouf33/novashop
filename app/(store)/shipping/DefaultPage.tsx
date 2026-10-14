import type { Metadata } from 'next';
import { ShippingInfo } from '@/components/content/ShippingInfo';

export const metadata: Metadata = {
  title: 'Shipping Information — VegasTech',
  description:
    'VegasTech delivery options, costs, cut-off times and international shipping zones, with estimated delivery times for 42 countries.',
};

export default function ShippingPage() {
  return <ShippingInfo />;
}
