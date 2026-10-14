/**
 * SQLite database for the whole project.
 *
 * Uses `node:sqlite`, built into Node 22.5+ — no dependency to install.
 *
 * Server-only. Importing this from a client component will fail at build time,
 * which is the intended guard — go through `app/api/*` instead.
 */

import fs from 'node:fs';
import path from 'node:path';

import { PRODUCTS, CATEGORY_GROUPS } from '@/lib/products';
import { ORDERS } from '@/lib/orders';
import { CUSTOMERS, REVIEWS } from '@/lib/admin/data';
import { COLLECTIONS } from '@/lib/collections';
import { BLOG_POSTS } from '@/lib/content';
/** Scrypt, from `node:crypto` — no bcrypt dependency needed. */
import { hashPassword } from './password';

export function resolveDbPath(): string {
  if (process.env.DB_PATH) return path.resolve(process.env.DB_PATH);
  if (process.env.DATABASE_PATH) return path.resolve(process.env.DATABASE_PATH);
  if (process.env.NOVASHOP_DB_PATH) return path.resolve(process.env.NOVASHOP_DB_PATH);

  const cwd = process.cwd();
  // Handle Next.js standalone server (.next/standalone)
  if (cwd.includes('.next') && cwd.includes('standalone')) {
    const projectRoot = path.resolve(cwd, '..', '..');
    const rootDataDb = path.join(projectRoot, 'data', 'novashop.db');
    if (fs.existsSync(rootDataDb) || fs.existsSync(path.join(projectRoot, 'data'))) {
      return rootDataDb;
    }
  }

  return path.join(cwd, 'data', 'novashop.db');
}

export const DB_PATH = resolveDbPath();
export const DB_DIR = path.dirname(DB_PATH);

/**
 * `node:sqlite` rejects booleans, so every flag column is an INTEGER 0/1.
 * These two helpers keep that conversion in one place.
 */
export const toInt = (value: boolean) => (value ? 1 : 0);
export const toBool = (value: unknown) => value === 1 || value === true;

