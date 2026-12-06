import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Filter, LayoutGrid } from 'lucide-react';
import { getCategoryBySlug, listProducts } from '@/lib/db/queries';
import { DynamicIcon } from '@/components/shared/DynamicIcon';
import { CATEGORY_META } from '@/lib/categories';
import { CategoryProductGrid } from '@/components/categories/CategoryProductGrid';
import type { CategoryGroup } from '@/lib/products';
import { getServerLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/dictionaries';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const category = getCategoryBySlug(slug, { locale });

  if (!category) {
    notFound();
  }

  const products = listProducts({ group: category.name, status: 'active', locale });
  const meta = CATEGORY_META[category.name as CategoryGroup];
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) =>
    translate(locale, key, values);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-8">
        <Link href="/" className="hover:text-purple-600 transition-colors">{t('nav.home')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <Link href="/categories" className="hover:text-purple-600 transition-colors">{t('categories.title')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{category.displayName || category.name}</span>
      </div>

      {/* Category Banner */}
      <div className="relative h-64 sm:h-80 rounded-[2.5rem] overflow-hidden mb-12 shadow-2xl shadow-slate-200/50">
        <img
          src={category.image || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1200'}
          alt={category.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />

        <div className="absolute bottom-8 start-8 sm:bottom-12 sm:start-12 max-w-2xl">
          <div className="flex items-center gap-4 mb-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center backdrop-blur-md ${meta?.bg || 'bg-white/20'} border border-white/20`}>
              <DynamicIcon
                name={category.icon}
                className={`w-8 h-8 ${meta?.color || 'text-white'}`}
                fallback={meta?.iconName}
              />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                {category.displayName || category.name}
              </h1>
              <p className="text-slate-200 text-sm font-medium">
                {products.length === 1
                  ? t('categories.productAvailable', { count: products.length })
                  : t('categories.productsAvailable', { count: products.length })}
              </p>
            </div>
          </div>
          <p className="text-slate-300 text-sm sm:text-base font-medium leading-relaxed max-w-xl">
            {category.description || meta?.blurb || t('categories.defaultBlurb')}
          </p>
        </div>
      </div>

      {/* Products Section */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <LayoutGrid className="w-5 h-5 text-purple-600" />
          {t('categories.browseCollection')}
        </h2>

        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-100 rounded-xl font-bold text-[13px] text-slate-600 shadow-sm hover:border-slate-200 transition-all">
          <Filter className="w-4 h-4" />
          {t('categories.filter')}
        </button>
      </div>

      {products.length > 0 ? (
        <CategoryProductGrid products={products} />
      ) : (
        <div className="bg-slate-50 rounded-[2rem] py-20 px-8 text-center border border-dashed border-slate-200">
          <h3 className="text-lg font-bold text-slate-900 mb-2">{t('categories.noProducts')}</h3>
          <p className="text-sm text-slate-500">{t('categories.noProductsBody')}</p>
        </div>
      )}
    </div>
  );
}
