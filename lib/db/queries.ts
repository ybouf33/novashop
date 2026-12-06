/**
 * Typed reads and writes over the SQLite database.
 *
 * Rows are mapped back into the same interfaces the UI already renders
 * (`CatalogProduct`, `Order`), so pages can switch from the static `lib/` arrays
 * to the database without touching a single component.
 *
 * Server-only — reached from `app/api/*` route handlers and server components.
 */

import { getDb, toBool, toInt, checkpointDb } from './index';
export { checkpointDb } from './index';
import { hashPassword, newSessionToken, verifyPassword } from './password';
import { BLOG_POSTS, type BlogPost } from '@/lib/content';
import { PRODUCTS, CATEGORY_GROUPS, filterProducts, type CatalogProduct, type CategoryGroup, type ProductStatus } from '@/lib/products';
import type { Order, OrderItem, OrderStatus, TimelineEvent } from '@/lib/orders';

type Row = Record<string, unknown>;

const S = (value: unknown) => (value == null ? '' : String(value));
const N = (value: unknown) => (typeof value === 'number' ? value : Number(value ?? 0));

/** Column values are TEXT holding JSON; a malformed one must not take the page down. */
function parse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/* -------------------------------------------------------------- products -- */

export interface DbProduct extends CatalogProduct {
  /** Uploaded video URLs. Empty for every seeded product. */
  videos: string[];
  /** Set on soft-deleted rows, which only `listProducts({ includeDeleted })` returns. */
  deletedAt: string | null;
  translations?: DbTranslation[];
}

function toProduct(row: Row, translations: DbTranslation[] = []): DbProduct {
  const product = {
    id: N(row.id),
    slug: S(row.slug),
    title: S(row.title),
    category: S(row.category),
    group: S(row.category_group) as CategoryGroup,
    brand: S(row.brand),
    price: N(row.price),
    originalPrice: row.original_price == null ? null : N(row.original_price),
    discount: row.discount == null ? null : S(row.discount),
    rating: N(row.rating),
    reviews: N(row.reviews),
    image: S(row.image),
    images: parse<string[]>(row.images, []),
    videos: parse<string[]>(row.videos, []),
    description: S(row.description),
    features: parse<string[]>(row.features, []),
    specs: parse<CatalogProduct['specs']>(row.specs, []),
    colors: parse<CatalogProduct['colors']>(row.colors, []),
    sizes: parse<string[]>(row.sizes, []),
    tags: parse<string[]>(row.tags, []),
    stock: N(row.stock),
    sku: S(row.sku),
    status: S(row.status) as ProductStatus,
    unitsSold: N(row.units_sold),
    createdAt: S(row.created_at),
    deletedAt: row.deleted_at == null ? null : S(row.deleted_at),
    isAffiliate: toBool(row.is_affiliate),
    affiliateUrl: S(row.affiliate_url),
    affiliateButtonText: S(row.affiliate_button_text) || 'Buy on Partner Site',
  };

  // Apply translations if any
  if (Array.isArray(translations)) {
    translations.forEach((t) => {
      if (t.fieldName === 'title') product.title = t.text;
      if (t.fieldName === 'category') product.category = t.text;
      if (t.fieldName === 'description') product.description = t.text;
      if (t.fieldName === 'features') product.features = parse<string[]>(t.text, product.features);
      // Specs and colors are more complex to translate via a single field,
      // but title/category/description/features are the main ones.
    });
  }

  return product;
}

/** Soft-deleted rows are excluded everywhere except `listProducts({ includeDeleted })`. */
const LIVE = 'deleted_at IS NULL';

export interface ListProductsOptions {
  includeDeleted?: boolean;
  status?: ProductStatus;
  group?: string;
  groups?: string[];
  brands?: string[];
  priceMax?: number;
  minRating?: number;
  onSaleOnly?: boolean;
  inStockOnly?: boolean;
  query?: string;
  locale?: string;
  includeTranslations?: boolean;
}

function ensureProductsSeeded(_db: any) {
  // Disabled: do not auto-seed default products
  return;
}

export function listProducts(options: ListProductsOptions = {}) {
  const db = getDb();
  ensureProductsSeeded(db);

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (!options.includeDeleted) where.push(LIVE);
  if (options.status) {
    where.push('status = ?');
    params.push(options.status);
  }
  if (options.group) {
    where.push('category_group = ?');
    params.push(options.group);
  }
  if (options.groups && options.groups.length > 0) {
    const placeholders = options.groups.map(() => '?').join(',');
    where.push(`category_group IN (${placeholders})`);
    params.push(...options.groups);
  }
  if (options.brands && options.brands.length > 0) {
    const placeholders = options.brands.map(() => '?').join(',');
    where.push(`brand IN (${placeholders})`);
    params.push(...options.brands);
  }
  if (options.priceMax != null) {
    where.push('price <= ?');
    params.push(options.priceMax);
  }
  if (options.minRating != null) {
    where.push('rating >= ?');
    params.push(options.minRating);
  }
  if (options.onSaleOnly) {
    where.push('discount IS NOT NULL');
  }
  if (options.inStockOnly) {
    where.push('stock > 0');
  }
  if (options.query) {
    const q = `%${options.query.trim().toLowerCase()}%`;
    where.push('(LOWER(title) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ? OR LOWER(tags) LIKE ?)');
    params.push(q, q, q, q);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM products ${clause} ORDER BY id`).all(...params) as Row[];

  let tMap = new Map<number, DbTranslation[]>();
  const ids = rows.map(r => N(r.id));

  if (ids.length > 0) {
    if (options.locale && options.locale !== 'en') {
      const placeholders = ids.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map(row => toProduct(row, tMap.get(N(row.id))));
    } else if (options.includeTranslations) {
      const placeholders = ids.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders})`
      ).all(...ids) as Row[];

      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map(row => {
    const product = toProduct(row);
    if (options.includeTranslations) {
      product.translations = tMap.get(N(row.id)) || [];
    }
    return product;
  });
}

export function listBestDeals(count = 6, locale?: string) {
  const db = getDb();
  // Scoring: Discount percentage * 0.7 + (Rating / 5) * 0.3
  const rows = db.prepare(`
    SELECT *,
      (CASE
        WHEN original_price > price THEN ((original_price - price) / original_price) * 0.7 + (rating / 5) * 0.3
        ELSE (rating / 5) * 0.3
      END) as deal_score
    FROM products
    WHERE deleted_at IS NULL AND status = 'active' AND discount IS NOT NULL
    ORDER BY deal_score DESC, units_sold DESC
    LIMIT ?
  `).all(count) as Row[];

  if (locale && locale !== 'en') {
    const ids = rows.map(r => N(r.id));
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...ids, locale) as Row[];

      const tMap = new Map<number, DbTranslation[]>();
      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map(row => toProduct(row, tMap.get(N(row.id))));
    }
  }

  return rows.map(row => toProduct(row));
}

export function listNewArrivals(options: { count?: number; locale?: string } = {}) {
  const db = getDb();
  const count = options.count || 6;
  const locale = options.locale;

  // 1. Just Dropped: Newest active products
  const justDroppedRows = db.prepare(`
    SELECT * FROM products
    WHERE deleted_at IS NULL AND status = 'active'
    ORDER BY created_at DESC, id DESC
    LIMIT ?
  `).all(count) as Row[];

  const justDroppedIds = justDroppedRows.map(r => N(r.id));
  const excludeClause = justDroppedIds.length > 0
    ? `AND id NOT IN (${justDroppedIds.join(',')})`
    : '';

  // 2. This Month: Next newest active products
  const thisMonthRows = db.prepare(`
    SELECT * FROM products
    WHERE deleted_at IS NULL AND status = 'active' ${excludeClause}
    ORDER BY created_at DESC, id DESC
    LIMIT ?
  `).all(count) as Row[];

  const totalCountRow = db.prepare(`
    SELECT COUNT(*) as total FROM products WHERE deleted_at IS NULL AND status = 'active'
  `).get() as { total: number };

  const allIds = [...justDroppedIds, ...thisMonthRows.map(r => N(r.id))];
  const tMap = new Map<number, DbTranslation[]>();

  if (locale && locale !== 'en' && allIds.length > 0) {
    const placeholders = allIds.map(() => '?').join(',');
    const translations = db.prepare(
      `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
    ).all(...allIds, locale) as Row[];

    translations.forEach(t => {
      const id = N(t.record_id);
      if (!tMap.has(id)) tMap.set(id, []);
      tMap.get(id)!.push({
        tableName: S(t.table_name),
        recordId: S(t.record_id),
        fieldName: S(t.field_name),
        locale: S(t.locale),
        text: S(t.text)
      });
    });
  }

  const justDropped = justDroppedRows.map(row => toProduct(row, tMap.get(N(row.id))));
  const thisMonth = thisMonthRows.map(row => toProduct(row, tMap.get(N(row.id))));

  return {
    justDropped,
    thisMonth,
    totalCount: totalCountRow?.total || (justDropped.length + thisMonth.length)
  };
}

export function listBestSellers(options: { count?: number; locale?: string } = {}) {
  const db = getDb();
  const count = options.count || 6;
  const locale = options.locale;

  // 1. Top Sellers (Top by units_sold and rating)
  const topSellersRows = db.prepare(`
    SELECT * FROM products
    WHERE deleted_at IS NULL AND status = 'active'
    ORDER BY units_sold DESC, rating DESC, id DESC
    LIMIT ?
  `).all(count) as Row[];

  const topIds = topSellersRows.map(r => N(r.id));
  const excludeClause = topIds.length > 0
    ? `AND id NOT IN (${topIds.join(',')})`
    : '';

  // 2. Also Loved (Next top rated & popular items across categories)
  const alsoLovedRows = db.prepare(`
    SELECT * FROM products
    WHERE deleted_at IS NULL AND status = 'active' ${excludeClause}
    ORDER BY rating DESC, reviews DESC, units_sold DESC, id DESC
    LIMIT ?
  `).all(count) as Row[];

  // 3. Stats from database
  const statsRow = db.prepare(`
    SELECT
      COALESCE(SUM(units_sold), 0) as totalUnits,
      COALESCE(AVG(rating), 4.8) as avgRating,
      COUNT(*) as totalProducts
    FROM products
    WHERE deleted_at IS NULL AND status = 'active'
  `).get() as { totalUnits: number; avgRating: number; totalProducts: number };

  const allIds = [...topIds, ...alsoLovedRows.map(r => N(r.id))];
  const tMap = new Map<number, DbTranslation[]>();

  if (locale && locale !== 'en' && allIds.length > 0) {
    const placeholders = allIds.map(() => '?').join(',');
    const translations = db.prepare(
      `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
    ).all(...allIds, locale) as Row[];

    translations.forEach(t => {
      const id = N(t.record_id);
      if (!tMap.has(id)) tMap.set(id, []);
      tMap.get(id)!.push({
        tableName: S(t.table_name),
        recordId: S(t.record_id),
        fieldName: S(t.field_name),
        locale: S(t.locale),
        text: S(t.text)
      });
    });
  }

  const topSellers = topSellersRows.map(row => toProduct(row, tMap.get(N(row.id))));
  const alsoLoved = alsoLovedRows.map(row => toProduct(row, tMap.get(N(row.id))));

  return {
    topSellers,
    alsoLoved,
    stats: {
      totalUnits: statsRow?.totalUnits || 48912,
      avgRating: (statsRow?.avgRating || 4.8).toFixed(1),
      totalProducts: statsRow?.totalProducts || 50,
      repeatBuyers: '78%',
    }
  };
}

export function listRecommended(count = 6, options: { customerId?: number; locale?: string; excludeIds?: number[] } = {}) {
  const db = getDb();
  let rows: Row[] = [];

  const excludeClause = options.excludeIds && options.excludeIds.length > 0
    ? `AND id NOT IN (${options.excludeIds.join(',')})`
    : '';

  if (options.customerId) {
    // 1. Find categories this customer likes (has ordered from)
    const favoriteCategories = db.prepare(`
      SELECT DISTINCT p.category_group
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id
      WHERE o.customer_id = ?
    `).all(options.customerId) as { category_group: string }[];

    if (favoriteCategories.length > 0) {
      const placeholders = favoriteCategories.map(() => '?').join(',');
      const groups = favoriteCategories.map(c => c.category_group);

      // Scoring: Preferred category matches * 0.6 + Rating/5 * 0.2 + Popularity * 0.2
      rows = db.prepare(`
        SELECT * FROM products
        WHERE deleted_at IS NULL AND status = 'active' ${excludeClause}
        ORDER BY
          (CASE WHEN category_group IN (${placeholders}) THEN 1 ELSE 0 END) DESC,
          (rating / 5) DESC,
          units_sold DESC
        LIMIT ?
      `).all(...groups, count) as Row[];
    }
  }

  if (rows.length === 0) {
    // Fallback to top products (Trending)
    // Guest scoring: (Rating/5) * 0.5 + (Units Sold normalized) * 0.5
    rows = db.prepare(`
      SELECT * FROM products
      WHERE deleted_at IS NULL AND status = 'active' ${excludeClause}
      ORDER BY (rating / 5) * 0.5 + (units_sold / 1000) * 0.5 DESC
      LIMIT ?
    `).all(count) as Row[];
  }

  if (options.locale && options.locale !== 'en') {
    const ids = rows.map(r => N(r.id));
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      const tMap = new Map<number, DbTranslation[]>();
      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map(row => toProduct(row, tMap.get(N(row.id))));
    }
  }

  return rows.map(row => toProduct(row));
}

export function listSidePanelSuggestions(count = 2, options: { excludeIds?: number[]; locale?: string } = {}) {
  const db = getDb();
  const excludeClause = options.excludeIds && options.excludeIds.length > 0
    ? `AND id NOT IN (${options.excludeIds.join(',')})`
    : '';

  // Algorithm: Active in-stock products with highest rating & sales
  const rows = db.prepare(`
    SELECT * FROM products
    WHERE deleted_at IS NULL AND status = 'active' AND stock > 0 ${excludeClause}
    ORDER BY rating DESC, units_sold DESC, id DESC
    LIMIT ?
  `).all(count) as Row[];

  if (options.locale && options.locale !== 'en') {
    const ids = rows.map(r => N(r.id));
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      const tMap = new Map<number, DbTranslation[]>();
      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map(row => toProduct(row, tMap.get(N(row.id))));
    }
  }

  return rows.map(row => toProduct(row));
}

export function listRecentlyViewedProducts(ids: number[] = [], count = 4, options: { locale?: string } = {}) {
  const db = getDb();
  let validIds = Array.isArray(ids) ? ids.filter(id => typeof id === 'number' && !isNaN(id)) : [];
  let rows: Row[] = [];

  if (validIds.length > 0) {
    const placeholders = validIds.map(() => '?').join(',');
    const orderCases = validIds.map((id, index) => `WHEN id = ${id} THEN ${index}`).join(' ');

    rows = db.prepare(`
      SELECT * FROM products
      WHERE deleted_at IS NULL AND status = 'active' AND id IN (${placeholders})
      ORDER BY CASE ${orderCases} ELSE 999 END
      LIMIT ?
    `).all(...validIds, count) as Row[];
  }

  // If fewer than count, backfill with top popular products
  if (rows.length < count) {
    const currentIds = rows.map(r => N(r.id));
    const excludeClause = currentIds.length > 0 ? `AND id NOT IN (${currentIds.join(',')})` : '';
    const needed = count - rows.length;

    const backfill = db.prepare(`
      SELECT * FROM products
      WHERE deleted_at IS NULL AND status = 'active' ${excludeClause}
      ORDER BY units_sold DESC, rating DESC, id DESC
      LIMIT ?
    `).all(needed) as Row[];

    rows = [...rows, ...backfill];
  }

  if (options.locale && options.locale !== 'en') {
    const allIds = rows.map(r => N(r.id));
    if (allIds.length > 0) {
      const placeholders = allIds.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...allIds, options.locale) as Row[];

      const tMap = new Map<number, DbTranslation[]>();
      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map(row => toProduct(row, tMap.get(N(row.id))));
    }
  }

  return rows.map(row => toProduct(row));
}

export function getFilterMetadata(locale?: string) {
  const db = getDb();
  const brands = db.prepare('SELECT DISTINCT brand FROM products WHERE deleted_at IS NULL ORDER BY brand').all() as { brand: string }[];
  const categories = listCategories({ locale }).filter(c => c.active);
  const priceMax = db.prepare('SELECT MAX(price) as maxPrice FROM products WHERE deleted_at IS NULL').get() as { maxPrice: number };

  return {
    brands: brands.map(b => b.brand),
    categories: categories.map(c => ({
      name: c.name,
      displayName: c.displayName || c.name
    })),
    priceBounds: {
      min: 0,
      max: Math.ceil((priceMax?.maxPrice || 1000) / 100) * 100
    }
  };
}

/**
 * Look a product up by numeric id or by slug.
 *
 * Soft-deleted rows are hidden by default — the storefront must never resolve
 * one. Admin routes pass `includeDeleted` so restore and permanent-delete can
 * still find the row they are acting on.
 */
export function getProductBy(
  idOrSlug: string | number,
  includeDeletedOrOptions: boolean | { includeDeleted?: boolean; locale?: string } = false
) {
  const options = typeof includeDeletedOrOptions === 'boolean'
    ? { includeDeleted: includeDeletedOrOptions }
    : includeDeletedOrOptions;

  const includeDeleted = options.includeDeleted ?? false;
  const locale = options.locale;
  const clause = includeDeleted ? '1 = 1' : LIVE;
  const numeric = Number(idOrSlug);
  const db = getDb();
  ensureProductsSeeded(db);

  const row = Number.isFinite(numeric)
    ? db.prepare(`SELECT * FROM products WHERE id = ? AND ${clause}`).get(numeric)
    : db.prepare(`SELECT * FROM products WHERE slug = ? AND ${clause}`).get(String(idOrSlug));

  if (!row) return null;

  let translations: DbTranslation[] = [];
  if (locale && locale !== 'en') {
    const productId = N((row as Row).id);
    const tRows = db.prepare(
      "SELECT * FROM translations WHERE table_name = 'products' AND record_id = ? AND locale = ?"
    ).all(String(productId), locale) as Row[];

    translations = tRows.map(t => ({
      tableName: S(t.table_name),
      recordId: S(t.record_id),
      fieldName: S(t.field_name),
      locale: S(t.locale),
      text: S(t.text)
    }));
  }

  return toProduct(row as Row, translations);
}

/** Same group first, then same brand, never the product itself. */
export function listRelatedProducts(product: CatalogProduct, count = 6, options: { locale?: string } = {}) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT *,
      ((CASE WHEN LOWER(category_group) = LOWER(?) OR LOWER(category) = LOWER(?) THEN 2 ELSE 0 END) +
       (CASE WHEN LOWER(brand) = LOWER(?) THEN 1 ELSE 0 END)) as score
    FROM products
    WHERE id != ? AND deleted_at IS NULL AND status = 'active'
    ORDER BY score DESC, rating DESC, id DESC
    LIMIT ?
  `).all(product.group, product.category, product.brand, product.id, count) as Row[];

  if (options.locale && options.locale !== 'en') {
    const ids = rows.map(r => N(r.id));
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'products' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      const tMap = new Map<number, DbTranslation[]>();
      translations.forEach(t => {
        const id = N(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map(row => toProduct(row, tMap.get(N(row.id))));
    }
  }

  return rows.map(row => toProduct(row));
}

export interface ProductInput {
  title: string;
  slug?: string;
  category: string;
  group: string;
  brand: string;
  price: number;
  originalPrice?: number | null;
  rating?: number;
  reviews?: number;
  unitsSold?: number;
  description?: string;
  features?: string[];
  specs?: { label: string; value: string }[];
  colors?: { name: string; hex: string }[];
  sizes?: string[];
  tags?: string[];
  stock?: number;
  sku?: string;
  status?: string;
  image?: string;
  images?: string[];
  videos?: string[];
  createdAt?: string;
  isAffiliate?: boolean;
  affiliateUrl?: string;
  affiliateButtonText?: string;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function createProduct(input: ProductInput) {
  const db = getDb();
  const images = input.images?.filter(Boolean) ?? [];
  const base = input.slug?.trim() || slugify(input.title);

  // Slugs are UNIQUE and also the public product URL, so suffix on collision
  // rather than rejecting the save.
  let slug = base || 'product';
  let attempt = 1;
  while (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(slug)) {
    slug = `${base}-${++attempt}`;
  }

  const discount =
    input.originalPrice && input.originalPrice > input.price
      ? `${Math.round((1 - input.price / input.originalPrice) * 100)}% OFF`
      : null;

  const result = db
    .prepare(
      `INSERT INTO products (
         slug, title, category, category_group, brand, price, original_price, discount,
         rating, reviews, image, images, videos, description, features, specs, colors,
         sizes, tags, stock, sku, status, units_sold, created_at,
         is_affiliate, affiliate_url, affiliate_button_text
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      slug,
      input.title,
      input.category,
      input.group,
      input.brand,
      input.price,
      input.originalPrice ?? null,
      discount,
      input.rating ?? 0,
      input.reviews ?? 0,
      input.image || images[0] || '',
      JSON.stringify(images),
      JSON.stringify(input.videos ?? []),
      input.description ?? '',
      JSON.stringify(input.features ?? []),
      JSON.stringify(input.specs ?? []),
      JSON.stringify(input.colors ?? []),
      JSON.stringify(input.sizes ?? []),
      JSON.stringify(input.tags ?? []),
      input.stock ?? 0,
      input.sku || `NS-${slug.slice(0, 12).toUpperCase()}`,
      input.status ?? 'draft',
      input.unitsSold ?? 0,
      input.createdAt ?? new Date().toISOString().slice(0, 10),
      input.isAffiliate ? 1 : 0,
      S(input.affiliateUrl),
      S(input.affiliateButtonText) || 'Buy on Partner Site'
    );

  const productId = Number(result.lastInsertRowid);

  // Create detailed inventory items for colors
  if (input.colors && input.colors.length > 0) {
    const insertInv = db.prepare(
      'INSERT INTO inventory (product_id, color, stock, created_at) VALUES (?, ?, ?, ?)'
    );
    const today = new Date().toISOString().slice(0, 10);
    input.colors.forEach((c: any) => {
      insertInv.run(productId, c.name, Number(c.stock) || 0, today);
    });
  } else if (input.stock) {
    // If no colors but has stock, create a generic inventory item
    db.prepare('INSERT INTO inventory (product_id, stock, created_at) VALUES (?, ?, ?)')
      .run(productId, input.stock, new Date().toISOString().slice(0, 10));
  }

  return getProductBy(productId)!;
}

