const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { normalizeTracking, normalizeTrackingResponse } = require('../lib/ameex/tracking.ts');
const event = (status, time, extra = {}) => ({ statut: status, sorting_time: time, time_str: `2026-10-12 12:${time}`, ...extra });

test('latest chronological event wins even when an earlier event was delivered', () => {
  const result = normalizeTracking('CODE-1', [event('DELIVERED', 20), event('NEW_PARCEL', 10), event('WAITING_PICKUP', 30)]);
  assert.equal(result.status, 'WAITING_PICKUP');
  assert.equal(result.stage, 0);
  assert.equal(result.orderStatus, 'processing');
  assert.deepEqual(result.events.map(e => e.status), ['WAITING_PICKUP', 'DELIVERED', 'NEW_PARCEL']);
});
test('delivered, unknown and exception states never invent progress', () => {
  assert.equal(normalizeTracking('CODE-1', [event('DELIVERED', 30)]).stage, 4);
  assert.equal(normalizeTracking('CODE-1', [event('SOME_NEW_STATUS', 30, { statut_name: 'Carrier update' })]).label, 'Carrier update');
  assert.equal(normalizeTracking('CODE-1', [event('RETURNED', 30)]).stage, null);
  assert.equal(normalizeTracking('CODE-1', [event('REFUNDED', 30)]).orderStatus, undefined);
  const delayed = normalizeTracking('CODE-1', [event('DISTRIBUTION', 30, { statut_s: 'NO_ANSWER', statut_s_name: 'Pas de réponse' })]);
  assert.equal(delayed.status, 'NO_ANSWER');
  assert.equal(delayed.stage, null);
});
test('bulk tracking is joined by exact code, never by result order or another parcel', () => {
  const result = normalizeTrackingResponse({ tracking: { 'CODE-B': [event('DELIVERED', 20)], 'CODE-A': [event('PICKED_UP', 10)] } }, ['CODE-A', 'CODE-B', 'CODE-MISSING']);
  assert.equal(result[0].status, 'PICKED_UP');
  assert.equal(result[1].status, 'DELIVERED');
  assert.equal(result[2].status, 'UNAVAILABLE');
  assert.equal(result[2].stale, true);
  assert.deepEqual(result[2].events, []);
});
test('empty and malformed results are unavailable, not delivered', () => {
  for (const rows of [[], null, undefined, [{ wrong: 'value' }]]) {
    const result = normalizeTracking('CODE-1', rows);
    assert.equal(result.stage, null);
    assert.equal(result.stale, true);
  }
});
