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
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'novashop-store-content-test-'));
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

const content = require('../lib/store-content.ts');
const smtp = require('../lib/smtp-profiles.ts');
const { getSmtpSettings, upsertSmtpSettings } = require('../lib/db/queries.ts');
after(() => fs.rmSync(folder, { recursive: true, force: true }));
test('newsletter normalizes and deduplicates subscriptions without rewriting the first signup', () => {
  content.subscribeEmail('  Shopper@Example.com ', 'ar');
  const first = content.listSubscribers()[0];
  content.subscribeEmail('shopper@example.com', 'fr');
  assert.equal(content.listSubscribers().length, 1);
  assert.equal(first.email, 'shopper@example.com');
  assert.equal(content.listSubscribers()[0].locale, 'ar');
  assert.equal(content.listSubscribers()[0].subscribedAt, first.subscribedAt);
  for (const value of ['', 'not-an-email', 'a@example.com,b@example.com', 'a@example.com\r\nBcc:b@example.com']) assert.throws(() => content.subscribeEmail(value, 'en'));
});
test('homepage sections persist translations, ordering and visibility; deleting the template does not recreate it', () => {
  const initial = content.listStoreSections();
  assert.equal(initial.length, 1);
  const template = initial[0];
  assert.ok(template.content.ar.title);
  content.saveStoreSection({ ...template, enabled: false, position: 4 });
  assert.equal(content.listStoreSections(true).length, 0);
  content.saveStoreSection({ ...template, id: 0, position: -1, enabled: true });
  assert.equal(content.listStoreSections()[0].position, -1);
  assert.throws(() => content.saveStoreSection({ ...template, href: 'javascript:alert(1)' }));
  assert.throws(() => content.saveStoreSection({ ...template, image: '//evil.example/a.jpg' }));
  for (const row of content.listStoreSections()) content.deleteStoreSection(row.id);
  assert.equal(content.listStoreSections().length, 0);
});
test('SMTP profiles switch credentials and never expose passwords through public results', () => {
  const first = { host: 'smtp.example.com', port: 587, user: 'support@example.com', pass: 'first-secret', fromName: 'Support', fromEmail: 'support@example.com', secure: false };
  upsertSmtpSettings(smtp.validateSmtp(first));
  smtp.saveSmtpProfile('Support');
  upsertSmtpSettings(smtp.validateSmtp({ ...first, user: 'news@example.com', fromEmail: 'news@example.com', pass: 'second-secret' }));
  smtp.saveSmtpProfile('News');
  assert.equal(smtp.listSmtpProfiles().filter(p => p.active).length, 1);
  assert.ok(!JSON.stringify(smtp.listSmtpProfiles()).includes('secret'));
  const profile = smtp.listSmtpProfiles().find(p => p.name === 'Support');
  smtp.activateSmtpProfile(profile.id);
  assert.equal(getSmtpSettings().pass, 'first-secret');
  assert.equal(smtp.maskSmtp(getSmtpSettings()).pass, '********');
  assert.equal(smtp.validateSmtp({ ...first, pass: '' }).pass, 'first-secret');
  assert.equal(smtp.validateSmtp({ ...first, pass: '********' }).pass, 'first-secret');
  assert.throws(() => smtp.validateSmtp({ ...first, port: -1 }));
  assert.throws(() => smtp.validateSmtp({ ...first, fromEmail: 'invalid' }));
  smtp.deleteSmtpProfile(profile.id);
  assert.equal(getSmtpSettings().fromEmail, 'support@example.com');
});

