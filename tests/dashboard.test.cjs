const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { aggregateDashboard, calendarDate } = require('../lib/admin/dashboard-data.ts');
const now = new Date('2026-10-12T12:00:00Z');
const empty = { orders: [], items: [], customers: [] };
const order = (id, status, placedAt, total = 100) => ({ id, status, placedAt, total, customerName: 'Test buyer' });

test('empty store reports zero, empty lists and complete real date buckets', () => {
  const report = aggregateDashboard(empty, '7 days', now);
  assert.equal(report.metrics.revenue.value, 0);
  assert.equal(report.metrics.orders.value, 0);
  assert.equal(report.series.length, 7);
  assert.equal(report.series[0].key, '2026-10-06');
  assert.equal(report.series[6].key, '2026-10-12');
  assert.deepEqual(report.recentOrders, []);
  assert.deepEqual(report.bestSellers, []);
  assert.deepEqual(report.categories, []);
});
test('sales and best sellers exclude pending, cancelled and refunded orders', () => {
  const input = {
    orders: [order('1', 'processing', '2026-10-12', 150), order('2', 'delivered', '2026-10-10', 50), order('3', 'pending', '2026-10-12', 999), order('4', 'cancelled', '2026-10-09', 999), order('5', 'refunded', '2026-10-08', 999), order('old', 'shipped', '2026-09-01', 500)],
    items: [{ orderId: '1', productId: 4, title: 'Keyboard', category: 'Keyboards', qty: 2 }, { orderId: '2', productId: 4, title: 'Keyboard', category: 'Keyboards', qty: 1 }, { orderId: '3', productId: 9, title: 'Mouse', category: 'Mice', qty: 50 }],
    customers: [{ joinedAt: '2026-10-06' }, { joinedAt: '2026-09-01' }],
  };
  const report = aggregateDashboard(input, '7 days', now);
  assert.equal(report.metrics.revenue.value, 200);
  assert.equal(report.metrics.orders.value, 5);
  assert.equal(report.metrics.averageOrder.value, 100);
  assert.equal(report.metrics.customers.value, 1);
  assert.equal(report.metrics.unitsSold, 3);
  assert.equal(report.metrics.pending, 1);
  assert.equal(report.metrics.refunded, 1);
  assert.equal(report.bestSellers[0].unitsSold, 3);
  assert.equal(report.categories[0].value, 3);
  assert.equal(report.series.reduce((sum, p) => sum + p.revenue, 0), 200);
  assert.equal(report.series.reduce((sum, p) => sum + p.orders, 0), 5);
  assert.equal(report.metrics.revenue.delta, null);
});
test('deltas compare equivalent prior periods and range changes use actual dates', () => {
  const input = { ...empty, orders: [order('current', 'shipped', '2026-10-12', 200), order('previous', 'delivered', '2026-10-01', 100), order('outside', 'delivered', '2026-08-01', 900)] };
  const weekly = aggregateDashboard(input, '7 days', now);
  assert.equal(weekly.metrics.revenue.delta, 1);
  const monthly = aggregateDashboard(input, '30 days', now);
  assert.equal(monthly.metrics.revenue.value, 300);
  assert.equal(monthly.series.length, 30);
  const yearly = aggregateDashboard(input, '12 months', now);
  assert.equal(yearly.metrics.revenue.value, 1200);
  assert.equal(yearly.series.length, 12);
  assert.equal(yearly.series[0].key, '2025-11');
  assert.equal(yearly.series.at(-1).key, '2026-10');
});
test('calendar boundaries respect store timezone and date-only orders', () => {
  assert.equal(calendarDate('2026-10-05T23:30:00Z', 'Africa/Casablanca'), '2026-10-06');
  assert.equal(calendarDate('2026-10-05', 'Africa/Casablanca'), '2026-10-05');
  const report = aggregateDashboard({ ...empty, orders: [order('included', 'processing', '2026-10-05T23:30:00Z'), order('excluded', 'processing', '2026-10-05'), order('future', 'processing', '2026-10-13')] }, '7 days', now);
  assert.equal(report.metrics.orders.value, 1);
});
test('category overflow preserves totals and unavailable products retain historical sales', () => {
  const input = { ...empty, orders: [order('1', 'delivered', '2026-10-12')], items: Array.from({ length: 8 }, (_, i) => ({ orderId: '1', productId: i === 0 ? null : i, title: `Product ${i}`, category: `Category ${i}`, qty: 1 })) };
  const report = aggregateDashboard(input, '7 days', now);
  assert.equal(report.categoryCount, 8);
  assert.equal(report.categories.length, 6);
  assert.equal(report.categories.at(-1).value, 3);
  assert.equal(report.metrics.unitsSold, 8);
  assert.equal(report.bestSellers[0].id, null);
});
