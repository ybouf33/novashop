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
  orderWithAddress(id, ['Test Receiver', '12 Test Street', city, 'Morocco'], payment);
  const product = db.prepare('SELECT id FROM products LIMIT 1').get();
  return product.id;
}
function orderWithAddress(id, addressLines, payment = 'Cash on Delivery') {
  db.prepare(`INSERT INTO orders(id,customer_name,customer_email,customer_phone,placed_at,total,payment_method,shipping_address) VALUES(?,?,?,?,?,?,?,?)`).run(id, 'Test Receiver', 'test@example.com', '0600000000', '2026-10-12', 123.5, payment, JSON.stringify(addressLines));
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
  assert.equal(sent.get('business'), '12345', 'the business/account id selects the expéditeur');
  assert.equal(sent.get('sender'), 'Global Brand');
  assert.equal(sent.get('expediteur'), 'Global Brand');

  order('AMEEX-SENDER-2');
  service.saveParcelDetails('AMEEX-SENDER-2', '1', 'Specific courier note', 'Custom Store Profile');
  assert.equal((await service.acceptWithAmeex('AMEEX-SENDER-2')).ok, true);
  assert.equal(sent.get('business'), '12345');
  assert.equal(sent.get('sender'), 'Custom Store Profile');
  assert.equal(sent.get('expediteur'), 'Custom Store Profile');
});

test('addresses name several cities or carry a postal code and still resolve', () => {
  const { resolveCity } = require('../lib/ameex/service.ts');
  const cities = [
    { id: '1', name: 'Marrakech' }, { id: '16', name: 'Oujda' }, { id: '80', name: 'Al Hoceima' },
    { id: '84', name: 'Imzouren' }, { id: '475', name: 'Sidi Rahal-marrakech' }, { id: '533', name: 'AIN SFA-OUJDA' },
  ];
  // A postal code after the city name.
  assert.equal(resolveCity(['Alaa Modar', 'LOT AMINE MILK N 18', 'Oujda, 60000', 'Morocco'], cities), '16');
  // A commune and its province both match: the more specific, later line wins.
  assert.equal(resolveCity(['Mohamad amin Asaidi', 'Imzouren', 'Al Hoceima', 'Morocco'], cities), '80');
  // Punctuation inside a line is not an obstacle, and a longer city name beats a shorter one.
  assert.equal(resolveCity(['Tester', 'Sidi Rahal Marrakech', 'Morocco'], cities), '475');
  assert.equal(resolveCity(['Tester', 'abwab marrakech', 'Marrakech', 'Morocco'], cities), '1');
  assert.equal(resolveCity(['Tester', 'Somewhere unknown', 'Morocco'], cities), '');
});
test('an address naming a commune and its province is accepted without a manual city', async () => {
  const base = global.fetch;
  global.fetch = async (url, options) => {
    if (String(url).endsWith('/Cities')) return Response.json({ login: 'success', api: { type: 'success', cities: { 1: { id: 1, name: 'Marrakech' }, 80: { id: 80, name: 'Al Hoceima' }, 84: { id: 84, name: 'Imzouren' } } } });
    return base(url, options);
  };
  try {
    orderWithAddress('AMEEX-CITY-1', ['Mohamad amin Asaidi', 'Imzouren ', 'Al Hoceima', 'Morocco']);
    assert.equal((await service.acceptWithAmeex('AMEEX-CITY-1')).ok, true);
    assert.equal(sent.get('city'), '80');
    assert.equal(service.getParcel('AMEEX-CITY-1').state, 'created');
  } finally { global.fetch = base; }
});
test('a saved parcel code that Ameex no longer has is created again on acceptance', async () => {
  order('AMEEX-STALE-1');
  db.prepare("UPDATE orders SET carrier='Ameex',tracking_number='SBX-GONE1' WHERE id='AMEEX-STALE-1'").run();
  db.prepare("INSERT INTO ameex_parcels(order_id,city,code,state,updated_at) VALUES('AMEEX-STALE-1','1','SBX-GONE1','created','2026-10-12T00:00:00.000Z')").run();
  const base = global.fetch;
  global.fetch = async (url, options) => {
    if (String(url).endsWith('/Parcels/MassInfo')) return Response.json({ login: 'success', api: { type: 'success', parcels: {} } });
    return base(url, options);
  };
  const before = addCalls;
  try {
    assert.equal((await service.acceptWithAmeex('AMEEX-STALE-1')).ok, true);
    assert.equal(addCalls - before, 1, 'A parcel Ameex lost must be created again');
    const saved = queries.getOrder('AMEEX-STALE-1');
    assert.equal(saved.status, 'processing');
    assert.equal(saved.trackingNumber, service.getParcel('AMEEX-STALE-1').code);
    assert.notEqual(saved.trackingNumber, 'SBX-GONE1');
  } finally { global.fetch = base; }
});
test('a saved code belonging to another order blocks acceptance instead of duplicating it', async () => {
  order('AMEEX-MISMATCH-1');
  db.prepare("UPDATE orders SET carrier='Ameex',tracking_number='SBX-OTHER1' WHERE id='AMEEX-MISMATCH-1'").run();
  db.prepare("INSERT INTO ameex_parcels(order_id,city,code,state,updated_at) VALUES('AMEEX-MISMATCH-1','1','SBX-OTHER1','created','2026-10-12T00:00:00.000Z')").run();
  const base = global.fetch;
  global.fetch = async (url, options) => {
    if (String(url).endsWith('/Parcels/MassInfo')) return Response.json({ login: 'success', api: { type: 'success', parcels: { 'SBX-OTHER1': { code: 'SBX-OTHER1', order_num: 'SOMEONE-ELSE' } } } });
    return base(url, options);
  };
  const before = addCalls;
  try {
    await assert.rejects(service.acceptWithAmeex('AMEEX-MISMATCH-1'), /belongs to another order/);
    assert.equal(addCalls, before);
    assert.equal(queries.getOrder('AMEEX-MISMATCH-1').status, 'pending');
  } finally { global.fetch = base; }
});
test('a verified existing parcel is reused and an unreachable check never duplicates it', async () => {
  order('AMEEX-KEPT-1');
  db.prepare("UPDATE orders SET carrier='Ameex',tracking_number='SBX-KEEP1' WHERE id='AMEEX-KEPT-1'").run();
  db.prepare("INSERT INTO ameex_parcels(order_id,city,code,state,updated_at) VALUES('AMEEX-KEPT-1','1','SBX-KEEP1','created','2026-10-12T00:00:00.000Z')").run();
  order('AMEEX-KEPT-2');
  db.prepare("UPDATE orders SET carrier='Ameex',tracking_number='SBX-KEEP2' WHERE id='AMEEX-KEPT-2'").run();
  db.prepare("INSERT INTO ameex_parcels(order_id,city,code,state,updated_at) VALUES('AMEEX-KEPT-2','1','SBX-KEEP2','created','2026-10-12T00:00:00.000Z')").run();
  const base = global.fetch;
  const before = addCalls;
  try {
    global.fetch = async (url, options) => {
      if (String(url).endsWith('/Parcels/MassInfo')) return Response.json({ login: 'success', api: { type: 'success', parcels: { 'SBX-KEEP1': { code: 'SBX-KEEP1', order_num: 'AMEEX-KEPT-1' } } } });
      return base(url, options);
    };
    assert.equal((await service.acceptWithAmeex('AMEEX-KEPT-1')).ok, true);
    assert.equal(queries.getOrder('AMEEX-KEPT-1').trackingNumber, 'SBX-KEEP1');

    global.fetch = async (url, options) => {
      if (String(url).endsWith('/Parcels/MassInfo')) throw new Error('offline');
      return base(url, options);
    };
    assert.equal((await service.acceptWithAmeex('AMEEX-KEPT-2')).ok, true);
    assert.equal(queries.getOrder('AMEEX-KEPT-2').trackingNumber, 'SBX-KEEP2');
  } finally { global.fetch = base; }
  assert.equal(addCalls, before);
});

