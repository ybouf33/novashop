// Run with: node --test tests/ameex.test.cjs
// Isolated SQLite database and mocked network: never creates a real parcel.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'novashop-ameex-test-'));
process.env.DB_PATH = path.join(folder, 'test.db');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return originalResolve.call(this, request.startsWith('@/') ? path.join(root, request.slice(2)) : request, ...args);
};
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (module, filename) => {
    const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { fileName: filename, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
    module._compile(result.outputText, filename);
  };
}
const { getDb } = require('../lib/db/index.ts');
const queries = require('../lib/db/queries.ts');
const service = require('../lib/ameex/service.ts');
const { requestAmeex, parcelCode } = require('../lib/ameex/client.ts');
const db = getDb();
db.prepare("INSERT INTO products(slug,title,category,category_group,brand,price,created_at,stock) VALUES('ameex-test','Test product','Test','Test','Test',123.5,'2026-10-12',100)").run();
db.prepare('INSERT OR IGNORE INTO store_settings(id) VALUES(1)').run();
service.saveSettings({ apiId: '12345', apiKey: 'secret-test-key', enabled: true });
db.prepare("UPDATE store_settings SET currency='MAD'").run();
let addCalls = 0;
let mode = 'success';
let sent;
const originalFetch = global.fetch;
global.fetch = async (url, options) => {
  assert.equal(options.headers['C-Api-Key'], 'secret-test-key');
  if (url.endsWith('/Cities')) return Response.json({ login: 'success', api: { type: 'success', cities: { 1: { id: 1, name: 'Marrakech' } } } });
  assert.ok(url.endsWith('/Parcels/Action/Type/Add'));
  addCalls++;
  sent = new URLSearchParams(options.body);
  if (mode === 'timeout') throw new Error('network timeout');
  if (mode === 'rejected') return Response.json({ login: 'success', api: { type: 'error', msg: 'Invalid phone' } });
  if (mode === 'unknown') return Response.json({ login: 'success', api: { type: 'success' } });
  await new Promise(resolve => setTimeout(resolve, 15));
  return Response.json({ login: 'success', api: { type: 'success', data: { code: `AMEEX-${addCalls}` } } });
};
function order(id, payment = 'Cash on Delivery', city = 'Marrakech') {
  db.prepare(`INSERT INTO orders(id,customer_name,customer_email,customer_phone,placed_at,total,payment_method,shipping_address) VALUES(?,?,?,?,?,?,?,?)`).run(id, 'Test Receiver', 'test@example.com', '0600000000', '2026-10-12', 123.5, payment, JSON.stringify(['Test Receiver', '12 Test Street', city, 'Morocco']));
  const product = db.prepare('SELECT id FROM products LIMIT 1').get();
  db.prepare('INSERT INTO order_items(order_id,product_id,title,price,qty) VALUES(?,?,?,?,?)').run(id, product.id, 'Test product', 123.5, 1);
  return product.id;
}

