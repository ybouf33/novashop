'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { IOS_SPRING } from '@/components/motion/IosMotion';
import { CATEGORY_META } from '@/lib/categories';
import { useLocale } from '@/context/LocaleContext';
import { DynamicIcon } from '@/components/shared/DynamicIcon';
import type { CategoryGroup } from '@/lib/products';

interface ApiCategory {
  slug: string;
  name: string;
  displayName?: string;
  description: string;
  image: string;
  icon: string;
  active: boolean;
  productCount: number;
  sortOrder: number;
}

export type CategorySort = 'popular' | 'most-items' | 'alpha';

export function CategoryDetailedGrid({ sortBy = 'popular' }: { sortBy?: CategorySort }) {
  const { t, locale } = useLocale();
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

  const sortedCategories = React.useMemo(() => {
    const list = [...categories];
    if (sortBy === 'most-items') {
      return list.sort((a, b) => b.productCount - a.productCount || a.sortOrder - b.sortOrder);
    }
    if (sortBy === 'alpha') {
      return list.sort((a, b) => (a.displayName || a.name).localeCompare(b.displayName || b.name));
    }
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  }, [categories, sortBy]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
      {sortedCategories.map((category, index) => {
        const meta = CATEGORY_META[category.name as CategoryGroup];
        return (
          <motion.div
            key={category.slug}
            initial={{ opacity: 0, y: 18, scale: 0.975 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ ...IOS_SPRING, delay: Math.min(index * 0.035, 0.28) }}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              href={`/categories/${category.slug}`}
              className="group flex h-full flex-col items-center rounded-3xl border border-slate-100/80 bg-white p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60 sm:p-6"
            >
              <div
                className={`mb-4 flex h-14 w-14 items-center justify-center rounded-3xl ${meta?.bg || 'bg-slate-50'} transition-transform duration-300 group-hover:scale-110 sm:h-16 sm:w-16`}
              >
                <DynamicIcon
                  name={category.icon}
                  className={`h-7 w-7 stroke-[1.8] ${meta?.color || 'text-slate-600'} sm:h-8 sm:w-8`}
                  fallback={meta?.iconName}
                />
              </div>

              <h3 className="mb-1 text-[13px] font-bold leading-tight text-slate-900 sm:text-sm">
                {category.displayName || category.name}
              </h3>

              <p className="mb-3 text-[11px] font-medium text-slate-400">
                {t('category.itemCount', { count: category.productCount })}
              </p>

              <p className="mb-4 hidden text-[11.5px] font-medium leading-relaxed text-slate-400 sm:block">
                {category.description || meta?.blurb}
              </p>

              <span className="mt-auto flex items-center gap-1.5 text-[11px] font-bold text-purple-600 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                {t('ui.shopNow')}
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
              </span>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
