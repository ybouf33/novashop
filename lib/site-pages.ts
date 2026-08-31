/**
 * The storefront's own routes, in one place.
 *
 * Two consumers depend on this list: `app/sitemap.ts` (and `app/robots.ts`)
 * generate from it, and `app/admin/content/pages` lists it for editing. Keeping
 * them on the same source is what makes the admin indexing toggle meaningful
 * rather than decorative.
 */

import { HELP_TOPICS, PRIVACY_UPDATED, TERMS_UPDATED, BLOG_POSTS } from '@/lib/content';
import { COLLECTIONS } from '@/lib/collections';
import { PRODUCTS } from '@/lib/products';

export type PageKind = 'informational' | 'legal' | 'support' | 'commerce' | 'account';

export interface SitePage {
  title: string;
  path: string;
  kind: PageKind;
  /** ISO date of the last content change, used as the sitemap `lastModified`. */
  updatedAt: string;
  /** False for session-specific or private routes, which stay out of search. */
  indexable: boolean;
  /** Sitemap priority, 0–1. */
  priority: number;
  note: string;
}

export const SITE_PAGES: SitePage[] = [
  { title: 'Home', path: '/', kind: 'commerce', updatedAt: '2026-08-28', indexable: true, priority: 1, note: 'Hero, trending rows and category rail' },
  { title: 'All Products', path: '/products', kind: 'commerce', updatedAt: '2026-08-28', indexable: true, priority: 0.9, note: 'Catalog with filter rail and sort' },
  { title: 'Categories', path: '/categories', kind: 'commerce', updatedAt: '2026-08-26', indexable: true, priority: 0.8, note: 'Category group landing' },
  { title: 'Collections', path: '/collections', kind: 'commerce', updatedAt: '2026-08-25', indexable: true, priority: 0.8, note: `${COLLECTIONS.length} curated product groupings` },
  { title: 'Deals', path: '/deals', kind: 'commerce', updatedAt: '2026-08-28', indexable: true, priority: 0.9, note: 'Flash sale hero and deal grid' },
  { title: 'New Arrivals', path: '/new-arrivals', kind: 'commerce', updatedAt: '2026-08-27', indexable: true, priority: 0.8, note: 'Newest catalog additions' },
  { title: 'Best Sellers', path: '/best-sellers', kind: 'commerce', updatedAt: '2026-08-27', indexable: true, priority: 0.8, note: 'Ranked by units sold' },
  { title: 'Brands', path: '/brands', kind: 'commerce', updatedAt: '2026-08-24', indexable: true, priority: 0.7, note: 'Brand rail and directory' },
  { title: 'Coupons', path: '/profile/coupons', kind: 'account', updatedAt: '2026-08-23', indexable: false, priority: 0.2, note: 'Codes saved to the account' },
  { title: 'Gift Cards', path: '/gift-cards', kind: 'commerce', updatedAt: '2026-08-19', indexable: true, priority: 0.6, note: 'Denominations, buy and redeem' },
  { title: 'Search', path: '/search', kind: 'commerce', updatedAt: '2026-08-26', indexable: false, priority: 0.3, note: 'Query-driven results, nothing stable to index' },

  { title: 'About NovaShop', path: '/about', kind: 'informational', updatedAt: '2026-08-14', indexable: true, priority: 0.6, note: 'Story, numbers and values' },
  { title: 'Blog', path: '/blog', kind: 'informational', updatedAt: '2026-08-27', indexable: true, priority: 0.7, note: `${BLOG_POSTS.length} published articles` },
  { title: 'Careers', path: '/careers', kind: 'informational', updatedAt: '2026-08-18', indexable: true, priority: 0.5, note: 'Openings, perks and hiring process' },
  { title: 'Shipping Info', path: '/shipping', kind: 'informational', updatedAt: '2026-08-22', indexable: true, priority: 0.5, note: 'Methods, zones and cut-off times' },
  { title: 'Returns & Refunds', path: '/returns', kind: 'informational', updatedAt: '2026-08-22', indexable: true, priority: 0.5, note: 'Policy, steps and eligibility' },
  { title: 'Store Locator', path: '/stores', kind: 'informational', updatedAt: '2026-08-16', indexable: true, priority: 0.5, note: 'Branches, hours and services' },

  { title: 'Help Center', path: '/help', kind: 'support', updatedAt: '2026-08-26', indexable: true, priority: 0.6, note: `${HELP_TOPICS.length} topic groups, searchable` },
  { title: 'Contact', path: '/contact', kind: 'support', updatedAt: '2026-08-14', indexable: true, priority: 0.5, note: 'Form plus channel cards' },
  { title: 'Track Order', path: '/track', kind: 'support', updatedAt: '2026-08-20', indexable: true, priority: 0.4, note: 'Order lookup form' },

  { title: 'Privacy Policy', path: '/privacy', kind: 'legal', updatedAt: '2026-08-12', indexable: true, priority: 0.3, note: `Last reviewed ${PRIVACY_UPDATED}` },
  { title: 'Terms of Service', path: '/terms', kind: 'legal', updatedAt: '2026-08-12', indexable: true, priority: 0.3, note: `Last reviewed ${TERMS_UPDATED}` },

  { title: 'Bag', path: '/bag', kind: 'account', updatedAt: '2026-08-27', indexable: false, priority: 0.2, note: 'Session-specific, excluded from search' },
  { title: 'Checkout', path: '/checkout', kind: 'account', updatedAt: '2026-08-27', indexable: false, priority: 0.2, note: 'Session-specific, excluded from search' },
  { title: 'Wishlist', path: '/profile/wishlist', kind: 'account', updatedAt: '2026-08-26', indexable: false, priority: 0.2, note: 'Per-shopper, excluded from search' },
  { title: 'Account', path: '/profile', kind: 'account', updatedAt: '2026-08-26', indexable: false, priority: 0.2, note: 'Private dashboard' },
  { title: 'My Orders', path: '/profile/orders', kind: 'account', updatedAt: '2026-08-27', indexable: false, priority: 0.2, note: 'Private order history' },
  { title: 'Addresses', path: '/profile/addresses', kind: 'account', updatedAt: '2026-08-20', indexable: false, priority: 0.2, note: 'Private address book' },
  { title: 'Notifications', path: '/notifications', kind: 'account', updatedAt: '2026-08-25', indexable: false, priority: 0.2, note: 'Per-shopper activity feed' },
  { title: 'Sign In', path: '/login', kind: 'account', updatedAt: '2026-08-24', indexable: false, priority: 0.2, note: 'Customer sign-in' },
  { title: 'Create Account', path: '/register', kind: 'account', updatedAt: '2026-08-24', indexable: false, priority: 0.2, note: 'Customer registration' },
];

/** Static routes search engines are allowed to see. */
export function indexableSitePages() {
  return SITE_PAGES.filter((page) => page.indexable);
}

/**
 * Dynamic routes for the sitemap: product, collection and blog detail pages.
 * Their `lastModified` uses the item's own date so the feed is not all one day.
 */
export function dynamicSiteEntries() {
  return [
    ...PRODUCTS.map((product) => ({
      path: `/products/${product.slug}`,
      updatedAt: product.createdAt,
      priority: 0.7,
    })),
    ...COLLECTIONS.map((collection) => ({
      path: `/collections/${collection.slug}`,
      updatedAt: '2026-08-25',
      priority: 0.6,
    })),
    ...BLOG_POSTS.map((post) => ({
      path: `/blog/${post.slug}`,
      updatedAt: post.publishedAt,
      priority: 0.5,
    })),
  ];
}

/** Route prefixes that must never be crawled. */
export const DISALLOWED_PATHS = [
  '/admin',
  '/api',
  '/profile',
  '/bag',
  '/checkout',
  '/order-confirmation',
  '/search',
  '/login',
  '/register',
  '/forgot-password',
];