test('the live parcel list reports what Ameex says instead of looking empty', async () => {
  const { fetchAllParcelsFromApi } = require('../lib/ameex/order-tracking.ts');
  const base = global.fetch;
  try {
    global.fetch = async () => Response.json({ login: 'success', api: { type: 'error', msg: 'This endpoint is not available in the sandbox.' } });
    const listed = await fetchAllParcelsFromApi();
    assert.equal(listed.parcels.length, 0);
    assert.match(listed.error, /not available in the sandbox/);

    global.fetch = async () => Response.json({ login: 'error', api: { type: 'error', msg: 'Invalid key secret-test-key for 12345' } });
    const rejected = await fetchAllParcelsFromApi();
    assert.equal(rejected.parcels.length, 0);
    assert.equal(rejected.error.includes('secret-test-key'), false, 'the API key must never be echoed back');
    assert.equal(rejected.error.includes('12345'), false, 'the API id must never be echoed back');

    global.fetch = async () => { throw new Error('offline'); };
    assert.match((await fetchAllParcelsFromApi()).error, /did not respond/);
  } finally { global.fetch = base; }
});
test('the live parcel list imports every row Ameex returns and stops at the total', async () => {
  const { fetchAllParcelsFromApi } = require('../lib/ameex/order-tracking.ts');
  const base = global.fetch;
  let calls = 0;
  try {
    global.fetch = async (url, options) => {
      calls++;
      assert.equal(url, 'https://api.ameex.app/customer/Delivery/Parcels/Json');
      const form = new URLSearchParams(options.body);
      assert.equal(form.get('all_data'), '1');
      const rows = Number(form.get('start')) === 0
        ? [
            { code: 'SBX-AAAA1111', statut: 1, statut_name: 'Nouveau Colis', receiver: 'A', order_num: 'NS-LIST-1', cod: '290.00' },
            { colis_code: 'SBX-BBBB2222', status: '10', destinataire: 'B', commande: 'NS-LIST-2' },
          ]
        : [];
      return Response.json({ login: 'success', api: { type: 'success', data: rows, recordsTotal: 2, recordsFiltered: 2 } });
    };
    const listed = await fetchAllParcelsFromApi();
    assert.equal(listed.error, '');
    assert.equal(listed.parcels.length, 2);
    const first = listed.parcels.find(p => p.code === 'SBX-AAAA1111');
    assert.equal(first.statut, '1');
    assert.equal(first.statut_name, 'Nouveau Colis');
    assert.equal(first.cod, '290.00');
    const second = listed.parcels.find(p => p.code === 'SBX-BBBB2222');
    assert.equal(second.statut, '10');
    assert.equal(second.receiver, 'B');
    assert.equal(second.order_num, 'NS-LIST-2');
    assert.equal(calls, 1, 'recordsTotal was reached, so no extra page is requested');
  } finally { global.fetch = base; }
});

