/**
 * Curated collections. Each one is a *named filter* over the catalog rather than
 * its own product list, so product counts and covers can never drift out of sync
 * with `lib/products.ts` the way the old hardcoded "0 products" labels did.
 */

import { filterProducts, type ProductFilters } from './products';

export interface Collection {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  cover: string;
  /** Tailwind gradient stops used for the card overlay and the detail hero. */
  gradient: string;
  filter: ProductFilters;
}

/** Unsplash delivery URL. `photo` is the bare `photo-<id>` slug. */
function cover(photo: string, w = 1200) {
  return `https://images.unsplash.com/${photo}?auto=format&fit=crop&q=80&w=${w}`;
}

export const COLLECTIONS: Collection[] = [
  {
    slug: 'new-season',
    name: 'New Season Drops',
    tagline: 'Just landed',
    description:
      'The newest arrivals across every category, refreshed as stock lands. Start here if you want to see what changed this week.',
    cover: cover('photo-1509631179647-0177331693ae'),
    gradient: 'from-purple-600/85 to-purple-900/40',
    filter: { sort: 'newest' },
  },
  {
    slug: 'sale-and-clearance',
    name: 'Sale & Clearance',
    tagline: 'Up to 50% off',
    description:
      'Everything currently marked down. Prices shown are the reduced ones — the struck-through figure is what it was before.',
    cover: cover('photo-1607083206968-13611e3d76db'),
    gradient: 'from-rose-500/85 to-rose-900/40',
    filter: { onSaleOnly: true, sort: 'price-asc' },
  },
  {
    slug: 'sneaker-room',
    name: 'The Sneaker Room',
    tagline: 'Runners & classics',
    description:
      'Road runners, court classics and everyday trainers. Sizes run 36–42 with fit notes on each product page.',
    cover: cover('photo-1595950653106-6c9ebd614d3a'),
    gradient: 'from-indigo-600/85 to-indigo-900/40',
    filter: { groups: ['Shoes'], sort: 'popular' },
  },
  {
    slug: 'sound-and-tech',
    name: 'Sound & Tech',
    tagline: 'Audio, wearables, phones',
    description:
      'Noise-cancelling headphones, earbuds, watches and handsets — with the specs that actually matter listed on each page.',
    cover: cover('photo-1505740420928-5e560c06d30e'),
    gradient: 'from-sky-600/85 to-sky-900/40',
    filter: { groups: ['Electronics'], sort: 'rating' },
  },
  {
    slug: 'bags-and-carry',
    name: 'Bags & Carry',
    tagline: 'Shoulder to weekender',
    description:
      'Leather, canvas and woven bags in shapes that hold their form. Strap drops and interior dimensions are on every listing.',
    cover: cover('photo-1584917033904-47e130721951'),
    gradient: 'from-amber-600/85 to-amber-900/40',
    filter: { groups: ['Bags'], sort: 'featured' },
  },
  {
    slug: 'home-and-living',
    name: 'Home & Living',
    tagline: 'Light, brew, kitchen',
    description:
      'Lamps, small appliances and the handful of kitchen pieces worth the counter space.',
    cover: cover('photo-1534073828943-f801091bb18c'),
    gradient: 'from-emerald-600/85 to-emerald-900/40',
    filter: { groups: ['Home'], sort: 'featured' },
  },
  {
    slug: 'fragrance-and-skin',
    name: 'Fragrance & Skin',
    tagline: 'Notes & formulas',
    description:
      'Eau de parfum with the full note pyramid, plus a short, honest skincare shelf. No mystery ingredient lists.',
    cover: cover('photo-1541643600914-78b084683601'),
    gradient: 'from-pink-500/85 to-pink-900/40',
    filter: { groups: ['Beauty'], sort: 'rating' },
  },
  {
    slug: 'everyday-essentials',
    name: 'Everyday Essentials',
    tagline: 'Layers & accessories',
    description:
      'Knitwear, coats, shirts and the accessories that go with all of them — the pieces you reach for without thinking.',
    cover: cover('photo-1434389677669-e08b4cac3105'),
    gradient: 'from-slate-700/85 to-slate-900/45',
    filter: { groups: ['Fashion', 'Accessories'], sort: 'featured' },
  },
];

/** The collection shown in the large banner at the top of `/collections`. */
export const FEATURED_COLLECTION_SLUG = 'new-season';

export function getCollection(slug: string) {
  return COLLECTIONS.find((collection) => collection.slug === slug);
}

export function collectionProducts(collection: Collection) {
  return filterProducts(collection.filter);
}

/** Product count per collection, computed rather than authored. */
export function collectionCount(collection: Collection) {
  return collectionProducts(collection).length;
}

/** First few product images, used as the stacked thumbnails on a card. */
export function collectionThumbs(collection: Collection, count = 3) {
  return collectionProducts(collection)
    .slice(0, count)
    .map((product) => product.image);
}
