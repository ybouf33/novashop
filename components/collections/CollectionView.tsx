'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Globe,
  Lock,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Check,
  Pencil,
  Loader2,
  User,
  Plus,
} from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { DealsProductCard } from '@/components/deals/DealsProductCard';
import { useToast } from '@/context/ToastContext';
import { useShop } from '@/context/ShopContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';
import type { DbCollection } from '@/lib/db/queries';
import { SORT_OPTIONS, type SortKey, type CatalogProduct } from '@/lib/products';
import { cn } from '@/lib/utils';

interface CollectionViewProps {
  collection: DbCollection & { products: CatalogProduct[] };
  initialCustomerId?: number | null;
}

export function CollectionView({ collection: initialCollection, initialCustomerId }: CollectionViewProps) {
  const router = useRouter();
  const t = useT();
  const { showBagToast, showToast } = useToast();
  const { addToCart } = useShop();
  const { user } = useCustomerAuth();

  const [collection, setCollection] = useState(initialCollection);
  const [products, setProducts] = useState<CatalogProduct[]>(initialCollection.products || []);
  const [sort, setSort] = useState<SortKey>('featured');
  const [copied, setCopied] = useState(false);
  const [isUpdatingPrivacy, setIsUpdatingPrivacy] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = Boolean(
    collection.isOwner ||
    (user && collection.createdBy === user.id) ||
    (initialCustomerId && collection.createdBy === initialCustomerId)
  );

  const sortedProducts = useMemo(() => {
    const list = [...products];
    switch (sort) {
      case 'price-asc':
        return list.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return list.sort((a, b) => b.price - a.price);
      case 'rating':
        return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'newest':
        return list.sort((a, b) => b.id - a.id);
      case 'popular':
      case 'featured':
      default:
        return list;
    }
  }, [products, sort]);

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopied(true);
      showToast(t('collections.linkCopied'), url);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const togglePrivacy = async () => {
    if (isUpdatingPrivacy) return;
    setIsUpdatingPrivacy(true);
    const nextPublic = !collection.isPublic;
    try {
      const res = await fetch(`/api/collections/${collection.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      if (res.ok) {
        setCollection((prev) => ({ ...prev, isPublic: nextPublic }));
        showToast(
          nextPublic ? t('product.collectionPublic') : t('product.collectionPrivate'),
          nextPublic ? t('collections.publicDesc') : t('collections.privateDesc')
        );
      }
    } catch (err) {
      console.error('Failed to update privacy:', err);
    } finally {
      setIsUpdatingPrivacy(false);
    }
  };

  const handleRemoveProduct = async (productId: number) => {
    try {
      const res = await fetch(`/api/collections/${collection.slug}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, action: 'remove' }),
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        showToast(t('collections.removeProduct'), '');
      }
    } catch (err) {
      console.error('Failed to remove product:', err);
    }
  };

  const handleDeleteCollection = async () => {
    if (!confirm(t('collections.deleteConfirm'))) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/collections/${collection.slug}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(t('collections.deleted'), t('collections.deletedBody'));
        router.push('/collections');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SidebarPageLayout
      title={collection.name}
      subtitle={collection.description}
      breadcrumb={collection.name}
      trail={[{ label: t('collections.title'), href: '/collections' }]}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {/* Share Button */}
          {collection.isPublic && (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? t('collections.copied') : t('collections.share')}</span>
            </button>
          )}

          {/* Owner Privacy Toggle */}
          {isOwner && (
            <button
              type="button"
              onClick={togglePrivacy}
              disabled={isUpdatingPrivacy}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all',
                collection.isPublic
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
              )}
            >
              {isUpdatingPrivacy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : collection.isPublic ? (
                <Globe className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>{collection.isPublic ? t('collections.publicCollection') : t('collections.privateCollection')}</span>
            </button>
          )}

          {/* Owner Delete Button */}
          {isOwner && !collection.isGlobal && (
            <button
              type="button"
              onClick={handleDeleteCollection}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold transition-colors"
            >
              {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              <span>{t('collections.delete')}</span>
            </button>
          )}

          {/* Sort Dropdown */}
          <label className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="appearance-none bg-transparent pe-4 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {t(`catalog.sort.${option.key}` as any)}
                </option>
              ))}
            </select>
          </label>
        </div>
      }
    >
      {/* Collection Hero Banner */}
      <div className="relative mb-6 sm:mb-8 overflow-hidden rounded-[2rem] shadow-lg shadow-purple-900/5">
        <img
          src={collection.cover}
          alt={collection.name}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className={`absolute inset-0 bg-gradient-to-tr ${collection.gradient}`} />

        <div className="relative flex min-h-[170px] sm:min-h-[220px] flex-col justify-end gap-2.5 p-5 sm:p-8 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              {collection.tagline || t('collections.curated')}
            </span>

            {collection.isGlobal ? (
              <span className="text-[10px] font-bold text-white/90 bg-purple-950/40 backdrop-blur-md px-2.5 py-0.5 rounded-full">
                {t('collections.officialEdit')}
              </span>
            ) : collection.isPublic ? (
              <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/40 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Globe className="w-2.5 h-2.5" /> {t('collections.publicCollection')}
              </span>
            ) : (
              <span className="text-[10px] font-bold text-amber-300 bg-amber-950/40 backdrop-blur-md px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> {t('collections.privateCollection')}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-3xl font-black tracking-tight">{collection.name}</h1>
              <p className="text-xs sm:text-sm font-medium text-white/85 max-w-xl">
                {collection.description}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/20 text-xs font-bold text-white/90">
            {/* Author */}
            <div className="flex items-center gap-2">
              {collection.authorAvatar ? (
                <img
                  src={collection.authorAvatar}
                  alt=""
                  className="w-5 h-5 rounded-full object-cover border border-white/60 shadow-xs"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-white/30 text-white flex items-center justify-center text-[9px] font-black">
                  {collection.authorName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span>{t('collections.curatedBy', { author: collection.authorName })}</span>
            </div>

            <span>
              {t('collections.productCount', { count: products.length })}
            </span>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {sortedProducts.length === 0 ? (
        <div className="rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-12 text-center my-6">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-base font-black tracking-tight text-slate-900">
            {t('collections.noProductsInCollection')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-xs font-medium text-slate-400">
            {isOwner
              ? t('collections.emptyOwnerPrompt')
              : t('collections.emptyGuestPrompt')}
          </p>
          <Link
            href="/products"
            className="mt-4 inline-flex min-h-10 items-center rounded-full bg-purple-600 px-5 text-xs font-bold text-white hover:bg-purple-700 transition-colors shadow-md"
          >
            {t('collections.browseProducts')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
          {sortedProducts.map((product) => (
            <div key={product.id} className="relative group/card">
              <DealsProductCard
                product={product}
                href={`/products/${product.slug}`}
                onAddToBag={() => {
                  addToCart(product, product.category, undefined, 1, product.image);
                  showBagToast({
                    title: product.title,
                    price: product.price,
                    image: product.image,
                    category: product.category,
                  });
                }}
              />

              {/* Owner Item Remove Action */}
              {isOwner && !collection.isGlobal && (
                <button
                  type="button"
                  onClick={() => handleRemoveProduct(product.id)}
                  title={t('collections.removeProduct')}
                  className="absolute top-2 right-2 rtl:right-auto rtl:left-2 z-20 w-7 h-7 rounded-full bg-white/90 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition-all opacity-0 group-hover/card:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Back to All Collections */}
      <div className="mt-12 pt-6 border-t border-slate-100 flex items-center justify-between">
        <Link
          href="/collections"
          className="inline-flex items-center gap-2 text-xs font-bold text-purple-600 hover:text-purple-700"
        >
          <span className="rtl:rotate-180">←</span>
          <span>{t('collections.exploreAllCollections')}</span>
        </Link>
      </div>
    </SidebarPageLayout>
  );
}
