import type { Metadata } from 'next';
import { HelpCenter } from '@/components/content/HelpCenter';

export const metadata: Metadata = {
  title: 'Help Center — VegasTech',
  description:
    'Search VegasTech help articles on orders, shipping, returns, payments and accounts, or contact support by chat, email or phone.',
};

export default function HelpPage() {
  return <HelpCenter />;
}
