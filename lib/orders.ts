/**
 * Demo order data, shared by the storefront account pages, the public order
 * tracker and the admin panel. Money is computed from the line items by
 * `buildOrder` so the totals can never drift out of sync with the products.
 */

import type { DeliveryTracking } from './ameex/tracking';
import type { AmeexParcelApiInfo } from './ameex/order-tracking';
import { PRODUCTS, type CatalogProduct } from './products';

export type OrderStatus =
  /** Placed by the shopper, waiting for the store to accept it. */
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

/** Semantic tone per status. Components map the tone to their own palette. */
export type StatusTone = 'amber' | 'sky' | 'emerald' | 'rose' | 'slate' | 'purple';

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  pending: { label: 'Pending', tone: 'purple' },
  processing: { label: 'Processing', tone: 'amber' },
  shipped: { label: 'Shipped', tone: 'sky' },
  delivered: { label: 'Delivered', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
  refunded: { label: 'Refunded', tone: 'slate' },
};

export interface OrderItem {
  productId: number;
  title: string;
  variant: string;
  image: string;
  price: number;
  qty: number;
}

export interface TimelineEvent {
  label: string;
  description: string;
  date: string;
  time: string;
  /** Steps still ahead of the order render as pending. */
  done: boolean;
}

export interface Order {
  ameexTracking?: DeliveryTracking;
  ameexParcel?: AmeexParcelApiInfo;
  id: string;
  status: OrderStatus;
  placedAt: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  discountCode?: string;
  tax: number;
  total: number;
  paymentMethod: string;
  customer: { name: string; email: string; phone: string };
  shippingAddress: string[];
  carrier: string;
  trackingNumber: string;
  estimatedDelivery: string;
  timeline: TimelineEvent[];
}

const TAX_RATE = 0.08;

function round(value: number) {
  return Math.round(value * 100) / 100;
}

/** Builds a line item from the catalog so titles and images stay in sync. */
function item(productId: number, variant: string, qty = 1): OrderItem {
  const product = PRODUCTS.find((p) => p.id === productId) as CatalogProduct;
  return {
    productId,
    title: product.title,
    variant,
    image: product.image,
    price: product.price,
    qty,
  };
}

interface OrderSeed {
  id: string;
  status: OrderStatus;
  placedAt: string;
  items: OrderItem[];
  shipping?: number;
  discount?: number;
  paymentMethod: string;
  customer: Order['customer'];
  shippingAddress: string[];
  carrier: string;
  trackingNumber: string;
  estimatedDelivery: string;
  timeline: TimelineEvent[];
}

function buildOrder(seed: OrderSeed): Order {
  const subtotal = round(seed.items.reduce((sum, i) => sum + i.price * i.qty, 0));
  const shipping = seed.shipping ?? 0;
  const discount = seed.discount ?? 0;
  const tax = round((subtotal - discount) * TAX_RATE);
  return {
    ...seed,
    shipping,
    discount,
    subtotal,
    tax,
    total: round(subtotal - discount + shipping + tax),
  };
}

const CUSTOMER = {
  name: 'Alina Putri',
  email: 'alina.putri@example.com',
  phone: '+62 812 3456 7890',
};

const HOME_ADDRESS = [
  'Jl. Kemang Raya No. 42',
  'Mampang Prapatan, South Jakarta',
  'DKI Jakarta 12730, Indonesia',
];

const OFFICE_ADDRESS = [
  'Menara Astra, 21st Floor',
  'Jl. Jend. Sudirman Kav. 5-6',
  'Central Jakarta 10220, Indonesia',
];

/** Standard four-step fulfilment timeline; `reached` marks how far it got. */
function timeline(
  dates: [string, string, string, string],
  times: [string, string, string, string],
  reached: number
): TimelineEvent[] {
  const steps = [
    { label: 'Order placed', description: 'We received your order and payment.' },
    { label: 'Packed', description: 'Your items were picked and packed at our warehouse.' },
    { label: 'In transit', description: 'The courier has collected your parcel.' },
    { label: 'Delivered', description: 'Parcel handed over at the delivery address.' },
  ];
  return steps.map((step, index) => ({
    ...step,
    date: dates[index],
    time: times[index],
    done: index <= reached,
  }));
}

