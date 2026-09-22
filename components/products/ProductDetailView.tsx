'use client';

/**
 * Product detail view. Client-side because the gallery, variant pickers, quantity
 * stepper and tabs are all interactive; `app/products/[id]/page.tsx` resolves the
 * product on the server so metadata and 404s stay correct.
 */

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  Heart,
  Layers,
  Loader2,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  ThumbsUp,
  Truck,
  X,
  Sparkles,
  MessageSquarePlus,
  User,
  Mail
} from 'lucide-react';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { DealsProductCard } from '@/components/deals/DealsProductCard';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import type { CatalogProduct } from '@/lib/products';
import { cn } from '@/lib/utils';
import { useShop } from '@/context/ShopContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useWishlist } from '@/context/WishlistContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';

type TabKey = 'description' | 'specs' | 'reviews';

interface ReviewItem {
  id: number;
  productId: number;
  productTitle?: string;
  author: string;
  authorEmail?: string;
  customerId?: number | null;
  rating: number;
  title: string;
  body: string;
  status: string;
  verifiedPurchase: boolean;
  helpful: number;
  createdAt: string;
}

export function ProductDetailView({
  product,
  initialRelated = []
}: {
  product: CatalogProduct;
  initialRelated?: CatalogProduct[];
}) {
  const { showBagToast, showToast } = useToast();
  const { addToCart } = useShop();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { user } = useCustomerAuth();
  const { settings, formatCurrency } = useStoreSettings();
  const router = useRouter();
  const t = useT();

  const [activeImage, setActiveImage] = useState(0);
  const [color, setColor] = useState(product.colors[0]?.name ?? '');
  const [size, setSize] = useState(product.sizes[0] ?? '');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<TabKey>('description');

  // Live reviews state & modal
  const [reviewsList, setReviewsList] = useState<ReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [productRating, setProductRating] = useState(product.rating);
  const [productReviewsCount, setProductReviewsCount] = useState(product.reviews);

  // Review Form State
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: '',
    reviewBody: '',
    authorName: '',
    authorEmail: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Collection modal state
  const [isCollModalOpen, setIsCollModalOpen] = useState(false);
  const [customerCollections, setCustomerCollections] = useState<{ id: number; name: string; slug: string; isPublic: boolean; hasProduct: boolean }[]>([]);
  const [loadingColls, setLoadingColls] = useState(false);
  const [newCollName, setNewCollName] = useState('');
  const [newCollPublic, setNewCollPublic] = useState(true);
  const [creatingColl, setCreatingColl] = useState(false);

  const openCollectionModal = async () => {
    if (!user) {
      showToast('Sign in required', t('product.signInToSaveCollection'), 'info');
      return;
    }
    setIsCollModalOpen(true);
    setLoadingColls(true);
    try {
      const res = await fetch(`/api/customer/collections?productId=${product.id}`);
      if (res.ok) {
        const data = await res.json();
        setCustomerCollections(data.collections || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingColls(false);
    }
  };

  const toggleProductInCollection = async (coll: { id: number; slug: string; name: string; hasProduct: boolean }) => {
    const action = coll.hasProduct ? 'remove' : 'add';
    try {
      const res = await fetch(`/api/collections/${coll.slug}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, action }),
      });
      if (res.ok) {
        setCustomerCollections((prev) =>
          prev.map((c) => (c.id === coll.id ? { ...c, hasProduct: !coll.hasProduct } : c))
        );
        showToast(
          action === 'add' ? t('product.addedToCollection') : t('product.removedFromCollection'),
          action === 'add'
            ? t('product.addedToNamedCollection', { name: coll.name })
            : `${coll.name}`
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuickCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollName.trim()) return;
    setCreatingColl(true);
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCollName.trim(),
          productIds: [product.id],
          isPublic: newCollPublic,
        }),
      });
      const data = await res.json();
      if (res.ok && data.collection) {
        setCustomerCollections((prev) => [
          {
            id: data.collection.id,
            name: data.collection.name,
            slug: data.collection.slug,
            isPublic: data.collection.isPublic,
            hasProduct: true,
          },
          ...prev,
        ]);
        setNewCollName('');
        showToast(
          t('product.collectionCreated'),
          t('product.addedToNamedCollection', { name: data.collection.name })
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingColl(false);
    }
  };

  const wishlisted = isWishlisted(product.id);

  // Track recently viewed product in local storage for the dashboard
  useEffect(() => {
    try {
      const stored = localStorage.getItem('novashop_recent_views');
      const list: number[] = stored ? JSON.parse(stored) : [];
      const updated = [product.id, ...list.filter((id) => id !== product.id)].slice(0, 12);
      localStorage.setItem('novashop_recent_views', JSON.stringify(updated));
    } catch {}
  }, [product.id]);

  // Fetch reviews from API
  useEffect(() => {
    async function loadReviews() {
      try {
        const res = await fetch(`/api/products/${product.id}/reviews`);
        if (res.ok) {
          const data = await res.json();
          if (data.reviews) {
            setReviewsList(data.reviews);
          }
        }
      } catch (err) {
        console.error('Failed to load reviews:', err);
      } finally {
        setReviewsLoading(false);
      }
    }
    void loadReviews();
  }, [product.id]);

  const cityRates = (settings.cityDeliveryRates || {}) as Record<string, number>;
  const hasCityRates = Object.values(cityRates).some(r => Number(r) > 0);
  const hasDeliveryCost = Number(settings.standardRate) > 0 || hasCityRates;
  const isFreeDelivery = !hasDeliveryCost || (Number(settings.freeShippingThreshold) > 0 && product.price >= Number(settings.freeShippingThreshold));

  const TRUST_POINTS = [
    {
      icon: Truck,
      title: isFreeDelivery ? t('product.freeDelivery') : 'Delivery at checkout',
      copy: isFreeDelivery
        ? (settings.freeShippingThreshold > 0
            ? t('product.onOrdersOver', { amount: formatCurrency(settings.freeShippingThreshold) })
            : t('product.onAllOrders'))
        : (settings.freeShippingThreshold > 0
            ? `Free delivery on orders over ${formatCurrency(settings.freeShippingThreshold)}`
            : 'Delivery rates calculated by selected city at checkout'),
    },
    { icon: RotateCcw, title: t('product.returns30Days'), copy: t('product.freeReturnShipping') },
    { icon: ShieldCheck, title: t('product.warranty2Year'), copy: t('product.coveredBy', { storeName: settings.storeName }) },
  ];

  const images = product.images?.length ? product.images : [product.image];
  const related = initialRelated ?? [];

  const inStock = product.stock > 0;
  const lowStock = product.stock > 0 && product.stock <= 3;

  const addToBag = () => {
    const variantLabel = [color, size].filter(Boolean).join(' · ');
    addToCart(product, color || product.category, size || undefined, qty, images[activeImage]);
    showBagToast({
      title: qty > 1 ? `${product.title} × ${qty}` : product.title,
      price: product.price * qty,
      image: images[activeImage] ?? product.image,
      category: variantLabel || product.category,
    });
  };

  const handleBuyNow = () => {
    if (!inStock) return;
    addToCart(product, color || product.category, size || undefined, qty, images[activeImage]);
    router.push('/checkout');
  };

  const handleToggleWishlist = async () => {
    const nextState = await toggleWishlist({ ...product, image: images[activeImage] });
    if (!user && nextState) {
      // Prompt guest that items are stored on this device
      showToast(t('product.guestFavoritesHint'));
    }
  };

  const handleOpenReviewModal = () => {
    setReviewForm({
      rating: 5,
      title: '',
      reviewBody: '',
      authorName: user ? user.name : '',
      authorEmail: user ? user.email : '',
    });
    setReviewError('');
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');

    if (!reviewForm.title.trim()) {
      setReviewError(t('product.reviewTitle'));
      return;
    }
    if (!reviewForm.reviewBody.trim()) {
      setReviewError(t('product.reviewComment'));
      return;
    }
    if (!user && !reviewForm.authorName.trim()) {
      setReviewError(t('product.reviewName'));
      return;
    }
    if (!user && (!reviewForm.authorEmail.trim() || !reviewForm.authorEmail.includes('@'))) {
      setReviewError(t('product.reviewEmail'));
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: reviewForm.rating,
          title: reviewForm.title,
          reviewBody: reviewForm.reviewBody,
          authorName: user ? user.name : reviewForm.authorName,
          authorEmail: user ? user.email : reviewForm.authorEmail,
          productTitle: product.title,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to submit review');
      }

      // Add review to list and update product stats
      setReviewsList((prev) => [data.review, ...prev]);
      if (data.productRating) setProductRating(data.productRating);
      if (data.productReviewsCount) setProductReviewsCount(data.productReviewsCount);

      showToast(t('product.reviewSuccess'));
      setIsReviewModalOpen(false);
      setTab('reviews');
    } catch (err: any) {
      setReviewError(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="w-full max-w-full overflow-hidden px-1 sm:px-0">
      {/* Clean responsive breadcrumbs & back link */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
        <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-xs font-medium text-slate-400 min-w-0 overflow-hidden">
          <Link href="/" className="hover:text-purple-600 transition-colors shrink-0">
            {t('nav.home')}
          </Link>
          <ChevronRight className="w-3 h-3 shrink-0 rtl:rotate-180 text-slate-300" />
          <Link href="/products" className="hover:text-purple-600 transition-colors shrink-0">
            {t('nav.products')}
          </Link>
          {product.group && (
            <>
              <ChevronRight className="w-3 h-3 shrink-0 rtl:rotate-180 text-slate-300" />
              <Link
                href={`/products?group=${encodeURIComponent(product.group)}`}
                className="hover:text-purple-600 transition-colors shrink-0 truncate max-w-[120px] sm:max-w-none"
              >
                {product.group}
              </Link>
            </>
          )}
          <ChevronRight className="w-3 h-3 shrink-0 rtl:rotate-180 text-slate-300" />
          <span className="text-slate-900 font-semibold truncate min-w-0 max-w-[130px] sm:max-w-[280px]">
            {product.title}
          </span>
        </nav>

        <Link
          href="/products"
          className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-500 hover:text-purple-600 shrink-0"
        >
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t('product.backToCatalog')}
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-9 w-full">
        {/* Gallery */}
        <Gallery
          images={images}
          title={product.title}
          discount={product.discount}
          active={activeImage}
          onChange={setActiveImage}
        />

        {/* Buy Box */}
        <div className="flex flex-col justify-between w-full">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[11.5px] font-black uppercase tracking-wider text-purple-600">
                  {product.brand}
                </p>
                {product.isAffiliate && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-black bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-800 border border-amber-300/60 px-2.5 py-0.5 rounded-full">
                    <ExternalLink className="w-3 h-3 text-amber-600" />
                    Affiliate Partner
                  </span>
                )}
              </div>
              {product.group && (
                <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {product.group}
                </span>
              )}
            </div>

            <h1 className="mt-1.5 text-xl sm:text-2xl lg:text-3xl font-black leading-tight tracking-tight text-slate-900 break-words">
              {product.title}
            </h1>

            {/* Ratings & units sold row */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <button
                type="button"
                onClick={() => setTab('reviews')}
                className="flex items-center gap-1 hover:opacity-80 transition-opacity"
              >
                <Stars rating={productRating} />
                <span className="ml-1 text-[12.5px] font-black text-slate-900">
                  {productRating.toFixed(1)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('reviews')}
                className="text-[12.5px] font-bold text-slate-400 hover:text-purple-600 transition-colors"
              >
                {t('product.reviewCount', { count: formatNumber(productReviewsCount) })}
              </button>
              <span className="text-slate-200">|</span>
              <span className="text-[12.5px] font-bold text-slate-400">
                {t('product.soldCount', { count: formatNumber(product.unitsSold) })}
              </span>
            </div>

            {/* Price Row */}
            <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-base sm:text-lg font-bold text-slate-300 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
              {product.discount && (
                <span className="rounded-full bg-[#ec4899] px-2.5 py-1 text-[11px] font-black text-white shadow-xs">
                  {product.discount}
                </span>
              )}
            </div>

            <p className="mt-3 text-[13px] font-medium leading-relaxed text-slate-500 break-words">
              {product.description}
            </p>

            {/* Colour Variant */}
            {product.colors.length > 0 && (
              <div className="mt-6">
                <p className="mb-2.5 text-[12px] font-black uppercase tracking-wider text-slate-900">
                  {t('product.colourLabel', { color })}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors.map((option) => (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => setColor(option.name)}
                      aria-label={option.name}
                      aria-pressed={color === option.name}
                      className={cn(
                        'relative flex h-10 w-10 items-center justify-center rounded-full ring-2 ring-offset-2 transition-all shrink-0',
                        color === option.name
                          ? 'ring-purple-600'
                          : 'ring-slate-200 hover:ring-slate-300'
                      )}
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-black/5"
                        style={{ backgroundColor: option.hex }}
                      />
                      {color === option.name && (
                        <Check
                          className={cn(
                            'absolute h-3.5 w-3.5 stroke-[3]',
                            isLight(option.hex) ? 'text-slate-900' : 'text-white'
                          )}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Variant */}
            {product.sizes.length > 0 && (
              <div className="mt-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-[12px] font-black uppercase tracking-wider text-slate-900">
                    {t('product.size')}
                  </p>
                  <Link
                    href="/help#sizing"
                    className="text-[12px] font-bold text-purple-600 hover:text-purple-700"
                  >
                    {t('product.sizeGuide')}
                  </Link>
                </div>
                <div className="flex flex-wrap gap-2 w-full">
                  {product.sizes.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSize(option)}
                      aria-pressed={size === option}
                      className={cn(
                        'min-h-11 shrink-0 rounded-xl border px-4 text-[12.5px] font-bold transition-all',
                        size === option
                          ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.isAffiliate ? (
              <div className="mt-6 space-y-3.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200/70">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    Available on Verified Partner Store
                  </span>
                </div>

                <div className="flex gap-2 w-full">
                  <a
                    href={product.affiliateUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-black text-sm sm:text-base shadow-lg shadow-orange-500/25 transition-all hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <span>{product.affiliateButtonText || 'Buy on Partner Site'}</span>
                    <ExternalLink className="h-5 w-5" />
                  </a>

                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    aria-pressed={wishlisted}
                    aria-label={wishlisted ? t('product.removeFromWishlist') : t('product.saveToWishlist')}
                    title="Save to Wishlist"
                    className={cn(
                      'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-95',
                      wishlisted
                        ? 'border-rose-200 bg-rose-50 text-rose-500 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-500'
                    )}
                  >
                    <Heart className={cn('h-5 w-5', wishlisted && 'fill-current text-rose-500')} />
                  </button>

                  <button
                    type="button"
                    onClick={openCollectionModal}
                    title={t('product.saveToCollection')}
                    aria-label={t('product.saveToCollection')}
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600 transition-all active:scale-95 shadow-2xs"
                  >
                    <Bookmark className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50/70 border border-amber-200/60 p-3.5 text-xs text-amber-900 leading-relaxed">
                  <ExternalLink className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Partner Referral:</strong> Clicking above will safely direct you to our trusted partner's store to complete your purchase.
                  </span>
                </div>
              </div>
            ) : (
              <>
                {/* Quantity & In-Stock */}
                <div className="mt-6 flex items-center gap-4">
                  <div className="flex items-center rounded-xl border border-slate-200 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      disabled={qty === 1}
                      aria-label="Decrease quantity"
                      className="flex h-11 w-11 items-center justify-center rounded-l-xl text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-black text-slate-900" aria-live="polite">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(Math.max(product.stock, 1), q + 1))}
                      disabled={qty >= product.stock}
                      aria-label="Increase quantity"
                      className="flex h-11 w-11 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-[12.5px] font-bold truncate">
                    {!inStock ? (
                      <span className="text-rose-500">{t('product.outOfStock')}</span>
                    ) : lowStock ? (
                      <span className="text-amber-600">{t('product.onlyLeftInStock', { count: product.stock })}</span>
                    ) : (
                      <span className="text-emerald-600">{t('product.inStockAvailable', { count: product.stock })}</span>
                    )}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="mt-5 flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={addToBag}
                    disabled={!inStock}
                    className="flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-purple-600 text-sm font-bold text-white shadow-md shadow-purple-200 transition-all hover:bg-purple-700 active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                  >
                    <ShoppingBag className="h-4.5 w-4.5" />
                    <span>{inStock ? t('product.addToBagPrice', { price: formatCurrency(product.price * qty) }) : t('product.outOfStock')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    aria-pressed={wishlisted}
                    aria-label={wishlisted ? t('product.removeFromWishlist') : t('product.saveToWishlist')}
                    title="Save to Wishlist"
                    className={cn(
                      'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-95',
                      wishlisted
                        ? 'border-rose-200 bg-rose-50 text-rose-500 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-500'
                    )}
                  >
                    <Heart className={cn('h-5 w-5', wishlisted && 'fill-current text-rose-500')} />
                  </button>
                  <button
                    type="button"
                    onClick={openCollectionModal}
                    title={t('product.saveToCollection')}
                    aria-label={t('product.saveToCollection')}
                    className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600 transition-all active:scale-95 shadow-2xs"
                  >
                    <Bookmark className="h-5 w-5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!inStock}
                  className="mt-2.5 flex min-h-13 w-full items-center justify-center rounded-2xl border border-slate-200 text-sm font-bold text-slate-700 transition-colors hover:border-purple-200 hover:text-purple-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {t('product.buyItNow')}
                </button>
              </>
            )}
          </div>

          {/* Trust Guarantees */}
          <ul className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-t border-slate-100 pt-5">
            {TRUST_POINTS.map((point) => (
              <li key={point.title} className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50/80 border border-slate-100 sm:flex-col sm:text-center sm:p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                  <point.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-black text-slate-900">{point.title}</span>
                  <span className="block text-[11px] font-medium text-slate-400 leading-tight">{point.copy}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tabs */}
      <section className="mt-10 sm:mt-12 w-full">
        <div
          role="tablist"
          aria-label="Product information"
          className="flex gap-2 overflow-x-auto no-scrollbar border-b border-slate-100 pb-1 w-full"
        >
          {(
            [
              { key: 'description', label: t('product.description') },
              { key: 'specs', label: t('product.specs') },
              { key: 'reviews', label: `${t('product.reviews')} (${reviewsList.length})` },
            ] as const
          ).map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="tab"
              aria-selected={tab === entry.key}
              onClick={() => setTab(entry.key)}
              className={cn(
                'relative shrink-0 px-4 py-2.5 text-xs sm:text-[13px] font-bold rounded-xl transition-all',
                tab === entry.key
                  ? 'bg-purple-50 text-purple-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              )}
            >
              {entry.label}
              {tab === entry.key && (
                <span className="absolute inset-x-3 -bottom-1 h-0.5 rounded-full bg-purple-600" />
              )}
            </button>
          ))}
        </div>

        <div className="pt-6 w-full">
          {tab === 'description' && (
            <div className="max-w-3xl space-y-6">
              <p className="text-[13.5px] font-medium leading-relaxed text-slate-600">
                {product.description}
              </p>
              <div>
                <h3 className="mb-3 text-sm font-black tracking-tight text-slate-900">
                  {t('product.whatsGoodAboutIt')}
                </h3>
                <ul className="space-y-2.5">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5 items-start">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-purple-600 stroke-[3]" />
                      <span className="text-[13px] font-medium leading-relaxed text-slate-600">
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-3 py-1 text-[11.5px] font-bold text-slate-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'specs' && (
            <dl className="max-w-2xl divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white">
              {[
                ...product.specs,
                { label: t('product.sku'), value: product.sku },
                { label: t('product.brand'), value: product.brand },
                { label: t('product.selectColor'), value: product.category },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                >
                  <dt className="text-[12px] font-black uppercase tracking-wide text-slate-400 sm:w-44 sm:shrink-0">
                    {spec.label}
                  </dt>
                  <dd className="text-[13px] font-bold text-slate-800">{spec.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {tab === 'reviews' && (
            <Reviews
              product={product}
              reviews={reviewsList}
              rating={productRating}
              reviewsCount={productReviewsCount}
              onWriteReview={handleOpenReviewModal}
            />
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12 sm:mt-16 w-full">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                {t('product.youMayAlsoLike')}
              </h2>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-400">
                {t('product.moreFromGroup', { group: product.group })}
              </p>
            </div>
            <Link
              href={`/products?group=${encodeURIComponent(product.group)}`}
              className="flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-purple-600 hover:text-purple-700"
            >
              {t('product.seeAll')}
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 w-full">
            {related.map((item) => (
              <DealsProductCard
                key={item.id}
                product={item}
                href={`/products/${item.slug}`}
                onAddToBag={() => {
                  addToCart(item, item.category, undefined, 1, item.image);
                  showBagToast({
                    title: item.title,
                    price: item.price,
                    image: item.image,
                    category: item.category,
                  });
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <div className="mt-12 sm:mt-16">
        <NewsletterBanner />
      </div>

      {/* Write a Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-lg rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(false)}
              className="absolute top-5 right-5 sm:top-6 sm:right-6 rtl:right-auto rtl:left-5 text-slate-400 hover:text-slate-700 rounded-full p-1.5 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                <MessageSquarePlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  {t('product.writeReview')}
                </h3>
                <p className="text-xs font-medium text-slate-500 truncate max-w-[280px]">
                  {product.title}
                </p>
              </div>
            </div>

            {reviewError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs font-bold text-rose-600">
                {reviewError}
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Rating Star Selection */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('product.reviewRating')}
                </label>
                <div className="flex items-center gap-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm((prev) => ({ ...prev, rating: star }))}
                      className="p-1 hover:scale-110 transition-transform focus:outline-hidden"
                    >
                      <Star
                        className={cn(
                          'w-7 h-7 transition-colors',
                          star <= reviewForm.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-slate-200 text-slate-200'
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-3 text-sm font-black text-slate-800">
                    {reviewForm.rating} / 5
                  </span>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('product.reviewTitle')}
                </label>
                <input
                  type="text"
                  required
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder={t('product.reviewTitlePlaceholder')}
                  className="w-full h-11 px-4 text-xs font-medium rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-hidden transition-colors"
                />
              </div>

              {/* Review Comment */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('product.reviewComment')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={reviewForm.reviewBody}
                  onChange={(e) => setReviewForm((prev) => ({ ...prev, reviewBody: e.target.value }))}
                  placeholder={t('product.reviewCommentPlaceholder')}
                  className="w-full p-3.5 text-xs font-medium rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-hidden transition-colors resize-none"
                />
              </div>

              {/* Author Details (Auto-filled if logged in, inputs if guest) */}
              {user ? (
                <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-100 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {user.name} <span className="text-purple-600 font-semibold">(Verified Account)</span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                      {t('product.reviewName')}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 rtl:left-auto rtl:right-3" />
                      <input
                        type="text"
                        required
                        value={reviewForm.authorName}
                        onChange={(e) => setReviewForm((prev) => ({ ...prev, authorName: e.target.value }))}
                        placeholder="John Doe"
                        className="w-full h-11 px-9 text-xs font-medium rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-hidden transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                      {t('product.reviewEmail')}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 rtl:left-auto rtl:right-3" />
                      <input
                        type="email"
                        required
                        value={reviewForm.authorEmail}
                        onChange={(e) => setReviewForm((prev) => ({ ...prev, authorEmail: e.target.value }))}
                        placeholder="john@example.com"
                        className="w-full h-11 px-9 text-xs font-medium rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-hidden transition-colors"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="flex-1 h-11 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  {t('profile.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="flex-1 h-11 rounded-xl bg-purple-600 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md shadow-purple-200"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('product.submittingReview')}</span>
                    </>
                  ) : (
                    <span>{t('product.submitReview')}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Save to Collection Modal */}
      {isCollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 max-h-[85vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">{t('product.saveToCollectionTitle')}</h3>
                  <p className="text-[11px] text-slate-500 font-medium">{t('product.saveToCollectionSubtitle')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCollModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ×
              </button>
            </div>

            {/* List of customer collections */}
            <div className="py-4 space-y-2">
              <span className="text-xs font-bold text-slate-800 block">{t('product.yourCollections')}</span>

              {loadingColls ? (
                <div className="py-6 flex items-center justify-center gap-2 text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                  <span className="text-xs font-medium">{t('product.loadingCollections')}</span>
                </div>
              ) : customerCollections.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">{t('product.noCollectionsYet')}</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {customerCollections.map((coll) => (
                    <div
                      key={coll.id}
                      onClick={() => toggleProductInCollection(coll)}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all text-xs',
                        coll.hasProduct
                          ? 'border-purple-200 bg-purple-50 text-purple-900 shadow-2xs font-bold'
                          : 'border-slate-100 bg-white text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={cn(
                            'w-4 h-4 rounded-md border flex items-center justify-center transition-colors',
                            coll.hasProduct
                              ? 'bg-purple-600 border-purple-600 text-white'
                              : 'border-slate-300 bg-white'
                          )}
                        >
                          {coll.hasProduct && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span className="truncate max-w-[200px]">{coll.name}</span>
                      </div>

                      <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                        {coll.isPublic ? <Globe className="w-2.5 h-2.5 text-emerald-500" /> : <Lock className="w-2.5 h-2.5 text-amber-500" />}
                        <span>{coll.isPublic ? t('product.collectionPublic') : t('product.collectionPrivate')}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Create New Collection Mini-Form */}
            <form onSubmit={handleQuickCreateCollection} className="pt-3 border-t border-slate-100 space-y-3">
              <span className="text-xs font-bold text-slate-800 block">{t('product.createNewCollection')}</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newCollName}
                  onChange={(e) => setNewCollName(e.target.value)}
                  placeholder={t('product.collectionNamePlaceholder')}
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-600"
                />
                <button
                  type="submit"
                  disabled={creatingColl}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition-colors shadow-xs flex items-center gap-1 shrink-0"
                >
                  {creatingColl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{t('product.createAndAdd')}</span>
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="quickPrivacy"
                    checked={newCollPublic}
                    onChange={() => setNewCollPublic(true)}
                    className="text-purple-600"
                  />
                  <span>{t('product.collectionPublic')}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="quickPrivacy"
                    checked={!newCollPublic}
                    onChange={() => setNewCollPublic(false)}
                    className="text-purple-600"
                  />
                  <span>{t('product.collectionPrivate')}</span>
                </label>
              </div>
            </form>

            <div className="pt-4 mt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsCollModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
              >
                {t('product.done')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- gallery */

function Gallery({
  images,
  title,
  discount,
  active,
  onChange,
}: {
  images: string[];
  title: string;
  discount?: string | null;
  active: number;
  onChange: (index: number) => void;
}) {
  const t = useT();
  const step = (delta: number) => onChange((active + delta + images.length) % images.length);

  return (
    <div className="w-full">
      <div className="group relative overflow-hidden rounded-3xl bg-slate-50 border border-slate-100 shadow-xs">
        <img
          src={images[active]}
          alt={title}
          className="aspect-square w-full object-cover transition-transform duration-300 select-none"
        />
        {discount && (
          <span className="absolute left-4 top-4 rounded-full bg-[#ec4899] px-3 py-1 text-[11px] font-black text-white shadow-sm">
            {discount}
          </span>
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={t('product.prevImage')}
              className="absolute left-3 top-1/2 flex h-9 w-9 sm:h-10 sm:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md transition-opacity hover:bg-white"
            >
              <ChevronLeft className="h-4.5 w-4.5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={t('product.nextImage')}
              className="absolute right-3 top-1/2 flex h-9 w-9 sm:h-10 sm:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md transition-opacity hover:bg-white"
            >
              <ChevronRight className="h-4.5 w-4.5 rtl:rotate-180" />
            </button>
            {/* Dots on phones */}
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 sm:hidden">
              {images.map((src, index) => (
                <span
                  key={`${src}-${index}`}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    index === active ? 'w-5 bg-purple-600' : 'w-1.5 bg-white/80'
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Thumbnails row */}
      {images.length > 1 && (
        <div className="mt-3 flex gap-2.5 overflow-x-auto no-scrollbar py-1 w-full">
          {images.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              onClick={() => onChange(index)}
              aria-label={t('product.viewImage', { number: index + 1 })}
              aria-pressed={index === active}
              className={cn(
                'w-16 h-16 sm:w-20 sm:h-20 shrink-0 overflow-hidden rounded-2xl bg-slate-50 ring-2 transition-all',
                index === active ? 'ring-purple-600' : 'ring-transparent hover:ring-slate-200'
              )}
            >
              <img src={src} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- reviews */

function Reviews({
  product,
  reviews,
  rating,
  reviewsCount,
  onWriteReview,
}: {
  product: CatalogProduct;
  reviews: ReviewItem[];
  rating: number;
  reviewsCount: number;
  onWriteReview: () => void;
}) {
  const t = useT();

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-9 w-full">
      {/* Aggregate Score & Write CTA */}
      <div className="rounded-3xl border border-slate-100 bg-slate-50/70 p-6 text-center flex flex-col justify-between">
        <div>
          <p className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900">
            {rating.toFixed(1)}
          </p>
          <div className="mt-2 flex justify-center">
            <Stars rating={rating} />
          </div>
          <p className="mt-1.5 text-xs font-bold text-slate-400">
            {t('product.verifiedReviews', { count: formatNumber(reviewsCount) })}
          </p>
        </div>
        <button
          type="button"
          onClick={onWriteReview}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-purple-600 text-xs sm:text-[13px] font-bold text-white shadow-md shadow-purple-200 transition-colors hover:bg-purple-700 active:scale-95"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>{t('product.writeReview')}</span>
        </button>
      </div>

      {/* Individual reviews list */}
      <div className="w-full">
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center rounded-3xl border border-dashed border-slate-200 px-6 py-10">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black tracking-tight text-slate-900">
              {t('product.noWrittenReviews')}
            </h3>
            <p className="mt-1.5 max-w-md text-xs font-medium leading-relaxed text-slate-400">
              {t('product.noWrittenReviewsBody', {
                rating: rating.toFixed(1),
                count: formatNumber(reviewsCount),
              })}
            </p>
            <button
              type="button"
              onClick={onWriteReview}
              className="mt-5 px-5 py-2.5 rounded-xl bg-purple-600 text-xs font-bold text-white hover:bg-purple-700 transition-colors"
            >
              {t('product.writeReview')}
            </button>
          </div>
        ) : (
          <ul className="space-y-3.5 w-full">
            {reviews.map((review) => (
              <li key={review.id} className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5 shadow-xs">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-black tracking-tight text-slate-900 break-words">
                      {review.title}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-bold text-slate-400">
                      <span className="text-slate-700">{review.author}</span>
                      {review.verifiedPurchase && (
                        <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-600">
                          <Check className="h-2.5 w-2.5 stroke-[4]" />
                          {t('product.verified')}
                        </span>
                      )}
                      <span>·</span>
                      <span>{formatDate(review.createdAt)}</span>
                    </p>
                  </div>
                  <Stars rating={review.rating} />
                </div>
                <p className="mt-3 text-xs sm:text-[13px] font-medium leading-relaxed text-slate-600 break-words">
                  {review.body}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-[11.5px] font-bold text-slate-400">
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>{t('product.foundHelpful', { count: review.helpful })}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- shared */

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            'h-3.5 w-3.5',
            star <= Math.round(rating)
              ? 'fill-amber-400 text-amber-400'
              : 'fill-slate-200 text-slate-200'
          )}
        />
      ))}
    </span>
  );
}

/** Picks a readable tick colour for the selected swatch. */
function isLight(hex: string) {
  const value = hex.replace('#', '');
  if (value.length !== 6) return false;
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}
