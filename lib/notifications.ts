/**
 * Demo notification feed. The navbar bell shows a hard-coded "3" badge, so the
 * three unread entries here are what makes that number honest.
 *
 * `at` is an ISO timestamp rather than a `YYYY-MM-DD` date because the list
 * groups by day and shows a relative "2h ago" label.
 */

export type NotificationKind = 'order' | 'promo' | 'wishlist' | 'account' | 'system';

export interface AppNotification {
  id: string | number;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  /** Where tapping the row goes. Omit for informational entries. */
  href?: string;
  /** Small label on the row's action button. */
  action?: string;
}

export const NOTIFICATION_FILTERS: { id: 'all' | NotificationKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'order', label: 'Orders' },
  { id: 'promo', label: 'Offers' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'account', label: 'Account' },
];

export const NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-1',
    kind: 'order',
    title: 'Your order is out for delivery',
    body: 'NS-24106 is on the van and should arrive before 6pm today.',
    at: '2026-08-29T08:12:00Z',
    read: false,
    href: '/track?ref=NS-24106',
    action: 'Track',
  },
  {
    id: 'n-2',
    kind: 'wishlist',
    title: 'Price drop on something you saved',
    body: 'AuroraSound Studio Pro headphones are down 22% — the lowest we have listed them.',
    at: '2026-08-29T06:40:00Z',
    read: false,
    href: '/profile/wishlist',
    action: 'View',
  },
  {
    id: 'n-3',
    kind: 'promo',
    title: 'Weekend flash sale starts tonight',
    body: 'Up to 60% off across electronics and home from 8pm. Members get in an hour early.',
    at: '2026-08-28T15:05:00Z',
    read: false,
    href: '/deals',
    action: 'See deals',
  },
  {
    id: 'n-4',
    kind: 'order',
    title: 'Order delivered',
    body: 'NS-24091 was handed to a resident. Something wrong? You have 30 days to return it.',
    at: '2026-08-27T11:22:00Z',
    read: true,
    href: '/profile/orders/NS-24091',
    action: 'View order',
  },
  {
    id: 'n-5',
    kind: 'account',
    title: 'New sign-in from Chrome on macOS',
    body: 'Jakarta, Indonesia. If this was not you, change your password straight away.',
    at: '2026-08-26T19:48:00Z',
    read: true,
    href: '/forgot-password',
    action: 'Secure account',
  },
  {
    id: 'n-6',
    kind: 'promo',
    title: 'Your coupon expires in 3 days',
    body: 'SAVE15 gives you 15% off orders over $75. Use it before Monday.',
    at: '2026-08-26T09:00:00Z',
    read: true,
    href: '/profile/coupons',
    action: 'Use coupon',
  },
  {
    id: 'n-7',
    kind: 'order',
    title: 'Refund completed',
    body: 'We refunded $89.00 for the returned item on NS-24032 to your Visa ending 4242.',
    at: '2026-08-24T13:30:00Z',
    read: true,
    href: '/profile/orders',
    action: 'View order',
  },
  {
    id: 'n-8',
    kind: 'wishlist',
    title: 'Back in stock',
    body: 'The Meridian linen shirt is available again in your size, in three colours.',
    at: '2026-08-23T10:15:00Z',
    read: true,
    href: '/profile/wishlist',
    action: 'View',
  },
  {
    id: 'n-9',
    kind: 'system',
    title: 'We updated our privacy policy',
    body: 'Clearer wording on analytics cookies and a shorter retention period for support chats.',
    at: '2026-08-12T08:00:00Z',
    read: true,
    href: '/privacy',
    action: 'Read it',
  },
];

export function unreadCount(items: AppNotification[] = NOTIFICATIONS) {
  return items.filter((item) => !item.read).length;
}

/**
 * `"2026-08-29T08:12:00Z"` -> `"2h ago"`, falling back to a date past a week.
 * `now` is injected so callers can render deterministically; components pass the
 * value they captured in an effect, which keeps SSR and hydration in step.
 */
export function relativeTime(iso: string, now: number) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';

  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) return 'Just now';

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(then).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
