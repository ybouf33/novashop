import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { getDb } from '@/lib/db';
import { getDashboardReviewsSummary } from '@/lib/db/queries';
import { aggregateDashboard, calendarDate, type DashboardData, type DashboardInput, type DashboardRange } from '@/lib/admin/dashboard-data';
import { formatNotificationText } from '@/lib/format';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  const range = new URL(request.url).searchParams.get('range') || '30 days';
  if (!['7 days', '30 days', '12 months'].includes(range)) return NextResponse.json({ error: 'Choose a supported date range.' }, { status: 400 });
  try {
    const db = getDb();
    if (!db.prepare('SELECT 1 AS ready').get()) throw new Error('Database unavailable');
    const settings = db.prepare('SELECT currency,locale,timezone,stock_threshold FROM store_settings WHERE id=1').get() as { currency: string; locale: string; timezone: string; stock_threshold: number } | undefined;
    const currency = settings?.currency || 'MAD';
    const locale = settings?.locale || 'en-US';
    let timezone = settings?.timezone || 'Africa/Casablanca';
    try { new Intl.DateTimeFormat('en', { timeZone: timezone }).format(); } catch { timezone = 'Africa/Casablanca'; }
    const orders = db.prepare('SELECT id,status,placed_at AS placedAt,total,customer_name AS customerName FROM orders').all() as DashboardInput['orders'];
    const items = db.prepare(`SELECT i.order_id AS orderId,p.id AS productId,i.title,COALESCE(NULLIF(p.category_group,''),NULLIF(p.category,''),'Uncategorized') AS category,i.qty FROM order_items i LEFT JOIN products p ON p.id=i.product_id`).all() as DashboardInput['items'];
    const customers = db.prepare('SELECT joined_at AS joinedAt FROM customers').all() as DashboardInput['customers'];
    const summary = aggregateDashboard({ orders, items, customers }, range as DashboardRange, new Date(), timezone);
    const stockThreshold = settings?.stock_threshold ?? 20;
    const lowStock = db.prepare("SELECT id,title,sku,image,stock FROM products WHERE deleted_at IS NULL AND status='active' AND stock <= ? ORDER BY stock ASC,title LIMIT 5").all(stockThreshold) as DashboardData['lowStock'];
    const activity = (db.prepare('SELECT id,title,body,at,href FROM admin_notifications ORDER BY at DESC').all() as DashboardData['activity'])
      .filter(item => { const date = calendarDate(item.at, timezone); return date >= summary.period.start && date < summary.period.end; })
      .map(item => ({ ...item, body: formatNotificationText(item.body, currency, locale) }))
      .slice(0, 6);
    const reviews = getDashboardReviewsSummary(5);
    return NextResponse.json({ dashboard: { ...summary, currency, locale, stockThreshold, lowStock, activity, reviews } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load dashboard statistics. Please try again.' }, { status: 500 });
  }
}