test('the production parcel list answers in the old DataTables shape and is accepted', async () => {
  const { fetchAllParcelsFromApi } = require('../lib/ameex/order-tracking.ts');
  const base = global.fetch;
  let calls = 0;
  try {
    // An empty production account: raw DataTables body, no login/api wrapper.
    global.fetch = async (url, options) => {
      calls++;
      const form = new URLSearchParams(options.body);
      return Response.json({ draw: 0, iTotalRecords: 2, iTotalDisplayRecords: '2', aaData: Number(form.get('start')) === 0
        ? [
            { DT_RowId: 'row_1', code: 'MRK0824B2LP5041691', statut: '3', statut_name: 'En ramassage', receiver: 'Chef', cod: '450', order_num: 'NS-0001', city_name: 'Rabat' },
            { DT_RowId: 'row_2', colis_code: 'MRK0824B2LP5041692', statut: '10', destinataire: 'Amal', commande: 'NS-0002' },
          ]
        : [] });
    };
    const listed = await fetchAllParcelsFromApi();
    assert.equal(listed.error, '');
    assert.equal(listed.pages, 1, 'the declared total was reached, so no extra page is requested');
    assert.equal(calls, 1, 'the declared total was reached, so no extra page is requested');
    assert.equal(listed.parcels.length, 2);
    assert.equal(listed.parcels.find(p => p.code === 'MRK0824B2LP5041691').statut_name, 'En ramassage');
    assert.equal(listed.parcels.find(p => p.code === 'MRK0824B2LP5041692').order_num, 'NS-0002');

    // A production body whose columns carry no parcel code at all must say so.
    global.fetch = async () => Response.json({ draw: 0, iTotalRecords: 1, iTotalDisplayRecords: '1', aaData: [{ DT_RowId: 'row_1', note: 'mystery row' }] });
    const unreadable = await fetchAllParcelsFromApi();
    assert.equal(unreadable.parcels.length, 0);
    assert.match(unreadable.error, /columns this store cannot read/);
    assert.match(unreadable.error, /DT_RowId.*note|note.*DT_RowId/);
  } finally { global.fetch = base; }
});

test('parcel list statuses map onto the shared status colors', () => {
  const { parcelStatutTone } = require('../lib/ameex/tracking.ts');
  assert.equal(parcelStatutTone('DELIVERED', ''), 'emerald', 'Ameex status keys map directly');
  assert.equal(parcelStatutTone('NEW_PARCEL', ''), 'purple');
  assert.equal(parcelStatutTone('RETURNED', ''), 'rose');
  assert.equal(parcelStatutTone('PICKED_UP', ''), 'sky');
  assert.equal(parcelStatutTone('10', 'Livré'), 'emerald', 'the numeric delivered code is green');
  assert.equal(parcelStatutTone('', 'Livré'), 'emerald');
  assert.equal(parcelStatutTone('1', ''), 'purple', 'new parcels use the new-parcel tone');
  assert.equal(parcelStatutTone('9', 'Retourné'), 'rose', 'returns are red');
  assert.equal(parcelStatutTone('11', 'Annulé'), 'rose');
  assert.equal(parcelStatutTone('3', 'En ramassage'), 'sky', 'anything else is in transit');
  assert.equal(parcelStatutTone('', ''), 'slate', 'no status is neutral');
});

after(() => { global.fetch = originalFetch; db.close(); globalThis.__novashopDb = null; fs.rmSync(folder, { recursive: true, force: true }); });
