'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Check, ImagePlus, Loader2, Plus, Save, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  FormField,
  Modal,
  Toggle,
  adminButton,
  adminInput,
} from '@/components/admin/ui/AdminUI';
import { MediaUploader, type UploadedMedia } from '@/components/admin/ui/MediaUploader';
import { TranslateButton } from '@/components/admin/translations/TranslateButton';
import { generateProductDescription, generateProductTags, generateProductImagePuter } from '@/lib/puter';
import {
  ALL_BRANDS,
  CATEGORY_GROUPS,
  type CatalogProduct,
  type CategoryGroup,
  type ProductStatus,
} from '@/lib/products';
import { formatCurrency, getCurrencySymbol } from '@/lib/format';
import { cn } from '@/lib/utils';

/** The editable shape. Everything is a string so inputs stay controlled. */
interface Draft {
  title: string;
  slug: string;
  brand: string;
  group: CategoryGroup;
  category: string;
  description: string;
  price: string;
  originalPrice: string;
  sku: string;
  stock: string;
  status: ProductStatus;
  images: string[];
  features: string[];
  sizes: string[];
  colors: { name: string; hex: string; stock: string }[];
  specs: { label: string; value: string }[];
  tags: string[];
  trackInventory: boolean;
  taxable: boolean;
  featured: boolean;
  rating: string;
  reviews: string;
  unitsSold: string;
  isAffiliate: boolean;
  affiliateUrl: string;
  affiliateButtonText: string;
}

const EMPTY: Draft = {
  title: '',
  slug: '',
  brand: '',
  group: 'Fashion',
  category: '',
  description: '',
  price: '',
  originalPrice: '',
  sku: '',
  stock: '0',
  status: 'draft',
  images: [],
  features: [],
  sizes: [],
  colors: [],
  specs: [],
  tags: [],
  trackInventory: true,
  taxable: true,
  featured: false,
  rating: '0',
  reviews: '0',
  unitsSold: '0',
  isAffiliate: false,
  affiliateUrl: '',
  affiliateButtonText: 'Buy on Partner Site',
};

function toDraft(product: CatalogProduct): Draft {
  return {
    title: product.title,
    slug: product.slug,
    brand: product.brand,
    group: product.group,
    category: product.category,
    description: product.description,
    price: product.price.toFixed(2),
    originalPrice: product.originalPrice ? product.originalPrice.toFixed(2) : '',
    sku: product.sku,
    stock: String(product.stock),
    status: product.status,
    images: [...product.images],
    features: [...product.features],
    sizes: [...product.sizes],
    colors: product.colors.map((color) => ({ ...color, stock: (color as any).stock?.toString() ?? '0' })),
    specs: product.specs.map((spec) => ({ ...spec })),
    tags: [...product.tags],
    trackInventory: true,
    taxable: true,
    featured: product.unitsSold > 2_000,
    rating: String(product.rating),
    reviews: String(product.reviews),
    unitsSold: String(product.unitsSold),
    isAffiliate: Boolean(product.isAffiliate),
    affiliateUrl: product.affiliateUrl ?? '',
    affiliateButtonText: product.affiliateButtonText ?? 'Buy on Partner Site',
  };
}

/** `Air Max 270 React` → `air-max-270-react` */
function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const STATUSES: { key: ProductStatus; label: string; hint: string }[] = [
  { key: 'active', label: 'Active', hint: 'Live in the storefront' },
  { key: 'draft', label: 'Draft', hint: 'Hidden until published' },
  { key: 'archived', label: 'Archived', hint: 'Kept for records only' },
];

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Red', hex: '#ef4444' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Green', hex: '#10b981' },
  { name: 'Yellow', hex: '#f59e0b' },
  { name: 'Gray', hex: '#6b7280' },
  { name: 'Purple', hex: '#8b5cf6' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Navy', hex: '#1e3a8a' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Brown', hex: '#78350f' },
];