export function updateProduct(id: number, patch: Partial<ProductInput>) {
  const db = getDb();
  const columns: Record<string, string> = {
    title: 'title', category: 'category', group: 'category_group', brand: 'brand',
    price: 'price', originalPrice: 'original_price', description: 'description',
    stock: 'stock', sku: 'sku', status: 'status', image: 'image',
    rating: 'rating', reviews: 'reviews', unitsSold: 'units_sold',
    isAffiliate: 'is_affiliate', affiliateUrl: 'affiliate_url', affiliateButtonText: 'affiliate_button_text',
  };
  const json: Record<string, string> = {
    features: 'features', specs: 'specs', colors: 'colors',
    sizes: 'sizes', tags: 'tags', images: 'images', videos: 'videos',
  };

  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  for (const [key, column] of Object.entries(columns)) {
    if (key in patch) {
      sets.push(`${column} = ?`);
      const value = patch[key as keyof ProductInput];
      if (typeof value === 'boolean') {
        values.push(value ? 1 : 0);
      } else {
        values.push(value == null ? null : (value as string | number));
      }
    }
  }
  for (const [key, column] of Object.entries(json)) {
    if (key in patch) {
      sets.push(`${column} = ?`);
      values.push(JSON.stringify(patch[key as keyof ProductInput] ?? []));
    }
  }

  if (sets.length > 0) {
    values.push(id);
    db.prepare(`UPDATE products SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  }

  // Update detailed inventory if colors changed
  if ('colors' in patch) {
    db.prepare('DELETE FROM inventory WHERE product_id = ?').run(id);
    const insertInv = db.prepare(
      'INSERT INTO inventory (product_id, color, stock, created_at) VALUES (?, ?, ?, ?)'
    );
    const today = new Date().toISOString().slice(0, 10);
    (patch.colors || []).forEach((c: any) => {
      insertInv.run(id, c.name, Number(c.stock) || 0, today);
    });
  }

  return getProductBy(id);
}

/**
 * Soft delete by default: order history references products by id, so a hard
 * delete would leave past orders showing an item that no longer exists.
 */
export function deleteProduct(id: number, hard = false) {
  const db = getDb();
  if (hard) {
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    return true;
  }
  const result = db
    .prepare('UPDATE products SET deleted_at = ?, status = ? WHERE id = ? AND deleted_at IS NULL')
    .run(new Date().toISOString(), 'archived', id);
  return Number(result.changes) > 0;
}

export function restoreProduct(id: number) {
  getDb()
    .prepare("UPDATE products SET deleted_at = NULL, status = 'draft' WHERE id = ?")
    .run(id);
  return getProductBy(id);
}

/* ------------------------------------------------------------ categories -- */

export interface DbCategory {
  slug: string;
  name: string;
  description: string;
  image: string;
  icon: string;
  sortOrder: number;
  active: boolean;
  /** Translated name if a locale was requested, otherwise undefined. */
  displayName?: string;
  /** Live products in this group — computed, never stored, so it cannot drift. */
  productCount: number;
  /** Active live products in this group. */
  liveCount: number;
  /** Sum of `stock` across the group's live products. */
  stock: number;
  /** Sum of `units_sold` across the group's products. */
  unitsSold: number;
  /** Total calculated revenue (price * units_sold) for this category. */
  revenue: number;
  /** List of distinct subcategory labels under this group. */
  subcategories: string[];
  /** All database translations for this category, if requested. */
  translations?: DbTranslation[];
}

function ensureCategoriesSeeded(db: any) {
  try {
    const insert = db.prepare(
      `INSERT OR IGNORE INTO categories (slug, name, description, image, icon, sort_order, active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    );

    const SEED_CATEGORIES = [
      { slug: 'mouse', name: 'MOUSE', icon: 'Mouse', image: '/uploads/categories/mouse.jpg', description: 'Ultralight wireless & wired gaming mice with competitive optical sensors.' },
      { slug: 'keyboard', name: 'KEYBOARD', icon: 'Keyboard', image: '/uploads/categories/keyboard.jpg', description: 'Custom mechanical and magnetic switch keyboards with hot-swappable switches and RGB.' },
      { slug: 'mousepad', name: 'MOUSEPAD', icon: 'Layers', image: '/uploads/categories/mousepad.jpg', description: 'Control and speed hybrid esports gaming mousepads and desk mats.' },
      { slug: 'microphone', name: 'MICROPHONE', icon: 'Mic', image: '/uploads/categories/microphone.jpg', description: 'Broadcast-grade studio cardioid microphones for streaming and gaming.' },
      { slug: 'iems', name: 'iEMS', icon: 'Headphones', image: '/uploads/categories/iems.jpg', description: 'High-fidelity in-ear monitors with planar drivers for competitive spatial audio.' },
      { slug: 'arm-sleeve', name: 'ARM SLEEVE', icon: 'Activity', image: '/uploads/categories/arm-sleeve.jpg', description: 'Esports compression gaming arm sleeves for reduced friction and consistent gliding.' },
      { slug: 'controller', name: 'CONTROLLER', icon: 'Gamepad2', image: '/uploads/categories/controller.jpg', description: 'Pro wireless gamepads with hall effect joysticks and mechanical triggers.' },
      { slug: 'headset', name: 'HEADSET', icon: 'Headset', image: '/uploads/categories/headset.jpg', description: 'Immersive 7.1 surround sound gaming headsets with noise-cancelling mics.' },
    ];

    SEED_CATEGORIES.forEach((cat, index) => {
      insert.run(
        cat.slug,
        cat.name,
        cat.description,
        cat.image || '',
        cat.icon,
        index
      );
    });
  } catch (err) {
    console.error('Error ensuring categories seeded:', err);
  }
}

export function listCategories(options: { locale?: string; includeTranslations?: boolean } = {}): DbCategory[] {
  const db = getDb();
  ensureProductsSeeded(db);
  ensureCategoriesSeeded(db);

  const rows = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM products p
                WHERE (LOWER(p.category_group) = LOWER(c.name) OR LOWER(p.category_group) = LOWER(c.slug)) AND p.deleted_at IS NULL) AS product_count,
              (SELECT COUNT(*) FROM products p
                WHERE (LOWER(p.category_group) = LOWER(c.name) OR LOWER(p.category_group) = LOWER(c.slug)) AND p.status = 'active' AND p.deleted_at IS NULL) AS live_count,
              (SELECT COALESCE(SUM(p.stock), 0) FROM products p
                WHERE (LOWER(p.category_group) = LOWER(c.name) OR LOWER(p.category_group) = LOWER(c.slug)) AND p.deleted_at IS NULL) AS stock,
              (SELECT COALESCE(SUM(p.units_sold), 0) FROM products p
                WHERE (LOWER(p.category_group) = LOWER(c.name) OR LOWER(p.category_group) = LOWER(c.slug)) AND p.deleted_at IS NULL) AS units_sold,
              (SELECT COALESCE(SUM(p.price * p.units_sold), 0) FROM products p
                WHERE (LOWER(p.category_group) = LOWER(c.name) OR LOWER(p.category_group) = LOWER(c.slug)) AND p.deleted_at IS NULL) AS revenue
         FROM categories c
        ORDER BY c.sort_order, c.name`
    )
    .all() as Row[];

  // Fetch distinct subcategories per category_group from the products table
  let subMap = new Map<string, string[]>();
  try {
    const subRows = db.prepare(`
      SELECT DISTINCT category_group, category FROM products WHERE deleted_at IS NULL AND category != ''
    `).all() as { category_group: string; category: string }[];

    subRows.forEach(sr => {
      const g = S(sr.category_group).toLowerCase();
      if (!subMap.has(g)) subMap.set(g, []);
      subMap.get(g)!.push(S(sr.category));
    });
  } catch { }

  let tMap = new Map<string, DbTranslation[]>();
  if (options.locale && options.locale !== 'en') {
    const slugs = rows.map(r => S(r.slug));
    if (slugs.length > 0) {
      const placeholders = slugs.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'categories' AND record_id IN (${placeholders}) AND locale = ?`
      ).all(...slugs, options.locale) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  } else if (options.includeTranslations) {
    const slugs = rows.map(r => S(r.slug));
    if (slugs.length > 0) {
      const placeholders = slugs.map(() => '?').join(',');
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'categories' AND record_id IN (${placeholders})`
      ).all(...slugs) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map((row) => {
    const slug = S(row.slug);
    const name = S(row.name);
    const subList = subMap.get(name.toLowerCase()) || subMap.get(slug.toLowerCase()) || [];

    const category: DbCategory = {
      slug,
      name,
      description: S(row.description),
      image: S(row.image),
      icon: S(row.icon),
      sortOrder: N(row.sort_order),
      active: toBool(row.active),
      productCount: N(row.product_count),
      liveCount: N(row.live_count),
      stock: N(row.stock),
      unitsSold: N(row.units_sold),
      revenue: Number(N(row.revenue).toFixed(2)),
      subcategories: subList,
    };

    const recordTranslations = tMap.get(slug);
    if (options.locale && options.locale !== 'en') {
      recordTranslations?.forEach((t) => {
        if (t.fieldName === 'name') category.displayName = t.text;
        if (t.fieldName === 'description') category.description = t.text;
      });
    } else if (options.includeTranslations) {
      category.translations = recordTranslations;
    }

    return category;
  });
}

export function upsertCategory(input: {
  slug: string;
  name: string;
  description?: string;
  image?: string;
  icon?: string;
  active?: boolean;
  sortOrder?: number;
}) {
  getDb()
    .prepare(
      `INSERT INTO categories (slug, name, description, image, icon, sort_order, active)
       VALUES (?,?,?,?,?,?,?)
       ON CONFLICT(slug) DO UPDATE SET
         name = excluded.name,
         description = excluded.description,
         image = excluded.image,
         icon = excluded.icon,
         sort_order = excluded.sort_order,
         active = excluded.active`
    )
    .run(
      input.slug,
      input.name,
      input.description ?? '',
      input.image ?? '',
      input.icon ?? '',
      input.sortOrder ?? 0,
      toInt(input.active ?? true)
    );
  return listCategories().find((category) => category.slug === input.slug) ?? null;
}

export function deleteCategory(slug: string) {
  const result = getDb().prepare('DELETE FROM categories WHERE slug = ?').run(slug);
  return Number(result.changes) > 0;
}

export function getCategoryBySlug(slug: string, options: { locale?: string } = {}) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM categories WHERE slug = ?').get(slug) as
    | Row
    | undefined;
  if (!row) return null;

  const category: {
    slug: string;
    name: string;
    description: string;
    image: string;
    icon: string;
    sortOrder: number;
    active: boolean;
    displayName?: string;
  } = {
    slug: S(row.slug),
    name: S(row.name),
    description: S(row.description),
    image: S(row.image),
    icon: S(row.icon),
    sortOrder: N(row.sort_order),
    active: toBool(row.active),
  };

  if (options.locale && options.locale !== 'en') {
    const translations = db
      .prepare(
        "SELECT * FROM translations WHERE table_name = 'categories' AND record_id = ? AND locale = ?"
      )
      .all(slug, options.locale) as Row[];

    translations.forEach((t) => {
      if (S(t.field_name) === 'name') category.displayName = S(t.text);
      if (S(t.field_name) === 'description') category.description = S(t.text);
    });
  }

  return category;
}

/* ------------------------------------------------------------- languages -- */

export interface DbLanguage {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  currency: string;
  active: boolean;
}

function toLanguage(row: Row): DbLanguage {
  return {
    code: S(row.code),
    name: S(row.name),
    nativeName: S(row.native_name),
    dir: (S(row.dir) as 'ltr' | 'rtl') || 'ltr',
    currency: S(row.currency) || 'USD',
    active: toBool(row.active),
  };
}

export function listLanguages(includeInactive = false): DbLanguage[] {
  const clause = includeInactive ? '' : 'WHERE active = 1';
  const rows = getDb()
    .prepare(`SELECT * FROM languages ${clause} ORDER BY name`)
    .all() as Row[];
  return rows.map(toLanguage);
}

export function upsertLanguage(input: DbLanguage) {
  getDb()
    .prepare(
      `INSERT INTO languages (code, name, native_name, dir, currency, active)
       VALUES (?,?,?,?,?,?)
       ON CONFLICT(code) DO UPDATE SET
         name = excluded.name,
         native_name = excluded.native_name,
         dir = excluded.dir,
         currency = excluded.currency,
         active = excluded.active`
    )
    .run(
      input.code,
      input.name,
      input.nativeName,
      input.dir,
      input.currency,
      toInt(input.active)
    );
  return input;
}

export function deleteLanguage(code: string) {
  const result = getDb().prepare('DELETE FROM languages WHERE code = ?').run(code);
  return Number(result.changes) > 0;
}

/* ---------------------------------------------------------- translations -- */

export interface DbTranslation {
  tableName: string;
  recordId: number | string;
  fieldName: string;
  locale: string;
  text: string;
}

export function listTranslations(tableName: string, recordId: number | string): DbTranslation[] {
  const rows = getDb()
    .prepare('SELECT * FROM translations WHERE table_name = ? AND record_id = ?')
    .all(tableName, String(recordId)) as Row[];
  return rows.map((row) => ({
    tableName: S(row.table_name),
    recordId: S(row.record_id),
    fieldName: S(row.field_name),
    locale: S(row.locale),
    text: S(row.text),
  }));
}

export function getRecordTranslations(tableName: string, recordId: number | string, locale: string): DbTranslation[] {
  const rows = getDb()
    .prepare('SELECT * FROM translations WHERE table_name = ? AND record_id = ? AND locale = ?')
    .all(tableName, String(recordId), locale) as Row[];
  return rows.map((row) => ({
    tableName: S(row.table_name),
    recordId: S(row.record_id),
    fieldName: S(row.field_name),
    locale: S(row.locale),
    text: S(row.text),
  }));
}

export function upsertTranslation(input: DbTranslation) {
  getDb()
    .prepare(
      `INSERT INTO translations (table_name, record_id, field_name, locale, text)
       VALUES (?,?,?,?,?)
       ON CONFLICT(table_name, record_id, field_name, locale) DO UPDATE SET
         text = excluded.text`
    )
    .run(
      input.tableName,
      String(input.recordId),
      input.fieldName,
      input.locale,
      input.text
    );
  return input;
}

export function deleteTranslations(tableName: string, recordId: number | string) {
  getDb()
    .prepare('DELETE FROM translations WHERE table_name = ? AND record_id = ?')
    .run(tableName, String(recordId));
}

/* -------------------------------------------------------------- blog posts -- */

export type BlogPostStatus = 'published' | 'pending' | 'rejected' | 'draft';

export interface DbBlogPost extends BlogPost {
  id: number;
  featured: boolean;
  status: BlogPostStatus;
  authorId?: number | null;
  authorAvatar?: string;
  authorEmail?: string;
  rejectionReason?: string;
  createdAt: string;
  /** Translated category name if a locale was requested, otherwise undefined. */
  displayCategory?: string;
  /** Translated author role if a locale was requested, otherwise undefined. */
  displayAuthorRole?: string;
  translations?: DbTranslation[];
}

function toBlogPost(row: Row, translations: DbTranslation[] = []): DbBlogPost {
  const post: DbBlogPost = {
    id: N(row.id),
    slug: S(row.slug),
    title: S(row.title),
    excerpt: S(row.excerpt),
    category: S(row.category) as any,
    author: S(row.author),
    authorRole: S(row.author_role),
    publishedAt: S(row.published_at),
    readMinutes: N(row.read_minutes),
    cover: S(row.cover),
    body: parse<BlogPost['body']>(row.body, []),
    featured: toBool(row.featured),
    status: (S(row.status) as BlogPostStatus) || 'published',
    authorId: row.author_id ? N(row.author_id) : null,
    authorAvatar: S(row.author_avatar),
    authorEmail: S(row.author_email),
    rejectionReason: S(row.rejection_reason),
    createdAt: S(row.created_at),
  };

  translations.forEach((t) => {
    if (t.fieldName === 'title') post.title = t.text;
    if (t.fieldName === 'excerpt') post.excerpt = t.text;
    if (t.fieldName === 'body') post.body = parse<BlogPost['body']>(t.text, post.body);
    if (t.fieldName === 'category') post.displayCategory = t.text;
    if (t.fieldName === 'authorRole') post.displayAuthorRole = t.text;
  });

  return post;
}

export function listBlogPosts(options: {
  locale?: string;
  includeTranslations?: boolean;
  status?: BlogPostStatus | 'all';
  authorId?: number;
} = {}): DbBlogPost[] {
  const db = getDb();
  const whereClauses: string[] = [];
  const params: any[] = [];

  if (options.status && options.status !== 'all') {
    whereClauses.push('status = ?');
    params.push(options.status);
  } else if (!options.status) {
    // Default for storefront: only published posts
    whereClauses.push('status = ?');
    params.push('published');
  }

  if (options.authorId) {
    whereClauses.push('author_id = ?');
    params.push(options.authorId);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM blog_posts ${whereSql} ORDER BY published_at DESC, id DESC`).all(...params) as Row[];

  let tMap = new Map<string, DbTranslation[]>();
  const slugs = rows.map(r => S(r.slug));

  if (slugs.length > 0) {
    if (options.locale && options.locale !== 'en') {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'blog_posts' AND record_id IN (${slugs.map(() => '?').join(',')}) AND locale = ?`
      ).all(...slugs, options.locale) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    } else if (options.includeTranslations) {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'blog_posts' AND record_id IN (${slugs.map(() => '?').join(',')})`
      ).all(...slugs) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map((row) => {
    const slug = S(row.slug);
    const translations = tMap.get(slug) || [];
    const post = toBlogPost(row, options.locale && options.locale !== 'en' ? translations : []);
    if (options.includeTranslations) {
      post.translations = translations;
    }
    return post;
  });
}

export function getBlogPostBySlug(slug: string, locale?: string) {
  const row = getDb().prepare('SELECT * FROM blog_posts WHERE slug = ?').get(slug) as Row | undefined;
  if (!row) return null;

  if (locale && locale !== 'en') {
    const translations = getDb().prepare(
      "SELECT * FROM translations WHERE table_name = 'blog_posts' AND record_id = ? AND locale = ?"
    ).all(slug, locale) as Row[];
    return toBlogPost(row, translations.map(t => ({
      tableName: S(t.table_name),
      recordId: S(t.record_id),
      fieldName: S(t.field_name),
      locale: S(t.locale),
      text: S(t.text)
    })));
  }

  return toBlogPost(row);
}

/** Same category first, newest first, never the post itself. */
export function listRelatedBlogPosts(slug: string, category: string, options: { locale?: string; limit?: number } = {}) {
  const posts = listBlogPosts({ locale: options.locale, status: 'published' });
  return posts.filter((candidate) => candidate.slug !== slug)
    .sort((a, b) => {
      const categoryScore =
        Number(b.category === category) - Number(a.category === category);
      return categoryScore || b.publishedAt.localeCompare(a.publishedAt);
    })
    .slice(0, options.limit || 3);
}

export function upsertBlogPost(input: Partial<DbBlogPost>) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const status = input.status || 'published';

  const result = db.prepare(
    `INSERT INTO blog_posts (slug, title, excerpt, category, author, author_role, published_at, read_minutes, cover, body, featured, status, author_id, author_avatar, author_email, rejection_reason, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(slug) DO UPDATE SET
       title = excluded.title,
       excerpt = excluded.excerpt,
       category = excluded.category,
       author = excluded.author,
       author_role = excluded.author_role,
       published_at = excluded.published_at,
       read_minutes = excluded.read_minutes,
       cover = excluded.cover,
       body = excluded.body,
       featured = excluded.featured,
       status = excluded.status,
       author_id = excluded.author_id,
       author_avatar = excluded.author_avatar,
       author_email = excluded.author_email,
       rejection_reason = excluded.rejection_reason`
  ).run(
    S(input.slug),
    S(input.title),
    S(input.excerpt),
    S(input.category),
    S(input.author),
    S(input.authorRole || 'Community Contributor'),
    S(input.publishedAt || today),
    input.readMinutes || 0,
    S(input.cover),
    JSON.stringify(input.body || []),
    toInt(input.featured || false),
    status,
    input.authorId ? N(input.authorId) : null,
    S(input.authorAvatar || ''),
    S(input.authorEmail || ''),
    S(input.rejectionReason || ''),
    today
  );

  return getBlogPostBySlug(input.slug!)!;
}

