'use client';

import { cn } from '@/lib/utils';
import type { SectionProps } from '@/components/shared/section';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LayoutGrid, Loader2 } from 'lucide-react';
import { DynamicIcon } from '@/components/shared/DynamicIcon';
import { CATEGORY_META } from '@/lib/categories';
import type { CategoryGroup } from '@/lib/products';
import { useT, useLocale } from '@/context/LocaleContext';
import { motion } from 'motion/react';
import {
  IOS_SPRING_SNAPPY,
  IosReveal,
  IosStaggerGrid,
  IosStaggerItem,
} from '@/components/motion/IosMotion';

interface ApiCategory {
  slug: string;
  name: string;
  displayName?: string;
  icon: string;
  active: boolean;
  sortOrder: number;
}

export function CategoryGrid({ bare = false }: SectionProps = {}) {
  const t = useT();
  const { locale } = useLocale();
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const response = await fetch(`/api/categories?locale=${locale}`);
        const data = await response.json();
        if (data.categories) {
          setCategories(data.categories.filter((c: ApiCategory) => c.active));
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [locale]);

  if (loading && !bare) {
    return (
      <div className="flex h-32 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
      </div>
    );
  }

  const items = categories.slice(0, 5).map((cat) => {
    const meta = CATEGORY_META[cat.name as CategoryGroup];
    return {
      name: cat.displayName || cat.name,
      slug: cat.slug,
      circleBg: meta?.bg || 'bg-slate-50',
      hoverGlow: meta?.bg ? `group-hover:ring-4 group-hover:ring-${meta.bg.replace('bg-', '')}` : 'group-hover:ring-4 group-hover:ring-slate-100',
      icon: (
        <div className="relative flex items-center justify-center">
          <DynamicIcon
            name={cat.icon}
            className={cn("w-7 h-7 sm:w-8 sm:h-8", meta?.color || 'text-slate-600')}
            fallback={meta?.iconName}
          />
        </div>
      ),
    };
  });

  // Add "More" link
  items.push({
    name: t('home.more'),
    slug: 'more',
    circleBg: 'bg-slate-100',
    hoverGlow: 'group-hover:ring-4 group-hover:ring-slate-200',
    icon: (
      <div className="relative flex items-center justify-center">
        <LayoutGrid className="w-6 h-6 sm:w-7 sm:h-7 text-slate-800 stroke-[2.2]" />
      </div>
    ),
  });

  return (
    <section id="categories" className={cn('my-5 sm:my-6', !bare && 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8')}>
      <IosReveal className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 py-5 sm:py-6 px-4 sm:px-8 lg:px-12 shadow-xs">
        <IosStaggerGrid className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-y-5 gap-x-3 sm:gap-x-6 items-center justify-items-center">
          {items.map((cat) => (
            <IosStaggerItem key={cat.name} className="w-full flex justify-center">
              <Link
                href={cat.slug === 'more' ? '/categories' : `/categories/${cat.slug}`}
                className="group flex flex-col items-center justify-center gap-2.5 sm:gap-3 text-center cursor-pointer transition-colors w-full max-w-[110px] rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-500"
              >
                <motion.div
                  whileHover={{ scale: 1.09, y: -3 }}
                  whileTap={{ scale: 0.92 }}
                  transition={IOS_SPRING_SNAPPY}
                  className={cn(
                    "category-icon-circle w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-shadow duration-300",
                    cat.circleBg,
                    cat.hoverGlow
                  )}
                >
                  {cat.icon}
                </motion.div>

                <span className="text-[12px] sm:text-[13px] font-semibold text-slate-800 group-hover:text-purple-600 transition-colors tracking-tight whitespace-nowrap">
                  {cat.name}
                </span>
              </Link>
            </IosStaggerItem>
          ))}
        </IosStaggerGrid>
      </IosReveal>
    </section>
  );
}
