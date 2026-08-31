/**
 * Demo data for the admin panel only. Kept under `lib/admin/` so the public
 * storefront never imports it. All figures are static strings/numbers — nothing
 * derives from `Date.now()`, which would cause SSR/client hydration mismatches.
 */

import { PRODUCTS, type CatalogProduct } from '../products';
import { ORDERS, type Order } from '../orders';

/* ------------------------------------------------------------------ KPIs -- */

export interface Kpi {
  key: string;
  label: string;
  value: number;
  /** Ratio vs the previous period, e.g. `0.124` -> `+12.4%`. */
  delta: number;
  format: 'currency' | 'number' | 'percent';
  hint: string;
}

export const KPIS: Kpi[] = [
  { key: 'revenue', label: 'Total Revenue', value: 284_920.45, delta: 0.184, format: 'currency', hint: 'vs. last 30 days' },
  { key: 'orders', label: 'Orders', value: 3_482, delta: 0.092, format: 'number', hint: 'vs. last 30 days' },
  { key: 'customers', label: 'New Customers', value: 1_204, delta: 0.213, format: 'number', hint: 'vs. last 30 days' },
  { key: 'conversion', label: 'Conversion Rate', value: 0.0342, delta: -0.017, format: 'percent', hint: 'vs. last 30 days' },
];

export const SECONDARY_KPIS: Kpi[] = [
  { key: 'aov', label: 'Avg. Order Value', value: 81.83, delta: 0.061, format: 'currency', hint: 'last 30 days' },
  { key: 'refunds', label: 'Refund Rate', value: 0.0118, delta: -0.004, format: 'percent', hint: 'last 30 days' },
  { key: 'sessions', label: 'Sessions', value: 101_824, delta: 0.147, format: 'number', hint: 'last 30 days' },
  { key: 'cart', label: 'Cart Abandonment', value: 0.684, delta: -0.022, format: 'percent', hint: 'last 30 days' },
];

/* ---------------------------------------------------------------- series -- */

export interface MonthPoint {
  month: string;
  revenue: number;
  orders: number;
}

export const REVENUE_SERIES: MonthPoint[] = [
  { month: 'Sep', revenue: 148_200, orders: 1_820 },
  { month: 'Oct', revenue: 162_400, orders: 1_995 },
  { month: 'Nov', revenue: 248_900, orders: 3_140 },
  { month: 'Dec', revenue: 311_600, orders: 3_980 },
  { month: 'Jan', revenue: 189_300, orders: 2_310 },
  { month: 'Feb', revenue: 176_800, orders: 2_180 },
  { month: 'Mar', revenue: 204_500, orders: 2_540 },
  { month: 'Apr', revenue: 219_700, orders: 2_690 },
  { month: 'May', revenue: 238_100, orders: 2_910 },
  { month: 'Jun', revenue: 256_400, orders: 3_120 },
  { month: 'Jul', revenue: 271_800, orders: 3_305 },
  { month: 'Aug', revenue: 284_920, orders: 3_482 },
];

/** Sessions for the last 14 days, oldest first — drives the topbar sparkline. */
export const SESSION_SERIES = [
  2_910, 3_140, 3_020, 3_480, 3_610, 3_290, 3_050, 3_720, 3_980, 4_120, 3_860, 4_310, 4_480, 4_620,
];

export interface Slice {
  label: string;
  value: number;
  color: string;
}

export const CATEGORY_SPLIT: Slice[] = [
  { label: 'Electronics', value: 34, color: '#7c3aed' },
  { label: 'Shoes', value: 24, color: '#ec4899' },
  { label: 'Bags', value: 16, color: '#06b6d4' },
  { label: 'Beauty', value: 12, color: '#f59e0b' },
  { label: 'Fashion', value: 9, color: '#10b981' },
  { label: 'Home', value: 5, color: '#64748b' },
];

export const TRAFFIC_SOURCES: Slice[] = [
  { label: 'Organic Search', value: 42, color: '#7c3aed' },
  { label: 'Direct', value: 21, color: '#06b6d4' },
  { label: 'Paid Social', value: 18, color: '#ec4899' },
  { label: 'Email', value: 11, color: '#f59e0b' },
  { label: 'Referral', value: 8, color: '#10b981' },
];

