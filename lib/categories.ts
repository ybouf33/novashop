/**
 * Canonical category presentation, shared by the storefront and the admin panel.
 *
 * The set of groups comes from `CATEGORY_GROUPS` in `lib/products.ts` — the same
 * seven values every product carries — so the two sides can no longer disagree.
 * This module only adds how each one *looks*: icon, palette, blurb.
 *
 * Counts are never hardcoded here. Call `categoryStats()` (static catalog) or
 * `listCategories()` from `lib/db/queries.ts` (live database) for those.
 */

import {
  Armchair,
  Footprints,
  Headphones,
  Shirt,
  ShoppingBag,
  Sparkles,
  Watch,
  Smartphone,
  Laptop,
  Camera,
  Gamepad,
  Gamepad2,
  Music,
  Heart,
  Zap,
  Coffee,
  Mouse,
  Keyboard,
  Layers,
  Mic,
  Activity,
  Headset,
  type LucideIcon,
} from 'lucide-react';

/** Standard icons for categories, used in the admin picker. */
export const STANDARD_ICONS = [
  'Mouse',
  'Keyboard',
  'Layers',
  'Mic',
  'Headphones',
  'Activity',
  'Gamepad2',
  'Headset',
  'Shirt',
  'Footprints',
  'Sparkles',
  'ShoppingBag',
  'Armchair',
  'Watch',
  'Smartphone',
  'Laptop',
  'Camera',
  'Gamepad',
  'Music',
  'Heart',
  'Zap',
  'Coffee',
];
import { PRODUCTS, CATEGORY_GROUPS, type CategoryGroup } from './products';

export interface CategoryMeta {
  group: CategoryGroup;
  slug: string;
  icon: LucideIcon;
  iconName: string;
  /** Icon colour. */
  color: string;
  /** Icon tile background. */
  bg: string;
  blurb: string;
}

export const CATEGORY_META: Record<CategoryGroup, Omit<CategoryMeta, 'group' | 'slug'>> = {
  Fashion: {
    icon: Shirt,
    iconName: 'Shirt',
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    blurb: 'Everyday pieces and going-out picks, refreshed every season.',
  },
  Shoes: {
    icon: Footprints,
    iconName: 'Footprints',
    color: 'text-rose-500',
    bg: 'bg-rose-50',
    blurb: 'Trainers, boots and sandals in whole and half sizes.',
  },
  Electronics: {
    icon: Headphones,
    iconName: 'Headphones',
    color: 'text-slate-800',
    bg: 'bg-slate-100',
    blurb: 'Audio, wearables and the small gear that makes a desk work.',
  },
  Beauty: {
    icon: Sparkles,
    iconName: 'Sparkles',
    color: 'text-pink-500',
    bg: 'bg-pink-50',
    blurb: 'Skincare and fragrance, with the full ingredient list on every page.',
  },
  Bags: {
    icon: ShoppingBag,
    iconName: 'ShoppingBag',
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    blurb: 'Totes, crossbodies and carry-ons built to survive a commute.',
  },
  Home: {
    icon: Armchair,
    iconName: 'Armchair',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    blurb: 'Small furniture, lighting and the textiles that soften a room.',
  },
  Accessories: {
    icon: Watch,
    iconName: 'Watch',
    color: 'text-indigo-600',
    bg: 'bg-indigo-50',
    blurb: 'Watches, jewellery and the details that finish an outfit.',
  },
  Mouse: {
    icon: Mouse,
    iconName: 'Mouse',
    color: 'text-red-500',
    bg: 'bg-red-50',
    blurb: 'Ultralight wireless and wired gaming mice with competitive optical sensors.',
  },
  Keyboard: {
    icon: Keyboard,
    iconName: 'Keyboard',
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    blurb: 'Custom mechanical and magnetic switch gaming keyboards.',
  },
  Mousepad: {
    icon: Layers,
    iconName: 'Layers',
    color: 'text-amber-500',
    bg: 'bg-amber-50',
    blurb: 'Control and speed hybrid esports gaming mousepads and desk mats.',
  },
  Microphone: {
    icon: Mic,
    iconName: 'Mic',
    color: 'text-purple-500',
    bg: 'bg-purple-50',
    blurb: 'Broadcast-grade studio cardioid microphones for streaming and gaming.',
  },
  iEMS: {
    icon: Headphones,
    iconName: 'Headphones',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
    blurb: 'High-fidelity in-ear monitors with planar drivers for spatial audio.',
  },
  'Arm Sleeve': {
    icon: Activity,
    iconName: 'Activity',
    color: 'text-neutral-700',
    bg: 'bg-neutral-100',
    blurb: 'Esports compression gaming arm sleeves for reduced friction.',
  },
  Controller: {
    icon: Gamepad2,
    iconName: 'Gamepad2',
    color: 'text-indigo-500',
    bg: 'bg-indigo-50',
    blurb: 'Pro wireless gamepads with hall effect joysticks and triggers.',
  },
  Headset: {
    icon: Headset,
    iconName: 'Headset',
    color: 'text-cyan-600',
    bg: 'bg-cyan-50',
    blurb: 'Immersive surround sound gaming headsets with noise-cancelling mics.',
  },
};

export function categorySlug(group: CategoryGroup) {
  return group.toLowerCase();
}

/** Storefront link for a group — the category detail page. */
export function categoryHref(slug: string) {
  return `/categories/${slug}`;
}

export interface CategoryStat extends CategoryMeta {
  products: number;
  live: number;
  unitsSold: number;
  revenue: number;
  stock: number;
  cover: string;
  /** Display categories inside the group, e.g. "Women's Shoes". */
  subcategories: string[];
}

/**
 * Real figures from the static catalog. The admin panel prefers the database
 * version, but this keeps server-rendered storefront pages free of a DB call.
 */
export function categoryStats(): CategoryStat[] {
  return CATEGORY_GROUPS.map((group) => {
    const items = PRODUCTS.filter((product) => product.group === group);
    return {
      group,
      slug: categorySlug(group),
      ...CATEGORY_META[group],
      products: items.length,
      live: items.filter((product) => product.status === 'active').length,
      unitsSold: items.reduce((sum, product) => sum + product.unitsSold, 0),
      revenue: items.reduce((sum, product) => sum + product.price * product.unitsSold, 0),
      stock: items.reduce((sum, product) => sum + product.stock, 0),
      cover: items[0]?.image ?? '',
      subcategories: [...new Set(items.map((product) => product.category))],
    };
  });
}
