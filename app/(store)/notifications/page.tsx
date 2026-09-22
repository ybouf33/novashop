import type { Metadata } from 'next';
import { NotificationsView } from '@/components/account/NotificationsView';

export const metadata: Metadata = {
  title: 'Notifications — VegasTech',
  description:
    'Order updates, price drops on saved items, coupon reminders and security alerts, all in one place.',
};

export default function NotificationsPage() {
  return <NotificationsView />;
}
