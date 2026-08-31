import type { Metadata } from 'next';
import { StoreLocator } from '@/components/stores/StoreLocator';

export const metadata: Metadata = {
  title: 'Store Locator — NovaShop',
  description:
    'Find your nearest NovaShop store for click & collect, returns and styling appointments, with opening hours and directions.',
};

export default function StoresPage() {
  return <StoreLocator />;
}