const SCHEMA_STATEMENTS = [
  'CREATE TABLE IF NOT EXISTS categories (slug TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT "", image TEXT NOT NULL DEFAULT "", icon TEXT NOT NULL DEFAULT "", sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, category TEXT NOT NULL, category_group TEXT NOT NULL, brand TEXT NOT NULL, price REAL NOT NULL, original_price REAL, discount TEXT, rating REAL NOT NULL DEFAULT 0, reviews INTEGER NOT NULL DEFAULT 0, image TEXT NOT NULL DEFAULT "", images TEXT NOT NULL DEFAULT "[]", videos TEXT NOT NULL DEFAULT "[]", description TEXT NOT NULL DEFAULT "", features TEXT NOT NULL DEFAULT "[]", specs TEXT NOT NULL DEFAULT "[]", colors TEXT NOT NULL DEFAULT "[]", sizes TEXT NOT NULL DEFAULT "[]", tags TEXT NOT NULL DEFAULT "[]", stock INTEGER NOT NULL DEFAULT 0, sku TEXT NOT NULL DEFAULT "", status TEXT NOT NULL DEFAULT "active", units_sold INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, deleted_at TEXT)',
  'CREATE INDEX IF NOT EXISTS idx_products_group ON products(category_group)',
  'CREATE INDEX IF NOT EXISTS idx_products_status ON products(status)',
  'CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT "", location TEXT NOT NULL DEFAULT "", initials TEXT NOT NULL DEFAULT "", avatar TEXT NOT NULL DEFAULT "", password_hash TEXT, tier TEXT NOT NULL DEFAULT "new", orders_count INTEGER NOT NULL DEFAULT 0, spent REAL NOT NULL DEFAULT 0, joined_at TEXT NOT NULL, last_order_at TEXT, google_id TEXT, apple_id TEXT, is_verified INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS social_auth_settings (id INTEGER PRIMARY KEY CHECK (id = 1), google_enabled INTEGER NOT NULL DEFAULT 0, google_client_id TEXT NOT NULL DEFAULT "", google_client_secret TEXT NOT NULL DEFAULT "", apple_enabled INTEGER NOT NULL DEFAULT 0, apple_client_id TEXT NOT NULL DEFAULT "", apple_team_id TEXT NOT NULL DEFAULT "", apple_key_id TEXT NOT NULL DEFAULT "", apple_private_key TEXT NOT NULL DEFAULT "")',
  'CREATE TABLE IF NOT EXISTS addresses (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE, label TEXT NOT NULL, type TEXT NOT NULL DEFAULT "home", recipient TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, country TEXT NOT NULL, zip TEXT NOT NULL, is_default INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL, customer_name TEXT NOT NULL, customer_email TEXT NOT NULL, customer_phone TEXT NOT NULL DEFAULT "", status TEXT NOT NULL DEFAULT "pending", placed_at TEXT NOT NULL, subtotal REAL NOT NULL DEFAULT 0, shipping REAL NOT NULL DEFAULT 0, discount REAL NOT NULL DEFAULT 0, tax REAL NOT NULL DEFAULT 0, total REAL NOT NULL DEFAULT 0, payment_method TEXT NOT NULL DEFAULT "", shipping_address TEXT NOT NULL DEFAULT "[]", carrier TEXT NOT NULL DEFAULT "", tracking_number TEXT NOT NULL DEFAULT "", estimated_delivery TEXT NOT NULL DEFAULT "", accepted_at TEXT)',
  'CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, product_id INTEGER, title TEXT NOT NULL, variant TEXT NOT NULL DEFAULT "", image TEXT NOT NULL DEFAULT "", price REAL NOT NULL, qty INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS order_timeline (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, label TEXT NOT NULL, description TEXT NOT NULL DEFAULT "", date TEXT NOT NULL DEFAULT "", time TEXT NOT NULL DEFAULT "", done INTEGER NOT NULL DEFAULT 0, step INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS media (id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT "image", size_bytes INTEGER NOT NULL DEFAULT 0, alt TEXT NOT NULL DEFAULT "", product_id INTEGER REFERENCES products(id) ON DELETE SET NULL, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS inventory (id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, color TEXT NOT NULL DEFAULT "", size TEXT NOT NULL DEFAULT "", stock INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS hero_slides (id INTEGER PRIMARY KEY AUTOINCREMENT, badge TEXT NOT NULL, badge_icon TEXT NOT NULL, title_line1 TEXT NOT NULL, title_line2 TEXT NOT NULL, sparkle_emoji TEXT NOT NULL, subtitle TEXT NOT NULL, cta_text TEXT NOT NULL, cta_link TEXT NOT NULL, gradient TEXT NOT NULL, blob_color1 TEXT NOT NULL, blob_color2 TEXT NOT NULL, model_image TEXT NOT NULL, accent_color TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS admin_notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, href TEXT, at TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS smtp_settings (id INTEGER PRIMARY KEY CHECK (id = 1), host TEXT NOT NULL DEFAULT "", port INTEGER NOT NULL DEFAULT 587, user TEXT NOT NULL DEFAULT "", pass TEXT NOT NULL DEFAULT "", from_name TEXT NOT NULL DEFAULT "VegasTech Support", from_email TEXT NOT NULL DEFAULT "", secure INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS store_settings (id INTEGER PRIMARY KEY CHECK (id = 1), store_name TEXT NOT NULL DEFAULT "VegasTech", tagline TEXT NOT NULL DEFAULT "Everything you need, delivered fast", support_email TEXT NOT NULL DEFAULT "help@novashop.com", support_phone TEXT NOT NULL DEFAULT "+62 812 3456 7890", currency TEXT NOT NULL DEFAULT "USD", locale TEXT NOT NULL DEFAULT "en-US", timezone TEXT NOT NULL DEFAULT "Asia/Jakarta", weight_unit TEXT NOT NULL DEFAULT "kg", address TEXT NOT NULL DEFAULT "", maintenance INTEGER NOT NULL DEFAULT 0, guest_checkout INTEGER NOT NULL DEFAULT 1, reviews_require_approval INTEGER NOT NULL DEFAULT 1, stock_threshold INTEGER NOT NULL DEFAULT 20, out_of_stock_behaviour TEXT NOT NULL DEFAULT "hide-buy-button", free_shipping_threshold REAL NOT NULL DEFAULT 50, standard_rate REAL NOT NULL DEFAULT 4.99, express_rate REAL NOT NULL DEFAULT 9.99, local_pickup INTEGER NOT NULL DEFAULT 1, international_shipping INTEGER NOT NULL DEFAULT 1, cards INTEGER NOT NULL DEFAULT 1, wallets INTEGER NOT NULL DEFAULT 1, bank_transfer INTEGER NOT NULL DEFAULT 1, cash_on_delivery INTEGER NOT NULL DEFAULT 0, paypal INTEGER NOT NULL DEFAULT 0, capture_mode TEXT NOT NULL DEFAULT "immediate", prices_include_tax INTEGER NOT NULL DEFAULT 0, tax_rate REAL NOT NULL DEFAULT 11, tax_label TEXT NOT NULL DEFAULT "VAT", tax_by_destination INTEGER NOT NULL DEFAULT 1, email_order_confirmation INTEGER NOT NULL DEFAULT 1, email_shipping INTEGER NOT NULL DEFAULT 1, email_review_request INTEGER NOT NULL DEFAULT 1, email_abandoned_bag INTEGER NOT NULL DEFAULT 1, push_low_stock INTEGER NOT NULL DEFAULT 1, push_new_order INTEGER NOT NULL DEFAULT 1, daily_digest INTEGER NOT NULL DEFAULT 0, digest_email TEXT NOT NULL DEFAULT "ops@novashop.com", two_factor_required INTEGER NOT NULL DEFAULT 0, password_min_length INTEGER NOT NULL DEFAULT 12, ai_provider TEXT NOT NULL DEFAULT "openai", openai_key TEXT NOT NULL DEFAULT "", openai_model TEXT NOT NULL DEFAULT "gpt-4o", google_ai_key TEXT NOT NULL DEFAULT "", google_ai_model TEXT NOT NULL DEFAULT "gemini-1.5-flash", openrouter_key TEXT NOT NULL DEFAULT "", openrouter_model TEXT NOT NULL DEFAULT "google/gemini-flash-1.5-8b:free", ga4 TEXT NOT NULL DEFAULT "", gtm TEXT NOT NULL DEFAULT "", gsc_token TEXT NOT NULL DEFAULT "", adsense TEXT NOT NULL DEFAULT "", adsense_auto_ads INTEGER NOT NULL DEFAULT 0, merchant_center_id TEXT NOT NULL DEFAULT "", recaptcha_site_key TEXT NOT NULL DEFAULT "", meta_pixel TEXT NOT NULL DEFAULT "", facebook_domain_verify TEXT NOT NULL DEFAULT "", tiktok_pixel TEXT NOT NULL DEFAULT "", pinterest_tag TEXT NOT NULL DEFAULT "", snap_pixel TEXT NOT NULL DEFAULT "", clarity TEXT NOT NULL DEFAULT "", hotjar TEXT NOT NULL DEFAULT "", bing_verify TEXT NOT NULL DEFAULT "", plausible_domain TEXT NOT NULL DEFAULT "", mailchimp_key TEXT NOT NULL DEFAULT "", mailchimp_list_id TEXT NOT NULL DEFAULT "", chat_provider TEXT NOT NULL DEFAULT "none", chat_app_id TEXT NOT NULL DEFAULT "", whatsapp TEXT NOT NULL DEFAULT "", verification_tags TEXT NOT NULL DEFAULT "[]", custom_head TEXT NOT NULL DEFAULT "", custom_body_end TEXT NOT NULL DEFAULT "", email_new_order_admin INTEGER NOT NULL DEFAULT 0, new_order_admin_recipients TEXT NOT NULL DEFAULT "[]", base_url TEXT NOT NULL DEFAULT "")',
  'CREATE TABLE IF NOT EXISTS languages (code TEXT PRIMARY KEY, name TEXT NOT NULL, native_name TEXT NOT NULL, dir TEXT NOT NULL DEFAULT "ltr", currency TEXT NOT NULL DEFAULT "USD", active INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS translations (id INTEGER PRIMARY KEY AUTOINCREMENT, table_name TEXT NOT NULL, record_id TEXT NOT NULL, field_name TEXT NOT NULL, locale TEXT NOT NULL, text TEXT NOT NULL, UNIQUE(table_name, record_id, field_name, locale))',
  'CREATE TABLE IF NOT EXISTS blog_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, excerpt TEXT NOT NULL, category TEXT NOT NULL, author TEXT NOT NULL, author_role TEXT NOT NULL, published_at TEXT NOT NULL, read_minutes INTEGER NOT NULL DEFAULT 0, cover TEXT NOT NULL, body TEXT NOT NULL DEFAULT "[]", featured INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS wishlist (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, created_at TEXT NOT NULL, UNIQUE(customer_id, product_id))',
  'CREATE INDEX IF NOT EXISTS idx_wishlist_customer ON wishlist(customer_id)',
  'CREATE TABLE IF NOT EXISTS product_reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, product_title TEXT NOT NULL DEFAULT "", author_name TEXT NOT NULL, author_email TEXT NOT NULL DEFAULT "", customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL, rating INTEGER NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT "approved", verified_purchase INTEGER NOT NULL DEFAULT 0, helpful INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id)',
  'CREATE TABLE IF NOT EXISTS promo_cards (id INTEGER PRIMARY KEY AUTOINCREMENT, badge TEXT NOT NULL, badge_icon TEXT NOT NULL DEFAULT "flame", title TEXT NOT NULL, subtitle TEXT NOT NULL DEFAULT "", discount_text TEXT NOT NULL DEFAULT "", cta_text TEXT NOT NULL DEFAULT "Shop now", cta_link TEXT NOT NULL DEFAULT "/deals", image TEXT NOT NULL, bg_gradient TEXT NOT NULL DEFAULT "rose", card_type TEXT NOT NULL DEFAULT "countdown", sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS top_deals_cards (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, subtitle TEXT NOT NULL DEFAULT "", discount_text TEXT NOT NULL DEFAULT "", cta_text TEXT NOT NULL DEFAULT "Shop Now", cta_link TEXT NOT NULL DEFAULT "/products?category=Fashion", image TEXT NOT NULL, bg_gradient TEXT NOT NULL DEFAULT "rose", accent_color TEXT NOT NULL DEFAULT "text-rose-500", sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS brands (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT "", description TEXT NOT NULL DEFAULT "", logo TEXT NOT NULL DEFAULT "", cover TEXT NOT NULL DEFAULT "", website TEXT NOT NULL DEFAULT "", accent TEXT NOT NULL DEFAULT "from-orange-100 to-rose-100", featured INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_brands_slug ON brands(slug)',
  'CREATE TABLE IF NOT EXISTS collections (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, tagline TEXT NOT NULL DEFAULT "", description TEXT NOT NULL DEFAULT "", cover TEXT NOT NULL DEFAULT "", gradient TEXT NOT NULL DEFAULT "from-purple-600/85 to-purple-900/40", is_global INTEGER NOT NULL DEFAULT 1, is_public INTEGER NOT NULL DEFAULT 1, created_by INTEGER REFERENCES customers(id) ON DELETE CASCADE, author_name TEXT NOT NULL DEFAULT "VegasTech Team", author_avatar TEXT NOT NULL DEFAULT "", filter_json TEXT NOT NULL DEFAULT "{}", sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_collections_slug ON collections(slug)',
  'CREATE INDEX IF NOT EXISTS idx_collections_created_by ON collections(created_by)',
  'CREATE TABLE IF NOT EXISTS collection_items (id INTEGER PRIMARY KEY AUTOINCREMENT, collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, created_at TEXT NOT NULL, UNIQUE(collection_id, product_id))',
  'CREATE INDEX IF NOT EXISTS idx_collection_items_coll ON collection_items(collection_id)',
  'CREATE TABLE IF NOT EXISTS password_reset_tokens (email TEXT PRIMARY KEY, token TEXT NOT NULL, expires_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS customer_verification_tokens (email TEXT PRIMARY KEY, token TEXT NOT NULL, expires_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS admin_users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT "Support", joined_at TEXT NOT NULL, last_active TEXT, initials TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS admin_invitations (email TEXT PRIMARY KEY, token TEXT NOT NULL, role TEXT NOT NULL DEFAULT "Support", expires_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS customer_notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, href TEXT, action TEXT, at TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS marketing_campaigns (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, channel TEXT NOT NULL, status TEXT NOT NULL DEFAULT "sent", audience TEXT NOT NULL DEFAULT "All subscribers", subject TEXT NOT NULL DEFAULT "", message TEXT NOT NULL, link_url TEXT NOT NULL DEFAULT "", button_text TEXT NOT NULL DEFAULT "", sent_count INTEGER NOT NULL DEFAULT 0, opened_count INTEGER NOT NULL DEFAULT 0, clicked_count INTEGER NOT NULL DEFAULT 0, revenue REAL NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gift_cards (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, initial_balance REAL NOT NULL, balance REAL NOT NULL, currency TEXT NOT NULL DEFAULT "USD", sender_name TEXT NOT NULL DEFAULT "", sender_email TEXT NOT NULL DEFAULT "", recipient_name TEXT NOT NULL DEFAULT "", recipient_email TEXT NOT NULL DEFAULT "", message TEXT NOT NULL DEFAULT "", design TEXT NOT NULL DEFAULT "aurora", status TEXT NOT NULL DEFAULT "active", created_at TEXT NOT NULL, expires_at TEXT)',
  'CREATE INDEX IF NOT EXISTS idx_gift_cards_code ON gift_cards(code)'
];

