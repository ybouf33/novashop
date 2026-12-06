import type { OrderStatus } from '@/lib/orders';

export type DashboardRange = '7 days' | '30 days' | '12 months';
export interface DashboardOrder {
  id: string; status: OrderStatus; placedAt: string; total: number; customerName: string;
}
export interface DashboardItem {
  orderId: string; productId: number | null; title: string; category: string; qty: number;
}
export interface DashboardInput {
  orders: DashboardOrder[];
  items: DashboardItem[];
  customers: { joinedAt: string }[];
}
const SALES_STATUSES = new Set<OrderStatus>(['processing', 'shipped', 'delivered']);
const COLORS = ['#7c3aed', '#06b6d4', '#f59e0b', '#10b981', '#f43f5e', '#64748b'];

export function calendarDate(value: string | Date, timezone: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
function shift(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function dashboardPeriod(range: DashboardRange, now: Date, timezone: string) {
  const today = calendarDate(now, timezone);
  const end = shift(today, 1);
  if (range === '12 months') {
    const date = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - 11);
    const start = date.toISOString().slice(0, 10);
    date.setUTCMonth(date.getUTCMonth() - 12);
    const previousStart = date.toISOString().slice(0, 10);
    // Compare the same number of calendar days, including the partial current month.
    const days = Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
    return { start, end, today, previousStart, previousEnd: shift(previousStart, days) };
  }
  const days = range === '7 days' ? 7 : 30;
  const start = shift(end, -days);
  return { start, end, today, previousStart: shift(start, -days), previousEnd: start };
}
const round = (n: number) => Math.round(n * 100) / 100;
const delta = (current: number, previous: number) => previous ? (current - previous) / previous : current === 0 ? 0 : null;

export function aggregateDashboard(input: DashboardInput, range: DashboardRange, now = new Date(), timezone = 'Africa/Casablanca') {
  const period = dashboardPeriod(range, now, timezone);
  const dated = input.orders.map(order => ({ ...order, day: calendarDate(order.placedAt, timezone) }));
  const within = (date: string, start: string, end: string) => date >= start && date < end;
  const current = dated.filter(order => within(order.day, period.start, period.end));
  const previous = dated.filter(order => within(order.day, period.previousStart, period.previousEnd));
  const sales = current.filter(order => SALES_STATUSES.has(order.status));
  const previousSales = previous.filter(order => SALES_STATUSES.has(order.status));
  const revenue = round(sales.reduce((sum, order) => sum + order.total, 0));
  const previousRevenue = previousSales.reduce((sum, order) => sum + order.total, 0);
  const newCustomers = input.customers.filter(c => within(calendarDate(c.joinedAt, timezone), period.start, period.end)).length;
  const previousCustomers = input.customers.filter(c => within(calendarDate(c.joinedAt, timezone), period.previousStart, period.previousEnd)).length;
  const averageOrder = sales.length ? round(revenue / sales.length) : 0;
  const previousAverage = previousSales.length ? previousRevenue / previousSales.length : 0;
  const buckets: { key: string; label: string; revenue: number; orders: number }[] = [];
  if (range === '12 months') {
    const date = new Date(`${period.start}T12:00:00Z`);
    for (let i = 0; i < 12; i++) {
      buckets.push({ key: date.toISOString().slice(0, 7), label: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }), revenue: 0, orders: 0 });
      date.setUTCMonth(date.getUTCMonth() + 1);
    }
  } else {
    for (let day = period.start; day < period.end; day = shift(day, 1)) {
      buckets.push({ key: day, label: new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }), revenue: 0, orders: 0 });
    }
  }
  const bucketMap = new Map(buckets.map(bucket => [bucket.key, bucket]));
  current.forEach(order => {
    const bucket = bucketMap.get(range === '12 months' ? order.day.slice(0, 7) : order.day);
    if (bucket) { bucket.orders++; if (SALES_STATUSES.has(order.status)) bucket.revenue = round(bucket.revenue + order.total); }
  });
  const soldIds = new Set(sales.map(order => order.id));
  const soldItems = input.items.filter(item => soldIds.has(item.orderId));
  const productMap = new Map<string, { id: number | null; title: string; unitsSold: number }>();
  const categoryMap = new Map<string, number>();
  soldItems.forEach(item => {
    const key = item.productId === null ? `deleted:${item.title}` : String(item.productId);
    const product = productMap.get(key) || { id: item.productId, title: item.title, unitsSold: 0 };
    product.unitsSold += item.qty;
    productMap.set(key, product);
    const category = item.category || 'Uncategorized';
    categoryMap.set(category, (categoryMap.get(category) || 0) + item.qty);
  });
  const sortedCategories = [...categoryMap].sort((a, b) => b[1] - a[1]);
  const categories = sortedCategories.slice(0, 5).map(([label, value], i) => ({ label, value, color: COLORS[i] }));
  if (sortedCategories.length > 5) categories.push({ label: 'Other categories', value: sortedCategories.slice(5).reduce((sum, [, value]) => sum + value, 0), color: COLORS[5] });
  return {
    range, period, timezone, updatedAt: now.toISOString(),
    metrics: {
      revenue: { value: revenue, delta: delta(revenue, previousRevenue) },
      orders: { value: current.length, delta: delta(current.length, previous.length) },
      customers: { value: newCustomers, delta: delta(newCustomers, previousCustomers) },
      averageOrder: { value: averageOrder, delta: delta(averageOrder, previousAverage) },
      pending: current.filter(o => o.status === 'pending').length,
      delivered: current.filter(o => o.status === 'delivered').length,
      refunded: current.filter(o => o.status === 'refunded').length,
      unitsSold: soldItems.reduce((sum, item) => sum + item.qty, 0),
    },
    series: buckets, categories, categoryCount: sortedCategories.length,
    bestSellers: [...productMap.values()].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 5),
    recentOrders: [...current].sort((a, b) => b.placedAt.localeCompare(a.placedAt) || b.id.localeCompare(a.id)).slice(0, 6).map(order => ({ ...order, itemCount: input.items.filter(item => item.orderId === order.id).reduce((sum, item) => sum + item.qty, 0) })),
  };
}
export type DashboardSummary = ReturnType<typeof aggregateDashboard>;
export interface DashboardReviewItem {
  id: number;
  productId: number;
  productTitle: string;
  author: string;
  authorEmail: string;
  rating: number;
  title: string;
  body: string;
  status: 'approved' | 'pending' | 'rejected';
  verifiedPurchase: boolean;
  helpful: number;
  createdAt: string;
}

export interface DashboardData extends DashboardSummary {
  currency: string; locale: string; stockThreshold: number;
  lowStock: { id: number; title: string; sku: string; image: string; stock: number }[];
  activity: { id: number; title: string; body: string; at: string; href: string | null }[];
  reviews: {
    pendingCount: number;
    approvedCount: number;
    rejectedCount: number;
    totalCount: number;
    recent: DashboardReviewItem[];
  };
}