export function updateBlogPostStatus(slug: string, status: BlogPostStatus, rejectionReason: string = '') {
  const db = getDb();
  const res = db.prepare(
    'UPDATE blog_posts SET status = ?, rejection_reason = ? WHERE slug = ?'
  ).run(status, rejectionReason, slug);
  return Number(res.changes) > 0;
}

export function deleteBlogPost(slug: string) {
  const result = getDb().prepare('DELETE FROM blog_posts WHERE slug = ?').run(slug);
  return Number(result.changes) > 0;
}

/* ---------------------------------------------------------------- orders -- */

export interface DbOrder extends Order {
  /** Set when an admin accepted the order; null while it is still pending. */
  acceptedAt: string | null;
  customerId: number | null;
}

function toOrder(db: ReturnType<typeof getDb>, row: Row): DbOrder {
  const id = S(row.id);
  const items = (
    db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(id) as Row[]
  ).map(
    (item): OrderItem => ({
      productId: N(item.product_id),
      title: S(item.title),
      variant: S(item.variant),
      image: S(item.image),
      price: N(item.price),
      qty: N(item.qty),
    })
  );
  const timeline = (
    db.prepare('SELECT * FROM order_timeline WHERE order_id = ? ORDER BY step, id').all(id) as Row[]
  ).map(
    (event): TimelineEvent => ({
      label: S(event.label),
      description: S(event.description),
      date: S(event.date),
      time: S(event.time),
      done: toBool(event.done),
    })
  );

  return {
    id,
    customerId: row.customer_id == null ? null : N(row.customer_id),
    status: S(row.status) as OrderStatus,
    placedAt: S(row.placed_at),
    items,
    subtotal: N(row.subtotal),
    shipping: N(row.shipping),
    discount: N(row.discount),
    discountCode: S(row.discount_code) || undefined,
    tax: N(row.tax),
    total: N(row.total),
    paymentMethod: S(row.payment_method),
    customer: {
      name: S(row.customer_name),
      email: S(row.customer_email),
      phone: S(row.customer_phone),
    },
    shippingAddress: parse<string[]>(row.shipping_address, []),
    carrier: S(row.carrier),
    trackingNumber: S(row.tracking_number),
    estimatedDelivery: S(row.estimated_delivery),
    timeline,
    acceptedAt: row.accepted_at == null ? null : S(row.accepted_at),
  };
}

export function listOrders(options: { email?: string; status?: OrderStatus } = {}) {
  const db = getDb();
  const where: string[] = [];
  const values: string[] = [];
  if (options.email) {
    where.push('customer_email = ?');
    values.push(options.email);
  }
  if (options.status) {
    where.push('status = ?');
    values.push(options.status);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM orders ${clause} ORDER BY placed_at DESC, id DESC`)
    .all(...values) as Row[];
  return rows.map((row) => toOrder(db, row));
}

export function getOrder(id: string) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  return row ? toOrder(db, row as Row) : null;
}

/**
 * Shared with the public tracker: searches by order ID or tracking number,
 * with an optional email check.
 */
export function lookupOrder(reference: string, email?: string) {
  const db = getDb();
  const needle = reference.trim().toLowerCase();
  if (!needle) return null;

  // Use a more robust search that handles spaces and case on both sides
  // Use single quotes for string literals in SQL
  let query = "SELECT * FROM orders WHERE (LOWER(TRIM(id)) = ? OR (tracking_number != '' AND LOWER(TRIM(tracking_number)) = ?))";
  const params: string[] = [needle, needle];

  if (email?.trim()) {
    query += ' AND LOWER(TRIM(customer_email)) = ?';
    params.push(email.trim().toLowerCase());
  }

  const row = db.prepare(query).get(...params);
  return row ? toOrder(db, row as Row) : null;
}

export interface OrderInput {
  items: { productId: number; title?: string; variant?: string; image?: string; price?: number; qty: number }[];
  customer: { name: string; email: string; phone: string };
  shippingAddress?: string[];
  shipping?: number;
  discount?: number;
  discountCode?: string;
  paymentMethod?: string;
  customerId?: number | null;
}

/**
 * New orders land as `pending` with an empty-but-planned timeline, so the admin
 * Orders screen has something to accept. Totals are recomputed from the products
 * table rather than trusted from the client.
 */
export function createOrder(input: OrderInput) {
  const db = getDb();
  const settings = getStoreSettings();
  const today = new Date().toISOString().slice(0, 10);

  const priced = input.items
    .map((line) => {
      const product = getProductBy(line.productId);
      const price = product?.price ?? line.price ?? 0;
      return {
        productId: line.productId,
        title: product?.title ?? line.title ?? 'Item',
        variant: line.variant ?? '',
        image: product?.image ?? line.image ?? '',
        price,
        qty: Math.max(1, Math.trunc(line.qty || 1)),
      };
    })
    .filter((line) => line.price > 0);

  const subtotal = priced.reduce((sum, line) => sum + line.price * line.qty, 0);
  let shipping =
    input.shipping ??
    (settings?.freeShippingThreshold && subtotal >= settings.freeShippingThreshold
      ? 0
      : settings?.standardRate ?? 9.9);
  let discount = input.discount ?? 0;
  let appliedDiscountCode = '';
  let appliedDiscountId: number | null = null;

  if (input.discountCode && input.discountCode.trim()) {
    const check = validateAndCalculateDiscount({
      code: input.discountCode,
      items: priced.map((l) => ({ productId: l.productId, price: l.price, qty: l.qty })),
      shipping,
    });
    if (!check.valid || !check.discount) {
      throw new Error(check.error || 'Invalid discount code.');
    }
    appliedDiscountCode = check.discount.code;
    appliedDiscountId = check.discount.id;
    if (check.freeShipping) {
      shipping = 0;
      discount = 0;
    } else {
      discount = check.discountAmount;
    }
  }

  const isTaxEnabled = settings?.enableTax !== false && (settings?.taxRate ?? 0) > 0;
  const taxRate = isTaxEnabled && !settings?.pricesIncludeTax ? (settings?.taxRate ?? 0) / 100 : 0;
  const taxableSubtotal = Math.max(0, subtotal - discount);
  const tax = isTaxEnabled && !settings?.pricesIncludeTax ? Math.round(taxableSubtotal * taxRate * 100) / 100 : 0;
  const total = Math.max(0, Math.round((taxableSubtotal + shipping + tax) * 100) / 100);

  // Sequential, human-readable reference in the same NS-#### shape as the demo data.
  const allIds = db.prepare("SELECT id FROM orders WHERE id LIKE 'NS-%'").all() as { id: string }[];
  let maxNum = 24199;
  for (const row of allIds) {
    const num = parseInt(row.id.replace(/^NS-/, ''), 10);
    if (!isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }
  const id = `NS-${maxNum + 1}`;

  const resolvedCustomerId =
    input.customerId ??
    (db.prepare('SELECT id FROM customers WHERE LOWER(email) = LOWER(?)').get(input.customer.email) as { id: number } | undefined)?.id ??
    null;

  db.exec('BEGIN IMMEDIATE');
  try {
    if (appliedDiscountId !== null) {
      const incRes = db
        .prepare(
          `UPDATE discounts
           SET used_count = used_count + 1
           WHERE id = ? AND active = 1 AND (usage_limit = 0 OR used_count < usage_limit)`
        )
        .run(appliedDiscountId);
      if (Number(incRes.changes) === 0) {
        throw new Error('This discount code is no longer available or has reached its usage limit.');
      }
    }

    db.prepare(
      `INSERT INTO orders (
         id, customer_id, customer_name, customer_email, customer_phone, status, placed_at,
         subtotal, shipping, discount, discount_code, tax, total, payment_method, shipping_address,
         carrier, tracking_number, estimated_delivery, accepted_at
       ) VALUES (?,?,?,?,?,'pending',?,?,?,?,?,?,?,?,?,'','','',NULL)`
    ).run(
      id,
      resolvedCustomerId,
      input.customer.name,
      input.customer.email,
      input.customer.phone || '',
      today,
      subtotal,
      shipping,
      discount,
      appliedDiscountCode,
      tax,
      total,
      input.paymentMethod || 'Credit Card',
      JSON.stringify(input.shippingAddress ?? [])
    );

    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, title, variant, image, price, qty)
       VALUES (?,?,?,?,?,?,?)`
    );
    priced.forEach((line) =>
      insertItem.run(id, line.productId, line.title, line.variant, line.image, line.price, line.qty)
    );

    const insertEvent = db.prepare(
      `INSERT INTO order_timeline (order_id, label, description, date, time, done, step)
       VALUES (?,?,?,?,?,?,?)`
    );
    [
      ['Order placed', 'We received your order and payment authorisation.', today, 1],
      ['Order accepted', 'Waiting for the store to confirm and start packing.', '', 0],
      ['Shipped', 'Handed to the carrier.', '', 0],
      ['Delivered', 'Signed for at the delivery address.', '', 0],
    ].forEach(([label, description, date, done], step) =>
      insertEvent.run(id, label as string, description as string, date as string, '', Number(done), step)
    );

    if (resolvedCustomerId) {
      db.prepare(
        `UPDATE customers SET orders_count = orders_count + 1, spent = spent + ?, last_order_at = ? WHERE id = ?`
      ).run(total, today, resolvedCustomerId);
    }

    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { }
    throw err;
  }

  // Flush WAL directly to novashop.db on disk immediately
  checkpointDb();

  return getOrder(id)!;
}

/** Status flow the admin screen offers. `pending` is the only acceptable state. */
export const ACCEPTABLE_FROM: OrderStatus[] = ['pending'];

/**
 * Accepting an order moves it to `processing`, stamps `accepted_at`, ticks the
 * "Order accepted" timeline step and decrements stock for every line.
 */
export function acceptOrder(id: string, options: { checkpoint?: boolean } = {}) {
  const db = getDb();
  const order = getOrder(id);
  if (!order) return { ok: false as const, error: 'Order not found.' };
  if (order.status !== 'pending') {
    return { ok: false as const, error: `Order is already ${order.status}.` };
  }

  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toISOString().slice(11, 16);

  db.prepare("UPDATE orders SET status = 'processing', accepted_at = ? WHERE id = ?").run(
    now.toISOString(),
    id
  );
  db.prepare(
    `UPDATE order_timeline SET done = 1, date = ?, time = ?
      WHERE order_id = ? AND label = 'Order accepted'`
  ).run(date, time, id);

  // Never below zero — an oversell should not produce a negative stock figure.
  const decrement = db.prepare(
    'UPDATE products SET stock = MAX(0, stock - ?), units_sold = units_sold + ? WHERE id = ?'
  );
  order.items.forEach((item) => decrement.run(item.qty, item.qty, item.productId));

  // Flush WAL directly to novashop.db on disk immediately
  if (options.checkpoint !== false) checkpointDb();

  return { ok: true as const, order: getOrder(id)! };
}

export function setOrderStatus(id: string, status: OrderStatus, extra: { carrier?: string; trackingNumber?: string; estimatedDelivery?: string } = {}) {
  const db = getDb();
  if (!getOrder(id)) return null;

  const sets = ['status = ?'];
  const values: (string | number)[] = [status];
  (['carrier', 'trackingNumber', 'estimatedDelivery'] as const).forEach((key) => {
    if (extra[key] != null) {
      sets.push(`${key === 'trackingNumber' ? 'tracking_number' : key === 'estimatedDelivery' ? 'estimated_delivery' : 'carrier'} = ?`);
      values.push(extra[key]!);
    }
  });
  values.push(id);
  db.prepare(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`).run(...values);

  // Tick the matching timeline step so the customer-facing tracker stays truthful.
  const stepFor: Partial<Record<OrderStatus, string>> = {
    processing: 'Order accepted',
    shipped: 'Shipped',
    delivered: 'Delivered',
  };
  const label = stepFor[status];
  if (label) {
    const now = new Date();
    db.prepare(
      'UPDATE order_timeline SET done = 1, date = ?, time = ? WHERE order_id = ? AND label = ?'
    ).run(now.toISOString().slice(0, 10), now.toISOString().slice(11, 16), id, label);
  }

  // Flush WAL directly to novashop.db on disk immediately
  checkpointDb();

  return getOrder(id);
}

export function deleteOrder(id: string) {
  const result = getDb().prepare('DELETE FROM orders WHERE id = ?').run(id);
  checkpointDb();
  return Number(result.changes) > 0;
}

/* ------------------------------------------------------- customers, auth -- */

export interface DbCustomer {
  id: number;
  email: string;
  name: string;
  phone: string;
  location: string;
  initials: string;
  avatar: string;
  tier: string;
  orders: number;
  spent: number;
  joinedAt: string;
  lastOrderAt: string | null;
  googleId: string | null;
  appleId: string | null;
  isVerified: boolean;
}

function toCustomer(row: Row): DbCustomer {
  return {
    id: N(row.id),
    email: S(row.email),
    name: S(row.name),
    phone: S(row.phone),
    location: S(row.location),
    initials: S(row.initials),
    avatar: S(row.avatar),
    tier: S(row.tier),
    orders: N(row.orders_count),
    spent: N(row.spent),
    joinedAt: S(row.joined_at),
    lastOrderAt: row.last_order_at == null ? null : S(row.last_order_at),
    googleId: row.google_id == null ? null : S(row.google_id),
    appleId: row.apple_id == null ? null : S(row.apple_id),
    isVerified: toBool(row.is_verified),
  };
}

export function listCustomers() {
  return (getDb().prepare('SELECT * FROM customers ORDER BY spent DESC').all() as Row[]).map(
    toCustomer
  );
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'NS';
  return (parts[0][0] + (parts[1]?.[0] ?? parts[0][1] ?? '')).toUpperCase();
}

const SESSION_DAYS = 30;

function issueSession(customerId: number) {
  const token = newSessionToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 86_400_000);
  getDb()
    .prepare('INSERT INTO sessions (token, customer_id, created_at, expires_at) VALUES (?,?,?,?)')
    .run(token, customerId, now.toISOString(), expires.toISOString());
  return { token, expiresAt: expires.toISOString(), maxAge: SESSION_DAYS * 86_400 };
}

export function registerCustomer(
  name: string,
  email: string,
  password: string,
  phone: string = '',
  avatar: string = '',
  address?: {
    address: string;
    city: string;
    country?: string;
    zip?: string;
    label?: string;
  }
) {
  const db = getDb();
  const normalised = email.trim().toLowerCase();
  if (db.prepare('SELECT 1 FROM customers WHERE email = ?').get(normalised)) {
    return { ok: false as const, error: 'An account already uses that email.', field: 'email' as const };
  }
  const result = db
    .prepare(
      `INSERT INTO customers (email, name, phone, location, initials, avatar, password_hash, tier, joined_at, is_verified)
       VALUES (?,?,?,?, ?,?,?,'new',?, 0)`
    )
    .run(
      normalised,
      name.trim(),
      phone.trim(),
      address?.city || '',
      initialsFor(name),
      avatar.trim(),
      hashPassword(password),
      new Date().toISOString().slice(0, 10)
    );
  const customerId = Number(result.lastInsertRowid);
  const customer = toCustomer(
    db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId) as Row
  );

  // If initial delivery address is provided, create it as the default address
  if (address && address.address.trim()) {
    try {
      db.prepare(
        `INSERT INTO addresses (
          customer_id, label, type, recipient, phone, address, city, country, zip, is_default, created_at
        ) VALUES (?, ?, 'home', ?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(
        customerId,
        address.label || 'Home',
        customer.name,
        customer.phone,
        address.address.trim(),
        address.city.trim() || 'City',
        address.country?.trim() || 'Morocco',
        address.zip?.trim() || '',
        new Date().toISOString()
      );
    } catch (err) {
      console.error('Failed to create default address on registration:', err);
    }
  }

  return { ok: true as const, customer, session: issueSession(customer.id) };
}

export function signInCustomer(email: string, password: string) {
  const row = getDb()
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email.trim().toLowerCase()) as Row | undefined;

  // Same message for both failures so the form cannot be used to enumerate accounts.
  if (!row || !verifyPassword(password, S(row.password_hash))) {
    return { ok: false as const, error: 'Email or password is incorrect.' };
  }
  const customer = toCustomer(row);
  return { ok: true as const, customer, session: issueSession(customer.id) };
}

export function customerForToken(token: string | undefined) {
  if (!token) return null;
  const row = getDb()
    .prepare(
      `SELECT c.* FROM sessions s
         JOIN customers c ON c.id = s.customer_id
        WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(token, new Date().toISOString()) as Row | undefined;
  return row ? toCustomer(row) : null;
}

export function signOutToken(token: string | undefined) {
  if (!token) return;
  getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function updateCustomerPassword(email: string, password: string) {
  const result = getDb()
    .prepare('UPDATE customers SET password_hash = ? WHERE email = ?')
    .run(hashPassword(password), email.trim().toLowerCase());
  return Number(result.changes) > 0;
}

export function updateCustomerPasswordById(id: number, password: string) {
  const result = getDb()
    .prepare('UPDATE customers SET password_hash = ? WHERE id = ?')
    .run(hashPassword(password), id);
  return Number(result.changes) > 0;
}

export function getCustomerPasswordHashById(id: number): string | null {
  const row = getDb().prepare('SELECT password_hash FROM customers WHERE id = ?').get(id) as Row | undefined;
  return row ? S(row.password_hash) : null;
}

export function getCustomerByEmail(email: string) {
  const row = getDb().prepare('SELECT * FROM customers WHERE email = ? COLLATE NOCASE').get(email) as Row | undefined;
  if (!row) return null;
  return {
    id: N(row.id),
    name: S(row.name),
    email: S(row.email),
    phone: S(row.phone),
  };
}

export function updateCustomerProfile(
  customerId: number,
  data: { name?: string; phone?: string; avatar?: string }
) {
  const db = getDb();
  const sets: string[] = [];
  const params: (string | number)[] = [];

  if (data.name !== undefined && data.name.trim()) {
    sets.push('name = ?', 'initials = ?');
    params.push(data.name.trim(), initialsFor(data.name));
  }
  if (data.phone !== undefined) {
    sets.push('phone = ?');
    params.push(data.phone.trim());
  }
  if (data.avatar !== undefined) {
    sets.push('avatar = ?');
    params.push(data.avatar.trim());
  }

  if (sets.length === 0) return null;
  params.push(customerId);

  db.prepare(`UPDATE customers SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId) as Row | undefined;
  return row ? toCustomer(row) : null;
}

export function getCustomerById(id: number | string): DbCustomer | null {
  const row = getDb().prepare('SELECT * FROM customers WHERE id = ?').get(Number(id)) as Row | undefined;
  return row ? toCustomer(row) : null;
}

export function adminUpdateCustomer(
  id: number,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    tier?: string;
    isVerified?: boolean;
    avatar?: string;
  }
): DbCustomer | null {
  const db = getDb();
  const sets: string[] = [];
  const params: (string | number)[] = [];

  if (data.name !== undefined && data.name.trim()) {
    sets.push('name = ?', 'initials = ?');
    params.push(data.name.trim(), initialsFor(data.name));
  }
  if (data.email !== undefined && data.email.trim()) {
    sets.push('email = ?');
    params.push(data.email.trim().toLowerCase());
  }
  if (data.phone !== undefined) {
    sets.push('phone = ?');
    params.push(data.phone.trim());
  }
  if (data.location !== undefined) {
    sets.push('location = ?');
    params.push(data.location.trim());
  }
  if (data.tier !== undefined) {
    sets.push('tier = ?');
    params.push(data.tier.trim());
  }
  if (data.isVerified !== undefined) {
    sets.push('is_verified = ?');
    params.push(data.isVerified ? 1 : 0);
  }
  if (data.avatar !== undefined) {
    sets.push('avatar = ?');
    params.push(data.avatar.trim());
  }

  if (sets.length === 0) return getCustomerById(id);
  params.push(id);

  db.prepare(`UPDATE customers SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  return getCustomerById(id);
}

export function adminDeleteCustomer(id: number): boolean {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE customer_id = ?').run(id);
  db.prepare('DELETE FROM addresses WHERE customer_id = ?').run(id);
  const result = db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

export function adminCreateCustomer(data: {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  tier?: string;
  password?: string;
}): { ok: boolean; customer?: DbCustomer; error?: string } {
  const db = getDb();
  const email = data.email.trim().toLowerCase();
  if (!email || !data.name.trim()) {
    return { ok: false, error: 'Name and email are required.' };
  }

  const existing = db.prepare('SELECT 1 FROM customers WHERE email = ?').get(email);
  if (existing) {
    return { ok: false, error: 'A customer with this email already exists.' };
  }

  const initials = initialsFor(data.name);
  const passwordHash = data.password ? hashPassword(data.password) : hashPassword('NovaCustomer123!');
  const tier = data.tier || 'new';

  const res = db
    .prepare(
      `INSERT INTO customers (email, name, phone, location, initials, avatar, password_hash, tier, joined_at, is_verified, orders_count, spent)
       VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, 1, 0, 0)`
    )
    .run(
      email,
      data.name.trim(),
      data.phone?.trim() || '',
      data.location?.trim() || '',
      initials,
      passwordHash,
      tier,
      new Date().toISOString()
    );

  const customer = getCustomerById(Number(res.lastInsertRowid));
  return { ok: true, customer: customer || undefined };
}

/* ------------------------------------------------------------- addresses -- */

export interface DbAddress {
  id: number;
  customerId: number;
  label: string;
  type: 'home' | 'work' | 'other';
  recipient: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  zip: string;
  isDefault: boolean;
  createdAt: string;
}

function toAddress(row: Row): DbAddress {
  return {
    id: N(row.id),
    customerId: N(row.customer_id),
    label: S(row.label),
    type: (S(row.type) as any) || 'home',
    recipient: S(row.recipient),
    phone: S(row.phone),
    address: S(row.address),
    city: S(row.city),
    country: S(row.country),
    zip: S(row.zip),
    isDefault: toBool(row.is_default),
    createdAt: S(row.created_at),
  };
}

export function listAddresses(customerId: number) {
  const rows = getDb()
    .prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC')
    .all(customerId) as Row[];
  return rows.map(toAddress);
}

export function createAddress(input: Omit<DbAddress, 'id' | 'createdAt'>) {
  const db = getDb();
  if (input.isDefault) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(input.customerId);
  }
  const result = db
    .prepare(
      `INSERT INTO addresses (
        customer_id, label, type, recipient, phone, address, city, country, zip, is_default, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.customerId,
      input.label,
      input.type,
      input.recipient,
      input.phone,
      input.address,
      input.city,
      input.country,
      input.zip,
      toInt(input.isDefault),
      new Date().toISOString()
    );
  return result.lastInsertRowid;
}