export const ORDERS: Order[] = [
  buildOrder({
    id: 'NS-24118',
    status: 'processing',
    placedAt: '2026-08-27',
    items: [item(14, 'Triple White / 39', 1), item(18, '60ml', 2)],
    shipping: 0,
    discount: 0,
    paymentMethod: 'Visa •••• 4218',
    customer: CUSTOMER,
    shippingAddress: HOME_ADDRESS,
    carrier: 'NovaExpress',
    trackingNumber: 'NX882140019ID',
    estimatedDelivery: '2026-09-01',
    timeline: timeline(
      ['2026-08-27', '2026-08-28', '2026-08-30', '2026-09-01'],
      ['09:42', '14:10', '08:30', '—'],
      0
    ),
  }),
  buildOrder({
    id: 'NS-24106',
    status: 'shipped',
    placedAt: '2026-08-23',
    items: [item(2, 'Midnight', 1)],
    shipping: 0,
    discount: 30,
    paymentMethod: 'Mastercard •••• 7702',
    customer: CUSTOMER,
    shippingAddress: OFFICE_ADDRESS,
    carrier: 'JNE Express',
    trackingNumber: 'JNE0099471228',
    estimatedDelivery: '2026-08-30',
    timeline: timeline(
      ['2026-08-23', '2026-08-24', '2026-08-26', '2026-08-30'],
      ['18:04', '10:22', '07:15', '—'],
      2
    ),
  }),
  buildOrder({
    id: 'NS-24091',
    status: 'delivered',
    placedAt: '2026-08-11',
    items: [item(5, 'Olive / One Size', 1), item(13, 'White', 1)],
    shipping: 9.99,
    discount: 0,
    paymentMethod: 'PayPal',
    customer: CUSTOMER,
    shippingAddress: HOME_ADDRESS,
    carrier: 'NovaExpress',
    trackingNumber: 'NX881029934ID',
    estimatedDelivery: '2026-08-16',
    timeline: timeline(
      ['2026-08-11', '2026-08-12', '2026-08-13', '2026-08-15'],
      ['12:31', '09:05', '06:48', '15:22'],
      3
    ),
  }),
  buildOrder({
    id: 'NS-24077',
    status: 'delivered',
    placedAt: '2026-07-29',
    items: [item(1, 'Blush / 38', 1)],
    shipping: 0,
    discount: 0,
    paymentMethod: 'Visa •••• 4218',
    customer: CUSTOMER,
    shippingAddress: HOME_ADDRESS,
    carrier: 'SiCepat',
    trackingNumber: 'SC7710028841',
    estimatedDelivery: '2026-08-03',
    timeline: timeline(
      ['2026-07-29', '2026-07-30', '2026-07-31', '2026-08-02'],
      ['08:12', '11:44', '05:59', '13:07'],
      3
    ),
  }),
  buildOrder({
    id: 'NS-24063',
    status: 'delivered',
    placedAt: '2026-07-14',
    items: [item(11, '100ml', 1), item(4, '50ml', 1)],
    shipping: 0,
    discount: 25,
    paymentMethod: 'Mastercard •••• 7702',
    customer: CUSTOMER,
    shippingAddress: OFFICE_ADDRESS,
    carrier: 'JNE Express',
    trackingNumber: 'JNE0088113904',
    estimatedDelivery: '2026-07-19',
    timeline: timeline(
      ['2026-07-14', '2026-07-15', '2026-07-16', '2026-07-18'],
      ['20:18', '10:02', '07:41', '16:55'],
      3
    ),
  }),
  buildOrder({
    id: 'NS-24048',
    status: 'cancelled',
    placedAt: '2026-06-30',
    items: [item(23, 'Silver', 1)],
    shipping: 0,
    discount: 0,
    paymentMethod: 'Visa •••• 4218',
    customer: CUSTOMER,
    shippingAddress: HOME_ADDRESS,
    carrier: '—',
    trackingNumber: '—',
    estimatedDelivery: '—',
    timeline: [
      {
        label: 'Order placed',
        description: 'We received your order and payment.',
        date: '2026-06-30',
        time: '15:26',
        done: true,
      },
      {
        label: 'Cancelled',
        description: 'Cancelled at your request. Refund issued to the original card.',
        date: '2026-07-01',
        time: '09:14',
        done: true,
      },
    ],
  }),
  buildOrder({
    id: 'NS-24032',
    status: 'refunded',
    placedAt: '2026-06-12',
    items: [item(17, 'Camel / M', 1)],
    shipping: 9.99,
    discount: 0,
    paymentMethod: 'PayPal',
    customer: CUSTOMER,
    shippingAddress: HOME_ADDRESS,
    carrier: 'NovaExpress',
    trackingNumber: 'NX880114772ID',
    estimatedDelivery: '2026-06-17',
    timeline: [
      {
        label: 'Order placed',
        description: 'We received your order and payment.',
        date: '2026-06-12',
        time: '11:03',
        done: true,
      },
      {
        label: 'Delivered',
        description: 'Parcel handed over at the delivery address.',
        date: '2026-06-16',
        time: '14:20',
        done: true,
      },
      {
        label: 'Return received',
        description: 'Return accepted at our Jakarta returns centre.',
        date: '2026-06-24',
        time: '10:38',
        done: true,
      },
      {
        label: 'Refunded',
        description: 'Full refund of $208.91 sent to your PayPal account.',
        date: '2026-06-25',
        time: '08:02',
        done: true,
      },
    ],
  }),
  buildOrder({
    id: 'NS-24015',
    status: 'delivered',
    placedAt: '2026-05-21',
    items: [item(3, 'Midnight / 41mm', 1), item(16, 'Sage', 1)],
    shipping: 0,
    discount: 40,
    paymentMethod: 'Visa •••• 4218',
    customer: CUSTOMER,
    shippingAddress: HOME_ADDRESS,
    carrier: 'SiCepat',
    trackingNumber: 'SC7688210043',
    estimatedDelivery: '2026-05-26',
    timeline: timeline(
      ['2026-05-21', '2026-05-22', '2026-05-23', '2026-05-25'],
      ['13:47', '09:30', '06:12', '11:49'],
      3
    ),
  }),
];