export const TOP_COUNTRIES = [
  { country: 'Indonesia', sessions: 41_820, revenue: 118_400, share: 0.41 },
  { country: 'Singapore', sessions: 18_240, revenue: 62_100, share: 0.18 },
  { country: 'Malaysia', sessions: 14_910, revenue: 41_800, share: 0.15 },
  { country: 'United States', sessions: 12_360, revenue: 38_200, share: 0.12 },
  { country: 'Australia', sessions: 8_140, revenue: 16_900, share: 0.08 },
  { country: 'Others', sessions: 6_354, revenue: 7_520, share: 0.06 },
];

/* ------------------------------------------------------------- customers -- */

export type CustomerTier = 'new' | 'returning' | 'vip';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  location: string;
  orders: number;
  spent: number;
  tier: CustomerTier;
  joinedAt: string;
  lastOrderAt: string;
  avatarInitials: string;
}

export const CUSTOMERS: Customer[] = [
  { id: 1, name: 'Alina Putri', email: 'alina.putri@example.com', phone: '+62 812 3456 7890', location: 'Jakarta, ID', orders: 24, spent: 4_182.5, tier: 'vip', joinedAt: '2024-11-02', lastOrderAt: '2026-08-27', avatarInitials: 'AP' },
  { id: 2, name: 'Marcus Lee', email: 'marcus.lee@example.com', phone: '+65 8123 4567', location: 'Singapore, SG', orders: 18, spent: 3_640.0, tier: 'vip', joinedAt: '2025-01-18', lastOrderAt: '2026-08-24', avatarInitials: 'ML' },
  { id: 3, name: 'Siti Nurhaliza', email: 'siti.n@example.com', phone: '+60 12 345 6789', location: 'Kuala Lumpur, MY', orders: 11, spent: 1_920.75, tier: 'returning', joinedAt: '2025-04-09', lastOrderAt: '2026-08-19', avatarInitials: 'SN' },
  { id: 4, name: 'Daniel Osei', email: 'd.osei@example.com', phone: '+1 415 555 0182', location: 'San Francisco, US', orders: 9, spent: 1_488.2, tier: 'returning', joinedAt: '2025-06-21', lastOrderAt: '2026-08-15', avatarInitials: 'DO' },
  { id: 5, name: 'Yuki Tanaka', email: 'yuki.tanaka@example.com', phone: '+81 90 1234 5678', location: 'Tokyo, JP', orders: 7, spent: 1_204.9, tier: 'returning', joinedAt: '2025-09-13', lastOrderAt: '2026-08-08', avatarInitials: 'YT' },
  { id: 6, name: 'Priya Raman', email: 'priya.raman@example.com', phone: '+91 98765 43210', location: 'Bengaluru, IN', orders: 6, spent: 902.4, tier: 'returning', joinedAt: '2025-11-30', lastOrderAt: '2026-07-28', avatarInitials: 'PR' },
  { id: 7, name: 'Chloe Martin', email: 'chloe.martin@example.com', phone: '+61 4 1234 5678', location: 'Melbourne, AU', orders: 4, spent: 618.0, tier: 'returning', joinedAt: '2026-02-14', lastOrderAt: '2026-08-02', avatarInitials: 'CM' },
  { id: 8, name: 'Omar Haddad', email: 'omar.haddad@example.com', phone: '+971 50 123 4567', location: 'Dubai, AE', orders: 3, spent: 512.3, tier: 'new', joinedAt: '2026-06-04', lastOrderAt: '2026-08-21', avatarInitials: 'OH' },
  { id: 9, name: 'Elena Petrova', email: 'elena.p@example.com', phone: '+7 912 345 6789', location: 'Almaty, KZ', orders: 2, spent: 289.99, tier: 'new', joinedAt: '2026-07-19', lastOrderAt: '2026-08-11', avatarInitials: 'EP' },
  { id: 10, name: 'Tom Becker', email: 'tom.becker@example.com', phone: '+49 151 2345678', location: 'Berlin, DE', orders: 1, spent: 129.0, tier: 'new', joinedAt: '2026-08-16', lastOrderAt: '2026-08-16', avatarInitials: 'TB' },
];

export function getCustomer(id: number | string) {
  const numeric = Number(id);
  return CUSTOMERS.find((c) => c.id === numeric);
}

/* --------------------------------------------------------------- reviews -- */

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Review {
  id: number;
  productId: number;
  productTitle: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
  createdAt: string;
  verifiedPurchase: boolean;
  helpful: number;
}