export function deleteAddress(id: number, customerId: number) {
  const result = getDb()
    .prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?')
    .run(id, customerId);
  return Number(result.changes) > 0;
}

export function setAddressDefault(id: number, customerId: number) {
  const db = getDb();
  db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(customerId);
  db.prepare('UPDATE addresses SET is_default = 1 WHERE id = ? AND customer_id = ?').run(
    id,
    customerId
  );
}

export function signInSocial(provider: 'google' | 'apple', id: string, email: string, name: string) {
  const db = getDb();
  const idCol = provider === 'google' ? 'google_id' : 'apple_id';

  // 1. Try by social ID
  let row = db.prepare(`SELECT * FROM customers WHERE ${idCol} = ?`).get(id) as Row | undefined;

  // 2. Try by email if not found (and link them)
  if (!row) {
    row = db.prepare('SELECT * FROM customers WHERE email = ?').get(email.toLowerCase()) as
      | Row
      | undefined;
    if (row) {
      db.prepare(`UPDATE customers SET ${idCol} = ? WHERE id = ?`).run(id, N(row.id));
    }
  }

  // 3. Create new customer if still not found
  if (!row) {
    const initials = name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    try {
      const result = db
        .prepare(
          `INSERT INTO customers (email, name, initials, joined_at, ${idCol})
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(email.toLowerCase(), name, initials, new Date().toISOString(), id);
      row = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid) as Row;
    } catch (err: any) {
      // If password_hash NOT NULL constraint still exists, provide a random one
      if (err.message.includes('NOT NULL') && err.message.includes('password_hash')) {
        const result = db
          .prepare(
            `INSERT INTO customers (email, name, initials, joined_at, password_hash, ${idCol})
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(
            email.toLowerCase(),
            name,
            initials,
            new Date().toISOString(),
            hashPassword(Math.random().toString(36)),
            id
          );
        row = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid) as Row;
      } else {
        throw err;
      }
    }
  }

  const customer = toCustomer(row);
  return { ok: true as const, customer, session: issueSession(customer.id) };
}

/* ----------------------------------------------------------------- media -- */

export interface DbMedia {
  id: number;
  url: string;
  name: string;
  kind: 'image' | 'video';
  sizeBytes: number;
  alt: string;
  productId: number | null;
  createdAt: string;
}

function toMedia(row: Row): DbMedia {
  return {
    id: N(row.id),
    url: S(row.url),
    name: S(row.name),
    kind: S(row.kind) === 'video' ? 'video' : 'image',
    sizeBytes: N(row.size_bytes),
    alt: S(row.alt),
    productId: row.product_id == null ? null : N(row.product_id),
    createdAt: S(row.created_at),
  };
}

export function listMedia(limit = 200) {
  return (
    getDb().prepare('SELECT * FROM media ORDER BY id DESC LIMIT ?').all(limit) as Row[]
  ).map(toMedia);
}

export function recordMedia(input: {
  url: string;
  name: string;
  kind: 'image' | 'video';
  sizeBytes?: number;
  alt?: string;
  productId?: number | null;
}) {
  const result = getDb()
    .prepare(
      `INSERT INTO media (url, name, kind, size_bytes, alt, product_id, created_at)
       VALUES (?,?,?,?,?,?,?)`
    )
    .run(
      input.url,
      input.name,
      input.kind,
      input.sizeBytes ?? 0,
      input.alt ?? '',
      input.productId ?? null,
      new Date().toISOString()
    );
  return toMedia(
    getDb().prepare('SELECT * FROM media WHERE id = ?').get(Number(result.lastInsertRowid)) as Row
  );
}

