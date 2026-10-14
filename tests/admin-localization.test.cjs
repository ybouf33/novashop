const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { adminTranslate } = require('../lib/i18n/admin/translate.ts');
const { normalizeSocialLinks, validSocialUrl, SOCIAL_PLATFORMS } = require('../lib/social-links.ts');
test('admin language translates labels while preserving merchant content and English', () => {
  assert.equal(adminTranslate('Dashboard', 'ar'), 'لوحة التحكم');
  assert.equal(adminTranslate('Dashboard', 'en'), 'Dashboard');
  assert.equal(adminTranslate('VegasTech custom product 123', 'ar'), 'VegasTech custom product 123');
  assert.equal(adminTranslate('Click &quot;Add link&quot;', 'en'), 'Click "Add link"');
});
test('social links support requested platforms and normalize blank editor rows', () => {
  for(const platform of ['Instagram','Twitter','WhatsApp','Facebook','Pinterest']) assert.ok(SOCIAL_PLATFORMS.includes(platform));
  assert.deepEqual(normalizeSocialLinks([{platform:'WhatsApp',url:' https://wa.me/212600000000 '},{platform:'Instagram',url:''}]), [{platform:'WhatsApp',url:'https://wa.me/212600000000'}]);
});
test('footer links reject unsafe schemes, credentials and invalid platforms', () => {
  for(const url of ['javascript:alert(1)','data:text/html,test','http://example.com','https://user:pass@example.com']) assert.equal(validSocialUrl(url), false);
  assert.throws(()=>normalizeSocialLinks([{platform:'Unknown',url:'https://example.com'}]));
  assert.throws(()=>normalizeSocialLinks(Array(31).fill({platform:'Instagram',url:'https://instagram.com/shop'})));
});