/**
 * Cached on `globalThis` because Next re-evaluates modules on every hot reload;
 * without this each edit would leak another open file handle.
 */
declare global {
  // eslint-disable-next-line no-var
  var __novashopDb: any;
}

function open() {
  let DatabaseSync;
  try {
    DatabaseSync = require('node:sqlite').DatabaseSync;
  } catch (err) {
    console.warn('node:sqlite not found. Database features will be unavailable.');
    return null;
  }

  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    const db = new DatabaseSync(DB_PATH);
    console.log('[Database] Connected to SQLite database at:', DB_PATH);

    // Set pragmas for multi-threaded/concurrent safety and persistent storage
    try { db.exec('PRAGMA busy_timeout = 30000'); } catch { }
    try { db.exec('PRAGMA journal_mode = WAL'); } catch { }
    try { db.exec('PRAGMA synchronous = NORMAL'); } catch { }
    try { db.exec('PRAGMA wal_autocheckpoint = 1'); } catch { }
    try { db.exec('PRAGMA cache_size = 10000'); } catch { }
    try { db.exec('PRAGMA foreign_keys = ON'); } catch { }

    // Run initial checkpoint to flush any pending WAL frames into novashop.db
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { }

    // Execute schema statements
    SCHEMA_STATEMENTS.forEach(stmt => {
      try {
        db.exec(stmt);
      } catch (err) {
        // Ignore if already created
      }
    });

    // Migrations
    try { db.exec('ALTER TABLE smtp_settings ADD COLUMN ignore_tls INTEGER NOT NULL DEFAULT 0'); } catch { }
    try { db.exec('ALTER TABLE categories ADD COLUMN icon TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE customers ADD COLUMN avatar TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE customers ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN ai_provider TEXT NOT NULL DEFAULT "openai"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN openai_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN openai_model TEXT NOT NULL DEFAULT "gpt-4o"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN google_ai_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN google_ai_model TEXT NOT NULL DEFAULT "gemini-1.5-flash"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN openrouter_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN openrouter_model TEXT NOT NULL DEFAULT "google/gemini-flash-1.5-8b:free"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN ga4 TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN gtm TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN gsc_token TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN adsense TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN adsense_auto_ads INTEGER NOT NULL DEFAULT 0'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN merchant_center_id TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN recaptcha_site_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN meta_pixel TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN facebook_domain_verify TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN tiktok_pixel TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN pinterest_tag TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN snap_pixel TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN clarity TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN hotjar TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN bing_verify TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN plausible_domain TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN mailchimp_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN mailchimp_list_id TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN chat_provider TEXT NOT NULL DEFAULT "none"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN chat_app_id TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN whatsapp TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN verification_tags TEXT NOT NULL DEFAULT "[]"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN custom_head TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN custom_body_end TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_hero_banner INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_trust_badges INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_categories INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_promo_cards INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_best_deals INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_recommended INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_app_download INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_testimonials INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN show_newsletter INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE blog_posts ADD COLUMN status TEXT NOT NULL DEFAULT "published"'); } catch { }
    try { db.exec('ALTER TABLE blog_posts ADD COLUMN author_id INTEGER NULL'); } catch { }
    try { db.exec('ALTER TABLE blog_posts ADD COLUMN author_avatar TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE blog_posts ADD COLUMN author_email TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE blog_posts ADD COLUMN rejection_reason TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN email_new_order_admin INTEGER NOT NULL DEFAULT 0'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN new_order_admin_recipients TEXT NOT NULL DEFAULT "[]"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN base_url TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN enable_tax INTEGER NOT NULL DEFAULT 1'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN stripe_publishable_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN stripe_secret_key TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN card_gateway_mode TEXT NOT NULL DEFAULT "test"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN paypal_client_id TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN paypal_secret TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN paypal_mode TEXT NOT NULL DEFAULT "sandbox"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN bank_name TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN bank_account_name TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN bank_account_number TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN bank_swift_code TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN bank_instructions TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN cod_fee REAL NOT NULL DEFAULT 0'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN cod_max_limit REAL NOT NULL DEFAULT 5000'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN cod_instructions TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN wallet_merchant_id TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN checkout_countries TEXT NOT NULL DEFAULT \'["Morocco"]\''); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN city_delivery_rates TEXT NOT NULL DEFAULT "{}"'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN social_links TEXT NOT NULL DEFAULT \'[]\''); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN logo_url TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN seo_title TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE store_settings ADD COLUMN seo_description TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE products ADD COLUMN is_affiliate INTEGER NOT NULL DEFAULT 0'); } catch { }
    try { db.exec('ALTER TABLE products ADD COLUMN affiliate_url TEXT NOT NULL DEFAULT ""'); } catch { }
    try { db.exec('ALTER TABLE products ADD COLUMN affiliate_button_text TEXT NOT NULL DEFAULT "Buy on Partner Site"'); } catch { }
    try {
      db.exec(`
        CREATE TABLE IF NOT EXISTS gift_cards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT UNIQUE NOT NULL,
          initial_balance REAL NOT NULL,
          balance REAL NOT NULL,
          currency TEXT NOT NULL DEFAULT 'USD',
          sender_name TEXT NOT NULL DEFAULT '',
          sender_email TEXT NOT NULL DEFAULT '',
          recipient_name TEXT NOT NULL DEFAULT '',
          recipient_email TEXT NOT NULL DEFAULT '',
          message TEXT NOT NULL DEFAULT '',
          design TEXT NOT NULL DEFAULT 'aurora',
          status TEXT NOT NULL DEFAULT 'active',
          created_at TEXT NOT NULL,
          expires_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_gift_cards_code ON gift_cards(code);
      `);
    } catch { }

    try { seed(db); } catch (e) { console.warn('Seed skipped or already applied:', e); }

    return db;
  } catch (err) {
    console.error('Failed to open database:', err);
    return null;
  }
}

export function getDb() {
  if (!globalThis.__novashopDb) {
    globalThis.__novashopDb = open();
  }

  if (!globalThis.__novashopDb) {
    // Return a safe dummy object to prevent build crashes if database is temporarily unavailable during SSG worker runs
    return {
      prepare: () => ({
        get: () => undefined,
        all: () => [],
        run: () => ({ lastInsertRowid: 0, changes: 0 }),
      }),
      exec: () => { }
    } as any;
  }

  return globalThis.__novashopDb;
}

/**
 * Forces SQLite to flush all pages from the WAL log directly into the main `.db` file
 * and truncate the WAL file. This ensures that novashop.db is always self-contained
 * and up-to-date when copied or downloaded from a server/VPS.
 */
export function checkpointDb() {
  try {
    const db = globalThis.__novashopDb;
    if (db && typeof db.exec === 'function') {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    }
  } catch (err) {
    console.warn('[Database] WAL checkpoint skipped or error:', err);
  }
}

if (typeof process !== 'undefined' && typeof process.on === 'function') {
  const onProcessExit = () => {
    checkpointDb();
  };
  process.on('SIGINT', onProcessExit);
  process.on('SIGTERM', onProcessExit);
  process.on('beforeExit', onProcessExit);
}

/* ------------------------------------------------------------------ seed -- */

const J = (value: unknown) => JSON.stringify(value ?? []);

/**
 * Runs once, when a table is empty. Existing rows are never touched, so an admin
 * deleting a product does not get it resurrected on the next server restart.
 */
function seed(db: any) {
  try { db.exec('PRAGMA foreign_keys = OFF'); } catch { }

  const count = (table: string) => {
    try {
      return Number((db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n);
    } catch {
      // Table might not exist yet if schema execution failed
      return -1;
    }
  };

  if (count('admin_users') === 0) {
    const insert = db.prepare(
      `INSERT INTO admin_users (email, name, password_hash, role, joined_at, initials)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insert.run(
      'admin@novashop.com',
      'Admin User',
      hashPassword('Enissay@123'),
      'Owner',
      new Date().toISOString(),
      'AU'
    );
  }

  if (count('categories') === 0) {
    const insert = db.prepare(
      `INSERT INTO categories (slug, name, description, image, icon, sort_order, active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    );
    const GAMING_CATEGORIES = [
      { slug: 'mouse', name: 'MOUSE', icon: 'Mouse', image: '/uploads/categories/mouse.jpg', description: 'Ultralight wireless & wired gaming mice.' },
      { slug: 'keyboard', name: 'KEYBOARD', icon: 'Keyboard', image: '/uploads/categories/keyboard.jpg', description: 'Custom mechanical and magnetic switch keyboards.' },
      { slug: 'mousepad', name: 'MOUSEPAD', icon: 'Layers', image: '/uploads/categories/mousepad.jpg', description: 'Control and speed esports gaming mousepads.' },
      { slug: 'microphone', name: 'MICROPHONE', icon: 'Mic', image: '/uploads/categories/microphone.jpg', description: 'Broadcast-grade studio cardioid microphones.' },
      { slug: 'iems', name: 'iEMS', icon: 'Headphones', image: '/uploads/categories/iems.jpg', description: 'High-fidelity in-ear monitors with planar drivers.' },
      { slug: 'arm-sleeve', name: 'ARM SLEEVE', icon: 'Activity', image: '/uploads/categories/arm-sleeve.jpg', description: 'Esports compression gaming arm sleeves.' },
      { slug: 'controller', name: 'CONTROLLER', icon: 'Gamepad2', image: '/uploads/categories/controller.jpg', description: 'Pro wireless gamepads with hall effect joysticks.' },
      { slug: 'headset', name: 'HEADSET', icon: 'Headset', image: '/uploads/categories/headset.jpg', description: 'Immersive gaming headsets with noise-cancelling mics.' },
    ];
    GAMING_CATEGORIES.forEach((cat, index) => {
      insert.run(
        cat.slug,
        cat.name,
        cat.description,
        cat.image || '',
        cat.icon,
        index
      );
    });
  }

  if (count('customers') === 0) {
    const insert = db.prepare(
      `INSERT INTO customers
         (email, name, phone, location, initials, password_hash, tier, orders_count, spent, joined_at, last_order_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`
    );
    // Every seeded account shares one demo password so any of them can sign in.
    const demoHash = hashPassword('novashop');
    CUSTOMERS.forEach((c) => {
      insert.run(
        c.email, c.name, c.phone, c.location, c.avatarInitials, demoHash,
        c.tier, c.orders, c.spent, c.joinedAt, c.lastOrderAt ?? null
      );
    });
    // The account the storefront demo copy points at.
    insert.run(
      'sophia@example.com', 'Sophia Chen', '+62 812 3456 7890', 'Jakarta, ID', 'SC',
      demoHash, 'vip', 12, 4_820, '2024-03-14', '2026-08-27'
    );
  }

  if (count('orders') === 0) {
    const insertOrder = db.prepare(
      `INSERT INTO orders (
         id, customer_id, customer_name, customer_email, customer_phone, status,
         placed_at, subtotal, shipping, discount, tax, total, payment_method,
         shipping_address, carrier, tracking_number, estimated_delivery, accepted_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    );
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, title, variant, image, price, qty)
       VALUES (?,?,?,?,?,?,?)`
    );
    const insertEvent = db.prepare(
      `INSERT INTO order_timeline (order_id, label, description, date, time, done, step)
       VALUES (?,?,?,?,?,?,?)`
    );
    const findCustomer = db.prepare('SELECT id FROM customers WHERE email = ?');

    ORDERS.forEach((order) => {
      const customer = findCustomer.get(order.customer.email) as { id: number } | undefined;
      insertOrder.run(
        order.id, customer?.id ?? null, order.customer.name, order.customer.email,
        order.customer.phone, order.status, order.placedAt, order.subtotal,
        order.shipping, order.discount, order.tax, order.total, order.paymentMethod,
        J(order.shippingAddress), order.carrier, order.trackingNumber,
        order.estimatedDelivery,
        // Seeded orders are past the pending stage, so they count as accepted.
        order.placedAt
      );
      order.items.forEach((item) =>
        insertItem.run(order.id, item.productId, item.title, item.variant, item.image, item.price, item.qty)
      );
      order.timeline.forEach((event, step) =>
        insertEvent.run(order.id, event.label, event.description, event.date, event.time, toInt(event.done), step)
      );
    });

    /**
     * Two orders left pending on purpose, so the admin Orders screen has
     * something to accept on a fresh database.
     */
    const PENDING = [
      {
        id: 'NS-24131',
        name: 'Omar Haddad',
        email: 'omar.haddad@example.com',
        phone: '+971 50 123 4567',
        address: ['Omar Haddad', 'Marina Gate 2, Apt 1806', 'Dubai Marina, Dubai', 'United Arab Emirates'],
        payment: 'Visa •••• 9071',
        picks: [0, 5],
      },
      {
        id: 'NS-24132',
        name: 'Tom Becker',
        email: 'tom.becker@example.com',
        phone: '+49 151 2345678',
        address: ['Tom Becker', 'Kastanienallee 42', '10435 Berlin', 'Germany'],
        payment: 'PayPal',
        picks: [2, 9, 11],
      },
    ];

    PENDING.forEach((pending) => {
      const lines = pending.picks
        .map((index) => PRODUCTS[index])
        .filter(Boolean)
        .map((product) => ({ product, qty: 1 }));
      const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
      const shipping = subtotal >= 100 ? 0 : 9.9;
      const tax = Math.round(subtotal * 0.08 * 100) / 100;
      const total = Math.round((subtotal + shipping + tax) * 100) / 100;
      const customer = findCustomer.get(pending.email) as { id: number } | undefined;

      insertOrder.run(
        pending.id, customer?.id ?? null, pending.name, pending.email, pending.phone,
        'pending', '2026-08-28', subtotal, shipping, 0, tax, total, pending.payment,
        J(pending.address), '', '', '', null
      );
      lines.forEach((line) =>
        insertItem.run(
          pending.id, line.product.id, line.product.title,
          line.product.sizes[0] ?? 'Default', line.product.image, line.product.price, line.qty
        )
      );
      [
        ['Order placed', 'We received your order and payment authorisation.', '2026-08-28', '10:24', 1],
        ['Order accepted', 'Waiting for the store to confirm and start packing.', '', '', 0],
        ['Shipped', 'Handed to the carrier.', '', '', 0],
        ['Delivered', 'Signed for at the delivery address.', '', '', 0],
      ].forEach(([label, description, date, time, done], step) =>
        insertEvent.run(pending.id, label as string, description as string, date as string, time as string, Number(done), step)
      );
    });
  }

  if (count('media') === 0) {
    const insert = db.prepare(
      `INSERT INTO media (url, name, kind, size_bytes, alt, product_id, created_at)
       VALUES (?,?,?,?,?,?,?)`
    );
    PRODUCTS.forEach((p) => {
      insert.run(p.image, p.slug + '.jpg', 'image', 0, p.title, p.id, p.createdAt);
    });
  }

  if (count('hero_slides') === 0) {
    const insert = db.prepare(
      `INSERT INTO hero_slides (
         badge, badge_icon, title_line1, title_line2, sparkle_emoji, subtitle,
         cta_text, cta_link, gradient, blob_color1, blob_color2, model_image,
         accent_color, sort_order, active
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`
    );

    const INITIAL_SLIDES = [
      {
        badge: 'New Collection 2026',
        badgeIcon: 'sparkle',
        titleLine1: 'Find Your Style,',
        titleLine2: 'Love Your Look',
        sparkleEmoji: '✨',
        subtitle: 'Discover the latest runway trends in fashion, beauty, and premium streetwear.',
        ctaText: 'Shop New Arrivals',
        ctaLink: '#deals',
        gradient: 'from-[#6e4cf0] via-[#855bf3] to-[#a87ff9]',
        blobColor1: 'from-[#f43f8e] via-[#fb7185] to-[#fda4af]',
        blobColor2: 'from-[#ec4899] to-[#f43f8e]',
        modelImage: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=85&w=900',
        accentColor: '#ffd000',
      },
      {
        badge: 'Summer Flash Sale',
        badgeIcon: 'flame',
        titleLine1: 'Up to 50% Off,',
        titleLine2: 'Trendy Outfits',
        sparkleEmoji: '🔥',
        subtitle: 'Exclusive discounts on top-tier global brands, sunglasses & chic accessories.',
        ctaText: 'Claim 50% Off',
        ctaLink: '#deals',
        gradient: 'from-[#7c3aed] via-[#9333ea] to-[#c084fc]',
        blobColor1: 'from-[#f97316] via-[#fb923c] to-[#fdba74]',
        blobColor2: 'from-[#ea580c] to-[#f97316]',
        modelImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=85&w=900',
        accentColor: '#ff9800',
      },
      {
        badge: 'Curated Essentials',
        badgeIcon: 'tag',
        titleLine1: 'Elevate Your Look,',
        titleLine2: 'Every Single Day',
        sparkleEmoji: '💫',
        subtitle: 'Handpicked seasonal must-haves, luxury scents, and timeless wardrobe staples.',
        ctaText: 'Explore Collection',
        ctaLink: '#categories',
        gradient: 'from-[#5833e2] via-[#7048eb] to-[#9b6ef5]',
        blobColor1: 'from-[#06b6d4] via-[#38bdf8] to-[#93c5fd]',
        blobColor2: 'from-[#0284c7] to-[#06b6d4]',
        modelImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=85&w=900',
        accentColor: '#38bdf8',
      },
      {
        badge: 'Urban Streetwear',
        badgeIcon: 'bag',
        titleLine1: 'Bold Aesthetics,',
        titleLine2: 'Modern Comfort',
        sparkleEmoji: '⚡',
        subtitle: 'Premium oversized tees, retro sneakers, and statement jackets made to stand out.',
        ctaText: 'Shop Streetwear',
        ctaLink: '#deals',
        gradient: 'from-[#6366f1] via-[#818cf8] to-[#a5b4fc]',
        blobColor1: 'from-[#f43f5e] via-[#fb7185] to-[#fda4af]',
        blobColor2: 'from-[#e11d48] to-[#f43f5e]',
        modelImage: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=85&w=900',
        accentColor: '#fde047',
      },
    ];

    INITIAL_SLIDES.forEach((s, index) => {
      insert.run(
        s.badge, s.badgeIcon, s.titleLine1, s.titleLine2, s.sparkleEmoji,
        s.subtitle, s.ctaText, s.ctaLink, s.gradient, s.blobColor1,
        s.blobColor2, s.modelImage, s.accentColor, index
      );
    });
  }

  if (count('social_auth_settings') === 0) {
    db.prepare('INSERT INTO social_auth_settings (id) VALUES (1)').run();
  }

  if (count('store_settings') === 0) {
    db.prepare('INSERT INTO store_settings (id) VALUES (1)').run();
  }

  if (count('languages') === 0) {
    const insert = db.prepare(
      'INSERT INTO languages (code, name, native_name, dir, currency, active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    insert.run('en', 'English', 'English', 'ltr', 'USD');
    insert.run('fr', 'French', 'Français', 'ltr', 'EUR');
    insert.run('ar', 'Arabic', 'العربية', 'rtl', 'USD');
  }

  if (count('blog_posts') === 0) {
    const insert = db.prepare(
      `INSERT INTO blog_posts (slug, title, excerpt, category, author, author_role, published_at, read_minutes, cover, body, featured, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    );
    const today = new Date().toISOString().slice(0, 10);
    BLOG_POSTS.forEach((post) => {
      insert.run(
        post.slug, post.title, post.excerpt, post.category, post.author,
        post.authorRole, post.publishedAt, post.readMinutes, post.cover,
        JSON.stringify(post.body), 0, today
      );
    });
  }

  if (count('product_reviews') === 0) {
    const insert = db.prepare(`
      INSERT INTO product_reviews (
        product_id, product_title, author_name, author_email, customer_id,
        rating, title, body, status, verified_purchase, helpful, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    REVIEWS.forEach((rev) => {
      insert.run(
        rev.productId,
        rev.productTitle,
        rev.author,
        'shopper@example.com',
        null,
        rev.rating,
        rev.title,
        rev.body,
        rev.status,
        rev.verifiedPurchase ? 1 : 0,
        rev.helpful,
        rev.createdAt
      );
    });
  }

  if (count('promo_cards') === 0) {
    const insert = db.prepare(`
      INSERT INTO promo_cards (
        badge, badge_icon, title, subtitle, discount_text, cta_text, cta_link,
        image, bg_gradient, card_type, sort_order, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const INITIAL_PROMOS = [
      {
        badge: 'Flash Sale',
        badgeIcon: 'flame',
        title: 'Limited time deals',
        subtitle: 'Up to 50% OFF',
        discountText: '02:45:18',
        ctaText: 'Shop now',
        ctaLink: '/deals',
        image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=85&w=500',
        bgGradient: 'rose',
        cardType: 'countdown',
      },
      {
        badge: 'Free Shipping',
        badgeIcon: 'truck',
        title: 'Free delivery',
        subtitle: 'On orders over $50.00',
        discountText: 'Prepaid orders',
        ctaText: 'Shop now',
        ctaLink: '/products',
        image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=85&w=500',
        bgGradient: 'emerald',
        cardType: 'badge',
      },
      {
        badge: 'New Arrivals',
        badgeIcon: 'sparkles',
        title: 'New season drops',
        subtitle: 'Check out the latest trends',
        discountText: '2026 Collection',
        ctaText: 'Shop now',
        ctaLink: '/new-arrivals',
        image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=85&w=500',
        bgGradient: 'amber',
        cardType: 'badge',
      },
    ];

    INITIAL_PROMOS.forEach((p, index) => {
      insert.run(
        p.badge,
        p.badgeIcon,
        p.title,
        p.subtitle,
        p.discountText,
        p.ctaText,
        p.ctaLink,
        p.image,
        p.bgGradient,
        p.cardType,
        index,
        1
      );
    });
  }

  // Seed translations for categories
  const trInsert = db.prepare(`
    INSERT OR IGNORE INTO translations (table_name, record_id, field_name, locale, text)
    VALUES (?, ?, ?, ?, ?)
  `);

  const CATEGORY_TRANSLATIONS = [
    ['categories', 'mouse', 'name', 'fr', 'Souris Gaming'],
    ['categories', 'mouse', 'description', 'fr', 'Souris gamer filaires et sans fil ultra-légères avec capteurs optiques compétitifs.'],
    ['categories', 'mouse', 'name', 'ar', 'فأرة الألعاب'],
    ['categories', 'mouse', 'description', 'ar', 'فئران ألعاب لاسلكية وسلكية فائقة الخفة مزودة بمستشعرات بصرية تنافسية.'],

    ['categories', 'keyboard', 'name', 'fr', 'Claviers Mécaniques'],
    ['categories', 'keyboard', 'description', 'fr', 'Claviers mécaniques et magnétiques personnalisés avec switches interchangeables.'],
    ['categories', 'keyboard', 'name', 'ar', 'لوحات المفاتيح'],
    ['categories', 'keyboard', 'description', 'ar', 'لوحات مفاتيح ميكانيكية ومغناطيسية احترافية مزودة بمفاتيح قابلة للتبديل.'],

    ['categories', 'mousepad', 'name', 'fr', 'Tapis de Souris'],
    ['categories', 'mousepad', 'description', 'fr', 'Tapis de souris esport hybrides vitesse et contrôle pour une glisse fluide.'],
    ['categories', 'mousepad', 'name', 'ar', 'سجادات الماوس'],
    ['categories', 'mousepad', 'description', 'ar', 'سجادات ماوس احترافية تجمع بين السرعة والتحكم الدقيق للألعاب.'],

    ['categories', 'microphone', 'name', 'fr', 'Microphones Studio'],
    ['categories', 'microphone', 'description', 'fr', 'Microphones cardioïdes de studio pour le streaming et le gaming.'],
    ['categories', 'microphone', 'name', 'ar', 'ميكروفونات البث'],
    ['categories', 'microphone', 'description', 'ar', 'ميكروفونات استوديو احترافية مخصصة للبث المباشر والتسجيل الصوتي.'],

    ['categories', 'iems', 'name', 'fr', 'Écouteurs IEMs'],
    ['categories', 'iems', 'description', 'fr', 'Moniteurs intra-auriculaires haute fidélité pour une spatialisation audio compétitive.'],
    ['categories', 'iems', 'name', 'ar', 'سماعات داخل الأذن (IEMs)'],
    ['categories', 'iems', 'description', 'ar', 'سماعات داخل الأذن عالية الدقة لتحديد المواقع الصوتية في الألعاب.'],

    ['categories', 'arm-sleeve', 'name', 'fr', 'Manchettes Gaming'],
    ['categories', 'arm-sleeve', 'description', 'fr', 'Manchettes de compression esport pour réduire les frottements.'],
    ['categories', 'arm-sleeve', 'name', 'ar', 'أكمام ضغط للألعاب'],
    ['categories', 'arm-sleeve', 'description', 'ar', 'أكمام ضغط رياضية للألعاب لتقليل الاحتكاك وتحسين سلاسة حركة اليد.'],

    ['categories', 'controller', 'name', 'fr', 'Manettes Gaming'],
    ['categories', 'controller', 'description', 'fr', 'Manettes sans fil professionnelles avec joysticks à effet Hall.'],
    ['categories', 'controller', 'name', 'ar', 'أجهزة التحكم'],
    ['categories', 'controller', 'description', 'ar', 'أجهزة تحكم لاسلكية احترافية مزودة بعصي تحكم بمستشعرات هول.'],

    ['categories', 'headset', 'name', 'fr', 'Casques Gaming'],
    ['categories', 'headset', 'description', 'fr', 'Casques audio gaming surround 7.1 immersifs avec micros antibruit.'],
    ['categories', 'headset', 'name', 'ar', 'سماعات رأس للألعاب'],
    ['categories', 'headset', 'description', 'ar', 'سماعات رأس محيطية 7.1 للألعاب توفر صوتاً غامراً مع عزل الضوضاء.'],
  ];

  CATEGORY_TRANSLATIONS.forEach(([tTable, rId, fName, loc, txt]) => {
    trInsert.run(tTable, rId, fName, loc, txt);
  });

  // French
  trInsert.run('promo_cards', '1', 'badge', 'fr', 'Vente Flash');
  trInsert.run('promo_cards', '1', 'title', 'fr', 'Offres à durée limitée');
  trInsert.run('promo_cards', '1', 'subtitle', 'fr', "Jusqu'à 50% de réduction");
  trInsert.run('promo_cards', '1', 'ctaText', 'fr', 'Acheter');

  trInsert.run('promo_cards', '2', 'badge', 'fr', 'Livraison Gratuite');
  trInsert.run('promo_cards', '2', 'title', 'fr', 'Livraison offerte');
  trInsert.run('promo_cards', '2', 'subtitle', 'fr', 'Dès 50,00 $ d’achats');
  trInsert.run('promo_cards', '2', 'discountText', 'fr', 'Commandes prépayées');
  trInsert.run('promo_cards', '2', 'ctaText', 'fr', 'Acheter');

  trInsert.run('promo_cards', '3', 'badge', 'fr', 'Nouveautés');
  trInsert.run('promo_cards', '3', 'title', 'fr', 'Nouvelle collection');
  trInsert.run('promo_cards', '3', 'subtitle', 'fr', 'Découvrez les dernières tendances');
  trInsert.run('promo_cards', '3', 'discountText', 'fr', 'Collection 2026');
  trInsert.run('promo_cards', '3', 'ctaText', 'fr', 'Acheter');

  // Arabic
  trInsert.run('promo_cards', '1', 'badge', 'ar', 'تخفيضات كبرى');
  trInsert.run('promo_cards', '1', 'title', 'ar', 'عروض لفترة محدودة');
  trInsert.run('promo_cards', '1', 'subtitle', 'ar', 'خصومات حتى 50%');
  trInsert.run('promo_cards', '1', 'ctaText', 'ar', 'تسوق الآن');

  trInsert.run('promo_cards', '2', 'badge', 'ar', 'شحن مجاني');
  trInsert.run('promo_cards', '2', 'title', 'ar', 'توصيل مجاني');
  trInsert.run('promo_cards', '2', 'subtitle', 'ar', 'للطلبات أكثر من $50.00');
  trInsert.run('promo_cards', '2', 'discountText', 'ar', 'الطلبات المسبقة');
  trInsert.run('promo_cards', '2', 'ctaText', 'ar', 'تسوق الآن');

  trInsert.run('promo_cards', '3', 'badge', 'ar', 'وصل حديثاً');
  trInsert.run('promo_cards', '3', 'title', 'ar', 'تشكيلة الموسم الجديد');
  trInsert.run('promo_cards', '3', 'subtitle', 'ar', 'اكتشف أحدث صيحات الموضة');
  trInsert.run('promo_cards', '3', 'discountText', 'ar', 'مجموعة 2026');
  trInsert.run('promo_cards', '3', 'ctaText', 'ar', 'تسوق الآن');

  if (count('top_deals_cards') === 0) {
    const insertTopDeals = db.prepare(`
      INSERT INTO top_deals_cards (
        title, subtitle, discount_text, cta_text, cta_link,
        image, bg_gradient, accent_color, sort_order, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const INITIAL_TOP_DEALS = [
      {
        title: 'Fashion Deals',
        subtitle: 'Up to 50% Off',
        discountText: 'Limited Stock',
        ctaText: 'Shop Now',
        ctaLink: '/products?category=Fashion',
        image: 'https://images.unsplash.com/photo-1591360236630-449db3532f67?auto=format&fit=crop&q=80&w=400',
        bgGradient: 'rose',
        accentColor: 'text-rose-500',
      },
      {
        title: 'Electronics Deals',
        subtitle: 'Up to 40% Off',
        discountText: 'Top Brands',
        ctaText: 'Shop Now',
        ctaLink: '/products?category=Electronics',
        image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&q=80&w=400',
        bgGradient: 'blue',
        accentColor: 'text-blue-500',
      },
      {
        title: 'Beauty Deals',
        subtitle: 'Up to 45% Off',
        discountText: 'Trending',
        ctaText: 'Shop Now',
        ctaLink: '/products?category=Beauty',
        image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400',
        bgGradient: 'pink',
        accentColor: 'text-pink-500',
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

    // French
    trInsert.run('top_deals_cards', '1', 'title', 'fr', 'Offres Mode');
    trInsert.run('top_deals_cards', '1', 'subtitle', 'fr', "Jusqu'à 50% de réduction");
    trInsert.run('top_deals_cards', '1', 'ctaText', 'fr', 'Acheter');

    trInsert.run('top_deals_cards', '2', 'title', 'fr', 'Offres Électronique');
    trInsert.run('top_deals_cards', '2', 'subtitle', 'fr', "Jusqu'à 40% de réduction");
    trInsert.run('top_deals_cards', '2', 'ctaText', 'fr', 'Acheter');

    trInsert.run('top_deals_cards', '3', 'title', 'fr', 'Offres Beauté');
    trInsert.run('top_deals_cards', '3', 'subtitle', 'fr', "Jusqu'à 45% de réduction");
    trInsert.run('top_deals_cards', '3', 'ctaText', 'fr', 'Acheter');

    // Arabic
    trInsert.run('top_deals_cards', '1', 'title', 'ar', 'عروض الأزياء');
    trInsert.run('top_deals_cards', '1', 'subtitle', 'ar', 'خصم حتى 50%');
    trInsert.run('top_deals_cards', '1', 'ctaText', 'ar', 'تسوق الآن');

    trInsert.run('top_deals_cards', '2', 'title', 'ar', 'عروض الإلكترونيات');
    trInsert.run('top_deals_cards', '2', 'subtitle', 'ar', 'خصم حتى 40%');
    trInsert.run('top_deals_cards', '2', 'ctaText', 'ar', 'تسوق الآن');

    trInsert.run('top_deals_cards', '3', 'title', 'ar', 'عروض الجمال');
    trInsert.run('top_deals_cards', '3', 'subtitle', 'ar', 'خصم حتى 45%');
    trInsert.run('top_deals_cards', '3', 'ctaText', 'ar', 'تسوق الآن');
  }

  if (count('brands') === 0) {
    const insertBrand = db.prepare(`
      INSERT INTO brands (
        slug, name, category, description, logo, cover, website,
        accent, featured, active, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const INITIAL_BRANDS = [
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
    INITIAL_BRANDS.forEach((b, index) => {
      const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const sample = PRODUCTS.find((p) => p.brand.toLowerCase() === b.name.toLowerCase());
      insertBrand.run(
        slug,
        b.name,
        b.category,
        `${b.name} authentic products and official collections.`,
        '',
        sample?.image ?? '',
        '',
        b.accent,
        b.featured,
        1,
        index,
        today
      );
    });
  }

  if (count('collections') === 0) {
    const insertColl = db.prepare(`
      INSERT INTO collections (
        slug, name, tagline, description, cover, gradient, is_global,
        is_public, created_by, author_name, author_avatar, filter_json, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const INITIAL_COLLECTIONS = [
      {
        slug: 'new-season',
        name: 'New Season Drops',
        tagline: 'Just landed',
        description: 'The newest arrivals across every category, refreshed as stock lands. Start here if you want to see what changed this week.',
        cover: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-purple-600/85 to-purple-900/40',
        isGlobal: 1,
        isPublic: 1,
        authorName: 'VegasTech Team',
        authorAvatar: '',
        filterJson: JSON.stringify({ sort: 'newest' }),
      },
      {
        slug: 'sale-and-clearance',
        name: 'Sale & Clearance',
        tagline: 'Up to 50% off',
        description: 'Everything currently marked down. Prices shown are the reduced ones — the struck-through figure is what it was before.',
        cover: 'https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-rose-500/85 to-rose-900/40',
        isGlobal: 1,
        isPublic: 1,
        authorName: 'VegasTech Deals',
        authorAvatar: '',
        filterJson: JSON.stringify({ onSaleOnly: true, sort: 'price-asc' }),
      },
      {
        slug: 'sneaker-room',
        name: 'The Sneaker Room',
        tagline: 'Runners & classics',
        description: 'Road runners, court classics and everyday trainers. Sizes run 36–42 with fit notes on each product page.',
        cover: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-indigo-600/85 to-indigo-900/40',
        isGlobal: 1,
        isPublic: 1,
        authorName: 'VegasTech Footwear',
        authorAvatar: '',
        filterJson: JSON.stringify({ groups: ['Shoes'], sort: 'popular' }),
      },
      {
        slug: 'sound-and-tech',
        name: 'Sound & Tech',
        tagline: 'Audio, wearables, phones',
        description: 'Noise-cancelling headphones, earbuds, watches and handsets — with the specs that actually matter listed on each page.',
        cover: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-sky-600/85 to-sky-900/40',
        isGlobal: 1,
        isPublic: 1,
        authorName: 'VegasTech Tech',
        authorAvatar: '',
        filterJson: JSON.stringify({ groups: ['Electronics'], sort: 'rating' }),
      },
      {
        slug: 'bags-and-carry',
        name: 'Bags & Carry',
        tagline: 'Shoulder to weekender',
        description: 'Leather, canvas and woven bags in shapes that hold their form. Strap drops and interior dimensions are on every listing.',
        cover: 'https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-amber-600/85 to-amber-900/40',
        isGlobal: 1,
        isPublic: 1,
        authorName: 'VegasTech Luxury',
        authorAvatar: '',
        filterJson: JSON.stringify({ groups: ['Bags'], sort: 'featured' }),
      },
      {
        slug: 'home-and-living',
        name: 'Home & Living',
        tagline: 'Light, brew, kitchen',
        description: 'Lamps, small appliances and the handful of kitchen pieces worth the counter space.',
        cover: 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-emerald-600/85 to-emerald-900/40',
        isGlobal: 1,
        isPublic: 1,
        authorName: 'VegasTech Home',
        authorAvatar: '',
        filterJson: JSON.stringify({ groups: ['Home'], sort: 'featured' }),
      },
      {
        slug: 'minimalist-wardrobe-2026',
        name: 'Minimalist Capsule Wardrobe',
        tagline: 'Community Edit',
        description: 'My personal curation of versatile neutral essentials, staple footwear and timeless everyday carry accessories.',
        cover: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-slate-800/90 to-purple-950/60',
        isGlobal: 0,
        isPublic: 1,
        authorName: 'Elena Rostova',
        authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        filterJson: JSON.stringify({}),
      },
      {
        slug: 'aesthetic-desk-setup',
        name: 'Ultimate Desk & Audio Setup',
        tagline: 'Community Edit',
        description: 'All the sleek desk gadgets, wireless audio accessories and lamps I use for clean aesthetic productivity.',
        cover: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&q=80&w=1200',
        gradient: 'from-cyan-700/90 to-blue-950/70',
        isGlobal: 0,
        isPublic: 1,
        authorName: 'Marcus Vance',
        authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
        filterJson: JSON.stringify({}),
      },
    ];

    INITIAL_COLLECTIONS.forEach((c, index) => {
      insertColl.run(
        c.slug,
        c.name,
        c.tagline,
        c.description,
        c.cover,
        c.gradient,
        c.isGlobal,
        c.isPublic,
        null,
        c.authorName,
        c.authorAvatar,
        c.filterJson,
        index,
        new Date().toISOString()
      );
    });

    // Populate items for user collections (Elena and Marcus)
    const coll1 = db.prepare("SELECT id FROM collections WHERE slug = 'minimalist-wardrobe-2026'").get() as any;
    const coll2 = db.prepare("SELECT id FROM collections WHERE slug = 'aesthetic-desk-setup'").get() as any;
    const insertItem = db.prepare('INSERT OR IGNORE INTO collection_items (collection_id, product_id, created_at) VALUES (?, ?, ?)');

    if (coll1) {
      [1, 2, 4, 7, 9].forEach(pid => {
        try { insertItem.run(coll1.id, pid, new Date().toISOString()); } catch { }
      });
    }

    if (coll2) {
      [3, 5, 8, 10, 12].forEach(pid => {
        try { insertItem.run(coll2.id, pid, new Date().toISOString()); } catch { }
      });
    }
  }

  try { db.exec('PRAGMA foreign_keys = ON'); } catch { }
}