export const REVIEWS: Review[] = [
  { id: 1, productId: 1, productTitle: 'Air Max 270 React', author: 'Marcus Lee', rating: 5, title: 'Genuinely all-day comfortable', body: 'I walk about 12k steps a day for work and these are the first trainers that do not leave my heels aching. Sizing was true for me.', status: 'approved', createdAt: '2026-08-24', verifiedPurchase: true, helpful: 42 },
  { id: 2, productId: 2, productTitle: 'Sony WH-1000XM5', author: 'Siti Nurhaliza', rating: 5, title: 'The noise cancelling is unreal', body: 'Used them on a nine hour flight and barely heard the engines. Battery went from 100% to 71% over the whole trip.', status: 'approved', createdAt: '2026-08-22', verifiedPurchase: true, helpful: 88 },
  { id: 3, productId: 5, productTitle: 'Minimalist Shoulder Bag', author: 'Chloe Martin', rating: 4, title: 'Lovely leather, small interior', body: 'The leather is much nicer than the price suggests. Just know that a large phone plus a small wallet is about its limit.', status: 'pending', createdAt: '2026-08-26', verifiedPurchase: true, helpful: 3 },
  { id: 4, productId: 11, productTitle: 'Dior Sauvage', author: 'Omar Haddad', rating: 5, title: 'Lasts a full working day', body: 'Two sprays in the morning and I can still smell it in the evening. Great price at half off.', status: 'approved', createdAt: '2026-08-20', verifiedPurchase: true, helpful: 27 },
  { id: 5, productId: 23, productTitle: 'Samsung Galaxy Buds3', author: 'Anonymous', rating: 1, title: 'buy from somewhere else!!! CLICK HERE', body: 'check out my site for cheaper prices www.example-spam.test discount codes free shipping', status: 'pending', createdAt: '2026-08-27', verifiedPurchase: false, helpful: 0 },
  { id: 6, productId: 10, productTitle: 'Ninja Professional Blender', author: 'Priya Raman', rating: 4, title: 'Crushes ice without complaint', body: 'Loud, as expected at 1000W, but it handles frozen mango and ice in about 20 seconds. Pitcher is dishwasher safe.', status: 'approved', createdAt: '2026-08-18', verifiedPurchase: true, helpful: 15 },
  { id: 7, productId: 3, productTitle: 'Apple Watch Series 9', author: 'Daniel Osei', rating: 5, title: 'Double tap is more useful than expected', body: 'Dismissing timers with one hand while cooking has quietly become my most used feature.', status: 'approved', createdAt: '2026-08-14', verifiedPurchase: true, helpful: 34 },
  { id: 8, productId: 17, productTitle: 'Oversized Wool Coat', author: 'Elena Petrova', rating: 3, title: 'Warm but the belt is flimsy', body: 'Coat itself is excellent quality. The belt frays at the ends already after a few weeks.', status: 'pending', createdAt: '2026-08-25', verifiedPurchase: true, helpful: 6 },
  { id: 9, productId: 18, productTitle: 'Niacinamide 10% + Zinc 1%', author: 'Yuki Tanaka', rating: 4, title: 'Slow but it works', body: 'Took about six weeks to see a real difference in congestion. Layers fine under moisturiser.', status: 'approved', createdAt: '2026-08-09', verifiedPurchase: true, helpful: 51 },
  { id: 10, productId: 20, productTitle: 'Adidas Samba OG', author: 'Tom Becker', rating: 2, title: 'Runs very narrow', body: 'Had to return and go up a full size. Great looking shoe, but be careful if you have wide feet.', status: 'rejected', createdAt: '2026-08-17', verifiedPurchase: true, helpful: 9 },
];

export function reviewsForProduct(productId: number) {
  return REVIEWS.filter((r) => r.productId === productId && r.status === 'approved');
}

/* ------------------------------------------------------------- discounts -- */

export type DiscountType = 'percent' | 'fixed' | 'shipping';