export function ProductForm({ product }: { product?: CatalogProduct }) {
  const at = useAdminTranslation();
  const editing = Boolean(product);
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(product ? toDraft(product) : EMPTY);
  /** Files uploaded in this session, with the media-row ids needed to remove them. */
  const [uploads, setUploads] = useState<UploadedMedia[]>(() => {
    if (product && Array.isArray(product.images) && product.images.length > 0) {
      return product.images.map((url, i) => ({
        id: -100 - i,
        url,
        name: url.split('/').pop() || `image-${i + 1}`,
        kind: 'image',
        sizeBytes: 0,
      }));
    }
    return [];
  });
  const [coverIndex, setCoverIndex] = useState(0);
  const [dbCategories, setDbCategories] = useState<{ slug: string; name: string; icon?: string }[]>([]);
  const [dbBrands, setDbBrands] = useState<{ name: string; slug?: string; category?: string; logo?: string }[]>(
    () => ALL_BRANDS.map((name) => ({ name }))
  );
  const [saved, setSaved] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  /* Puter AI Generation states */
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [generatingTags, setGeneratingTags] = useState(false);
  const [aiImageModalOpen, setAiImageModalOpen] = useState(false);
  const [aiImagePrompt, setAiImagePrompt] = useState('');
  const [generatingImage, setGeneratingImage] = useState(false);
  const [aiImageError, setAiImageError] = useState<string | null>(null);

  const handleGenerateDescription = async () => {
    if (!draft.title.trim()) {
      setErrors((prev) => ({ ...prev, title: 'Enter a product name first to generate a description.' }));
      return;
    }
    setGeneratingDesc(true);
    try {
      const desc = await generateProductDescription(
        draft.title,
        draft.category || draft.group,
        draft.brand,
        draft.features
      );
      if (desc) {
        set('description', desc);
        setSaved('Generated product description with Puter AI!');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to generate description with Puter AI.');
    } finally {
      setGeneratingDesc(false);
    }
  };

  const handleGenerateTags = async () => {
    if (!draft.title.trim()) {
      setErrors((prev) => ({ ...prev, title: 'Enter a product name first to generate tags.' }));
      return;
    }
    setGeneratingTags(true);
    try {
      const tags = await generateProductTags(
        draft.title,
        draft.description,
        draft.category || draft.group
      );
      if (tags && tags.length > 0) {
        const combined = Array.from(new Set([...draft.tags, ...tags]));
        set('tags', combined);
        setSaved(`Generated ${tags.length} tags with Puter AI!`);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to generate tags with Puter AI.');
    } finally {
      setGeneratingTags(false);
    }
  };

  const handleGenerateImage = async () => {
    const prompt =
      aiImagePrompt.trim() ||
      `Professional studio product photo of ${draft.title || 'a product'}, clean white background, commercial lighting, high resolution, 4k`;
    setGeneratingImage(true);
    setAiImageError(null);
    try {
      const blob = await generateProductImagePuter(prompt);
      const filename = `${slugify(draft.title || 'product')}-ai-${Date.now().toString(36)}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      const form = new FormData();
      form.append('files', file);
      form.append('folder', 'products');
      form.append('itemName', draft.title || 'product');
      if (product?.id != null) form.append('productId', String(product.id));

      const response = await fetch('/api/media', { method: 'POST', body: form });
      const data = await response.json();
      if (response.ok && data.media?.length) {
        setUploads((prev) => [...prev, ...data.media]);
        const newUrl = data.media[0].url;
        setDraft((prev) => ({
          ...prev,
          images: prev.images.includes(newUrl) ? prev.images : [...prev.images, newUrl],
        }));
        setAiImageModalOpen(false);
        setSaved('AI image generated and added to product photos!');
      } else {
        setAiImageError(data.error || 'Failed to save generated image.');
      }
    } catch (err: any) {
      setAiImageError(err.message || 'Puter AI image generation failed.');
    } finally {
      setGeneratingImage(false);
    }
  };

  useEffect(() => {
    async function loadOrgData() {
      try {
        const [catRes, brandRes] = await Promise.all([
          fetch('/api/categories', { cache: 'no-store' }),
          fetch('/api/brands?all=1', { cache: 'no-store' }),
        ]);
        const catData = await catRes.json();
        if (Array.isArray(catData.categories) && catData.categories.length > 0) {
          setDbCategories(catData.categories);
        }
        const brandData = await brandRes.json();
        if (Array.isArray(brandData.brands) && brandData.brands.length > 0) {
          setDbBrands(brandData.brands);
        }
      } catch (err) {
        console.error('Failed to load database categories/brands:', err);
      }
    }
    void loadOrgData();
  }, []);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(null);
  };

  const price = Number(draft.price) || 0;
  const original = Number(draft.originalPrice) || 0;
  const discount = useMemo(() => {
    if (!original || original <= price) return null;
    return `-${Math.round(((original - price) / original) * 100)}%`;
  }, [original, price]);

  /**
   * Uploaded images combined with pasted URLs.
   */
  const uploadedImages = useMemo(() => {
    const urls = uploads.filter((entry) => entry.kind === 'image').map((entry) => entry.url);
    if (coverIndex <= 0 || coverIndex >= urls.length) return urls;
    return [urls[coverIndex], ...urls.filter((_, index) => index !== coverIndex)];
  }, [uploads, coverIndex]);

  const videos = useMemo(
    () => uploads.filter((entry) => entry.kind === 'video').map((entry) => entry.url),
    [uploads]
  );

  const allImages = useMemo(() => {
    const combined = [...uploadedImages, ...draft.images];
    return Array.from(new Set(combined.filter(Boolean)));
  }, [uploadedImages, draft.images]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    const next: Record<string, string> = {};
    if (!draft.title.trim()) next.title = 'A product needs a name.';
    if (!draft.price.trim() || price <= 0) next.price = 'Enter a price above zero.';
    if (original && original <= price) {
      next.originalPrice = 'The compare-at price must be higher than the price.';
    }
    if (!draft.sku.trim()) next.sku = 'A SKU keeps inventory searchable.';
    if (draft.isAffiliate && !draft.affiliateUrl.trim()) {
      next.affiliateUrl = 'Please enter the external affiliate buy link.';
    }

    setErrors(next);
    setFailure(null);
    if (Object.keys(next).length > 0) return;

    const payload = {
      title: draft.title.trim(),
      slug: draft.slug.trim() || undefined,
      brand: draft.brand.trim(),
      group: draft.group,
      category: draft.category.trim() || draft.group,
      description: draft.description.trim(),
      price,
      originalPrice: original > price ? original : null,
      rating: Number(draft.rating) || 0,
      reviews: Number(draft.reviews) || 0,
      unitsSold: Number(draft.unitsSold) || 0,
      sku: draft.sku.trim(),
      stock: Number(draft.stock) || 0,
      status: draft.status,
      image: allImages[0] ?? '',
      images: allImages,
      videos,
      features: draft.features,
      sizes: draft.sizes,
      colors: draft.colors,
      specs: draft.specs,
      tags: draft.tags,
      isAffiliate: draft.isAffiliate,
      affiliateUrl: draft.affiliateUrl.trim(),
      affiliateButtonText: draft.affiliateButtonText.trim() || 'Buy on Partner Site',
    };

    setBusy(true);
    try {
      const response = await fetch(
        editing && product ? `/api/products/${product.id}` : '/api/products',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = (await response.json()) as { product?: { id: number }; error?: string };
      if (!response.ok || !data.product) {
        setFailure(data.error ?? 'The database rejected the save.');
        return;
      }
      setSaved(
        editing
          ? 'Changes saved to the database.'
          : 'Product created and saved to the database.'
      );
      // Uploads are now attached to a real product, so start a clean slate.
      setUploads([]);
      setCoverIndex(0);
      if (!editing) {
        router.push(`/admin/products/${data.product.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setFailure('Could not reach the database.');
    } finally {
      setBusy(false);
    }
  };

  const destroy = async () => {
    if (!product) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/products/${product.id}`, { method: 'DELETE' });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFailure(data.error ?? 'Delete failed.');
        setDeleteOpen(false);
        return;
      }
      router.push('/admin/products');
    } catch {
      setFailure('Could not reach the database.');
      setDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Link
        href="/admin/products"
        className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {at("All products")}</Link>

      <AdminPageHeader
        title={editing ? draft.title || 'Untitled product' : at("New product")}
        subtitle={
          editing
            ? `${draft.sku} · added ${product ? product.createdAt : ''}`
            : at("Fill in the essentials — you can publish later from the status card.")
        }
        actions={
          <>
            {editing && (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className={adminButton.danger}
              >
                <Trash2 className="h-4 w-4" />
                {at("Delete")}</button>
            )}
            <button type="submit" disabled={busy} className={adminButton.primary}>
              <Save className="h-4 w-4" />
              {busy ? at("Saving…") : editing ? at("Save changes") : at("Create product")}
            </button>
          </>
        }
      />

      {failure && (
        <p className="mb-3 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-bold text-rose-700">
          <AlertCircle className="mt-px h-4 w-4 shrink-0" />
          {failure}
        </p>
      )}

      {saved && !failure && (
        <p className="animate-in fade-in mb-3 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12px] font-bold text-emerald-800 duration-150">
          <Check className="h-4 w-4 shrink-0" />
          {saved}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <AdminCard
            title={at("Basics")}
            actions={
              <TranslateButton
                tableName="products"
                freeOnly
                recordId={product?.id}
                fields={{
                  title: draft.title,
                  category: draft.category,
                  description: draft.description,
                  features: JSON.stringify(draft.features),
                }}
                onApply={(results, locale) => {
                  setSaved(`Applied AI translations for ${locale.toUpperCase()}.`);
                }}
              />
            }
          >
            <div className="space-y-3.5">
              <FormField label={at("Product name")} required error={errors.title}>
                <input
                  value={draft.title}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDraft((current) => ({
                      ...current,
                      title: value,
                      // Only auto-fill the slug while it is still untouched.
                      slug: current.slug === slugify(current.title) ? slugify(value) : current.slug,
                    }));
                    setSaved(null);
                  }}
                  placeholder={at("e.g. Air Max 270 React")}
                  className={adminInput}
                />
              </FormField>

              <FormField label={at("URL slug")} hint={`/products/${draft.slug || 'your-product'}`}>
                <input
                  value={draft.slug}
                  onChange={(event) => set('slug', slugify(event.target.value))}
                  placeholder={at("air-max-270-react")}
                  className={adminInput}
                />
              </FormField>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[12.5px] font-bold text-slate-700">{at("Description")}</label>
                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={generatingDesc}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-2xs"
                    title={at("Generate professional description using Puter AI")}
                  >
                    {generatingDesc ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    )}
                    <span>{generatingDesc ? at("Generating...") : at("AI Generate Description")}</span>
                  </button>
                </div>
                <textarea
                  value={draft.description}
                  onChange={(event) => set('description', event.target.value)}
                  rows={5}
                  placeholder={at("What is it, what is it made of, and who is it for?")}
                  className={cn(adminInput, 'min-h-32 resize-y py-2.5 leading-relaxed')}
                />
                <p className="text-[11.5px] text-slate-400">{at("Shown on the product page, above the specs.")}</p>
              </div>
            </div>
          </AdminCard>

          <AdminCard
            title={at("Product Type & Affiliate Link")}
            subtitle={at("Configure standard local sales or direct affiliate partner referrals.")}
          >
            <div className="space-y-4">
              <Toggle
                checked={draft.isAffiliate}
                onChange={(value) => set('isAffiliate', value)}
                label={at("Affiliate Product (External Purchase Link)")}
                description={at("When enabled, shoppers will see a direct partner buy button instead of 'Add to Bag' and 'Buy Now'.")}
              />

              {draft.isAffiliate && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4.5 space-y-4 animate-in fade-in duration-200">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <FormField
                      label={at("Affiliate / External Buy URL")}
                      required
                      error={errors.affiliateUrl}
                      hint={at("Where the customer is sent to buy (e.g. Amazon, Nike, or partner store)")}
                    >
                      <input
                        value={draft.affiliateUrl}
                        onChange={(event) => set('affiliateUrl', event.target.value)}
                        placeholder={at("https://partner-store.com/product/123?aff=yourid")}
                        className={adminInput}
                      />
                    </FormField>

                    <FormField
                      label={at("Button Call-to-Action Text")}
                      hint={at("Custom button text on the product detail page")}
                    >
                      <input
                        value={draft.affiliateButtonText}
                        onChange={(event) => set('affiliateButtonText', event.target.value)}
                        placeholder={at("Buy on Partner Site")}
                        className={adminInput}
                      />
                    </FormField>
                  </div>

                  <p className="text-[11.5px] font-medium text-amber-800 leading-relaxed">
                    💡 <strong>{at("Affiliate Mode Active:")}</strong> {at("Standard local bag additions and checkout are disabled for this product. The product detail page will display a prominent partner badge, external link button, and redirection notice.")}</p>
                </div>
              )}
            </div>
          </AdminCard>

          <AdminCard title={at("Pricing")}>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <FormField label={at("Price")} required error={errors.price}>
                <div className="relative">
                  <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                    {getCurrencySymbol()}
                  </span>
                  <input
                    value={draft.price}
                    onChange={(event) => set('price', event.target.value)}
                    inputMode="decimal"
                    placeholder={at("129.99")}
                    className={cn(adminInput, 'ps-7')}
                  />
                </div>
              </FormField>

              <FormField
                label={at("Compare at")}
                hint={at("Leave blank if it is not on sale.")}
                error={errors.originalPrice}
              >
                <div className="relative">
                  <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                    {getCurrencySymbol()}
                  </span>
                  <input
                    value={draft.originalPrice}
                    onChange={(event) => set('originalPrice', event.target.value)}
                    inputMode="decimal"
                    placeholder={at("199.00")}
                    className={cn(adminInput, 'ps-7')}
                  />
                </div>
              </FormField>
            </div>

            {discount && (
              <p className="mt-3 rounded-xl bg-purple-50 px-3.5 py-2.5 text-[12px] font-bold text-purple-700">
                {at("Storefront will show a")}{discount} {" " + at("badge — a")}{' '}
                {formatCurrency(original - price)} {at("saving.")}</p>
            )}

            <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3.5">
              <Toggle
                checked={draft.taxable}
                onChange={(value) => set('taxable', value)}
                label={at("Charge tax on this product")}
                description={at("Uses the store tax rate from Settings → Taxes.")}
              />
              <Toggle
                checked={draft.featured}
                onChange={(value) => set('featured', value)}
                label={at("Feature on the home page")}
                description={at("Adds it to the Trending row.")}
              />
            </div>

            <div className="mt-4 grid gap-3.5 sm:grid-cols-3 border-t border-slate-100 pt-4">
              <FormField label={at("Rating")} hint={at("0.0 to 5.0")}>
                <input
                  value={draft.rating}
                  onChange={(event) => set('rating', event.target.value)}
                  inputMode="decimal"
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Reviews")} hint={at("Total count")}>
                <input
                  value={draft.reviews}
                  onChange={(event) => set('reviews', event.target.value.replace(/[^0-9]/g, ''))}
                  inputMode="numeric"
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Units Sold")} hint={at("Total sales")}>
                <input
                  value={draft.unitsSold}
                  onChange={(event) => set('unitsSold', event.target.value.replace(/[^0-9]/g, ''))}
                  inputMode="numeric"
                  className={adminInput}
                />
              </FormField>
            </div>
          </AdminCard>

          <AdminCard title={at("Inventory")}>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <FormField label={at("SKU")} required error={errors.sku}>
                <input
                  value={draft.sku}
                  onChange={(event) => set('sku', event.target.value.toUpperCase())}
                  placeholder={at("NS-SHO-001")}
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Stock on hand")}>
                <input
                  value={draft.stock}
                  onChange={(event) => set('stock', event.target.value.replace(/[^0-9]/g, ''))}
                  inputMode="numeric"
                  className={adminInput}
                />
              </FormField>
            </div>
            <div className="mt-3.5 border-t border-slate-100 pt-3.5">
              <Toggle
                checked={draft.trackInventory}
                onChange={(value) => set('trackInventory', value)}
                label={at("Track inventory")}
                description={at("Stops sales when stock reaches zero.")}
              />
            </div>
          </AdminCard>

          <AdminCard title={at("Variants")} subtitle={at("Sizes and colours shown on the product page")}>
            <FormField label={at("Sizes")}>
              <ChipInput
                values={draft.sizes}
                onChange={(values) => set('sizes', values)}
                placeholder={at("Add a size, then press Enter")}
              />
            </FormField>

            <div className="mt-3.5">
              <p className="mb-1.5 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Quick-pick Colours")}</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {PRESET_COLORS.map((preset) => {
                  const isSelected = draft.colors.some((c) => c.hex.toLowerCase() === preset.hex.toLowerCase());
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          const next = draft.colors.filter((c) => c.hex.toLowerCase() !== preset.hex.toLowerCase());
                          set('colors', next);
                          const total = next.reduce((sum, c) => sum + (Number(c.stock) || 0), 0);
                          set('stock', total.toString());
                        } else {
                          const next = [...draft.colors, { ...preset, stock: '0' }];
                          set('colors', next);
                        }
                      }}
                      className={cn(
                        'group relative flex h-9 items-center gap-2 rounded-full border px-3 transition-all',
                        isSelected
                          ? 'border-purple-600 bg-purple-50 text-purple-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      )}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/5"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span className="text-[12px] font-bold">{preset.name}</span>
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>

              <p className="mb-1.5 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Colours & Stock")}</p>
              <ul className="space-y-2">
                {draft.colors.map((color, index) => (
                  <li key={`${color.name}-${index}`} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={color.hex}
                      onChange={(event) => {
                        const next = [...draft.colors];
                        next[index] = { ...next[index], hex: event.target.value };
                        set('colors', next);
                      }}
                      aria-label={`${color.name} swatch`}
                      className="h-10 w-12 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <div className="flex-1">
                      <input
                        value={color.name}
                        onChange={(event) => {
                          const next = [...draft.colors];
                          next[index] = { ...next[index], name: event.target.value };
                          set('colors', next);
                        }}
                        placeholder={at("Colour name")}
                        className={adminInput}
                      />
                    </div>
                    <div className="w-24">
                      <input
                        value={color.stock}
                        onChange={(event) => {
                          const next = [...draft.colors];
                          next[index] = { ...next[index], stock: event.target.value.replace(/[^0-9]/g, '') };
                          set('colors', next);

                          // Auto-update total stock based on color sums
                          const total = next.reduce((sum, c) => sum + (Number(c.stock) || 0), 0);
                          set('stock', total.toString());
                        }}
                        placeholder={at("Stock")}
                        inputMode="numeric"
                        className={adminInput}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.colors.filter((_, i) => i !== index);
                        set('colors', next);
                        const total = next.reduce((sum, c) => sum + (Number(c.stock) || 0), 0);
                        set('stock', total.toString());
                      }}
                      aria-label={`Remove ${color.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => set('colors', [...draft.colors, { name: 'New colour', hex: '#7c3aed', stock: '0' }])}
                className={cn(adminButton.secondary, 'mt-2.5')}
              >
                <Plus className="h-4 w-4" />
                {at("Add colour")}</button>
            </div>
          </AdminCard>

          <AdminCard title={at("Details")} subtitle={at("Bullet features and the spec table")}>
            <FormField label={at("Features")}>
              <ChipInput
                values={draft.features}
                onChange={(values) => set('features', values)}
                placeholder={at("e.g. Full-length React foam midsole")}
                block
              />
            </FormField>

            <div className="mt-3.5">
              <p className="mb-1.5 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Specifications")}</p>
              <ul className="space-y-2">
                {draft.specs.map((spec, index) => (
                  <li key={`${spec.label}-${index}`} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={spec.label}
                      onChange={(event) => {
                        const next = [...draft.specs];
                        next[index] = { ...next[index], label: event.target.value };
                        set('specs', next);
                      }}
                      placeholder={at("Label")}
                      className={cn(adminInput, 'sm:w-2/5')}
                    />
                    <span className="flex gap-2">
                      <input
                        value={spec.value}
                        onChange={(event) => {
                          const next = [...draft.specs];
                          next[index] = { ...next[index], value: event.target.value };
                          set('specs', next);
                        }}
                        placeholder={at("Value")}
                        className={adminInput}
                      />
                      <button
                        type="button"
                        onClick={() => set('specs', draft.specs.filter((_, i) => i !== index))}
                        aria-label={at("Remove specification")}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => set('specs', [...draft.specs, { label: '', value: '' }])}
                className={cn(adminButton.secondary, 'mt-2.5')}
              >
                <Plus className="h-4 w-4" />
                {at("Add specification")}</button>
            </div>
          </AdminCard>
        </div>

        {/* Sidebar: status, organisation, media */}
        <div className="space-y-3">
          <AdminCard title={at("Status")}>
            <div className="space-y-1.5">
              {STATUSES.map((option) => {
                const active = draft.status === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => set('status', option.key)}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2.5 text-start transition-colors',
                      active
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-slate-200 bg-white hover:border-purple-200'
                    )}
                  >
                    <span
                      className={cn(
                        'block text-[12.5px] font-black',
                        active ? 'text-purple-700' : 'text-slate-700'
                      )}
                    >
                      {at(option.label)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-slate-400">
                      {option.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard title={at("Organisation")}>
            <div className="space-y-3.5">
              <FormField
                label={at("Brand")}
                hint={
                  <span className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                    <span>{at("Select from database brands or enter custom.")}</span>
                    <Link
                      href="/admin/brands"
                      target="_blank"
                      className="font-bold text-purple-600 hover:text-purple-700"
                    >
                      {at("Manage Brands →")}</Link>
                  </span>
                }
              >
                <div className="space-y-2">
                  <select
                    value={
                      dbBrands.some((b) => b.name.toLowerCase() === (draft.brand || '').trim().toLowerCase())
                        ? dbBrands.find((b) => b.name.toLowerCase() === (draft.brand || '').trim().toLowerCase())?.name
                        : draft.brand
                        ? '__custom__'
                        : ''
                    }
                    onChange={(event) => {
                      const val = event.target.value;
                      if (val === '__custom__') {
                        if (dbBrands.some((b) => b.name.toLowerCase() === (draft.brand || '').trim().toLowerCase())) {
                          set('brand', '');
                        }
                      } else {
                        set('brand', val);
                      }
                    }}
                    className={adminInput}
                  >
                    <option value="">{at("— Select Brand from Database —")}</option>
                    {dbBrands.map((brand) => (
                      <option key={brand.slug || brand.name} value={brand.name}>
                        {brand.name} {brand.category ? `(${brand.category})` : ''}
                      </option>
                    ))}
                    <option value="__custom__">{at("+ Enter custom brand name…")}</option>
                  </select>

                  {/* Show text input if custom / unlisted brand or when creating with custom option */}
                  {(!dbBrands.some((b) => b.name.toLowerCase() === (draft.brand || '').trim().toLowerCase()) ||
                    draft.brand === '') && (
                    <input
                      value={draft.brand}
                      onChange={(event) => set('brand', event.target.value)}
                      placeholder={at("e.g. Nike, Apple, or custom brand name")}
                      className={adminInput}
                    />
                  )}
                </div>
              </FormField>

              <FormField
                label={at("Category group")}
                hint={
                  <span className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                    <span>{at("Category from your database categories table.")}</span>
                    <Link
                      href="/admin/categories"
                      target="_blank"
                      className="font-bold text-purple-600 hover:text-purple-700"
                    >
                      {at("Manage Categories →")}</Link>
                  </span>
                }
              >
                <select
                  value={draft.group}
                  onChange={(event) => {
                    const val = event.target.value;
                    set('group', val as CategoryGroup);
                    if (!draft.category || draft.category === draft.group) {
                      set('category', val);
                    }
                  }}
                  className={adminInput}
                >
                  <option value="">{at("— Select Category from Database —")}</option>
                  {dbCategories.map((cat) => (
                    <option key={cat.slug || cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={at("Display category")} hint={at("The label shown on cards.")}>
                <input
                  value={draft.category}
                  onChange={(event) => set('category', event.target.value)}
                  placeholder={draft.group || "e.g. Women's Shoes"}
                  className={adminInput}
                />
              </FormField>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[12.5px] font-bold text-slate-700">{at("Tags")}</label>
                  <button
                    type="button"
                    onClick={handleGenerateTags}
                    disabled={generatingTags}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-2xs"
                    title={at("Generate relevant product tags using Puter AI")}
                  >
                    {generatingTags ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    )}
                    <span>{generatingTags ? at("Generating...") : at("AI Generate Tags")}</span>
                  </button>
                </div>
                <ChipInput
                  values={draft.tags}
                  onChange={(values) => set('tags', values)}
                  placeholder={at("new, sale, trending…")}
                />
                <p className="text-[11.5px] text-slate-400">{at("Used by collections and search.")}</p>
              </div>
            </div>
          </AdminCard>

          <AdminCard
            title={at("Media")}
            subtitle={at("Upload photos and videos — the first image is the card thumbnail")}
            actions={
              <button
                type="button"
                onClick={() => {
                  setAiImagePrompt(
                    `Professional commercial studio product photography of ${draft.title || 'a product'}, bright studio lighting, white clean background, high resolution 4k`
                  );
                  setAiImageModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-xl transition-all shadow-2xs cursor-pointer"
                title={at("Generate product photo with Puter AI")}
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>{at("Generate with Puter AI")}</span>
              </button>
            }
          >
            <MediaUploader
              media={uploads}
              onChange={setUploads}
              productId={product?.id}
              folder="products"
              itemName={draft.title}
              coverIndex={coverIndex}
              onCoverChange={setCoverIndex}
            />

            <div className="mt-3.5 border-t border-slate-100 pt-3.5">
              <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-500">
                {at("Or add by URL")}</p>
              {draft.images.length > 0 && (
                <ul className="mb-2 grid grid-cols-3 gap-2">
                  {draft.images.map((url, index) => (
                    <li key={`${url}-${index}`} className="group relative">
                      <img
                        src={url}
                        alt=""
                        className="aspect-square w-full rounded-xl bg-slate-50 object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute start-1 top-1 rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                          {at("Main")}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => set('images', draft.images.filter((_, i) => i !== index))}
                        aria-label={`Remove image ${index + 1}`}
                        className="absolute end-1 top-1 flex h-6 w-6 items-center justify-center rounded-lg bg-white/90 text-slate-500 opacity-0 transition-opacity hover:text-rose-600 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <ImageAdder onAdd={(url) => set('images', [...draft.images, url])} />
            </div>

            <Link
              href="/admin/media"
              className="mt-2.5 block text-center text-[11.5px] font-bold text-purple-600 hover:text-purple-700"
            >
              {at("Browse the media library")}</Link>
          </AdminCard>

          {/* A small storefront-shaped preview so pricing edits are checkable */}
          <AdminCard title={at("Storefront preview")}>
            <div className="overflow-hidden rounded-2xl border border-slate-100">
              <div className="relative aspect-square bg-slate-50">
                {allImages[0] ? (
                  <img src={allImages[0]} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-[11px] font-bold text-slate-300">
                    {at("No image")}</span>
                )}
                {discount && (
                  <span className="absolute start-2 top-2 rounded-lg bg-purple-600 px-2 py-0.5 text-[10px] font-black text-white">
                    {discount}
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-600">
                  {draft.brand || 'Brand'}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[12.5px] font-bold text-slate-900">
                  {draft.title || 'Product name'}
                </p>
                <p className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-[14px] font-black text-slate-900">
                    {formatCurrency(price)}
                  </span>
                  {original > price && (
                    <span className="text-[11px] font-medium text-slate-400 line-through">
                      {formatCurrency(original)}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </AdminCard>
        </div>
      </div>

      {/* Sticky save bar on phones, where the header buttons scroll away */}
      <div className="sticky bottom-0 -mx-4 mt-4 flex gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:hidden">
        <Link href="/admin/products" className={cn(adminButton.secondary, 'flex-1 justify-center')}>
          {at("Cancel")}</Link>
        <button type="submit" disabled={busy} className={cn(adminButton.primary, 'flex-1 justify-center')}>
          <Save className="h-4 w-4" />
          {busy ? at("Saving…") : editing ? at("Save") : at("Create")}
        </button>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete ${draft.title || 'this product'}?`}
        subtitle={at("Removes it from the storefront. Order history keeps its line items.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className={adminButton.secondary}
            >
              {at("Keep it")}</button>
            <button
              type="button"
              onClick={() => void destroy()}
              disabled={busy}
              className={adminButton.danger}
            >
              <Trash2 className="h-4 w-4" />
              {busy ? at("Deleting…") : at("Delete product")}
            </button>
          </>
        }
      >
        <p className="text-[12.5px] font-medium leading-relaxed text-slate-500">
          {at("The product disappears from the storefront and from search immediately. The database row is kept and marked deleted so past orders still show the right name and image — you can restore it from the products list.")}</p>
      </Modal>

      {/* Puter AI Image Generator Modal */}
      <Modal
        open={aiImageModalOpen}
        onClose={() => setAiImageModalOpen(false)}
        title={at("Generate Product Photo with Puter AI")}
        subtitle={at("Zero-config text-to-image generator powered by Puter.com AI")}
      >
        <div className="space-y-4">
          <FormField label={at("Image Prompt")} hint={at("Describe the product appearance, angle, and background")}>
            <textarea
              value={aiImagePrompt}
              onChange={(e) => setAiImagePrompt(e.target.value)}
              rows={3}
              placeholder={at("e.g. Professional high-end photo of gaming mechanical keyboard with RGB backlighting, sleek black background...")}
              className={cn(adminInput, 'min-h-24 resize-y py-2')}
            />
          </FormField>

          {aiImageError && (
            <p className="p-3 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold border border-rose-200">
              {aiImageError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAiImageModalOpen(false)}
              className={adminButton.ghost}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleGenerateImage}
              disabled={generatingImage}
              className={cn(adminButton.primary, 'flex items-center gap-2')}
            >
              {generatingImage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {generatingImage ? at("Generating Image...") : at("Generate Photo")}
            </button>
          </div>
        </div>
      </Modal>
    </form>
  );
}

/**
 * Enter-to-add tag editor. Kept local because only this form needs it, and the
 * admin UI kit should not grow a component with a single caller.
 */
function ChipInput({
  values,
  onChange,
  placeholder,
  block = false,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  block?: boolean;
}) {
  const at = useAdminTranslation();
  const [entry, setEntry] = useState('');

  const commit = () => {
    const value = entry.trim();
    if (!value || values.includes(value)) return;
    onChange([...values, value]);
    setEntry('');
  };

  return (
    <div>
      {values.length > 0 && (
        <ul className={cn('mb-2 flex gap-1.5', block ? 'flex-col' : 'flex-wrap')}>
          {values.map((value) => (
            <li
              key={value}
              className={cn(
                'flex items-center gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[12px] font-bold text-slate-600',
                block ? 'justify-between' : ''
              )}
            >
              <span className={block ? 'min-w-0 flex-1' : ''}>{value}</span>
              <button
                type="button"
                onClick={() => onChange(values.filter((item) => item !== value))}
                aria-label={`Remove ${value}`}
                className="shrink-0 text-slate-400 transition-colors hover:text-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          value={entry}
          onChange={(event) => setEntry(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              // Enter must not submit the surrounding product form.
              event.preventDefault();
              commit();
            }
          }}
          placeholder={placeholder}
          className={adminInput}
        />
        <button
          type="button"
          onClick={commit}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600"
          aria-label={at("Add")}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ImageAdder({ onAdd }: { onAdd: (url: string) => void }) {
  const at = useAdminTranslation();
  const [url, setUrl] = useState('');

  return (
    <div className="mt-2.5 flex gap-2">
      <input
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          if (!url.trim()) return;
          onAdd(url.trim());
          setUrl('');
        }}
        placeholder={at("https://…")}
        className={adminInput}
      />
      <button
        type="button"
        onClick={() => {
          if (!url.trim()) return;
          onAdd(url.trim());
          setUrl('');
        }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-purple-50 hover:text-purple-600"
        aria-label={at("Add image")}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