export function getOrder(id: string) {
  const needle = id.trim().toUpperCase();
  return ORDERS.find((order) => order.id.toUpperCase() === needle);
}

/**
 * Public tracker lookup: accepts an order number or a carrier tracking number.
 * `email` is optional and only checked when supplied, so the demo stays usable.
 */
export function lookupOrder(reference: string, email?: string) {
  const needle = reference.trim().toUpperCase().replace(/\s+/g, '');
  if (!needle) return undefined;
  const match = ORDERS.find(
    (order) =>
      order.id.toUpperCase().replace(/\s+/g, '') === needle ||
      order.trackingNumber.toUpperCase().replace(/\s+/g, '') === needle
  );
  if (!match) return undefined;
  if (email && email.trim() && match.customer.email.toLowerCase() !== email.trim().toLowerCase()) {
    return undefined;
  }
  return match;
}

export function orderItemCount(order: Order) {
  return order.items.reduce((sum, i) => sum + i.qty, 0);
}

export function ordersByStatus(status: OrderStatus | 'all') {
  return status === 'all' ? ORDERS : ORDERS.filter((order) => order.status === status);
}

/** Counts per status for the account-page tabs, including an `all` bucket. */
export function orderStatusCounts() {
  const counts = { all: ORDERS.length } as Record<OrderStatus | 'all', number>;
  (Object.keys(ORDER_STATUS_META) as OrderStatus[]).forEach((status) => {
    counts[status] = ORDERS.filter((order) => order.status === status).length;
  });
  return counts;
}