export function deleteMedia(id: number) {
  const result = getDb().prepare('DELETE FROM media WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

/* ------------------------------------------------------------ dashboards -- */

/** Live counts for the admin dashboard, so its headline numbers are real. */
export function storeStats() {
  const db = getDb();
  const one = <T>(sql: string, fallback: T) => (db.prepare(sql).get() as Row | undefined) ?? (fallback as Row);
  const products = one('SELECT COUNT(*) AS n FROM products WHERE deleted_at IS NULL', { n: 0 });
  const pending = one("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending'", { n: 0 });
  const orders = one('SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS revenue FROM orders', { n: 0, revenue: 0 });
  const customers = one('SELECT COUNT(*) AS n FROM customers', { n: 0 });
  const lowStock = one(
    'SELECT COUNT(*) AS n FROM products WHERE deleted_at IS NULL AND stock <= 10',
    { n: 0 }
  );
  return {
    products: N(products.n),
    pendingOrders: N(pending.n),
    orders: N(orders.n),
    revenue: N(orders.revenue),
    customers: N(customers.n),
    lowStock: N(lowStock.n),
  };
}

/* ------------------------------------------------------------- hero slides -- */

export interface DbHeroSlide {
  id: number;
  badge: string;
  badgeIcon: string;
  titleLine1: string;
  titleLine2: string;
  sparkleEmoji: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  gradient: string;
  blobColor1: string;
  blobColor2: string;
  modelImage: string;
  accentColor: string;
  sortOrder: number;
  active: boolean;
  translations?: DbTranslation[];
}

function toHeroSlide(row: Row, translations: DbTranslation[] = []): DbHeroSlide {
  const slide: DbHeroSlide = {
    id: N(row.id),
    badge: S(row.badge),
    badgeIcon: S(row.badge_icon),
    titleLine1: S(row.title_line1),
    titleLine2: S(row.title_line2),
    sparkleEmoji: S(row.sparkle_emoji),
    subtitle: S(row.subtitle),
    ctaText: S(row.cta_text),
    ctaLink: S(row.cta_link),
    gradient: S(row.gradient),
    blobColor1: S(row.blob_color1),
    blobColor2: S(row.blob_color2),
    modelImage: S(row.model_image),
    accentColor: S(row.accent_color),
    sortOrder: N(row.sort_order),
    active: toBool(row.active),
  };

  if (Array.isArray(translations)) {
    translations.forEach((t) => {
      if (t.fieldName === 'badge' && t.text) slide.badge = t.text;
      if (t.fieldName === 'titleLine1' && t.text) slide.titleLine1 = t.text;
      if (t.fieldName === 'titleLine2' && t.text) slide.titleLine2 = t.text;
      if (t.fieldName === 'subtitle' && t.text) slide.subtitle = t.text;
      if (t.fieldName === 'ctaText' && t.text) slide.ctaText = t.text;
    });
  }

  return slide;
}

export function listHeroSlides(options: { includeInactive?: boolean; locale?: string; includeTranslations?: boolean } = {}) {
  const db = getDb();
  const clause = options.includeInactive ? '' : 'WHERE active = 1';
  const rows = db
    .prepare(`SELECT * FROM hero_slides ${clause} ORDER BY sort_order ASC`)
    .all() as Row[];

  let tMap = new Map<string, DbTranslation[]>();
  const ids = rows.map(r => String(N(r.id)));

  if (ids.length > 0) {
    if (options.locale && options.locale !== 'en') {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'hero_slides' AND record_id IN (${ids.map(() => '?').join(',')}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map((row) => toHeroSlide(row, tMap.get(String(N(row.id)))));
    } else if (options.includeTranslations) {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'hero_slides' AND record_id IN (${ids.map(() => '?').join(',')})`
      ).all(...ids) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map((row) => {
    const id = String(N(row.id));
    const translations = tMap.get(id) || [];
    const slide = toHeroSlide(row);
    if (options.includeTranslations) {
      slide.translations = translations;
    }
    return slide;
  });
}

export function upsertHeroSlide(input: Partial<DbHeroSlide> & { id?: number }) {
  const db = getDb();
  let row: Row;
  if (input.id) {
    const columns = [
      'badge', 'badge_icon', 'title_line1', 'title_line2', 'sparkle_emoji',
      'subtitle', 'cta_text', 'cta_link', 'gradient', 'blob_color1',
      'blob_color2', 'model_image', 'accent_color', 'sort_order', 'active'
    ];
    const sets: string[] = [];
    const values: any[] = [];

    columns.forEach(col => {
      const key = col.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase()) as keyof DbHeroSlide;
      if (key in input) {
        sets.push(`${col} = ?`);
        values.push(key === 'active' ? toInt(input[key] as boolean) : input[key]);
      }
    });

    if (sets.length > 0) {
      values.push(input.id);
      db.prepare(`UPDATE hero_slides SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    }
    row = db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(input.id) as Row;
  } else {
    const result = db.prepare(`
      INSERT INTO hero_slides (
        badge, badge_icon, title_line1, title_line2, sparkle_emoji, subtitle,
        cta_text, cta_link, gradient, blob_color1, blob_color2, model_image,
        accent_color, sort_order, active
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      input.badge ?? '',
      input.badgeIcon ?? 'sparkle',
      input.titleLine1 ?? '',
      input.titleLine2 ?? '',
      input.sparkleEmoji ?? '✨',
      input.subtitle ?? '',
      input.ctaText ?? 'Shop Now',
      input.ctaLink ?? '/',
      input.gradient ?? 'from-purple-600 to-indigo-600',
      input.blobColor1 ?? 'from-pink-500 to-rose-500',
      input.blobColor2 ?? 'from-purple-500 to-pink-500',
      input.modelImage ?? '',
      input.accentColor ?? '#ffffff',
      input.sortOrder ?? 0,
      toInt(input.active ?? true)
    );
    row = db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(Number(result.lastInsertRowid)) as Row;
  }

  return toHeroSlide(row);
}

export function deleteHeroSlide(id: number) {
  const result = getDb().prepare('DELETE FROM hero_slides WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

/* ----------------------------------------------------------- promo cards -- */

export interface DbPromoCard {
  id: number;
  badge: string;
  badgeIcon: string;
  title: string;
  subtitle: string;
  discountText: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  bgGradient: string;
  cardType: string;
  sortOrder: number;
  active: boolean;
  translations?: DbTranslation[];
}

function toPromoCard(row: Row, translations: DbTranslation[] = []): DbPromoCard {
  const card: DbPromoCard = {
    id: N(row.id),
    badge: S(row.badge),
    badgeIcon: S(row.badge_icon) || 'flame',
    title: S(row.title),
    subtitle: S(row.subtitle),
    discountText: S(row.discount_text),
    ctaText: S(row.cta_text) || 'Shop now',
    ctaLink: S(row.cta_link) || '/deals',
    image: S(row.image),
    bgGradient: S(row.bg_gradient) || 'rose',
    cardType: S(row.card_type) || 'countdown',
    sortOrder: N(row.sort_order),
    active: toBool(row.active),
  };

  if (Array.isArray(translations)) {
    translations.forEach((t) => {
      if (t.fieldName === 'badge' && t.text) card.badge = t.text;
      if (t.fieldName === 'title' && t.text) card.title = t.text;
      if (t.fieldName === 'subtitle' && t.text) card.subtitle = t.text;
      if (t.fieldName === 'discountText' && t.text) card.discountText = t.text;
      if (t.fieldName === 'ctaText' && t.text) card.ctaText = t.text;
    });
  }

  return card;
}

export function listPromoCards(options: { includeInactive?: boolean; locale?: string; includeTranslations?: boolean } = {}) {
  const db = getDb();
  const clause = options.includeInactive ? '' : 'WHERE active = 1';
  const rows = db
    .prepare(`SELECT * FROM promo_cards ${clause} ORDER BY sort_order ASC`)
    .all() as Row[];

  let tMap = new Map<string, DbTranslation[]>();
  const ids = rows.map(r => String(N(r.id)));

  if (ids.length > 0) {
    if (options.locale && options.locale !== 'en') {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'promo_cards' AND record_id IN (${ids.map(() => '?').join(',')}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map((row) => toPromoCard(row, tMap.get(String(N(row.id)))));
    } else if (options.includeTranslations) {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'promo_cards' AND record_id IN (${ids.map(() => '?').join(',')})`
      ).all(...ids) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map((row) => {
    const id = String(N(row.id));
    const translations = tMap.get(id) || [];
    const card = toPromoCard(row);
    if (options.includeTranslations) {
      card.translations = translations;
    }
    return card;
  });
}

export function upsertPromoCard(input: Partial<DbPromoCard> & { id?: number }) {
  const db = getDb();
  let row: Row;
  if (input.id) {
    const columns = [
      'badge', 'badge_icon', 'title', 'subtitle', 'discount_text',
      'cta_text', 'cta_link', 'image', 'bg_gradient', 'card_type',
      'sort_order', 'active'
    ];
    const sets: string[] = [];
    const values: any[] = [];

    columns.forEach(col => {
      const key = col.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase()) as keyof DbPromoCard;
      if (key in input) {
        sets.push(`${col} = ?`);
        values.push(key === 'active' ? toInt(input[key] as boolean) : input[key]);
      }
    });

    if (sets.length > 0) {
      values.push(input.id);
      db.prepare(`UPDATE promo_cards SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    }
    row = db.prepare('SELECT * FROM promo_cards WHERE id = ?').get(input.id) as Row;
  } else {
    const result = db.prepare(`
      INSERT INTO promo_cards (
        badge, badge_icon, title, subtitle, discount_text, cta_text,
        cta_link, image, bg_gradient, card_type, sort_order, active
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      input.badge ?? 'Special Offer',
      input.badgeIcon ?? 'flame',
      input.title ?? 'Promo Deal',
      input.subtitle ?? '',
      input.discountText ?? '',
      input.ctaText ?? 'Shop now',
      input.ctaLink ?? '/deals',
      input.image ?? '',
      input.bgGradient ?? 'rose',
      input.cardType ?? 'badge',
      input.sortOrder ?? 0,
      toInt(input.active ?? true)
    );
    row = db.prepare('SELECT * FROM promo_cards WHERE id = ?').get(Number(result.lastInsertRowid)) as Row;
  }

  return toPromoCard(row);
}

export function deletePromoCard(id: number) {
  const result = getDb().prepare('DELETE FROM promo_cards WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

/* -------------------------------------------------------- top deals cards -- */

export interface DbTopDealsCard {
  id: number;
  title: string;
  subtitle: string;
  discountText: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  bgGradient: string;
  accentColor: string;
  sortOrder: number;
  active: boolean;
  translations?: DbTranslation[];
}

function toTopDealsCard(row: Row, translations: DbTranslation[] = []): DbTopDealsCard {
  const card: DbTopDealsCard = {
    id: N(row.id),
    title: S(row.title),
    subtitle: S(row.subtitle),
    discountText: S(row.discount_text),
    ctaText: S(row.cta_text || 'Shop Now'),
    ctaLink: S(row.cta_link || '/products'),
    image: S(row.image),
    bgGradient: S(row.bg_gradient || 'rose'),
    accentColor: S(row.accent_color || 'text-rose-500'),
    sortOrder: N(row.sort_order),
    active: toBool(row.active),
  };

  if (Array.isArray(translations)) {
    translations.forEach((t) => {
      if (t.fieldName === 'title' && t.text) card.title = t.text;
      if (t.fieldName === 'subtitle' && t.text) card.subtitle = t.text;
      if (t.fieldName === 'discountText' && t.text) card.discountText = t.text;
      if (t.fieldName === 'ctaText' && t.text) card.ctaText = t.text;
    });
  }

  return card;
}

export function listTopDealsCards(options: { includeInactive?: boolean; locale?: string; includeTranslations?: boolean } = {}) {
  const db = getDb();

  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS top_deals_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT "",
        discount_text TEXT NOT NULL DEFAULT "",
        cta_text TEXT NOT NULL DEFAULT "Shop Now",
        cta_link TEXT NOT NULL DEFAULT "/products?category=Fashion",
        image TEXT NOT NULL,
        bg_gradient TEXT NOT NULL DEFAULT "rose",
        accent_color TEXT NOT NULL DEFAULT "text-rose-500",
        sort_order INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1
      )
    `);

    const countRow = db.prepare('SELECT COUNT(*) as n FROM top_deals_cards').get() as { n: number };
    if (!countRow || Number(countRow.n) === 0) {
      const insertTopDeals = db.prepare(`
        INSERT INTO top_deals_cards (
          title, subtitle, discount_text, cta_text, cta_link,
          image, bg_gradient, accent_color, sort_order, active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const INITIAL_TOP_DEALS = [
        {
          title: 'Gaming Mice Deals',
          subtitle: 'Up to 30% Off',
          discountText: 'Limited Stock',
          ctaText: 'Shop Now',
          ctaLink: '/products?group=MOUSE',
          image: '/uploads/categories/mouse.jpg',
          bgGradient: 'rose',
          accentColor: 'text-rose-500',
        },
        {
          title: 'Keyboard Deals',
          subtitle: 'Up to 35% Off',
          discountText: 'Top Brands',
          ctaText: 'Shop Now',
          ctaLink: '/products?group=KEYBOARD',
          image: '/uploads/categories/keyboard.jpg',
          bgGradient: 'blue',
          accentColor: 'text-blue-500',
        },
        {
          title: 'Controller Deals',
          subtitle: 'Up to 25% Off',
          discountText: 'Trending',
          ctaText: 'Shop Now',
          ctaLink: '/products?group=CONTROLLER',
          image: '/uploads/categories/controller.jpg',
          bgGradient: 'purple',
          accentColor: 'text-purple-600',
        },
      ];

      INITIAL_TOP_DEALS.forEach((d, index) => {
        insertTopDeals.run(
          d.title,
          d.subtitle,
          d.discountText,
          d.ctaText,
          d.ctaLink,
          d.image,
          d.bgGradient,
          d.accentColor,
          index,
          1
        );
      });
    }
  } catch (err) {
    console.error('Error ensuring top_deals_cards table:', err);
  }

  const clause = options.includeInactive ? '' : 'WHERE active = 1';
  const rows = db
    .prepare(`SELECT * FROM top_deals_cards ${clause} ORDER BY sort_order ASC`)
    .all() as Row[];

  let tMap = new Map<string, DbTranslation[]>();
  const ids = rows.map(r => String(N(r.id)));

  if (ids.length > 0) {
    if (options.locale && options.locale !== 'en') {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'top_deals_cards' AND record_id IN (${ids.map(() => '?').join(',')}) AND locale = ?`
      ).all(...ids, options.locale) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });

      return rows.map((row) => toTopDealsCard(row, tMap.get(String(N(row.id)))));
    } else if (options.includeTranslations) {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'top_deals_cards' AND record_id IN (${ids.map(() => '?').join(',')})`
      ).all(...ids) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map((row) => {
    const id = String(N(row.id));
    const translations = tMap.get(id) || [];
    const card = toTopDealsCard(row);
    if (options.includeTranslations) {
      card.translations = translations;
    }
    return card;
  });
}

export function upsertTopDealsCard(input: Partial<DbTopDealsCard> & { id?: number }) {
  const db = getDb();
  let row: Row;
  if (input.id) {
    const columns = [
      'title', 'subtitle', 'discount_text',
      'cta_text', 'cta_link', 'image', 'bg_gradient', 'accent_color',
      'sort_order', 'active'
    ];
    const sets: string[] = [];
    const values: any[] = [];

    columns.forEach(col => {
      const key = col.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase()) as keyof DbTopDealsCard;
      if (key in input) {
        sets.push(`${col} = ?`);
        values.push(key === 'active' ? toInt(input[key] as boolean) : input[key]);
      }
    });

    if (sets.length > 0) {
      values.push(input.id);
      db.prepare(`UPDATE top_deals_cards SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    }
    row = db.prepare('SELECT * FROM top_deals_cards WHERE id = ?').get(input.id) as Row;
  } else {
    const result = db.prepare(`
      INSERT INTO top_deals_cards (
        title, subtitle, discount_text, cta_text,
        cta_link, image, bg_gradient, accent_color, sort_order, active
      ) VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(
      input.title ?? 'Deals of the Day',
      input.subtitle ?? 'Up to 50% Off',
      input.discountText ?? '',
      input.ctaText ?? 'Shop Now',
      input.ctaLink ?? '/products',
      input.image ?? '',
      input.bgGradient ?? 'rose',
      input.accentColor ?? 'text-rose-500',
      input.sortOrder ?? 0,
      toInt(input.active ?? true)
    );
    row = db.prepare('SELECT * FROM top_deals_cards WHERE id = ?').get(Number(result.lastInsertRowid)) as Row;
  }

  return toTopDealsCard(row);
}

export function deleteTopDealsCard(id: number) {
  const result = getDb().prepare('DELETE FROM top_deals_cards WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

/* ------------------------------------------------------------------ brands -- */

export interface DbBrand {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  logo: string;
  cover: string;
  website: string;
  accent: string;
  featured: boolean;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  /** Live computed metrics */
  productCount: number;
  liveCount: number;
  unitsSold: number;
  revenue: number;
  rating: number;
  groups: string[];
  translations?: DbTranslation[];
}

function toBrand(row: Row, translations: DbTranslation[] = [], computedStats?: any): DbBrand {
  const brand: DbBrand = {
    id: N(row.id),
    slug: S(row.slug),
    name: S(row.name),
    category: S(row.category),
    description: S(row.description),
    logo: S(row.logo),
    cover: S(row.cover),
    website: S(row.website),
    accent: S(row.accent || 'from-orange-100 to-rose-100'),
    featured: toBool(row.featured),
    active: toBool(row.active),
    sortOrder: N(row.sort_order),
    createdAt: S(row.created_at),
    productCount: computedStats?.productCount ?? 0,
    liveCount: computedStats?.liveCount ?? 0,
    unitsSold: computedStats?.unitsSold ?? 0,
    revenue: computedStats?.revenue ?? 0,
    rating: computedStats?.rating ?? 4.8,
    groups: computedStats?.groups ?? [],
  };

  if (Array.isArray(translations)) {
    translations.forEach((t) => {
      if (t.fieldName === 'name' && t.text) brand.name = t.text;
      if (t.fieldName === 'category' && t.text) brand.category = t.text;
      if (t.fieldName === 'description' && t.text) brand.description = t.text;
    });
  }

  return brand;
}

export function listBrands(options: {
  includeInactive?: boolean;
  featuredOnly?: boolean;
  locale?: string;
  includeTranslations?: boolean;
} = {}) {
  const db = getDb();

  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS brands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT "",
        description TEXT NOT NULL DEFAULT "",
        logo TEXT NOT NULL DEFAULT "",
        cover TEXT NOT NULL DEFAULT "",
        website TEXT NOT NULL DEFAULT "",
        accent TEXT NOT NULL DEFAULT "from-orange-100 to-rose-100",
        featured INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )
    `);
    db.exec('CREATE INDEX IF NOT EXISTS idx_brands_slug ON brands(slug)');

    const countRow = db.prepare('SELECT COUNT(*) as n FROM brands').get() as { n: number };
    if (!countRow || Number(countRow.n) === 0) {
      const insertBrand = db.prepare(`
        INSERT INTO brands (
          slug, name, category, description, logo, cover, website,
          accent, featured, active, sort_order, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const INITIAL_BRANDS = [
        { name: 'ATTACK SHARK', category: 'Gaming Gear & Esports', accent: 'from-red-500/20 to-neutral-900', featured: 1, logo: '/uploads/brands/attack_shark_logo.jpg', cover: '/uploads/brands/attack_shark_cover.jpg', website: 'https://attackshark.com' },
        { name: 'Nike', category: 'Footwear & Sportswear', accent: 'from-orange-100 to-rose-100', featured: 1 },
        { name: 'Apple', category: 'Electronics', accent: 'from-slate-100 to-slate-200', featured: 1 },
        { name: 'Adidas', category: 'Footwear & Sportswear', accent: 'from-sky-100 to-indigo-100', featured: 1 },
        { name: 'Chanel', category: 'Beauty & Fragrance', accent: 'from-neutral-100 to-stone-200', featured: 1 },
        { name: 'Coach', category: 'Bags & Accessories', accent: 'from-amber-100 to-orange-100', featured: 0 },
        { name: 'Dior', category: 'Beauty & Fragrance', accent: 'from-purple-100 to-fuchsia-100', featured: 0 },
        { name: 'Gentle Monster', category: 'Eyewear', accent: 'from-zinc-100 to-slate-200', featured: 0 },
        { name: 'Ninja', category: 'Home & Kitchen', accent: 'from-teal-100 to-emerald-100', featured: 0 },
        { name: 'Samsung', category: 'Electronics', accent: 'from-blue-100 to-cyan-100', featured: 0 },
        { name: 'Sony', category: 'Electronics & Audio', accent: 'from-indigo-100 to-violet-100', featured: 0 },
        { name: 'The Ordinary', category: 'Skincare', accent: 'from-lime-100 to-emerald-100', featured: 0 },
        { name: 'Zara', category: 'Fashion', accent: 'from-rose-100 to-pink-100', featured: 0 },
      ];

      const today = new Date().toISOString().slice(0, 10);
      INITIAL_BRANDS.forEach((b: any, index) => {
        const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        insertBrand.run(
          slug,
          b.name,
          b.category,
          b.description || `${b.name} authentic products and official collections.`,
          b.logo || '',
          b.cover || '',
          b.website || '',
          b.accent,
          b.featured,
          1,
          index,
          today
        );
      });
    }
  } catch (err) {
    console.error('Error ensuring brands table:', err);
  }

  const where: string[] = [];
  if (!options.includeInactive) where.push('active = 1');
  if (options.featuredOnly) where.push('featured = 1');
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = db.prepare(`SELECT * FROM brands ${clause} ORDER BY sort_order ASC, name ASC`).all() as Row[];

  // Fetch live product metrics for each brand
  const statsMap = new Map<string, {
    productCount: number;
    liveCount: number;
    unitsSold: number;
    revenue: number;
    rating: number;
    groups: string[];
    cover: string;
  }>();

  try {
    const productStats = db.prepare(`
      SELECT
        brand,
        COUNT(*) as product_count,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as live_count,
        COALESCE(SUM(units_sold), 0) as units_sold,
        COALESCE(SUM(price * units_sold), 0) as revenue,
        COALESCE(AVG(rating), 4.8) as avg_rating,
        MIN(image) as cover_sample
      FROM products
      WHERE deleted_at IS NULL
      GROUP BY brand
    `).all() as Row[];

    productStats.forEach(st => {
      const bName = S(st.brand).toLowerCase();
      statsMap.set(bName, {
        productCount: N(st.product_count),
        liveCount: N(st.live_count),
        unitsSold: N(st.units_sold),
        revenue: N(st.revenue),
        rating: Number((Number(st.avg_rating || 4.8)).toFixed(1)),
        groups: [],
        cover: S(st.cover_sample),
      });
    });

    const groupsRows = db.prepare(`
      SELECT DISTINCT brand, category_group FROM products WHERE deleted_at IS NULL
    `).all() as { brand: string; category_group: string }[];

    groupsRows.forEach(g => {
      const bName = S(g.brand).toLowerCase();
      const existing = statsMap.get(bName);
      if (existing) {
        existing.groups.push(S(g.category_group));
      }
    });
  } catch { }

  let tMap = new Map<string, DbTranslation[]>();
  const slugs = rows.map(r => S(r.slug));

  if (slugs.length > 0) {
    if (options.locale && options.locale !== 'en') {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'brands' AND record_id IN (${slugs.map(() => '?').join(',')}) AND locale = ?`
      ).all(...slugs, options.locale) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    } else if (options.includeTranslations) {
      const translations = db.prepare(
        `SELECT * FROM translations WHERE table_name = 'brands' AND record_id IN (${slugs.map(() => '?').join(',')})`
      ).all(...slugs) as Row[];

      translations.forEach(t => {
        const id = S(t.record_id);
        if (!tMap.has(id)) tMap.set(id, []);
        tMap.get(id)!.push({
          tableName: S(t.table_name),
          recordId: S(t.record_id),
          fieldName: S(t.field_name),
          locale: S(t.locale),
          text: S(t.text)
        });
      });
    }
  }

  return rows.map((row) => {
    const slug = S(row.slug);
    const bName = S(row.name).toLowerCase();
    const stats = statsMap.get(bName) || {
      productCount: 0,
      liveCount: 0,
      unitsSold: 0,
      revenue: 0,
      rating: 4.8,
      groups: [],
      cover: S(row.cover),
    };
    if (!row.cover && stats.cover) {
      row.cover = stats.cover;
    }

    const brand = toBrand(row, tMap.get(slug), stats);
    if (options.includeTranslations) {
      brand.translations = tMap.get(slug) || [];
    }
    return brand;
  });
}

export function getBrandBySlug(slug: string, options: { locale?: string } = {}) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM brands WHERE slug = ?').get(slug) as Row;
  if (!row) return null;

  let translations: DbTranslation[] = [];
  if (options.locale && options.locale !== 'en') {
    const tRows = db.prepare(
      "SELECT * FROM translations WHERE table_name = 'brands' AND record_id = ? AND locale = ?"
    ).all(slug, options.locale) as Row[];

    translations = tRows.map(t => ({
      tableName: S(t.table_name),
      recordId: S(t.record_id),
      fieldName: S(t.field_name),
      locale: S(t.locale),
      text: S(t.text)
    }));
  }

  return toBrand(row, translations);
}

export function upsertBrand(input: Partial<DbBrand> & { id?: number }) {
  const db = getDb();
  const name = String(input.name ?? '').trim();
  const baseSlug = input.slug?.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';

  let row: Row;
  if (input.id) {
    const columns = [
      'slug', 'name', 'category', 'description', 'logo', 'cover',
      'website', 'accent', 'featured', 'active', 'sort_order'
    ];
    const sets: string[] = [];
    const values: any[] = [];

    columns.forEach(col => {
      const key = col.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase()) as keyof DbBrand;
      if (key in input) {
        sets.push(`${col} = ?`);
        values.push(key === 'featured' || key === 'active' ? toInt(input[key] as boolean) : input[key]);
      }
    });

    if (sets.length > 0) {
      values.push(input.id);
      db.prepare(`UPDATE brands SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    }
    row = db.prepare('SELECT * FROM brands WHERE id = ?').get(input.id) as Row;
  } else {
    // Check for unique slug
    let slug = baseSlug;
    let attempt = 1;
    while (db.prepare('SELECT 1 FROM brands WHERE slug = ?').get(slug)) {
      slug = `${baseSlug}-${++attempt}`;
    }

    const today = new Date().toISOString().slice(0, 10);
    const result = db.prepare(`
      INSERT INTO brands (
        slug, name, category, description, logo, cover, website,
        accent, featured, active, sort_order, created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      slug,
      name,
      input.category ?? 'General',
      input.description ?? '',
      input.logo ?? '',
      input.cover ?? '',
      input.website ?? '',
      input.accent ?? 'from-orange-100 to-rose-100',
      toInt(input.featured ?? false),
      toInt(input.active ?? true),
      input.sortOrder ?? 0,
      today
    );
    row = db.prepare('SELECT * FROM brands WHERE id = ?').get(Number(result.lastInsertRowid)) as Row;
  }

  // Handle saving translations if provided
  if (row && Array.isArray(input.translations) && input.translations.length > 0) {
    const trInsert = db.prepare(
      `INSERT INTO translations (table_name, record_id, field_name, locale, text)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(table_name, record_id, field_name, locale) DO UPDATE SET text = excluded.text`
    );
    const rowSlug = S(row.slug);
    input.translations.forEach((tr) => {
      if (tr && tr.text && tr.text.trim()) {
        trInsert.run('brands', rowSlug, tr.fieldName, tr.locale, tr.text.trim());
      }
    });
  }

  return toBrand(row);
}

export function deleteBrand(idOrSlug: string | number) {
  const db = getDb();
  const numeric = Number(idOrSlug);
  const brand = Number.isFinite(numeric)
    ? (db.prepare('SELECT * FROM brands WHERE id = ?').get(numeric) as Row)
    : (db.prepare('SELECT * FROM brands WHERE slug = ?').get(String(idOrSlug)) as Row);

  if (!brand) return { ok: false, error: 'Brand not found' };

  // Check if any product is assigned to this brand
  const prodCount = db.prepare(
    'SELECT COUNT(*) as n FROM products WHERE brand = ? AND deleted_at IS NULL'
  ).get(brand.name) as { n: number };

  if (prodCount && prodCount.n > 0) {
    return {
      ok: false,
      error: `${prodCount.n} product(s) still belong to “${brand.name}”. Move them to another brand first before deleting.`,
    };
  }

  db.prepare('DELETE FROM brands WHERE id = ?').run(brand.id);
  db.prepare("DELETE FROM translations WHERE table_name = 'brands' AND record_id = ?").run(String(brand.slug));
  return { ok: true };
}

/* ------------------------------------------------------ admin notifications -- */

export interface DbAdminNotification {
  id: number;
  kind: string;
  title: string;
  body: string;
  href?: string;
  at: string;
  read: boolean;
}

export function listAdminNotifications(limit = 50) {
  const rows = getDb()
    .prepare('SELECT * FROM admin_notifications ORDER BY at DESC LIMIT ?')
    .all(limit) as Row[];
  return rows.map((row) => ({
    id: N(row.id),
    kind: S(row.kind),
    title: S(row.title),
    body: S(row.body),
    href: S(row.href) || undefined,
    at: S(row.at),
    read: toBool(row.read),
  }));
}

export function createAdminNotification(input: Omit<DbAdminNotification, 'id' | 'read'>) {
  const result = getDb()
    .prepare(
      'INSERT INTO admin_notifications (kind, title, body, href, at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(input.kind, input.title, input.body, input.href ?? null, input.at);
  return result.lastInsertRowid;
}

export function markAdminNotificationRead(id: number) {
  getDb().prepare('UPDATE admin_notifications SET read = 1 WHERE id = ?').run(id);
}

/* ----------------------------------------------------------- smtp settings -- */

export interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  secure: boolean;
  ignoreTLS?: boolean;
}

export function getSmtpSettings(): SmtpSettings | null {
  const row = getDb().prepare('SELECT * FROM smtp_settings WHERE id = 1').get() as Row | undefined;
  if (!row) return null;
  return {
    host: S(row.host),
    port: N(row.port),
    user: S(row.user),
    pass: S(row.pass),
    fromName: S(row.from_name),
    fromEmail: S(row.from_email),
    secure: toBool(row.secure),
    ignoreTLS: toBool(row.ignore_tls),
  };
}

export function upsertSmtpSettings(input: SmtpSettings) {
  const db = getDb();
  db.prepare(`
    INSERT INTO smtp_settings (id, host, port, user, pass, from_name, from_email, secure, ignore_tls)
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      host = excluded.host,
      port = excluded.port,
      user = excluded.user,
      pass = excluded.pass,
      from_name = excluded.from_name,
      from_email = excluded.from_email,
      secure = excluded.secure,
      ignore_tls = excluded.ignore_tls
  `).run(
    S(input.host),
    N(input.port),
    S(input.user),
    S(input.pass),
    S(input.fromName),
    S(input.fromEmail),
    toInt(input.secure),
    toInt(input.ignoreTLS === true)
  );
  return getSmtpSettings()!;
}

/* ---------------------------------------------------------- store settings -- */

export interface StoreSettings {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  locale: string;
  timezone: string;
  weightUnit: string;
  address: string;
  maintenance: boolean;
  guestCheckout: boolean;
  reviewsRequireApproval: boolean;
  stockThreshold: number;
  outOfStockBehaviour: string;
  freeShippingThreshold: number;
  standardRate: number;
  expressRate: number;
  localPickup: boolean;
  internationalShipping: boolean;
  cards: boolean;
  wallets: boolean;
  bankTransfer: boolean;
  cashOnDelivery: boolean;
  paypal: boolean;
  captureMode: string;
  enableTax: boolean;
  pricesIncludeTax: boolean;
  taxRate: number;
  taxLabel: string;
  taxByDestination: boolean;

  /* Payment Gateway Configurations */
  stripePublishableKey: string;
  stripeSecretKey: string;
  cardGatewayMode: 'test' | 'live';
  paypalClientId: string;
  paypalSecret: string;
  paypalMode: 'sandbox' | 'live';
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankSwiftCode: string;
  bankInstructions: string;
  codFee: number;
  codMaxLimit: number;
  codInstructions: string;
  walletMerchantId: string;

  emailOrderConfirmation: boolean;
  emailShipping: boolean;
  emailReviewRequest: boolean;
  emailAbandonedBag: boolean;
  pushLowStock: boolean;
  pushNewOrder: boolean;
  dailyDigest: boolean;
  digestEmail: string;
  twoFactorRequired: boolean;
  sessionTimeout: number;
  passwordMinLength: number;
  aiProvider: 'openai' | 'google' | 'openrouter' | 'puter';
  openaiKey: string;
  openaiModel: string;
  googleAiKey: string;
  googleAiModel: string;
  openrouterKey: string;
  openrouterModel: string;

  /* Integrations */
  ga4: string;
  gtm: string;
  gscToken: string;
  adsense: string;
  adsenseAutoAds: boolean;
  merchantCenterId: string;
  recaptchaSiteKey: string;
  metaPixel: string;
  facebookDomainVerify: string;
  tiktokPixel: string;
  pinterestTag: string;
  snapPixel: string;
  clarity: string;
  hotjar: string;
  bingVerify: string;
  plausibleDomain: string;
  mailchimpKey: string;
  mailchimpListId: string;
  chatProvider: 'none' | 'intercom' | 'crisp' | 'tawk';
  chatAppId: string;
  whatsapp: string;
  verificationTags: { id: string; name: string; content: string }[];
  customHead: string;
  customBodyEnd: string;

  /* Homepage Sections Visibility */
  showHeroBanner: boolean;
  showTrustBadges: boolean;
  showCategories: boolean;
  showPromoCards: boolean;
  showBestDeals: boolean;
  showRecommended: boolean;
  showAppDownload: boolean;
  showTestimonials: boolean;
  showNewsletter: boolean;

  /* Admin Email Notifications */
  emailNewOrderAdmin: boolean;
  newOrderAdminRecipients: string[];

  /* Base URL */
  baseUrl: string;

  /* Checkout Countries & City Rates */
  checkoutCountries: string[];
  cityDeliveryRates: Record<string, number>;

  /* Social Media Links */
  socialLinks: { platform: string; url: string }[];

  /* Store Logo */
  logoUrl: string;

  /* SEO & Metadata */
  seoTitle?: string;
  seoDescription?: string;
}

export function getStoreSettings(): StoreSettings | null {
  const row = getDb().prepare('SELECT * FROM store_settings WHERE id = 1').get() as Row | undefined;
  if (!row) return null;
  return {
    storeName: S(row.store_name),
    tagline: S(row.tagline),
    supportEmail: S(row.support_email),
    supportPhone: S(row.support_phone),
    currency: S(row.currency) || 'USD',
    locale: S(row.locale) || 'en-US',
    timezone: S(row.timezone) || 'Asia/Jakarta',
    weightUnit: S(row.weight_unit) || 'kg',
    address: S(row.address),
    maintenance: toBool(row.maintenance),
    guestCheckout: toBool(row.guest_checkout),
    reviewsRequireApproval: toBool(row.reviews_require_approval),
    stockThreshold: N(row.stock_threshold) || 20,
    outOfStockBehaviour: S(row.out_of_stock_behaviour) || 'hide-buy-button',
    freeShippingThreshold: N(row.free_shipping_threshold) || 50,
    standardRate: N(row.standard_rate) || 4.99,
    expressRate: N(row.express_rate) || 9.99,
    localPickup: toBool(row.local_pickup),
    internationalShipping: toBool(row.international_shipping),
    cards: toBool(row.cards),
    wallets: toBool(row.wallets),
    bankTransfer: toBool(row.bank_transfer),
    cashOnDelivery: toBool(row.cash_on_delivery),
    paypal: toBool(row.paypal),
    captureMode: S(row.capture_mode) || 'immediate',
    enableTax: row.enable_tax == null ? true : toBool(row.enable_tax),
    pricesIncludeTax: toBool(row.prices_include_tax),
    taxRate: row.tax_rate !== null && row.tax_rate !== undefined ? Number(row.tax_rate) : 0,
    taxLabel: S(row.tax_label) || 'VAT',
    taxByDestination: toBool(row.tax_by_destination),

    stripePublishableKey: S(row.stripe_publishable_key),
    stripeSecretKey: S(row.stripe_secret_key),
    cardGatewayMode: (S(row.card_gateway_mode) as any) || 'test',
    paypalClientId: S(row.paypal_client_id),
    paypalSecret: S(row.paypal_secret),
    paypalMode: (S(row.paypal_mode) as any) || 'sandbox',
    bankName: S(row.bank_name),
    bankAccountName: S(row.bank_account_name),
    bankAccountNumber: S(row.bank_account_number),
    bankSwiftCode: S(row.bank_swift_code),
    bankInstructions: S(row.bank_instructions),
    codFee: N(row.cod_fee) || 0,
    codMaxLimit: N(row.cod_max_limit) || 5000,
    codInstructions: S(row.cod_instructions),
    walletMerchantId: S(row.wallet_merchant_id),

    emailOrderConfirmation: toBool(row.email_order_confirmation),
    emailShipping: toBool(row.email_shipping),
    emailReviewRequest: toBool(row.email_review_request),
    emailAbandonedBag: toBool(row.email_abandoned_bag),
    pushLowStock: toBool(row.push_low_stock),
    pushNewOrder: toBool(row.push_new_order),
    dailyDigest: toBool(row.daily_digest),
    digestEmail: S(row.digest_email) || 'ops@novashop.com',
    twoFactorRequired: toBool(row.two_factor_required),
    sessionTimeout: N(row.session_timeout) || 30,
    passwordMinLength: N(row.password_min_length) || 12,
    aiProvider: (S(row.ai_provider) as any) || 'openai',
    openaiKey: S(row.openai_key),
    openaiModel: S(row.openai_model) || 'gpt-4o',
    googleAiKey: S(row.google_ai_key),
    googleAiModel: S(row.google_ai_model) || 'gemini-1.5-flash',
    openrouterKey: S(row.openrouter_key),
    openrouterModel: S(row.openrouter_model) || 'google/gemini-flash-1.5-8b:free',

    ga4: S(row.ga4),
    gtm: S(row.gtm),
    gscToken: S(row.gsc_token),
    adsense: S(row.adsense),
    adsenseAutoAds: toBool(row.adsense_auto_ads),
    merchantCenterId: S(row.merchant_center_id),
    recaptchaSiteKey: S(row.recaptcha_site_key),
    metaPixel: S(row.meta_pixel),
    facebookDomainVerify: S(row.facebook_domain_verify),
    tiktokPixel: S(row.tiktok_pixel),
    pinterestTag: S(row.pinterest_tag),
    snapPixel: S(row.snap_pixel),
    clarity: S(row.clarity),
    hotjar: S(row.hotjar),
    bingVerify: S(row.bing_verify),
    plausibleDomain: S(row.plausible_domain),
    mailchimpKey: S(row.mailchimp_key),
    mailchimpListId: S(row.mailchimp_list_id),
    chatProvider: (S(row.chat_provider) as any) || 'none',
    chatAppId: S(row.chat_app_id),
    whatsapp: S(row.whatsapp),
    verificationTags: JSON.parse(S(row.verification_tags) || '[]'),
    customHead: S(row.custom_head),
    customBodyEnd: S(row.custom_body_end),

    showHeroBanner: row.show_hero_banner == null ? true : toBool(row.show_hero_banner),
    showTrustBadges: row.show_trust_badges == null ? true : toBool(row.show_trust_badges),
    showCategories: row.show_categories == null ? true : toBool(row.show_categories),
    showPromoCards: row.show_promo_cards == null ? true : toBool(row.show_promo_cards),
    showBestDeals: row.show_best_deals == null ? true : toBool(row.show_best_deals),
    showRecommended: row.show_recommended == null ? true : toBool(row.show_recommended),
    showAppDownload: row.show_app_download == null ? true : toBool(row.show_app_download),
    showTestimonials: row.show_testimonials == null ? true : toBool(row.show_testimonials),
    showNewsletter: row.show_newsletter == null ? true : toBool(row.show_newsletter),
    emailNewOrderAdmin: toBool(row.email_new_order_admin),
    newOrderAdminRecipients: JSON.parse(S(row.new_order_admin_recipients) || '[]'),
    baseUrl: S(row.base_url),
    checkoutCountries: JSON.parse(S(row.checkout_countries) || '["Morocco"]'),
    cityDeliveryRates: JSON.parse(S(row.city_delivery_rates) || '{}'),
    socialLinks: JSON.parse(S(row.social_links) || '[]'),
    logoUrl: S(row.logo_url),
    seoTitle: S(row.seo_title),
    seoDescription: S(row.seo_description),
  };
}

export function upsertStoreSettings(input: StoreSettings) {
  const db = getDb();
  db.prepare(`
    INSERT INTO store_settings (
      id, store_name, tagline, support_email, support_phone, currency, locale,
      timezone, weight_unit, address, maintenance, guest_checkout,
      reviews_require_approval, stock_threshold, out_of_stock_behaviour,
      free_shipping_threshold, standard_rate, express_rate, local_pickup,
      international_shipping, cards, wallets, bank_transfer, cash_on_delivery,
      paypal, capture_mode, prices_include_tax, tax_rate, tax_label,
      tax_by_destination, email_order_confirmation, email_shipping,
      email_review_request, email_abandoned_bag, push_low_stock, push_new_order,
      daily_digest, digest_email, two_factor_required, session_timeout,
      password_min_length, ai_provider, openai_key, openai_model,
      google_ai_key, google_ai_model, openrouter_key, openrouter_model,
      ga4, gtm, gsc_token, adsense, adsense_auto_ads, merchant_center_id,
      recaptcha_site_key, meta_pixel, facebook_domain_verify, tiktok_pixel,
      pinterest_tag, snap_pixel, clarity, hotjar, bing_verify,
      plausible_domain, mailchimp_key, mailchimp_list_id, chat_provider,
      chat_app_id, whatsapp, verification_tags, custom_head, custom_body_end,
      show_hero_banner, show_trust_badges, show_categories, show_promo_cards,
      show_best_deals, show_recommended, show_app_download, show_testimonials, show_newsletter,
      email_new_order_admin, new_order_admin_recipients, base_url, enable_tax,
      stripe_publishable_key, stripe_secret_key, card_gateway_mode,
      paypal_client_id, paypal_secret, paypal_mode,
      bank_name, bank_account_name, bank_account_number, bank_swift_code, bank_instructions,
      cod_fee, cod_max_limit, cod_instructions, wallet_merchant_id, checkout_countries,
      city_delivery_rates, social_links, logo_url, seo_title, seo_description
    )
    VALUES (
      1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      store_name = excluded.store_name,
      tagline = excluded.tagline,
      support_email = excluded.support_email,
      support_phone = excluded.support_phone,
      currency = excluded.currency,
      locale = excluded.locale,
      timezone = excluded.timezone,
      weight_unit = excluded.weight_unit,
      address = excluded.address,
      maintenance = excluded.maintenance,
      guest_checkout = excluded.guest_checkout,
      reviews_require_approval = excluded.reviews_require_approval,
      stock_threshold = excluded.stock_threshold,
      out_of_stock_behaviour = excluded.out_of_stock_behaviour,
      free_shipping_threshold = excluded.free_shipping_threshold,
      standard_rate = excluded.standard_rate,
      express_rate = excluded.express_rate,
      local_pickup = excluded.local_pickup,
      international_shipping = excluded.international_shipping,
      cards = excluded.cards,
      wallets = excluded.wallets,
      bank_transfer = excluded.bank_transfer,
      cash_on_delivery = excluded.cash_on_delivery,
      paypal = excluded.paypal,
      capture_mode = excluded.capture_mode,
      prices_include_tax = excluded.prices_include_tax,
      tax_rate = excluded.tax_rate,
      tax_label = excluded.tax_label,
      tax_by_destination = excluded.tax_by_destination,
      email_order_confirmation = excluded.email_order_confirmation,
      email_shipping = excluded.email_shipping,
      email_review_request = excluded.email_review_request,
      email_abandoned_bag = excluded.email_abandoned_bag,
      push_low_stock = excluded.push_low_stock,
      push_new_order = excluded.push_new_order,
      daily_digest = excluded.daily_digest,
      digest_email = excluded.digest_email,
      two_factor_required = excluded.two_factor_required,
      session_timeout = excluded.session_timeout,
      password_min_length = excluded.password_min_length,
      ai_provider = excluded.ai_provider,
      openai_key = excluded.openai_key,
      openai_model = excluded.openai_model,
      google_ai_key = excluded.google_ai_key,
      google_ai_model = excluded.google_ai_model,
      openrouter_key = excluded.openrouter_key,
      openrouter_model = excluded.openrouter_model,
      ga4 = excluded.ga4,
      gtm = excluded.gtm,
      gsc_token = excluded.gsc_token,
      adsense = excluded.adsense,
      adsense_auto_ads = excluded.adsense_auto_ads,
      merchant_center_id = excluded.merchant_center_id,
      recaptcha_site_key = excluded.recaptcha_site_key,
      meta_pixel = excluded.meta_pixel,
      facebook_domain_verify = excluded.facebook_domain_verify,
      tiktok_pixel = excluded.tiktok_pixel,
      pinterest_tag = excluded.pinterest_tag,
      snap_pixel = excluded.snap_pixel,
      clarity = excluded.clarity,
      hotjar = excluded.hotjar,
      bing_verify = excluded.bing_verify,
      plausible_domain = excluded.plausible_domain,
      mailchimp_key = excluded.mailchimp_key,
      mailchimp_list_id = excluded.mailchimp_list_id,
      chat_provider = excluded.chat_provider,
      chat_app_id = excluded.chat_app_id,
      whatsapp = excluded.whatsapp,
      verification_tags = excluded.verification_tags,
      custom_head = excluded.custom_head,
      custom_body_end = excluded.custom_body_end,
      show_hero_banner = excluded.show_hero_banner,
      show_trust_badges = excluded.show_trust_badges,
      show_categories = excluded.show_categories,
      show_promo_cards = excluded.show_promo_cards,
      show_best_deals = excluded.show_best_deals,
      show_recommended = excluded.show_recommended,
      show_app_download = excluded.show_app_download,
      show_testimonials = excluded.show_testimonials,
      show_newsletter = excluded.show_newsletter,
      email_new_order_admin = excluded.email_new_order_admin,
      new_order_admin_recipients = excluded.new_order_admin_recipients,
      base_url = excluded.base_url,
      enable_tax = excluded.enable_tax,
      stripe_publishable_key = excluded.stripe_publishable_key,
      stripe_secret_key = excluded.stripe_secret_key,
      card_gateway_mode = excluded.card_gateway_mode,
      paypal_client_id = excluded.paypal_client_id,
      paypal_secret = excluded.paypal_secret,
      paypal_mode = excluded.paypal_mode,
      bank_name = excluded.bank_name,
      bank_account_name = excluded.bank_account_name,
      bank_account_number = excluded.bank_account_number,
      bank_swift_code = excluded.bank_swift_code,
      bank_instructions = excluded.bank_instructions,
      cod_fee = excluded.cod_fee,
      cod_max_limit = excluded.cod_max_limit,
      cod_instructions = excluded.cod_instructions,
      wallet_merchant_id = excluded.wallet_merchant_id,
      checkout_countries = excluded.checkout_countries,
      city_delivery_rates = excluded.city_delivery_rates,
      social_links = excluded.social_links,
      logo_url = excluded.logo_url,
      seo_title = excluded.seo_title,
      seo_description = excluded.seo_description
  `).run(
    S(input.storeName), S(input.tagline), S(input.supportEmail), S(input.supportPhone), S(input.currency), S(input.locale), S(input.timezone), S(input.weightUnit), S(input.address), toInt(input.maintenance), toInt(input.guestCheckout), toInt(input.reviewsRequireApproval), N(input.stockThreshold), S(input.outOfStockBehaviour), N(input.freeShippingThreshold), N(input.standardRate), N(input.expressRate), toInt(input.localPickup), toInt(input.internationalShipping), toInt(input.cards), toInt(input.wallets), toInt(input.bankTransfer), toInt(input.cashOnDelivery), toInt(input.paypal), S(input.captureMode), toInt(input.pricesIncludeTax), N(input.taxRate), S(input.taxLabel), toInt(input.taxByDestination), toInt(input.emailOrderConfirmation), toInt(input.emailShipping), toInt(input.emailReviewRequest), toInt(input.emailAbandonedBag), toInt(input.pushLowStock), toInt(input.pushNewOrder), toInt(input.dailyDigest), S(input.digestEmail), toInt(input.twoFactorRequired), N(input.sessionTimeout), N(input.passwordMinLength), S(input.aiProvider), S(input.openaiKey), S(input.openaiModel), S(input.googleAiKey), S(input.googleAiModel), S(input.openrouterKey), S(input.openrouterModel), S(input.ga4), S(input.gtm), S(input.gscToken), S(input.adsense), toInt(input.adsenseAutoAds), S(input.merchantCenterId), S(input.recaptchaSiteKey), S(input.metaPixel), S(input.facebookDomainVerify), S(input.tiktokPixel), S(input.pinterestTag), S(input.snapPixel), S(input.clarity), S(input.hotjar), S(input.bingVerify), S(input.plausibleDomain), S(input.mailchimpKey), S(input.mailchimpListId), S(input.chatProvider), S(input.chatAppId), S(input.whatsapp), JSON.stringify(input.verificationTags), S(input.customHead), S(input.customBodyEnd), toInt(input.showHeroBanner), toInt(input.showTrustBadges), toInt(input.showCategories), toInt(input.showPromoCards), toInt(input.showBestDeals), toInt(input.showRecommended), toInt(input.showAppDownload), toInt(input.showTestimonials), toInt(input.showNewsletter),
    toInt(input.emailNewOrderAdmin), JSON.stringify(input.newOrderAdminRecipients || []), S(input.baseUrl), toInt(input.enableTax ?? true),
    S(input.stripePublishableKey), S(input.stripeSecretKey), S(input.cardGatewayMode || 'test'),
    S(input.paypalClientId), S(input.paypalSecret), S(input.paypalMode || 'sandbox'),
    S(input.bankName), S(input.bankAccountName), S(input.bankAccountNumber), S(input.bankSwiftCode), S(input.bankInstructions),
    N(input.codFee) || 0, N(input.codMaxLimit) || 5000, S(input.codInstructions), S(input.walletMerchantId), JSON.stringify(input.checkoutCountries || ['Morocco']),
    JSON.stringify(input.cityDeliveryRates || {}), JSON.stringify(input.socialLinks || []), S(input.logoUrl || ''),
    S(input.seoTitle || ''), S(input.seoDescription || '')
  );
  return getStoreSettings()!;
}

/* ----------------------------------------------------- social auth settings -- */

export interface SocialAuthSettings {
  googleEnabled: boolean;
  googleClientId: string;
  googleClientSecret: string;
  appleEnabled: boolean;
  appleClientId: string;
  appleTeamId: string;
  appleKeyId: string;
  applePrivateKey: string;
}

export function getSocialAuthSettings(): SocialAuthSettings | null {
  const row = getDb().prepare('SELECT * FROM social_auth_settings WHERE id = 1').get() as Row | undefined;
  if (!row) return null;
  return {
    googleEnabled: toBool(row.google_enabled),
    googleClientId: S(row.google_client_id),
    googleClientSecret: S(row.google_client_secret),
    appleEnabled: toBool(row.apple_enabled),
    appleClientId: S(row.apple_client_id),
    appleTeamId: S(row.apple_team_id),
    appleKeyId: S(row.apple_key_id),
    applePrivateKey: S(row.apple_private_key),
  };
}

export function upsertSocialAuthSettings(input: SocialAuthSettings) {
  const db = getDb();
  db.prepare(`
    INSERT INTO social_auth_settings (
      id, google_enabled, google_client_id, google_client_secret,
      apple_enabled, apple_client_id, apple_team_id, apple_key_id, apple_private_key
    )
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      google_enabled = excluded.google_enabled,
      google_client_id = excluded.google_client_id,
      google_client_secret = excluded.google_client_secret,
      apple_enabled = excluded.apple_enabled,
      apple_client_id = excluded.apple_client_id,
      apple_team_id = excluded.apple_team_id,
      apple_key_id = excluded.apple_key_id,
      apple_private_key = excluded.apple_private_key
  `).run(
    toInt(input.googleEnabled),
    S(input.googleClientId),
    S(input.googleClientSecret),
    toInt(input.appleEnabled),
    S(input.appleClientId),
    S(input.appleTeamId),
    S(input.appleKeyId),
    S(input.applePrivateKey)
  );
  return getSocialAuthSettings()!;
}

/* -------------------------------------------------------------- wishlist -- */

export interface DbWishlistItem {
  id: number;
  customerId: number;
  productId: number;
  createdAt: string;
}

export function listWishlist(customerId: number, options: { locale?: string } = {}) {
  const rows = getDb()
    .prepare(
      `SELECT p.*, w.id as wishlist_id, w.created_at as wishlisted_at
       FROM wishlist w
       JOIN products p ON w.product_id = p.id
       WHERE w.customer_id = ? AND p.deleted_at IS NULL
       ORDER BY w.id DESC`
    )
    .all(customerId) as Row[];

  return rows.map((row) => {
    let translations: DbTranslation[] = [];
    if (options.locale && options.locale !== 'en') {
      translations = getRecordTranslations('products', row.id as number, options.locale);
    }
    return toProduct(row, translations);
  });
}

export function getWishlistIds(customerId: number): number[] {
  const rows = getDb()
    .prepare('SELECT product_id FROM wishlist WHERE customer_id = ? ORDER BY id DESC')
    .all(customerId) as { product_id: number }[];
  return rows.map((r) => N(r.product_id));
}

export function isWishlisted(customerId: number, productId: number): boolean {
  const row = getDb()
    .prepare('SELECT 1 FROM wishlist WHERE customer_id = ? AND product_id = ?')
    .get(customerId, productId);
  return row != null;
}

export function addToWishlist(customerId: number, productId: number): boolean {
  const result = getDb()
    .prepare(
      'INSERT OR IGNORE INTO wishlist (customer_id, product_id, created_at) VALUES (?, ?, ?)'
    )
    .run(customerId, productId, new Date().toISOString());
  return Number(result.changes) > 0;
}

export function removeFromWishlist(customerId: number, productId: number): boolean {
  const result = getDb()
    .prepare('DELETE FROM wishlist WHERE customer_id = ? AND product_id = ?')
    .run(customerId, productId);
  return Number(result.changes) > 0;
}

export function toggleWishlist(customerId: number, productId: number): boolean {
  if (isWishlisted(customerId, productId)) {
    removeFromWishlist(customerId, productId);
    return false;
  } else {
    addToWishlist(customerId, productId);
    return true;
  }
}

export function countWishlist(customerId: number): number {
  const row = getDb()
    .prepare('SELECT count(*) as count FROM wishlist WHERE customer_id = ?')
    .get(customerId) as { count: number } | undefined;
  return row ? N(row.count) : 0;
}

export function clearWishlist(customerId: number): boolean {
  const result = getDb()
    .prepare('DELETE FROM wishlist WHERE customer_id = ?')
    .run(customerId);
  return Number(result.changes) > 0;
}

export function syncWishlist(customerId: number, productIds: number[]): number[] {
  const db = getDb();
  const now = new Date().toISOString();
  const insert = db.prepare(
    'INSERT OR IGNORE INTO wishlist (customer_id, product_id, created_at) VALUES (?, ?, ?)'
  );
  for (const pid of productIds) {
    if (pid && typeof pid === 'number') {
      insert.run(customerId, pid, now);
    }
  }
  return getWishlistIds(customerId);
}

/* ------------------------------------------------------------- product reviews -- */

export interface DbReview {
  id: number;
  productId: number;
  productTitle: string;
  author: string;
  authorEmail: string;
  customerId: number | null;
  rating: number;
  title: string;
  body: string;
  status: 'approved' | 'pending' | 'rejected';
  verifiedPurchase: boolean;
  helpful: number;
  createdAt: string;
}

const REVIEW_SPAM_MARKERS = [
  'click here',
  'www.',
  'http',
  'discount codes',
  'cheaper prices',
  'free money',
  'whatsapp',
  'telegram',
  'crypto',
  'bitcoin',
];

function toReview(r: Row): DbReview {
  return {
    id: N(r.id),
    productId: N(r.product_id),
    productTitle: S(r.resolved_product_title || r.product_title),
    author: S(r.author_name),
    authorEmail: S(r.author_email),
    customerId: r.customer_id != null ? N(r.customer_id) : null,
    rating: N(r.rating),
    title: S(r.title),
    body: S(r.body),
    status: (S(r.status) as DbReview['status']) || 'approved',
    verifiedPurchase: toBool(r.verified_purchase),
    helpful: N(r.helpful),
    createdAt: S(r.created_at),
  };
}

function recalculateProductRating(db: any, productId: number) {
  try {
    const stats = db
      .prepare(
        "SELECT COUNT(*) as count, AVG(rating) as avg_rating FROM product_reviews WHERE product_id = ? AND status = 'approved'"
      )
      .get(productId) as { count: number; avg_rating: number | null } | undefined;

    const count = stats ? Number(stats.count || 0) : 0;
    const avg = count > 0 && stats?.avg_rating != null ? Number(Number(stats.avg_rating).toFixed(1)) : 0;
    db.prepare('UPDATE products SET rating = ?, reviews = ? WHERE id = ?').run(avg, count, productId);
  } catch (err) {
    console.error('Failed to update product aggregate rating:', err);
  }
}

export function hasCustomerPurchasedProduct(
  productId: number,
  customerId?: number | null,
  email?: string
): boolean {
  const db = getDb();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!customerId && !cleanEmail) return false;

  const row = db
    .prepare(
      `SELECT 1 FROM orders o
       JOIN order_items i ON i.order_id = o.id
       WHERE i.product_id = ?
         AND o.status NOT IN ('cancelled', 'refunded')
         AND ((? IS NOT NULL AND o.customer_id = ?) OR (? != '' AND LOWER(TRIM(o.customer_email)) = ?))
       LIMIT 1`
    )
    .get(productId, customerId ?? null, customerId ?? null, cleanEmail, cleanEmail);

  return Boolean(row);
}

export function listProductReviews(productId: number): DbReview[] {
  const rows = getDb()
    .prepare(
      `SELECT r.*, COALESCE(p.title, r.product_title) as resolved_product_title
       FROM product_reviews r
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.product_id = ? AND r.status = 'approved'
       ORDER BY r.id DESC`
    )
    .all(productId) as Row[];

  return rows.map(toReview);
}

export function createProductReview(input: {
  productId: number;
  productTitle?: string;
  authorName: string;
  authorEmail?: string;
  customerId?: number | null;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase?: boolean;
}): DbReview {
  const db = getDb();
  const now = new Date().toISOString();
  const rating = Math.min(5, Math.max(1, Math.round(input.rating || 5)));

  let productTitle = input.productTitle?.trim() || '';
  if (!productTitle) {
    const p = db.prepare('SELECT title FROM products WHERE id = ?').get(input.productId) as Row | undefined;
    if (p) productTitle = S(p.title);
  }

  const settings = getStoreSettings();
  const haystack = `${input.title} ${input.body}`.toLowerCase();
  const flaggedAsSpam = REVIEW_SPAM_MARKERS.some((marker) => haystack.includes(marker));
  const initialStatus: DbReview['status'] =
    settings?.reviewsRequireApproval || flaggedAsSpam ? 'pending' : 'approved';

  const verifiedPurchase =
    input.verifiedPurchase !== undefined
      ? input.verifiedPurchase
      : hasCustomerPurchasedProduct(input.productId, input.customerId, input.authorEmail);

  const result = db
    .prepare(`
      INSERT INTO product_reviews (
        product_id, product_title, author_name, author_email, customer_id,
        rating, title, body, status, verified_purchase, helpful, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    `)
    .run(
      input.productId,
      productTitle,
      input.authorName.trim(),
      input.authorEmail?.trim() || '',
      input.customerId ?? null,
      rating,
      input.title.trim(),
      input.body.trim(),
      initialStatus,
      verifiedPurchase ? 1 : 0,
      now
    );

  const newId = Number(result.lastInsertRowid);

  if (initialStatus === 'approved') {
    recalculateProductRating(db, input.productId);
  }

  checkpointDb();

  const row = db
    .prepare('SELECT * FROM product_reviews WHERE id = ?')
    .get(newId) as Row;

  return toReview(row);
}

export function listAllReviews(options: { status?: 'all' | 'pending' | 'approved' | 'rejected' } = {}): DbReview[] {
  const db = getDb();
  let sql = `
    SELECT r.*, COALESCE(p.title, r.product_title) as resolved_product_title, p.image as product_image
    FROM product_reviews r
    LEFT JOIN products p ON p.id = r.product_id
  `;
  const params: any[] = [];

  if (options.status && options.status !== 'all') {
    sql += ' WHERE r.status = ?';
    params.push(options.status);
  }
  sql += ' ORDER BY r.id DESC';

  const rows = db.prepare(sql).all(...params) as Row[];
  return rows.map(toReview);
}

export function getReviewById(id: number): DbReview | null {
  const row = getDb()
    .prepare(
      `SELECT r.*, COALESCE(p.title, r.product_title) as resolved_product_title
       FROM product_reviews r
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.id = ?`
    )
    .get(id) as Row | undefined;
  return row ? toReview(row) : null;
}

export function getDashboardReviewsSummary(limit = 5) {
  const db = getDb();
  const countsRows = db
    .prepare('SELECT status, COUNT(*) as c FROM product_reviews GROUP BY status')
    .all() as { status: string; c: number }[];

  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  for (const row of countsRows) {
    if (row.status === 'pending') pendingCount = Number(row.c || 0);
    else if (row.status === 'approved') approvedCount = Number(row.c || 0);
    else if (row.status === 'rejected') rejectedCount = Number(row.c || 0);
  }

  const recentRows = db
    .prepare(
      `SELECT r.*, COALESCE(p.title, r.product_title) as resolved_product_title
       FROM product_reviews r
       LEFT JOIN products p ON p.id = r.product_id
       ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
       LIMIT ?`
    )
    .all(limit) as Row[];

  return {
    pendingCount,
    approvedCount,
    rejectedCount,
    totalCount: pendingCount + approvedCount + rejectedCount,
    recent: recentRows.map(toReview),
  };
}

export function markReviewHelpful(id: number): { ok: boolean; helpful?: number } {
  const db = getDb();
  const res = db
    .prepare("UPDATE product_reviews SET helpful = helpful + 1 WHERE id = ? AND status = 'approved'")
    .run(id);
  if (Number(res.changes) === 0) return { ok: false };
  checkpointDb();
  const row = db.prepare('SELECT helpful FROM product_reviews WHERE id = ?').get(id) as { helpful: number } | undefined;
  return { ok: true, helpful: row ? N(row.helpful) : undefined };
}

export function updateReviewStatus(id: number, status: 'approved' | 'pending' | 'rejected'): boolean {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM product_reviews WHERE id = ?').get(id) as Row | undefined;
  if (!existing) return false;

  const res = db.prepare('UPDATE product_reviews SET status = ? WHERE id = ?').run(status, id);
  const ok = Number(res.changes) > 0;
  recalculateProductRating(db, N(existing.product_id));
  checkpointDb();
  return ok;
}

export function adminUpdateReview(
  id: number,
  data: {
    author?: string;
    authorEmail?: string;
    rating?: number;
    title?: string;
    body?: string;
    status?: 'approved' | 'pending' | 'rejected';
    verifiedPurchase?: boolean;
    helpful?: number;
  }
): boolean {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM product_reviews WHERE id = ?').get(id) as Row | undefined;
  if (!existing) return false;

  const sets: string[] = [];
  const params: any[] = [];

  if (data.author !== undefined) {
    sets.push('author_name = ?');
    params.push(data.author.trim());
  }
  if (data.authorEmail !== undefined) {
    sets.push('author_email = ?');
    params.push(data.authorEmail.trim());
  }
  if (data.rating !== undefined) {
    sets.push('rating = ?');
    params.push(Math.max(1, Math.min(5, Number(data.rating))));
  }
  if (data.title !== undefined) {
    sets.push('title = ?');
    params.push(data.title.trim());
  }
  if (data.body !== undefined) {
    sets.push('body = ?');
    params.push(data.body.trim());
  }
  if (data.status !== undefined) {
    sets.push('status = ?');
    params.push(data.status);
  }
  if (data.verifiedPurchase !== undefined) {
    sets.push('verified_purchase = ?');
    params.push(data.verifiedPurchase ? 1 : 0);
  }
  if (data.helpful !== undefined) {
    sets.push('helpful = ?');
    params.push(Number(data.helpful));
  }

  if (sets.length === 0) return true;
  params.push(id);

  const res = db.prepare(`UPDATE product_reviews SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  const ok = Number(res.changes) > 0;

  recalculateProductRating(db, N(existing.product_id));
  checkpointDb();
  return ok;
}

export function adminCreateReview(data: {
  productId: number;
  productTitle?: string;
  author: string;
  authorEmail?: string;
  rating: number;
  title: string;
  body: string;
  status?: 'approved' | 'pending' | 'rejected';
  verifiedPurchase?: boolean;
}): { ok: boolean; reviewId?: number; error?: string } {
  const db = getDb();
  if (!data.productId || !data.author.trim() || !data.title.trim() || !data.body.trim()) {
    return { ok: false, error: 'Product, author name, title, and body are required.' };
  }

  let productTitle = data.productTitle || '';
  if (!productTitle) {
    const p = db.prepare('SELECT title FROM products WHERE id = ?').get(data.productId) as Row | undefined;
    if (p) productTitle = S(p.title);
  }

  const rating = Math.max(1, Math.min(5, Number(data.rating) || 5));
  const status = data.status || 'approved';
  const verified = data.verifiedPurchase ? 1 : 0;
  const createdAt = new Date().toISOString();

  const res = db
    .prepare(
      `INSERT INTO product_reviews (product_id, product_title, author_name, author_email, rating, title, body, status, verified_purchase, helpful, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    )
    .run(
      data.productId,
      productTitle,
      data.author.trim(),
      data.authorEmail?.trim() || '',
      rating,
      data.title.trim(),
      data.body.trim(),
      status,
      verified,
      createdAt
    );

  recalculateProductRating(db, data.productId);
  checkpointDb();
  return { ok: true, reviewId: Number(res.lastInsertRowid) };
}

export function deleteReview(id: number): boolean {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM product_reviews WHERE id = ?').get(id) as Row | undefined;
  if (!existing) return false;

  const res = db.prepare('DELETE FROM product_reviews WHERE id = ?').run(id);
  const ok = Number(res.changes) > 0;
  recalculateProductRating(db, N(existing.product_id));
  checkpointDb();
  return ok;
}

/* ------------------------------------------------------------- collections -- */

export interface DbCollection {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  cover: string;
  gradient: string;
  isGlobal: boolean;
  isPublic: boolean;
  createdBy: number | null;
  authorName: string;
  authorAvatar: string;
  filterJson: string;
  sortOrder: number;
  createdAt: string;
  itemCount?: number;
  productIds?: number[];
  thumbs?: string[];
  isOwner?: boolean;
}

export function toCollection(row: Row): DbCollection {
  return {
    id: N(row.id),
    slug: S(row.slug),
    name: S(row.name),
    tagline: S(row.tagline),
    description: S(row.description),
    cover: S(row.cover),
    gradient: S(row.gradient) || 'from-purple-600/85 to-purple-900/40',
    isGlobal: toBool(row.is_global),
    isPublic: toBool(row.is_public),
    createdBy: row.created_by != null ? N(row.created_by) : null,
    authorName: S(row.author_name) || 'VegasTech Team',
    authorAvatar: S(row.author_avatar),
    filterJson: S(row.filter_json) || '{}',
    sortOrder: N(row.sort_order),
    createdAt: S(row.created_at),
  };
}

export function listCollections(options: {
  view?: 'all' | 'global' | 'community' | 'mine';
  customerId?: number | null;
  includeInactive?: boolean;
} = {}): DbCollection[] {
  const db = getDb();
  const whereClauses: string[] = [];
  const params: any[] = [];

  if (options.view === 'global') {
    whereClauses.push('is_global = 1');
  } else if (options.view === 'community') {
    whereClauses.push('is_global = 0 AND is_public = 1');
  } else if (options.view === 'mine') {
    if (!options.customerId) return [];
    whereClauses.push('created_by = ?');
    params.push(options.customerId);
  } else {
    // 'all'
    if (options.customerId) {
      whereClauses.push('(is_public = 1 OR created_by = ?)');
      params.push(options.customerId);
    } else {
      whereClauses.push('is_public = 1');
    }
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM collections ${whereSql} ORDER BY is_global DESC, sort_order ASC, id DESC`).all(...params) as Row[];

  const allProducts = listProducts();

  return rows.map((r) => {
    const coll = toCollection(r);
    coll.isOwner = Boolean(options.customerId && coll.createdBy === options.customerId);

    let filter: any = {};
    try {
      filter = JSON.parse(coll.filterJson || '{}');
    } catch { }

    if (coll.isGlobal && Object.keys(filter).length > 0) {
      const filtered = filterProducts(filter);
      coll.itemCount = filtered.length;
      coll.thumbs = filtered.slice(0, 3).map((p: CatalogProduct) => p.image);
    } else {
      const itemRows = db
        .prepare('SELECT product_id FROM collection_items WHERE collection_id = ? ORDER BY id ASC')
        .all(coll.id) as Row[];
      const pids = itemRows.map((ir) => N(ir.product_id));
      coll.productIds = pids;
      coll.itemCount = pids.length;

      const prods = pids
        .map((id) => allProducts.find((p) => p.id === id))
        .filter((p): p is DbProduct => Boolean(p));
      coll.thumbs = prods.slice(0, 3).map((p) => p.image);
      if (!coll.cover && prods.length > 0) {
        coll.cover = prods[0]!.image;
      }
    }

    return coll;
  });
}

export function getCollectionBySlug(slug: string, viewerCustomerId?: number | null): (DbCollection & { products: CatalogProduct[] }) | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM collections WHERE slug = ?').get(slug) as Row | undefined;
  if (!row) return null;

  const coll = toCollection(row);
  const isOwner = Boolean(viewerCustomerId && coll.createdBy === viewerCustomerId);
  coll.isOwner = isOwner;

  if (!coll.isPublic && !isOwner) {
    return null;
  }

  let products: CatalogProduct[] = [];
  let filter: any = {};
  try {
    filter = JSON.parse(coll.filterJson || '{}');
  } catch { }

  if (coll.isGlobal && Object.keys(filter).length > 0) {
    products = filterProducts(filter);
  } else {
    const itemRows = db
      .prepare('SELECT product_id FROM collection_items WHERE collection_id = ? ORDER BY id ASC')
      .all(coll.id) as Row[];
    const pids = itemRows.map((ir) => N(ir.product_id));
    const all = listProducts();
    products = pids
      .map((id) => all.find((p) => p.id === id))
      .filter((p): p is DbProduct => Boolean(p));
  }

  coll.itemCount = products.length;
  coll.productIds = products.map((p) => p.id);
  coll.thumbs = products.slice(0, 3).map((p) => p.image);

  return {
    ...coll,
    products,
  };
}

export function createCollection(input: {
  name: string;
  slug?: string;
  tagline?: string;
  description?: string;
  cover?: string;
  gradient?: string;
  isGlobal?: boolean;
  isPublic?: boolean;
  createdBy?: number | null;
  authorName?: string;
  authorAvatar?: string;
  filterJson?: string;
  productIds?: number[];
}): DbCollection {
  const db = getDb();
  let slug = (input.slug || input.name)
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!slug) slug = `collection-${Date.now().toString(36)}`;

  let finalSlug = slug;
  let counter = 1;
  while (db.prepare('SELECT id FROM collections WHERE slug = ?').get(finalSlug)) {
    finalSlug = `${slug}-${counter++}`;
  }

  const now = new Date().toISOString();
  const isPublicVal = input.isPublic !== undefined ? (input.isPublic ? 1 : 0) : 1;

  const res = db.prepare(`
    INSERT INTO collections (
      slug, name, tagline, description, cover, gradient, is_global,
      is_public, created_by, author_name, author_avatar, filter_json, sort_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    finalSlug,
    input.name.trim(),
    input.tagline?.trim() || (input.isGlobal ? 'Featured' : 'Community Edit'),
    input.description?.trim() || '',
    input.cover?.trim() || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1200',
    input.gradient || 'from-purple-600/85 to-purple-900/40',
    input.isGlobal ? 1 : 0,
    isPublicVal,
    input.createdBy ?? null,
    input.authorName?.trim() || 'VegasTech Member',
    input.authorAvatar?.trim() || '',
    input.filterJson || '{}',
    now
  );

  const collectionId = Number(res.lastInsertRowid);

  if (Array.isArray(input.productIds) && input.productIds.length > 0) {
    const insertItem = db.prepare('INSERT OR IGNORE INTO collection_items (collection_id, product_id, created_at) VALUES (?, ?, ?)');
    input.productIds.forEach((pid) => {
      try { insertItem.run(collectionId, pid, now); } catch { }
    });
  }

  const row = db.prepare('SELECT * FROM collections WHERE id = ?').get(collectionId) as Row;
  return toCollection(row);
}

export function updateCollection(id: number, input: Partial<DbCollection> & { productIds?: number[] }): DbCollection | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM collections WHERE id = ?').get(id) as Row | undefined;
  if (!existing) return null;

  const sets: string[] = [];
  const values: any[] = [];

  const columns = ['name', 'slug', 'tagline', 'description', 'cover', 'gradient', 'is_global', 'is_public', 'author_name', 'author_avatar', 'filter_json', 'sort_order'];

  columns.forEach((col) => {
    const key = col.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase()) as keyof DbCollection;
    if (key in input) {
      sets.push(`${col} = ?`);
      let val = input[key];
      if (typeof val === 'boolean') val = (val ? 1 : 0) as any;
      values.push(val);
    }
  });

  if (sets.length > 0) {
    values.push(id);
    db.prepare(`UPDATE collections SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  }

  if (Array.isArray(input.productIds)) {
    db.prepare('DELETE FROM collection_items WHERE collection_id = ?').run(id);
    const insertItem = db.prepare('INSERT OR IGNORE INTO collection_items (collection_id, product_id, created_at) VALUES (?, ?, ?)');
    const now = new Date().toISOString();
    input.productIds.forEach((pid) => {
      try { insertItem.run(id, pid, now); } catch { }
    });
  }

  const updated = db.prepare('SELECT * FROM collections WHERE id = ?').get(id) as Row;
  return toCollection(updated);
}

export function deleteCollection(id: number): boolean {
  const res = getDb().prepare('DELETE FROM collections WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function addProductToCollection(collectionId: number, productId: number): boolean {
  const db = getDb();
  try {
    db.prepare('INSERT OR IGNORE INTO collection_items (collection_id, product_id, created_at) VALUES (?, ?, ?)').run(
      collectionId,
      productId,
      new Date().toISOString()
    );
    return true;
  } catch {
    return false;
  }
}

export function removeProductFromCollection(collectionId: number, productId: number): boolean {
  const res = getDb().prepare('DELETE FROM collection_items WHERE collection_id = ? AND product_id = ?').run(collectionId, productId);
  return Number(res.changes) > 0;
}

export function getCustomerCollectionsWithProduct(customerId: number, productId: number) {
  const db = getDb();
  const colls = db.prepare('SELECT * FROM collections WHERE created_by = ? ORDER BY id DESC').all(customerId) as Row[];
  const itemRows = db.prepare('SELECT collection_id FROM collection_items WHERE product_id = ?').all(productId) as Row[];
  const inCollIds = new Set(itemRows.map((r) => N(r.collection_id)));

  return colls.map((r) => ({
    id: N(r.id),
    name: S(r.name),
    slug: S(r.slug),
    isPublic: toBool(r.is_public),
    hasProduct: inCollIds.has(N(r.id)),
  }));
}

/* -------------------------------------------------------- password resets -- */

export function savePasswordResetToken(email: string, token: string, expiresAt: string) {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO password_reset_tokens (email, token, expires_at) VALUES (?, ?, ?)').run(
    email,
    token,
    expiresAt
  );
}

export function getPasswordResetToken(token: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM password_reset_tokens WHERE token = ?').get(token) as
    | { email: string; token: string; expires_at: string }
    | undefined;
}

export function deletePasswordResetToken(email: string) {
  const db = getDb();
  db.prepare('DELETE FROM password_reset_tokens WHERE email = ?').run(email);
}

/* ----------------------------------------------------------- admin users -- */

export function getAdminUserByEmail(email: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM admin_users WHERE email = ?').get(email.trim().toLowerCase()) as
    | {
      id: number;
      email: string;
      name: string;
      password_hash: string;
      role: string;
      joined_at: string;
      last_active: string | null;
      initials: string;
    }
    | undefined;
}

export function listAdminUsers() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM admin_users ORDER BY joined_at ASC').all() as Row[];
  return rows.map((r) => ({
    id: N(r.id),
    email: S(r.email),
    name: S(r.name),
    role: S(r.role),
    joinedAt: S(r.joined_at),
    lastActive: S(r.last_active),
    initials: S(r.initials),
  }));
}

export function createAdminUser(data: {
  email: string;
  name: string;
  password_hash: string;
  role: string;
  initials: string;
}) {
  const db = getDb();
  const res = db
    .prepare(
      'INSERT INTO admin_users (email, name, password_hash, role, joined_at, initials) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      data.email.trim().toLowerCase(),
      data.name,
      data.password_hash,
      data.role,
      new Date().toISOString(),
      data.initials
    );
  return Number(res.changes) > 0;
}

export function updateAdminUserLastActive(id: number) {
  const db = getDb();
  db.prepare('UPDATE admin_users SET last_active = ? WHERE id = ?').run(
    new Date().toISOString(),
    id
  );
}

export function deleteAdminUser(id: number) {
  const db = getDb();
  const res = db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

/* ----------------------------------------------------- admin invitations -- */

export function saveAdminInvitation(data: { email: string; token: string; role: string; expiresAt: string }) {
  const db = getDb();
  db.prepare(
    'INSERT OR REPLACE INTO admin_invitations (email, token, role, expires_at) VALUES (?, ?, ?, ?)'
  ).run(data.email.trim().toLowerCase(), data.token, data.role, data.expiresAt);
}

export function getAdminInvitation(token: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM admin_invitations WHERE token = ?').get(token) as
    | { email: string; token: string; role: string; expires_at: string }
    | undefined;
}

export function getAdminInvitationByEmail(email: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM admin_invitations WHERE email = ?').get(email.trim().toLowerCase()) as
    | { email: string; token: string; role: string; expires_at: string }
    | undefined;
}

export function listAdminInvitations() {
  const db = getDb();
  return db.prepare('SELECT * FROM admin_invitations ORDER BY expires_at ASC').all() as Row[];
}

export function deleteAdminInvitation(email: string) {
  const db = getDb();
  db.prepare('DELETE FROM admin_invitations WHERE email = ?').run(email.trim().toLowerCase());
}

/* ------------------------------------------------- customer verification -- */

export function saveCustomerVerificationToken(data: { email: string; token: string; expiresAt: string }) {
  const db = getDb();
  db.prepare(
    'INSERT OR REPLACE INTO customer_verification_tokens (email, token, expires_at) VALUES (?, ?, ?)'
  ).run(data.email.trim().toLowerCase(), data.token, data.expiresAt);
}

export function getCustomerVerificationToken(token: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM customer_verification_tokens WHERE token = ?').get(token) as
    | { email: string; token: string; expires_at: string }
    | undefined;
}

export function deleteCustomerVerificationToken(email: string) {
  const db = getDb();
  db.prepare('DELETE FROM customer_verification_tokens WHERE email = ?').run(email.trim().toLowerCase());
}

export function verifyCustomerEmail(email: string) {
  const db = getDb();
  const res = db.prepare('UPDATE customers SET is_verified = 1 WHERE email = ?').run(email.trim().toLowerCase());
  return Number(res.changes) > 0;
}

/* -------------------------------------------------- customer notifications -- */

export interface DbCustomerNotification {
  id: number;
  customerId: number;
  kind: string;
  title: string;
  body: string;
  href: string | null;
  action: string | null;
  at: string;
  read: boolean;
}

export function listCustomerNotifications(customerId: number) {
  const rows = getDb()
    .prepare('SELECT * FROM customer_notifications WHERE customer_id = ? ORDER BY at DESC')
    .all(customerId) as Row[];
  return rows.map((r) => ({
    id: N(r.id),
    customerId: N(r.customer_id),
    kind: S(r.kind),
    title: S(r.title),
    body: S(r.body),
    href: r.href == null ? null : S(r.href),
    action: r.action == null ? null : S(r.action),
    at: S(r.at),
    read: toBool(r.read),
  }));
}

export function createCustomerNotification(data: Omit<DbCustomerNotification, 'id' | 'read'>) {
  const db = getDb();
  const res = db
    .prepare(
      'INSERT INTO customer_notifications (customer_id, kind, title, body, href, action, at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(data.customerId, data.kind, data.title, data.body, data.href, data.action, data.at);
  return res.lastInsertRowid;
}

export function markCustomerNotificationRead(id: number, customerId: number) {
  const res = getDb()
    .prepare('UPDATE customer_notifications SET read = 1 WHERE id = ? AND customer_id = ?')
    .run(id, customerId);
  return Number(res.changes) > 0;
}

export function markAllCustomerNotificationsRead(customerId: number) {
  const res = getDb()
    .prepare('UPDATE customer_notifications SET read = 1 WHERE customer_id = ?')
    .run(customerId);
  return Number(res.changes) > 0;
}

export function deleteCustomerNotification(id: number, customerId: number) {
  const res = getDb()
    .prepare('DELETE FROM customer_notifications WHERE id = ? AND customer_id = ?')
    .run(id, customerId);
  return Number(res.changes) > 0;
}

export function clearAllCustomerNotifications(customerId: number) {
  const res = getDb().prepare('DELETE FROM customer_notifications WHERE customer_id = ?').run(customerId);
  return Number(res.changes) > 0;
}

export function broadcastCustomerNotification(data: Omit<DbCustomerNotification, 'id' | 'read' | 'customerId'>) {
  const db = getDb();
  const customers = db.prepare('SELECT id FROM customers').all() as { id: number }[];
  const insert = db.prepare(
    'INSERT INTO customer_notifications (customer_id, kind, title, body, href, action, at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const results = customers.map((c) => {
    return insert.run(c.id, data.kind, data.title, data.body, data.href, data.action, data.at);
  });

  return results.length;
}

/* -------------------------------------------------------- marketing campaigns -- */

export interface DbMarketingCampaign {
  id: number;
  name: string;
  channel: 'email' | 'push' | 'sms';
  status: 'sent' | 'scheduled' | 'draft' | 'paused';
  audience: string;
  subject: string;
  message: string;
  linkUrl: string;
  buttonText: string;
  sentCount: number;
  openedCount: number;
  clickedCount: number;
  revenue: number;
  createdAt: string;
}

export function listMarketingCampaigns(): DbMarketingCampaign[] {
  const rows = getDb()
    .prepare('SELECT * FROM marketing_campaigns ORDER BY id DESC')
    .all() as Row[];

  return rows.map((r) => ({
    id: N(r.id),
    name: S(r.name),
    channel: (S(r.channel) as any) || 'email',
    status: (S(r.status) as any) || 'sent',
    audience: S(r.audience),
    subject: S(r.subject),
    message: S(r.message),
    linkUrl: S(r.link_url),
    buttonText: S(r.button_text),
    sentCount: N(r.sent_count),
    openedCount: N(r.opened_count),
    clickedCount: N(r.clicked_count),
    revenue: N(r.revenue),
    createdAt: S(r.created_at),
  }));
}

export function createMarketingCampaign(data: {
  name: string;
  channel: 'email' | 'push' | 'sms';
  status?: 'sent' | 'scheduled' | 'draft' | 'paused';
  audience?: string;
  subject?: string;
  message: string;
  linkUrl?: string;
  buttonText?: string;
  sentCount?: number;
  openedCount?: number;
  clickedCount?: number;
  revenue?: number;
}): DbMarketingCampaign {
  const db = getDb();
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO marketing_campaigns (
        name, channel, status, audience, subject, message, link_url, button_text,
        sent_count, opened_count, clicked_count, revenue, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.name.trim(),
      data.channel,
      data.status || 'sent',
      data.audience || 'All subscribers',
      data.subject || '',
      data.message.trim(),
      data.linkUrl || '',
      data.buttonText || '',
      data.sentCount || 0,
      data.openedCount || 0,
      data.clickedCount || 0,
      data.revenue || 0,
      now
    );

  const row = db.prepare('SELECT * FROM marketing_campaigns WHERE id = ?').get(res.lastInsertRowid) as Row;
  return {
    id: Number(res.lastInsertRowid),
    name: S(row.name),
    channel: (S(row.channel) as any) || 'email',
    status: (S(row.status) as any) || 'sent',
    audience: S(row.audience),
    subject: S(row.subject),
    message: S(row.message),
    linkUrl: S(row.link_url),
    buttonText: S(row.button_text),
    sentCount: N(row.sent_count),
    openedCount: N(row.opened_count),
    clickedCount: N(row.clicked_count),
    revenue: N(row.revenue),
    createdAt: S(row.created_at),
  };
}

export function deleteMarketingCampaign(id: number): boolean {
  const res = getDb().prepare('DELETE FROM marketing_campaigns WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

/* ========================================================================= */
/*                                GIFT CARDS                                 */
/* ========================================================================= */

export interface DbGiftCard {
  id: number;
  code: string;
  initialBalance: number;
  balance: number;
  currency: string;
  senderName: string;
  senderEmail: string;
  recipientName: string;
  recipientEmail: string;
  message: string;
  design: string;
  status: 'active' | 'depleted' | 'expired' | 'disabled';
  createdAt: string;
  expiresAt: string | null;
}

function toGiftCard(row: Row): DbGiftCard {
  return {
    id: N(row.id),
    code: S(row.code),
    initialBalance: N(row.initial_balance),
    balance: N(row.balance),
    currency: S(row.currency) || 'USD',
    senderName: S(row.sender_name),
    senderEmail: S(row.sender_email),
    recipientName: S(row.recipient_name),
    recipientEmail: S(row.recipient_email),
    message: S(row.message),
    design: S(row.design) || 'aurora',
    status: (S(row.status) as any) || 'active',
    createdAt: S(row.created_at),
    expiresAt: row.expires_at == null ? null : S(row.expires_at),
  };
}

export function getGiftCard(code: string): DbGiftCard | null {
  const cleanCode = (code || '').toUpperCase().trim();
  if (!cleanCode) return null;
  const db = getDb();
  const row = db.prepare('SELECT * FROM gift_cards WHERE UPPER(code) = ?').get(cleanCode) as Row | undefined;
  if (!row) return null;
  return toGiftCard(row);
}

export function listGiftCards(): DbGiftCard[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM gift_cards ORDER BY id DESC').all() as Row[];
  return rows.map(toGiftCard);
}

export function createGiftCard(data: {
  code?: string;
  amount: number;
  currency?: string;
  senderName?: string;
  senderEmail?: string;
  recipientName?: string;
  recipientEmail?: string;
  message?: string;
  design?: string;
  expiresAt?: string | null;
}): DbGiftCard {
  const db = getDb();
  const now = new Date().toISOString();

  // Generate random 16-character code if not provided
  let code = data.code?.toUpperCase().trim();
  if (!code) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const randPart1 = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const randPart2 = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    code = `NS-${randPart1}-${randPart2}`;
  }

  const initialBalance = Number(data.amount) || 0;
  const res = db
    .prepare(
      `INSERT INTO gift_cards (
        code, initial_balance, balance, currency,
        sender_name, sender_email, recipient_name, recipient_email,
        message, design, status, created_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      code,
      initialBalance,
      initialBalance,
      data.currency || 'USD',
      data.senderName || '',
      data.senderEmail || '',
      data.recipientName || '',
      data.recipientEmail || '',
      data.message || '',
      data.design || 'aurora',
      'active',
      now,
      data.expiresAt ?? null
    );

  const row = db.prepare('SELECT * FROM gift_cards WHERE id = ?').get(res.lastInsertRowid) as Row;
  return toGiftCard(row);
}

export function redeemGiftCard(code: string, amountToDeduct: number): { ok: boolean; remaining: number; error?: string } {
  const card = getGiftCard(code);
  if (!card) return { ok: false, remaining: 0, error: 'Gift card not found.' };
  if (card.status !== 'active') return { ok: false, remaining: card.balance, error: `Gift card is ${card.status}.` };
  if (card.balance <= 0) return { ok: false, remaining: 0, error: 'Gift card balance is depleted.' };

  const db = getDb();
  const newBalance = Math.max(0, card.balance - amountToDeduct);
  const nextStatus = newBalance <= 0 ? 'depleted' : 'active';

  db.prepare('UPDATE gift_cards SET balance = ?, status = ? WHERE id = ?').run(newBalance, nextStatus, card.id);
  return { ok: true, remaining: newBalance };
}

/* --------------------------------------------------------------- discounts -- */

export type DbDiscountType = 'percent' | 'fixed' | 'shipping';
export type DbDiscountScope = 'all' | 'products';

export interface DbDiscount {
  id: number;
  code: string;
  description: string;
  type: DbDiscountType;
  value: number;
  minSpend: number;
  limit: number;
  used: number;
  startsAt: string;
  endsAt: string;
  appliesTo: DbDiscountScope;
  productIds: number[];
  active: boolean;
  createdAt: string;
}

function toDiscount(row: Row): DbDiscount {
  const rawType = S(row.type);
  const type: DbDiscountType =
    rawType === 'fixed' || rawType === 'shipping' ? rawType : 'percent';
  const appliesTo: DbDiscountScope =
    S(row.applies_to) === 'products' ? 'products' : 'all';
  const productIds = parse<unknown[]>(row.product_ids, [])
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);

  return {
    id: N(row.id),
    code: S(row.code),
    description: S(row.description),
    type,
    value: N(row.value),
    minSpend: N(row.min_spend),
    limit: N(row.usage_limit),
    used: N(row.used_count),
    startsAt: S(row.starts_at),
    endsAt: S(row.ends_at),
    appliesTo,
    productIds,
    active: toBool(row.active),
    createdAt: S(row.created_at),
  };
}

function todayDateInStoreTimezone(): string {
  const settings = getStoreSettings();
  const tz = settings?.timezone || 'UTC';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const part = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const formatted = `${part('year')}-${part('month')}-${part('day')}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) return formatted;
  } catch {
    // Fallback to UTC date below.
  }
  return new Date().toISOString().slice(0, 10);
}

export function listDiscounts(options: { activeOnly?: boolean } = {}): DbDiscount[] {
  const db = getDb();
  const clause = options.activeOnly ? 'WHERE active = 1' : '';
  const rows = db
    .prepare(`SELECT * FROM discounts ${clause} ORDER BY id DESC`)
    .all() as Row[];
  return rows.map(toDiscount);
}

export function getDiscountById(id: number): DbDiscount | null {
  const row = getDb()
    .prepare('SELECT * FROM discounts WHERE id = ?')
    .get(id) as Row | undefined;
  return row ? toDiscount(row) : null;
}

export function getDiscountByCode(code: string): DbDiscount | null {
  const clean = (code || '').trim().toUpperCase();
  if (!clean) return null;
  const row = getDb()
    .prepare('SELECT * FROM discounts WHERE UPPER(TRIM(code)) = ?')
    .get(clean) as Row | undefined;
  return row ? toDiscount(row) : null;
}

export interface DiscountInput {
  code: string;
  description?: string;
  type: DbDiscountType;
  value?: number;
  minSpend?: number;
  limit?: number;
  startsAt?: string;
  endsAt?: string;
  appliesTo?: DbDiscountScope;
  productIds?: number[];
  active?: boolean;
}

function normalizeDiscountInput(input: DiscountInput, isPartial = false) {
  const code = input.code !== undefined ? input.code.trim().toUpperCase().replace(/\s+/g, '') : undefined;
  if (code !== undefined && !code) {
    throw new Error('Discount code is required.');
  }
  const type = input.type;
  if (type !== undefined && !['percent', 'fixed', 'shipping'].includes(type)) {
    throw new Error('Invalid discount type.');
  }

  const value = input.value !== undefined ? Number(input.value) : undefined;
  if (value !== undefined) {
    if (type !== 'shipping' && (!Number.isFinite(value) || value <= 0)) {
      throw new Error('Discount value must be greater than 0.');
    }
    if (type === 'percent' && value > 100) {
      throw new Error('Percentage discount cannot exceed 100%.');
    }
  } else if (!isPartial && type !== 'shipping') {
    throw new Error('Discount value is required.');
  }

  const startsAt = input.startsAt !== undefined ? input.startsAt.trim().slice(0, 10) : undefined;
  const endsAt = input.endsAt !== undefined ? input.endsAt.trim().slice(0, 10) : undefined;
  if (startsAt && endsAt && endsAt < startsAt) {
    throw new Error('End date must be on or after start date.');
  }

  const appliesTo = input.appliesTo;
  const productIds =
    input.productIds !== undefined
      ? Array.from(
          new Set(
            input.productIds
              .map((id) => Number(id))
              .filter((id) => Number.isFinite(id) && id > 0)
          )
        )
      : undefined;

  if (appliesTo === 'products' && (!productIds || productIds.length === 0)) {
    throw new Error('Select at least one product for a product-specific discount.');
  }

  return {
    code,
    description: input.description !== undefined ? input.description.trim() : undefined,
    type,
    value: type === 'shipping' ? 0 : value,
    minSpend: input.minSpend !== undefined ? Math.max(0, Number(input.minSpend) || 0) : undefined,
    limit: input.limit !== undefined ? Math.max(0, Math.trunc(Number(input.limit) || 0)) : undefined,
    startsAt,
    endsAt,
    appliesTo,
    productIds,
    active: input.active,
  };
}

export function createDiscount(input: DiscountInput): DbDiscount {
  const db = getDb();
  const data = normalizeDiscountInput(input, false);

  const existing = db
    .prepare('SELECT id FROM discounts WHERE UPPER(TRIM(code)) = ?')
    .get(data.code!) as { id: number } | undefined;
  if (existing) {
    throw new Error(`Discount code "${data.code}" already exists.`);
  }

  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO discounts (
         code, description, type, value, min_spend, usage_limit, used_count,
         starts_at, ends_at, applies_to, product_ids, active, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.code!,
      data.description ?? '',
      data.type,
      data.value ?? 0,
      data.minSpend ?? 0,
      data.limit ?? 0,
      data.startsAt ?? '',
      data.endsAt ?? '',
      data.appliesTo ?? 'all',
      JSON.stringify(data.appliesTo === 'products' ? data.productIds ?? [] : []),
      toInt(data.active ?? true),
      now
    );

  checkpointDb();
  return getDiscountById(Number(res.lastInsertRowid))!;
}

export function updateDiscount(id: number, input: Partial<DiscountInput>): DbDiscount | null {
  const db = getDb();
  const current = getDiscountById(id);
  if (!current) return null;

  const merged: DiscountInput = {
    code: input.code ?? current.code,
    description: input.description ?? current.description,
    type: input.type ?? current.type,
    value: input.value !== undefined ? input.value : current.value,
    minSpend: input.minSpend !== undefined ? input.minSpend : current.minSpend,
    limit: input.limit !== undefined ? input.limit : current.limit,
    startsAt: input.startsAt !== undefined ? input.startsAt : current.startsAt,
    endsAt: input.endsAt !== undefined ? input.endsAt : current.endsAt,
    appliesTo: input.appliesTo ?? current.appliesTo,
    productIds: input.productIds !== undefined ? input.productIds : current.productIds,
    active: input.active !== undefined ? input.active : current.active,
  };

  const data = normalizeDiscountInput(merged, true);

  if (data.code && data.code !== current.code) {
    const clash = db
      .prepare('SELECT id FROM discounts WHERE UPPER(TRIM(code)) = ? AND id != ?')
      .get(data.code, id) as { id: number } | undefined;
    if (clash) {
      throw new Error(`Discount code "${data.code}" already exists.`);
    }
  }

  db.prepare(
    `UPDATE discounts
     SET code = ?, description = ?, type = ?, value = ?, min_spend = ?, usage_limit = ?,
         starts_at = ?, ends_at = ?, applies_to = ?, product_ids = ?, active = ?
     WHERE id = ?`
  ).run(
    data.code!,
    data.description ?? '',
    data.type!,
    data.value ?? 0,
    data.minSpend ?? 0,
    data.limit ?? 0,
    data.startsAt ?? '',
    data.endsAt ?? '',
    data.appliesTo ?? 'all',
    JSON.stringify(data.appliesTo === 'products' ? data.productIds ?? [] : []),
    toInt(data.active ?? true),
    id
  );

  checkpointDb();
  return getDiscountById(id);
}

export function deleteDiscount(id: number): boolean {
  const res = getDb().prepare('DELETE FROM discounts WHERE id = ?').run(id);
  const ok = Number(res.changes) > 0;
  if (ok) checkpointDb();
  return ok;
}

export interface DiscountValidationResult {
  valid: boolean;
  error?: string;
  discount?: DbDiscount;
  discountAmount: number;
  freeShipping: boolean;
  shippingDiscount: number;
  eligibleSubtotal: number;
  eligibleProductIds: number[];
}

export function validateAndCalculateDiscount(input: {
  code: string;
  items: { productId: number; price?: number; qty: number }[];
  shipping?: number;
}): DiscountValidationResult {
  const emptyFail = (error: string): DiscountValidationResult => ({
    valid: false,
    error,
    discountAmount: 0,
    freeShipping: false,
    shippingDiscount: 0,
    eligibleSubtotal: 0,
    eligibleProductIds: [],
  });

  const cleanCode = (input.code || '').trim().toUpperCase();
  if (!cleanCode) return emptyFail('Please enter a discount code.');

  const discount = getDiscountByCode(cleanCode);
  if (!discount) return emptyFail('Invalid discount code.');

  if (!discount.active) {
    return emptyFail('This discount code is currently paused.');
  }

  const today = todayDateInStoreTimezone();
  if (discount.startsAt && today < discount.startsAt) {
    return emptyFail(`This discount code starts on ${discount.startsAt}.`);
  }
  if (discount.endsAt && today > discount.endsAt) {
    return emptyFail(`This discount code expired on ${discount.endsAt}.`);
  }

  if (discount.limit > 0 && discount.used >= discount.limit) {
    return emptyFail('This discount code has reached its usage limit.');
  }

  // Resolve authoritative product prices from DB when available
  const pricedItems = (input.items || [])
    .map((line) => {
      const product = getProductBy(line.productId);
      const unitPrice = product?.price ?? Number(line.price ?? 0);
      const qty = Math.max(1, Math.trunc(Number(line.qty) || 1));
      return {
        productId: Number(line.productId),
        price: unitPrice,
        qty,
      };
    })
    .filter((line) => line.price > 0 && line.qty > 0);

  if (pricedItems.length === 0) {
    return emptyFail('Your bag is empty.');
  }

  const cartSubtotal = pricedItems.reduce((sum, line) => sum + line.price * line.qty, 0);

  const matchingItems =
    discount.appliesTo === 'products'
      ? pricedItems.filter((line) => discount.productIds.includes(line.productId))
      : pricedItems;

  if (discount.appliesTo === 'products' && matchingItems.length === 0) {
    return emptyFail('This discount code does not apply to any product in your bag.');
  }

  const eligibleSubtotal = matchingItems.reduce((sum, line) => sum + line.price * line.qty, 0);
  const eligibleProductIds = Array.from(new Set(matchingItems.map((line) => line.productId)));

  if (discount.minSpend > 0 && cartSubtotal < discount.minSpend) {
    const settings = getStoreSettings();
    const minStr = `${settings?.currency || 'USD'} ${discount.minSpend.toFixed(2)}`;
    return emptyFail(`Minimum order spend of ${minStr} required for this code.`);
  }

  const shippingCost = Math.max(0, Number(input.shipping ?? 0));
  if (discount.type === 'shipping') {
    return {
      valid: true,
      discount,
      discountAmount: 0,
      freeShipping: true,
      shippingDiscount: Math.round(shippingCost * 100) / 100,
      eligibleSubtotal: Math.round(eligibleSubtotal * 100) / 100,
      eligibleProductIds,
    };
  }

  let discountAmount = 0;
  if (discount.type === 'percent') {
    const pct = Math.min(100, Math.max(0, discount.value));
    discountAmount = Math.round(eligibleSubtotal * (pct / 100) * 100) / 100;
  } else {
    discountAmount = Math.round(Math.min(eligibleSubtotal, Math.max(0, discount.value)) * 100) / 100;
  }

  return {
    valid: true,
    discount,
    discountAmount,
    freeShipping: false,
    shippingDiscount: 0,
    eligibleSubtotal: Math.round(eligibleSubtotal * 100) / 100,
    eligibleProductIds,
  };
}
