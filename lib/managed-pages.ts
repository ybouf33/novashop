import { getDb } from '@/lib/db';
import { getStoreSettings } from '@/lib/db/queries';
export const EDITABLE_PATHS = ['/about', '/shipping', '/returns', '/privacy', '/terms', '/careers'];
export type PageDraft = { path: string; locale: string; title: string; description: string; body: string; indexable: boolean };
export function validPagePath(path: string) { return EDITABLE_PATHS.includes(path) || /^\/pages\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path); }
function database() {
  const db = getDb();
  db.exec('CREATE TABLE IF NOT EXISTS managed_pages (path TEXT NOT NULL, locale TEXT NOT NULL, draft TEXT NOT NULL, published TEXT, updated_at TEXT NOT NULL, published_at TEXT, PRIMARY KEY(path,locale))');
  return db;
}
export function storePageContext() {
  const settings = getStoreSettings();
  const categories = getDb().prepare("SELECT DISTINCT category FROM products WHERE category <> '' LIMIT 20").all().map((row: { category: string }) => row.category);
  return `Store: VegasTech\nWebsite: https://www.vegastech.store/\nBusiness: online tech accessories store\nCatalog categories: ${categories.join(', ')}\nCurrency: ${settings?.currency || 'MAD'}\nSupport email: ${settings?.supportEmail || 'not specified'}\nSupport phone: ${settings?.supportPhone || 'not specified'}\nUse only supplied facts. Delivery deadlines, warranties, return windows, company registration and legal commitments must be supplied by the owner, not invented.`;
}
export function validatePage(input: PageDraft): PageDraft {
  if (!input || typeof input.path !== 'string' || !validPagePath(input.path) || input.path.length > 150 || !['en','fr','ar'].includes(input.locale)) throw new Error('Choose an editable page and a supported language.');
  for (const [field, max] of [['title', 160], ['description', 500], ['body', 30000]] as const) if (typeof input[field] !== 'string' || input[field].length > max) throw new Error(`Invalid ${field}.`);
  if (!input.title.trim() || !input.body.trim() || typeof input.indexable !== 'boolean') throw new Error('Add a title and page content.');
  return { path: input.path, locale: input.locale, title: input.title.trim(), description: input.description.trim(), body: input.body.trim(), indexable: input.indexable };
}
export function saveManagedPage(input: PageDraft, publish = false) {
  const page = validatePage(input); const now = new Date().toISOString(); const serialized = JSON.stringify(page);
  database().prepare(`INSERT INTO managed_pages(path,locale,draft,published,updated_at,published_at) VALUES(?,?,?,?,?,?) ON CONFLICT(path,locale) DO UPDATE SET draft=excluded.draft, updated_at=excluded.updated_at, published=CASE WHEN ? THEN excluded.published ELSE managed_pages.published END, published_at=CASE WHEN ? THEN excluded.published_at ELSE managed_pages.published_at END`).run(page.path,page.locale,serialized,publish ? serialized : null,now,publish ? now : null,Number(publish),Number(publish));
}
export function listManagedPages() {
  return database().prepare('SELECT * FROM managed_pages ORDER BY path,locale').all().map((row: Record<string, unknown>) => ({ ...JSON.parse(String(row.draft)) as PageDraft, published: !!row.published, updatedAt: String(row.updated_at), publishedAt: row.published_at ? String(row.published_at) : null }));
}
export function publishedPage(path: string, locale: string): PageDraft | null {
  const row = database().prepare("SELECT published FROM managed_pages WHERE path=? AND published IS NOT NULL AND locale IN (?, 'en') ORDER BY CASE WHEN locale=? THEN 0 ELSE 1 END LIMIT 1").get(path,locale,locale);
  return row ? JSON.parse(String(row.published)) : null;
}
export function unpublishPage(path: string, locale: string) { database().prepare('UPDATE managed_pages SET published=NULL,published_at=NULL WHERE path=? AND locale=?').run(path,locale); }
export function publishedPageEntries(): { path: string; indexable: boolean; updatedAt: string }[] {
  return database().prepare('SELECT published,published_at FROM managed_pages WHERE published IS NOT NULL').all().map((row: Record<string, unknown>) => ({ ...JSON.parse(String(row.published)), updatedAt: String(row.published_at) }));
}
