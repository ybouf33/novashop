import { getDb } from '@/lib/db';

export type SectionText = { title: string; body: string; button: string };
export type StoreSection = { id: number; enabled: boolean; position: number; image: string; href: string; content: Record<'en' | 'fr' | 'ar', SectionText> };
function database() {
  const db = getDb();
  const firstInstall = !db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='homepage_sections'").get();
  db.exec(`CREATE TABLE IF NOT EXISTS homepage_sections (id INTEGER PRIMARY KEY AUTOINCREMENT, enabled INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL DEFAULT 0, image TEXT NOT NULL DEFAULT '', href TEXT NOT NULL DEFAULT '/products', content TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL COLLATE NOCASE UNIQUE, locale TEXT NOT NULL, subscribed_at TEXT NOT NULL);`);
  if (firstInstall) db.prepare('INSERT INTO homepage_sections(enabled,position,image,href,content) VALUES(1,0,?,?,?)').run('', '/products', JSON.stringify({
    en: { title: 'Build your setup', body: 'Explore keyboards, mice and controllers to make your space your own.', button: 'Explore the collection' },
    fr: { title: 'Créez votre setup', body: 'Découvrez nos claviers, souris et manettes pour créer un espace qui vous ressemble.', button: 'Découvrir la collection' },
    ar: { title: 'جهّز ركنك الخاص', body: 'اكتشف لوحات المفاتيح والفأرات وأذرع التحكم لتجهيز مساحة تناسبك.', button: 'اكتشف المجموعة' },
  }));
  return db;
}
export function listStoreSections(onlyVisible = false): StoreSection[] {
  return database().prepare(`SELECT * FROM homepage_sections ${onlyVisible ? 'WHERE enabled=1' : ''} ORDER BY position,id`).all().map((row: Record<string, unknown>) => ({ id: Number(row.id), enabled: !!row.enabled, position: Number(row.position), image: String(row.image), href: String(row.href), content: JSON.parse(String(row.content)) }));
}
function text(value: unknown, max: number) {
  if (typeof value !== 'string' || value.length > max) throw new Error('Text is missing or too long.');
  return value.trim();
}
export function safeStoreUrl(value: string) {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//') && !/[\\\s]/.test(value)) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}
export function saveStoreSection(input: StoreSection) {
  const image = text(input.image, 2000), href = text(input.href, 2000);
  if (!safeStoreUrl(image) || !safeStoreUrl(href)) throw new Error('Use a store path or a secure https:// URL.');
  if (typeof input.enabled !== 'boolean' || !Number.isInteger(input.position) || Math.abs(input.position) > 10000) throw new Error('Invalid visibility or position.');
  const content = Object.fromEntries(['en', 'fr', 'ar'].map(locale => {
    const entry = input.content?.[locale as keyof StoreSection['content']];
    return [locale, { title: text(entry?.title, 160), body: text(entry?.body, 1500), button: text(entry?.button, 80) }];
  }));
  if (!content.en.title) throw new Error('Add an English title as the fallback for other languages.');
  const args = [Number(input.enabled), input.position, image, href, JSON.stringify(content)];
  const db = database();
  if (input.id) {
    if (!Number.isSafeInteger(input.id) || !db.prepare('UPDATE homepage_sections SET enabled=?,position=?,image=?,href=?,content=? WHERE id=?').run(...args, input.id).changes) throw new Error('Section not found.');
  } else db.prepare('INSERT INTO homepage_sections(enabled,position,image,href,content) VALUES(?,?,?,?,?)').run(...args);
}
export function deleteStoreSection(id: number) { database().prepare('DELETE FROM homepage_sections WHERE id=?').run(id); }
export function normalizeSubscriberEmail(input: unknown) {
  if (typeof input !== 'string') throw new Error('Enter a valid email address.');
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) throw new Error('Enter a valid email address.');
  return email;
}
export function subscribeEmail(input: unknown, locale: unknown) {
  const email = normalizeSubscriberEmail(input);
  database().prepare('INSERT INTO newsletter_subscribers(email,locale,subscribed_at) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING').run(email, ['en','fr','ar'].includes(String(locale)) ? String(locale) : 'en', new Date().toISOString());
}
export function listSubscribers() {
  return database().prepare('SELECT id,email,locale,subscribed_at AS subscribedAt FROM newsletter_subscribers ORDER BY subscribed_at DESC').all();
}