export interface Discount {
  id: number;
  code: string;
  description: string;
  type: DiscountType;
  value: number;
  minSpend: number;
  used: number;
  limit: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export const DISCOUNTS: Discount[] = [
  { id: 1, code: 'NOVA50', description: '50% off Summer Sale collection', type: 'percent', value: 50, minSpend: 80, used: 1_284, limit: 5_000, startsAt: '2026-08-01', endsAt: '2026-09-12', active: true },
  { id: 2, code: 'FREESHIP', description: 'Free express shipping, no minimum', type: 'shipping', value: 0, minSpend: 0, used: 3_902, limit: 10_000, startsAt: '2026-07-15', endsAt: '2026-09-30', active: true },
  { id: 3, code: 'BEAUTY25', description: '$25 off Beauty & Fragrance', type: 'fixed', value: 25, minSpend: 120, used: 418, limit: 2_000, startsAt: '2026-08-10', endsAt: '2026-09-08', active: true },
  { id: 4, code: 'TECH15', description: '15% off Electronics', type: 'percent', value: 15, minSpend: 200, used: 662, limit: 3_000, startsAt: '2026-08-05', endsAt: '2026-10-04', active: true },
  { id: 5, code: 'WELCOME10', description: '10% off a first order', type: 'percent', value: 10, minSpend: 40, used: 5_140, limit: 0, startsAt: '2025-01-01', endsAt: '2026-08-01', active: false },
  { id: 6, code: 'SPRING30', description: '30% off Spring collection', type: 'percent', value: 30, minSpend: 60, used: 2_209, limit: 2_500, startsAt: '2026-03-01', endsAt: '2026-06-21', active: false },
];

/* ------------------------------------------------------------ activity  -- */

export interface ActivityEntry {
  id: number;
  actor: string;
  action: string;
  target: string;
  at: string;
  time: string;
  tone: 'order' | 'product' | 'customer' | 'settings' | 'review';
}

export const ACTIVITY: ActivityEntry[] = [
  { id: 1, actor: 'Alina Putri', action: 'placed order', target: 'NS-24118', at: '2026-08-27', time: '09:42', tone: 'order' },
  { id: 2, actor: 'System', action: 'flagged review as spam', target: 'Review #5', at: '2026-08-27', time: '08:15', tone: 'review' },
  { id: 3, actor: 'Rina Wijaya', action: 'updated stock for', target: 'Adidas Samba OG', at: '2026-08-26', time: '17:03', tone: 'product' },
  { id: 4, actor: 'Chloe Martin', action: 'left a review on', target: 'Minimalist Shoulder Bag', at: '2026-08-26', time: '14:28', tone: 'review' },
  { id: 5, actor: 'Budi Santoso', action: 'created discount', target: 'BEAUTY25', at: '2026-08-25', time: '11:50', tone: 'settings' },
  { id: 6, actor: 'Tom Becker', action: 'registered an account', target: 'tom.becker@example.com', at: '2026-08-16', time: '19:22', tone: 'customer' },
];

/* ---------------------------------------------------------- admin users -- */

export type AdminRole = 'Owner' | 'Admin' | 'Editor' | 'Support';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  lastActive: string;
  twoFactor: boolean;
  initials: string;
}

export const ADMIN_USERS: AdminUser[] = [
  { id: 1, name: 'Admin User', email: 'admin@novashop.com', role: 'Owner', lastActive: '2026-08-29', twoFactor: true, initials: 'AU' },
  { id: 2, name: 'Rina Wijaya', email: 'rina@novashop.com', role: 'Admin', lastActive: '2026-08-28', twoFactor: true, initials: 'RW' },
  { id: 3, name: 'Budi Santoso', email: 'budi@novashop.com', role: 'Editor', lastActive: '2026-08-26', twoFactor: false, initials: 'BS' },
  { id: 4, name: 'Maya Kusuma', email: 'maya@novashop.com', role: 'Support', lastActive: '2026-08-29', twoFactor: false, initials: 'MK' },
];

/* ---------------------------------------------------------- derived data -- */

/** Products at or below the reorder threshold, lowest stock first. */
export function lowStockProducts(threshold = 20): CatalogProduct[] {
  return PRODUCTS.filter((p) => p.stock <= threshold).sort((a, b) => a.stock - b.stock);
}

export function topSellingProducts(count = 5): CatalogProduct[] {
  return [...PRODUCTS].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, count);
}

export function recentOrders(count = 5): Order[] {
  return [...ORDERS].sort((a, b) => b.placedAt.localeCompare(a.placedAt)).slice(0, count);
}

export function inventoryValue() {
  return PRODUCTS.reduce((sum, p) => sum + p.price * p.stock, 0);
}

export interface MediaAsset {
  id: number;
  name: string;
  url: string;
  usedBy: string;
  size: string;
}

/** The media library is the catalog imagery — no separate uploads in the demo. */
export const MEDIA: MediaAsset[] = PRODUCTS.map((p, index) => ({
  id: index + 1,
  name: `${p.slug}.jpg`,
  url: p.image,
  usedBy: p.title,
  size: `${(180 + ((index * 37) % 420)).toFixed(0)} KB`,
}));