const managed = require('../lib/managed-pages.ts');
test('page drafts do not leak to storefront; publication is a separate snapshot', () => {
  const page = { path: '/pages/setup-guide', locale: 'en', title: 'VegasTech setup', description: 'Tech accessories', body: 'Original published copy', indexable: true };
  managed.saveManagedPage(page);
  assert.equal(managed.publishedPage(page.path, 'en'), null);
  managed.saveManagedPage(page, true);
  managed.saveManagedPage({ ...page, body: 'Unpublished edits' });
  assert.equal(managed.publishedPage(page.path, 'en').body, 'Original published copy');
  assert.equal(managed.publishedPage(page.path, 'ar').body, 'Original published copy');
  managed.saveManagedPage({ ...page, locale: 'ar', body: 'Arabic version' }, true);
  assert.equal(managed.publishedPage(page.path, 'ar').body, 'Arabic version');
  managed.unpublishPage(page.path, 'ar');
  assert.equal(managed.publishedPage(page.path, 'ar').body, 'Original published copy');
  managed.unpublishPage(page.path, 'en');
  assert.equal(managed.publishedPage(page.path, 'en'), null);
  assert.throws(() => managed.saveManagedPage({ ...page, path: '/checkout' }));
  assert.throws(() => managed.saveManagedPage({ ...page, path: '/pages/../admin' }));
  assert.throws(() => managed.saveManagedPage({ ...page, locale: 'invalid' }));
});
test('page AI endpoint requires admin access and returns validated drafts without publishing', async () => {
  const session = require('../lib/db/admin-session.ts');
  const queries = require('../lib/db/queries.ts');
  const originalSession = session.getAdminSessionUser;
  const originalSettings = queries.getStoreSettings;
  const originalFetch = global.fetch;
  const route = require('../app/api/admin/pages/generate/route.ts');
  const request = () => new Request('http://localhost/api/admin/pages/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: '/pages/ai-check', locale: 'en', idea: 'Introduce the store', context: 'VegasTech' }) });
  try {
    session.getAdminSessionUser = async () => null;
    assert.equal((await route.POST(request())).status, 401);
    session.getAdminSessionUser = async () => ({ email: 'admin@example.com' });
    queries.getStoreSettings = () => ({ aiProvider: 'openai', openaiKey: 'mock-secret', openaiModel: 'mock-model', currency: 'MAD' });
    global.fetch = async (url, options) => {
      assert.equal(url, 'https://api.openai.com/v1/chat/completions');
      assert.ok(JSON.parse(options.body).messages[1].content.includes('vegastech.store'));
      return Response.json({ choices: [{ message: { content: JSON.stringify({ title: 'About VegasTech', description: 'Tech accessories', body: '## Our store\n\nExplore our catalog.' }) } }] });
    };
    const result = await route.POST(request());
    assert.equal(result.status, 200);
    const data = await result.json();
    assert.equal(data.page.title, 'About VegasTech');
    assert.ok(!JSON.stringify(data).includes('mock-secret'));
    assert.equal(managed.publishedPage('/pages/ai-check', 'en'), null);
    global.fetch = async () => Response.json({ choices: [{ message: { content: 'not JSON' } }] });
    assert.equal((await route.POST(request())).status, 502);
  } finally {
    session.getAdminSessionUser = originalSession;
    queries.getStoreSettings = originalSettings;
    global.fetch = originalFetch;
  }
});
const mailboxes = require('../lib/mailboxes.ts');
test('function mailboxes keep separate passwords and use fallback only when unconfigured', () => {
  const base = { host: 'smtp.example.com', port: 587, user: 'reply@example.com', pass: 'reply-secret', fromName: 'VegasTech Reply', fromEmail: 'reply@example.com', secure: false };
  mailboxes.saveMailbox('auth', base);
  mailboxes.saveMailbox('support', { ...base, user: 'support@example.com', pass: 'support-secret', fromEmail: 'support@example.com' });
  mailboxes.saveMailbox('auth', { ...base, pass: '' });
  assert.equal(mailboxes.mailboxSettings('auth').pass, 'reply-secret');
  assert.equal(mailboxes.mailboxSettings('support').pass, 'support-secret');
  assert.ok(!JSON.stringify(mailboxes.publicMailboxes()).includes('secret'));
  assert.throws(() => mailboxes.saveMailbox('orders', { ...base, pass: '********' }));
  assert.deepEqual(mailboxes.mailboxSettings('orders'), getSmtpSettings());
});
test('mail delivery selects function credentials and support Reply-To without sending real email', async () => {
  const nodemailer = require('nodemailer');
  const originalTransport = nodemailer.createTransport;
  const calls = [];
  nodemailer.createTransport = options => ({ sendMail: async message => { calls.push({ options, message }); return { messageId: 'mock' }; }, close() {} });
  try {
    const { sendEmail } = require('../lib/mail.ts');
    await sendEmail({ purpose: 'auth', to: 'shopper@example.com', subject: 'Verify', body: 'Code' });
    assert.equal(calls[0].options.auth.user, 'reply@example.com');
    assert.equal(calls[0].options.auth.pass, 'reply-secret');
    assert.equal(calls[0].message.from.address, 'reply@example.com');
    assert.equal(calls[0].message.replyTo, 'support@example.com');
    await sendEmail({ purpose: 'support', to: 'support@example.com', subject: 'Contact', body: 'Help', replyTo: 'shopper@example.com' });
    assert.equal(calls[1].options.auth.pass, 'support-secret');
    assert.equal(calls[1].message.replyTo, 'shopper@example.com');
  } finally { nodemailer.createTransport = originalTransport; }
});
const productBlog = require('../lib/product-blog.ts');
test('product article validation rejects malformed output and strips AI image URLs', () => {
  const article = { title:'Product guide', excerpt:'Details', body:[{heading:'Features',paragraphs:['Real catalog details'],image:'https://untrusted.example/image.jpg'}] };
  const parsed = productBlog.parseProductArticle('```json\n'+JSON.stringify(article)+'\n```');
  assert.equal(parsed.body[0].image, undefined);
  assert.throws(()=>productBlog.validateProductArticle({...article,body:[]}));
  assert.throws(()=>productBlog.parseProductArticle('not JSON'));
});
test('product blog saves all active translations and real photos as one private draft', async () => {
  const session = require('../lib/db/admin-session.ts');
  const originalSession = session.getAdminSessionUser;
  const queries = require('../lib/db/queries.ts');
  const { getDb } = require('../lib/db/index.ts');
  getDb().prepare("INSERT INTO products(slug,title,category,category_group,brand,price,created_at,stock,image) VALUES('blog-test-product','Test keyboard','Keyboard','Electronics','Test',150,'2026-10-14',5,'/uploads/test-keyboard.jpg')").run();
  queries.upsertLanguage({code:'fr',name:'French',nativeName:'Français',dir:'ltr',currency:'MAD',active:true});
  queries.upsertLanguage({code:'ar',name:'Arabic',nativeName:'العربية',dir:'rtl',currency:'MAD',active:true});
  const product = queries.listProducts()[0];
  const languages = ['en',...queries.listLanguages().filter(l=>l.active&&l.code!=='en').map(l=>l.code)];
  const articles = Object.fromEntries(languages.map(locale=>[locale,{title:'Guide '+locale,excerpt:'Summary '+locale,body:[{heading:'Features',paragraphs:['Catalog facts'],image:'https://untrusted.example/image.jpg'}]}]));
  const route = require('../app/api/admin/blog/product/route.ts');
  const request = body=>new Request('http://localhost/api/admin/blog/product',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  try {
    session.getAdminSessionUser=async()=>({email:'admin@example.com',name:'Store team'});
    const result=await route.POST(request({productId:product.id,articles}));
    assert.equal(result.status,200);
    const {slug}=await result.json();
    assert.equal(queries.getBlogPostBySlug(slug).status,'draft');
    assert.equal(queries.getBlogPostBySlug(slug).cover,product.image);
    for(const locale of languages){const post=queries.getBlogPostBySlug(slug,locale);assert.equal(post.title,'Guide '+locale);assert.equal(post.body[0].image,product.image);}
    assert.ok(getDb().prepare('SELECT slug FROM product_blog_sources WHERE slug=?').get(slug));
    const invalid=await route.POST(request({productId:product.id,articles:{}}));
    assert.equal(invalid.status,400);
    session.getAdminSessionUser=async()=>null;
    assert.equal((await route.POST(request({productId:product.id,articles}))).status,401);
  }finally{session.getAdminSessionUser=originalSession;}
});

test('customers can register and sign in without email verification', () => {
  const { registerCustomer, signInCustomer, customerForToken } = require('../lib/db/queries.ts');
  const result = registerCustomer('Signup Test', 'signup-direct@example.com', 'Secure-test-123', '0612345678');
  assert.equal(result.ok, true);
  assert.equal(result.customer.isVerified, false);
  assert.equal(customerForToken(result.session.token).email, 'signup-direct@example.com');
  assert.equal(signInCustomer('signup-direct@example.com', 'Secure-test-123').ok, true);
  assert.equal(signInCustomer('signup-direct@example.com', 'wrong').ok, false);
});

test('plaintext choice persists independently for fallback and function mailboxes', () => {
 const boxes = require('../lib/mailboxes.ts');
 const settings = {host:'smtp.example.com',port:25,user:'contact@example.com',pass:'test-only-password',fromName:'Contact',fromEmail:'contact@example.com',secure:false,ignoreTLS:true};
 upsertSmtpSettings(smtp.validateSmtp(settings));
 assert.equal(getSmtpSettings().ignoreTLS,true);
 boxes.saveMailbox('contact',settings);
 assert.equal(boxes.mailboxSettings('contact').ignoreTLS,true);
 boxes.saveMailbox('contact',{...settings,port:587,ignoreTLS:false});
 assert.equal(boxes.mailboxSettings('contact').ignoreTLS,false);
 assert.equal(getSmtpSettings().ignoreTLS,true);
});

test('Ameex postal codes are preserved only when the response provides them', () => {
  const { citiesFromResponse } = require('../lib/ameex/client.ts');
  const cities = citiesFromResponse({ cities: [{ id: 1, name: 'Rabat', postal_code: '10000' }, { id: 2, name: 'Other city' }] });
  assert.equal(cities.find(city => city.id === '1').postalCode, '10000');
  assert.equal(cities.find(city => city.id === '2').postalCode, undefined);
});