test('Ameex acceptance and duplicate protection', async () => {
  const product = order('AMEEX-TEST-1');
  db.prepare('UPDATE products SET stock=100 WHERE id=?').run(product);
  const before = addCalls;
  const results = await Promise.allSettled([service.acceptWithAmeex('AMEEX-TEST-1'), service.acceptWithAmeex('AMEEX-TEST-1')]);
  assert.equal(results.filter(r => r.status === 'fulfilled' && r.value.ok).length, 1);
  assert.equal(addCalls - before, 1);
  assert.equal(db.prepare('SELECT stock FROM products WHERE id=?').get(product).stock, 99);
  const saved = queries.getOrder('AMEEX-TEST-1');
  assert.equal(saved.status, 'processing');
  assert.equal(saved.carrier, 'Ameex');
  assert.equal(saved.trackingNumber, service.getParcel(saved.id).code);
  assert.equal(sent.get('type'), 'SIMPLE');
  assert.equal(sent.get('city'), '1');
  assert.equal(sent.get('cod'), '123.50');
  assert.equal(sent.get('receiver'), 'Test Receiver');
  assert.equal(sent.get('phone'), '0600000000');
  assert.equal(sent.get('order_num'), saved.id);
  assert.match(sent.get('product'), /Test product/);
  assert.equal((await service.acceptWithAmeex(saved.id)).ok, false);
  assert.equal(addCalls - before, 1);
});
test('prepaid order sends zero COD', async () => {
  order('AMEEX-TEST-2', 'Credit Card');
  assert.equal((await service.acceptWithAmeex('AMEEX-TEST-2')).ok, true);
  assert.equal(sent.get('cod'), '0.00');
});
test('API rejection leaves stock and order pending, and permits a corrected retry', async () => {
  const product = order('AMEEX-TEST-3');
  const stock = db.prepare('SELECT stock FROM products WHERE id=?').get(product).stock;
  mode = 'rejected';
  await assert.rejects(service.acceptWithAmeex('AMEEX-TEST-3'), /Invalid phone/);
  assert.equal(queries.getOrder('AMEEX-TEST-3').status, 'pending');
  assert.equal(service.getParcel('AMEEX-TEST-3').state, 'failed');
  assert.equal(db.prepare('SELECT stock FROM products WHERE id=?').get(product).stock, stock);
  mode = 'success';
  assert.equal((await service.acceptWithAmeex('AMEEX-TEST-3')).ok, true);
});
test('timeout blocks further submissions even if the integration is disabled', async () => {
  order('AMEEX-TEST-4'); mode = 'timeout';
  await assert.rejects(service.acceptWithAmeex('AMEEX-TEST-4'), /did not respond/);
  assert.equal(service.getParcel('AMEEX-TEST-4').state, 'uncertain');
  const before = addCalls;
  service.saveSettings({ apiId: '12345', enabled: false });
  await assert.rejects(service.acceptWithAmeex('AMEEX-TEST-4'), /needs verification/);
  assert.equal(addCalls, before);
  service.saveSettings({ apiId: '12345', enabled: true }); mode = 'success';
});
test('missing city, non-MAD collection and missing response code never silently accept', async () => {
  order('AMEEX-TEST-5', 'Cash on Delivery', 'Unknown city');
  const before = addCalls;
  await assert.rejects(service.acceptWithAmeex('AMEEX-TEST-5'), /delivery city/);
  assert.equal(addCalls, before);
  service.saveParcelDetails('AMEEX-TEST-5', '1', 'Call first');
  db.prepare("UPDATE store_settings SET currency='USD'").run();
  await assert.rejects(service.acceptWithAmeex('AMEEX-TEST-5'), /collects MAD/);
  assert.equal(addCalls, before);
  db.prepare("UPDATE store_settings SET currency='MAD'").run();
  mode = 'unknown';
  await assert.rejects(service.acceptWithAmeex('AMEEX-TEST-5'), /no recognized parcel code/);
  assert.equal(service.getParcel('AMEEX-TEST-5').state, 'uncertain');
  assert.equal(sent.get('comment'), 'Call first');
  assert.equal(queries.getOrder('AMEEX-TEST-5').status, 'pending'); mode = 'success';
});
test('public settings never return the key and blank saves preserve it', () => {
  service.saveSettings({ apiId: '12345', apiKey: '', enabled: true });
  assert.equal(service.credentials().apiKey, 'secret-test-key');
  assert.equal(JSON.stringify(service.publicSettings()).includes('secret-test-key'), false);
});
test('linked status requires a successful check and failed new credentials preserve the working key', async () => {
  assert.equal(service.publicSettings().linked, false);
  const verified = await service.saveAndVerifySettings({ apiId: '12345', apiKey: '', enabled: true });
  assert.equal(verified.linked, true);
  assert.ok(verified.checkedAt);
  assert.equal(verified.apiKey, undefined);
  const mock = global.fetch;
  global.fetch = async () => Response.json({ login: 'error', api: { type: 'error', msg: 'Invalid key' } });
  try {
    await assert.rejects(service.saveAndVerifySettings({ apiId: '12345', apiKey: 'invalid-new-key', enabled: true }), /Invalid key/);
    assert.equal(service.credentials().apiKey, 'secret-test-key');
    assert.equal(service.publicSettings().linked, true);
    const checked = await service.checkConnection();
    assert.equal(checked.linked, false);
    assert.equal(checked.connectionError, 'Invalid key');
    // Disabling remains available without a successful network request.
    await service.saveAndVerifySettings({ apiId: '12345', enabled: false });
    assert.equal(service.credentials().enabled, false);
  } finally { global.fetch = mock; service.saveSettings({ apiId: '12345', enabled: true }); }
});
test('reconciliation rejects the wrong order and reuses a verified existing parcel', async () => {
  const mock = global.fetch;
  global.fetch = async () => Response.json({ login: 'success', api: { type: 'success', parcels: { 'SBX-EXISTING': { code: 'SBX-EXISTING', order_num: 'WRONG-ORDER' } } } });
  await assert.rejects(service.linkParcel('AMEEX-TEST-4', 'SBX-EXISTING'), /does not match/);
  global.fetch = async () => Response.json({ login: 'success', api: { type: 'success', parcels: { 'SBX-EXISTING': { code: 'SBX-EXISTING', order_num: 'AMEEX-TEST-4' } } } });
  try {
    await service.linkParcel('AMEEX-TEST-4', 'SBX-EXISTING');
    const before = addCalls;
    assert.equal((await service.acceptWithAmeex('AMEEX-TEST-4')).ok, true);
    assert.equal(addCalls, before);
    assert.equal(queries.getOrder('AMEEX-TEST-4').trackingNumber, 'SBX-EXISTING');
  } finally { global.fetch = mock; }
});
test('verified retry is blocked while a request may still be active', async () => {
  assert.throws(() => service.allowVerifiedRetry('AMEEX-TEST-5'), /one minute/);
  db.prepare('UPDATE ameex_parcels SET updated_at=? WHERE order_id=?').run('2020-01-01T00:00:00.000Z', 'AMEEX-TEST-5');
  service.allowVerifiedRetry('AMEEX-TEST-5');
  assert.equal((await service.acceptWithAmeex('AMEEX-TEST-5')).ok, true);
});
test('generic success codes are not mistaken for parcel identifiers', () => {
  assert.equal(parcelCode({ code: 'success' }), '');
  assert.equal(parcelCode({ type: 'success', data: { code: 'SBX-05BE42EB' }, sandbox: 1 }), 'SBX-05BE42EB');
  assert.equal(parcelCode({ data: { parcel_code: 'AMEEX-12345' } }), 'AMEEX-12345');
});
test('read requests use headers and bulk requests use encoded form bodies', async () => {
  const mock = global.fetch;
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.ameex.app/customer/Delivery/Parcels/MassInfo');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['C-Api-Id'], '12345');
    assert.equal(new URLSearchParams(options.body).get('codes'), 'AA1234,BB1234');
    return Response.json({ login: 'success', api: { type: 'success', data: [] } });
  };
  try { await requestAmeex(service.credentials(), 'Parcels/MassInfo', { codes: 'AA1234,BB1234' }); }
  finally { global.fetch = mock; }
});
test('customer tracking resolves the exact saved parcel, caches safely and marks failures stale', async () => {
  const { withOrderTracking, trackingForCodes } = require('../lib/ameex/order-tracking.ts');
  const original = queries.getOrder('AMEEX-TEST-1');
  const code = service.getParcel(original.id).code;
  const mock = global.fetch;
  let requests = 0;
  global.fetch = async (url) => {
    requests++;
    assert.equal(url, `https://api.ameex.app/customer/Delivery/Parcels/Tracking/ParcelCode/${code}`);
    return Response.json({ login: 'success', api: { type: 'success', tracking: [{ statut: 'DELIVERED', statut_name: 'Livré', sorting_time: 1791807407, time_str: '2026-10-12 12:16', comment: 'Internal courier note' }] } });
  };
  try {
    const result = await withOrderTracking(original);
    assert.equal(result.ameexTracking.code, code);
    assert.equal(result.status, 'delivered');
    assert.equal(result.ameexTracking.events[0].comment, '');
    assert.equal(queries.getOrder(original.id).status, 'processing');
    await withOrderTracking(original);
    assert.equal(requests, 1);
    await withOrderTracking(original, true);
    assert.equal(requests, 2, 'Explicit tracking refresh must recheck Ameex');
    const { orderStatusView } = require('../lib/ameex/order-status.ts');
    assert.equal(orderStatusView(result).label, 'Delivered');
    assert.equal(orderStatusView(result).filterStatus, 'delivered');
    assert.equal(orderStatusView(original).filterStatus, 'processing');
    global.fetch = async () => { throw new Error('offline'); };
    const [stale] = await trackingForCodes([code], true);
    assert.equal(stale.stale, true);
    assert.equal(stale.status, 'DELIVERED');
    assert.ok(stale.error);
    assert.match(orderStatusView({ ...original, ameexTracking: stale }).label, /last saved/);
  } finally { global.fetch = mock; }
});
test('legacy carrier code must belong to this order before customer tracking is fetched', async () => {
  const { withOrderTracking } = require('../lib/ameex/order-tracking.ts');
  order('AMEEX-LEGACY');
  db.prepare("UPDATE orders SET carrier='Ameex',tracking_number='SBX-OTHER',status='processing' WHERE id='AMEEX-LEGACY'").run();
  const mock = global.fetch;
  let requests = 0;
  global.fetch = async (url) => {
    requests++;
    assert.ok(url.endsWith('/Parcels/MassInfo'));
    return Response.json({ login: 'success', api: { type: 'success', parcels: { 'SBX-OTHER': { code: 'SBX-OTHER', order_num: 'SOMEONE-ELSE' } } } });
  };
  try {
    const result = await withOrderTracking(queries.getOrder('AMEEX-LEGACY'));
    assert.equal(result.ameexTracking.status, 'UNAVAILABLE');
    assert.equal(result.status, 'processing');
    assert.equal(requests, 1);
  } finally { global.fetch = mock; }
});
test('authenticated Cities without a type verifies credentials; ambiguous mutations stay blocked', async () => {
  const previousFetch = global.fetch;
  try {
    global.fetch = async () => Response.json({ login: 'success', api: { cities: { 1: { id: 1, name: 'Marrakech' } } } });
    assert.equal((await service.checkConnection()).linked, true);
    await assert.rejects(requestAmeex(service.credentials(), 'Parcels/Action/Type/Add', {}), error => error.uncertain === true);
    for (const payload of [
      { login: 'success', api: {} },
      { login: 'success', api: { cities: {} } },
      { login: 'error', api: { cities: { 1: { id: 1, name: 'Marrakech' } } } },
      { login: 'success', api: { type: 'error', cities: { 1: { id: 1, name: 'Marrakech' } } } },
    ]) {
      global.fetch = async () => Response.json(payload);
      assert.equal((await service.checkConnection()).linked, false);
    }
  } finally { global.fetch = previousFetch; }
});

test('sender configuration and per-parcel sender override are sent to Ameex', async () => {
  service.saveSettings({ apiId: '12345', apiKey: 'secret-test-key', enabled: true, sender: 'Global Brand' });
  assert.equal(service.credentials().sender, 'Global Brand');
  assert.equal(service.publicSettings().sender, 'Global Brand');

  order('AMEEX-SENDER-1');
  assert.equal((await service.acceptWithAmeex('AMEEX-SENDER-1')).ok, true);
  assert.equal(sent.get('sender'), 'Global Brand');
  assert.equal(sent.get('expediteur'), 'Global Brand');

  order('AMEEX-SENDER-2');
  service.saveParcelDetails('AMEEX-SENDER-2', '1', 'Specific courier note', 'Custom Store Profile');
  assert.equal((await service.acceptWithAmeex('AMEEX-SENDER-2')).ok, true);
  assert.equal(sent.get('sender'), 'Custom Store Profile');
  assert.equal(sent.get('expediteur'), 'Custom Store Profile');
});

after(() => { global.fetch = originalFetch; db.close(); globalThis.__novashopDb = null; fs.rmSync(folder, { recursive: true, force: true }); });
