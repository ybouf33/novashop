import type { Metadata } from 'next';
import { GiftCardsView } from '@/components/gift-cards/GiftCardsView';
import { getStoreSettings } from '@/lib/db/queries';
import { formatCurrency, setFormatSettings } from '@/lib/format';

export async function generateMetadata(): Promise<Metadata> {
  const settings = getStoreSettings();
  if (settings) {
    setFormatSettings(settings.currency, settings.locale);
  }
  const storeName = settings?.storeName || 'VegasTech';

  return {
    title: `Gift Cards — ${storeName}`,
    description: `${storeName} gift cards from ${formatCurrency(10).replace(/\.00$/, '')} to ${formatCurrency(1000).replace(/\.00$/, '')}, delivered by email in seconds. No expiry, no fees, valid on everything including sale items.`,
  };
}

export default function GiftCardsPage() {
  return <GiftCardsView />;
}
