'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useMemo, useState } from 'react';
import { Search, X, Check, Sparkles } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal, adminInput } from './AdminUI';

export interface IconCategoryGroup {
  id: string;
  label: string;
  icons: string[];
}

export const OPEN_SOURCE_ICON_GROUPS: IconCategoryGroup[] = [
  {
    id: 'fashion',
    label: 'Fashion & Apparel',
    icons: [
      'Shirt',
      'Footprints',
      'ShoppingBag',
      'Watch',
      'Glasses',
      'Crown',
      'Sparkles',
      'Scissors',
      'Tag',
      'Gem',
      'Palette',
      'Layers',
      'Feather',
      'Sun',
      'Umbrella',
      'Heart',
      'Gift',
    ],
  },
  {
    id: 'electronics',
    label: 'Electronics & Tech',
    icons: [
      'Smartphone',
      'Laptop',
      'Tablet',
      'Monitor',
      'Tv',
      'Headphones',
      'Speaker',
      'Camera',
      'Gamepad2',
      'Gamepad',
      'Cpu',
      'HardDrive',
      'Battery',
      'Radio',
      'Mic',
      'Printer',
      'Wifi',
      'Server',
      'Keyboard',
      'Mouse',
      'Cable',
      'Zap',
    ],
  },
  {
    id: 'home',
    label: 'Home & Living',
    icons: [
      'Armchair',
      'Home',
      'Bed',
      'Lamp',
      'Bath',
      'DoorClosed',
      'Paintbrush',
      'Box',
      'Package',
      'Clock',
      'Flower2',
      'TreePine',
      'Flame',
      'Shield',
      'Key',
      'Warehouse',
      'Fan',
    ],
  },
  {
    id: 'beauty',
    label: 'Beauty & Health',
    icons: [
      'Sparkles',
      'Heart',
      'Smile',
      'Activity',
      'Pill',
      'Stethoscope',
      'Droplet',
      'Eye',
      'Sun',
      'Moon',
      'Baby',
      'HeartPulse',
      'ShieldPlus',
    ],
  },
  {
    id: 'sports',
    label: 'Sports & Automotive',
    icons: [
      'Dumbbell',
      'Bike',
      'Car',
      'Plane',
      'Ship',
      'Compass',
      'Trophy',
      'Medal',
      'Flag',
      'Mountain',
      'Timer',
      'Fuel',
      'Gauge',
    ],
  },
  {
    id: 'food',
    label: 'Food, Drink & Grocery',
    icons: [
      'Coffee',
      'Utensils',
      'UtensilsCrossed',
      'Wine',
      'Beer',
      'Pizza',
      'Apple',
      'Cake',
      'IceCream',
      'Cookie',
      'Soup',
      'Sandwich',
      'CupSoda',
    ],
  },
  {
    id: 'media',
    label: 'Books, Toys & Hobbies',
    icons: [
      'BookOpen',
      'Book',
      'GraduationCap',
      'Music',
      'Film',
      'Palette',
      'Brush',
      'Puzzle',
      'Award',
      'DollarSign',
      'CreditCard',
      'Coins',
      'Wallet',
    ],
  },
  {
    id: 'general',
    label: 'General & Badges',
    icons: [
      'Star',
      'Check',
      'Search',
      'Bell',
      'Mail',
      'MapPin',
      'Bookmark',
      'ThumbsUp',
      'Globe',
      'Sliders',
      'Wrench',
      'Hammer',
      'Layers',
      'Store',
      'Building2',
      'Truck',
    ],
  },
];

// All valid lucide icon names for free-form searching
const ALL_LUCIDE_NAMES = Object.keys(LucideIcons).filter((key) => {
  const item = (LucideIcons as any)[key];
  return (
    typeof item === 'object' &&
    item !== null &&
    !key.endsWith('Icon') &&
    key !== 'createLucideIcon' &&
    key !== 'default'
  );
});

export function IconPickerModal({
  open,
  onClose,
  value,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  value: string;
  onSelect: (iconName: string) => void;
}) {
  const at = useAdminTranslation();
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState('all');

  const filteredIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      if (activeGroup === 'all') {
        const set = new Set<string>();
        OPEN_SOURCE_ICON_GROUPS.forEach((g) => g.icons.forEach((icon) => set.add(icon)));
        return Array.from(set);
      }
      const group = OPEN_SOURCE_ICON_GROUPS.find((g) => g.id === activeGroup);
      return group ? group.icons : [];
    }

    // Search across ALL open source lucide icons!
    return ALL_LUCIDE_NAMES.filter((name) => name.toLowerCase().includes(q)).slice(0, 120);
  }, [query, activeGroup]);

  const handlePick = (iconName: string) => {
    onSelect(iconName);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={at("Choose an Open-Source Icon")}
      subtitle={at("Search from over 1,000+ open-source vector icons or browse popular store categories.")}
      footer={
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          {at("Close")}</button>
      }
    >
      <div className="space-y-4">
        {/* Search input */}
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder={at("Search icon (e.g. shirt, shoes, phone, coffee, car, watch, gift, camera)…")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(adminInput, 'ps-10 text-xs')}
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category Pills when not searching */}
        {!query && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveGroup('all')}
              className={cn(
                'shrink-0 rounded-full px-3 py-1 font-bold transition-colors',
                activeGroup === 'all'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {at("Popular Icons")}</button>
            {OPEN_SOURCE_ICON_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGroup(g.id)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 font-bold transition-colors',
                  activeGroup === g.id
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}

        {/* Icons Grid */}
        <div className="max-h-72 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/50 p-2.5">
          {filteredIcons.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {at("No matching open-source icons found for &ldquo;")}{query}{at("&rdquo;.")}</div>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {filteredIcons.map((name) => {
                const IconComponent = (LucideIcons as any)[name];
                if (!IconComponent) return null;
                const isSelected = value === name;

                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handlePick(name)}
                    className={cn(
                      'group flex flex-col items-center justify-center rounded-xl p-2.5 text-center transition-all hover:bg-white hover:shadow-sm',
                      isSelected
                        ? 'border-2 border-purple-600 bg-purple-50 text-purple-700 font-bold shadow-xs'
                        : 'border border-slate-200/60 bg-white text-slate-700'
                    )}
                    title={name}
                  >
                    <IconComponent className="h-5 w-5 stroke-[1.8] text-slate-700 group-hover:text-purple-600 transition-colors" />
                    <span className="mt-1.5 block w-full truncate font-mono text-[10px] text-slate-600 group-hover:text-purple-700">
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {value && (
          <div className="flex items-center justify-between rounded-xl bg-purple-50 px-3.5 py-2.5 text-xs text-purple-700">
            <span className="flex items-center gap-2 font-bold">
              <Check className="h-4 w-4" /> {" " + at("Selected:") + " "}<code className="font-mono">{value}</code>
            </span>
            <button
              type="button"
              onClick={() => handlePick(value)}
              className="font-bold text-purple-800 underline hover:text-purple-950"
            >
              {at("Confirm")}</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
