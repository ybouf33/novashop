'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Package, PackagePlus, Pencil, RefreshCw, RotateCcw, Trash2, Sparkles, Globe, Loader2 } from 'lucide-react';
import {
  AdminPageHeader,
  DataTable,
  EmptyState,
  Modal,
  StatCard,
  StatusBadge,
  Toggle,
  adminButton,
  type BadgeTone,
  type Column,
} from '@/components/admin/ui/AdminUI';
import type { ProductStatus } from '@/lib/products';
import { formatCurrency, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type DbTranslation } from '@/lib/db/queries';

/**
 * Products, live from the SQLite database.
 *
 * Delete is a soft delete by default: `order_items` references products by id, so
 * wiping a row would blank out past order history. A deleted product is archived
 * and hidden from the storefront, and can be restored from the "Show deleted"
 * view. "Delete permanently" is offered for products that were never ordered.
 */

interface ApiProduct {
  id: number;
  slug: string;
  title: string;
  category: string;
  group: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  image: string;
  images: string[];
  videos: string[];
  stock: number;
  sku: string;
  status: ProductStatus;
  unitsSold: number;
  tags: string[];
  deletedAt?: string | null;
  translations?: DbTranslation[];
}

const STATUS_TONE: Record<ProductStatus, BadgeTone> = {
  active: 'emerald',
  draft: 'amber',
  archived: 'slate',
};

const FILTERS: { key: ProductStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'draft', label: 'Draft' },
  { key: 'archived', label: 'Archived' },
];

function stockTone(stock: number) {
  if (stock === 0) return 'bg-rose-50 text-rose-600';
  if (stock <= 10) return 'bg-amber-50 text-amber-700';
  return 'bg-slate-100 text-slate-600';
}

export default function AdminProductsPage() {
  const at = useAdminTranslation();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useState<ProductStatus | 'all'>('all');
  const [showDeleted, setShowDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ApiProduct | null>(null);
  const [hardDelete, setHardDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/products?includeTranslations=1${showDeleted ? '&includeDeleted=1' : ''}`, {
        cache: 'no-store',
      });
      const data = (await response.json()) as { products?: ApiProduct[]; error?: string };
      if (data.products) setProducts(data.products);
      else setError(data.error ?? 'Could not load products.');
    } catch {
      setError('Could not reach the database.');
    } finally {
      setLoading(false);
    }
  }, [showDeleted]);

  useEffect(() => {
    void load();
  }, [load]);

  const translateAll = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/products/translate-all', { method: 'POST' });
      const data = await response.json();
      if (response.ok) {
        setNotice(`Successfully translated all products! (${data.translatedCount} fields localized)`);
        await load();
      } else {
        setError(data.error || 'Bulk translation failed.');
      }
    } catch {
      setError('Could not reach the translation service.');
    } finally {
      setBusy(false);
    }
  };

  const counts = useMemo(() => {
    const base: Record<ProductStatus | 'all', number> = {
      all: products.length,
      active: 0,
      draft: 0,
      archived: 0,
    };
    products.forEach((product) => {
      base[product.status] += 1;
    });
    return base;
  }, [products]);

  const rows = useMemo(
    () => (status === 'all' ? products : products.filter((product) => product.status === status)),
    [products, status]
  );

  const outOfStock = products.filter((product) => product.stock === 0).length;
  const inventory = products.reduce((sum, product) => sum + product.price * product.stock, 0);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/products/${deleting.id}${hardDelete ? '?hard=1' : ''}`, {
        method: 'DELETE',
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? 'Could not delete the product.');
      } else {
        setNotice(
          hardDelete
            ? `“${deleting.title}” was permanently deleted.`
            : `“${deleting.title}” was deleted and hidden from the storefront.`
        );
        await load();
      }
    } catch {
      setError('Could not reach the database.');
    } finally {
      setBusy(false);
      setDeleting(null);
      setHardDelete(false);
    }
  };

  const restore = async (product: ApiProduct) => {
    setBusy(true);
    try {
      await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
      setNotice(`“${product.title}” was restored as a draft.`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<ApiProduct>[] = [
    {
      key: 'title',
      header: 'Product',
      sortValue: (product) => product.title,
      render: (product) => (
        <span className="flex items-center gap-3">
          <img
            src={product.image}
            alt=""
            className="h-10 w-10 shrink-0 rounded-xl bg-slate-50 object-cover"
          />
          <span className="min-w-0">
            <Link
              href={`/admin/products/${product.id}`}
              className="block truncate font-bold text-slate-900 hover:text-purple-600"
            >
              {product.title}
            </Link>
            <span className="block truncate text-[11px] text-slate-400">
              {product.sku}
              {product.deletedAt ? at(" · deleted") : ''}
            </span>
            {product.translations && product.translations.length > 0 && (
              <span className="mt-1 flex flex-wrap gap-1">
                {[...new Set(product.translations.map(t => t.locale))].map(locale => (
                  <span key={locale} className="inline-flex items-center gap-0.5 rounded bg-slate-50 px-1 py-0.5 text-[9px] font-black uppercase text-slate-400">
                    <Globe className="h-2 w-2" />
                    {locale}
                  </span>
                ))}
              </span>
            )}
          </span>
        </span>
      ),
    },
    {
      key: 'brand',
      header: 'Brand',
      sortValue: (product) => product.brand,
      hideOnMobile: true,
      render: (product) => <span className="font-bold text-slate-600">{product.brand}</span>,
    },
    {
      key: 'group',
      header: 'Category',
      sortValue: (product) => product.group,
      hideOnMobile: true,
      render: (product) => product.group,
    },
    {
      key: 'price',
      header: 'Price',
      sortValue: (product) => product.price,
      align: 'right',
      render: (product) => (
        <span className="whitespace-nowrap">
          <span className="font-black text-slate-900">{formatCurrency(product.price)}</span>
          {product.originalPrice ? (
            <span className="ms-1.5 text-[11px] font-medium text-slate-400 line-through">
              {formatCurrency(product.originalPrice)}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      sortValue: (product) => product.stock,
      align: 'right',
      render: (product) => (
        <span
          className={cn(
            'inline-block rounded-full px-2 py-0.5 text-[11px] font-black',
            stockTone(product.stock)
          )}
        >
          {product.stock === 0 ? at("Out") : product.stock}
        </span>
      ),
    },
    {
      key: 'unitsSold',
      header: 'Sold',
      sortValue: (product) => product.unitsSold,
      align: 'right',
      hideOnMobile: true,
      render: (product) => formatNumber(product.unitsSold),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (product) => product.status,
      render: (product) => (
        <StatusBadge
          label={product.deletedAt ? at("deleted") : product.status}
          tone={product.deletedAt ? 'rose' : STATUS_TONE[product.status]}
          dot
          className="capitalize"
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (product) => (
        <span className="flex items-center justify-end gap-1">
          {product.deletedAt ? (
            <button
              type="button"
              onClick={() => void restore(product)}
              disabled={busy}
              aria-label={`Restore ${product.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          ) : (
            <>
              <Link
                href={`/admin/products/${product.id}`}
                aria-label={`Edit ${product.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setDeleting(product);
                  setHardDelete(false);
                }}
                aria-label={`Delete ${product.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </span>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Products")}
        subtitle={
          loading
            ? at("Reading the database…")
            : `${products.length} products across ${new Set(products.map((p) => p.group)).size} categories.`
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void translateAll()}
              className={adminButton.secondary}
              disabled={busy || loading}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-purple-600" />
              )}
              {at("Translate All")}</button>
            <button
              type="button"
              onClick={() => void load()}
              className={adminButton.secondary}
              disabled={loading}
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {at("Refresh")}</button>
            <Link href="/admin/products/new" className={adminButton.primary}>
              <PackagePlus className="h-4 w-4" />
              {at("New product")}</Link>
          </>
        }
      />

      {error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          <AlertCircle className="mt-px h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mb-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold text-emerald-700">
          {notice}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={at("Live products")}
          value={formatNumber(counts.active)}
          hint={at("visible in the storefront")}
        />
        <StatCard label={at("Drafts")} value={formatNumber(counts.draft)} hint={at("not yet published")} />
        <StatCard label={at("Out of stock")} value={formatNumber(outOfStock)} hint={at("needs a restock")} />
        <StatCard
          label={at("Inventory value")}
          value={formatCurrency(inventory)}
          hint={at("price × stock on hand")}
        />
      </div>

      <div className="-mx-4 mt-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => setStatus(filter.key)}
            aria-pressed={status === filter.key}
            className={cn(
              'flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              status === filter.key
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
            )}
          >
            {at(filter.label)}
            <span
              className={cn(
                'rounded-full px-1.5 text-[10px] font-black',
                status === filter.key ? 'bg-white/25' : 'bg-slate-100 text-slate-500'
              )}
            >
              {counts[filter.key]}
            </span>
          </button>
        ))}
        <span className="ms-auto hidden shrink-0 items-center sm:flex">
          <Toggle checked={showDeleted} onChange={setShowDeleted} label={at("Show deleted")} />
        </span>
      </div>

      <div className="mb-3 sm:hidden">
        <Toggle checked={showDeleted} onChange={setShowDeleted} label={at("Show deleted products")} />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(product) => product.id}
        searchable={(product) =>
          `${product.title} ${product.brand} ${product.sku} ${product.group} ${product.tags.join(' ')}`
        }
        searchPlaceholder={at("Search by name, brand, SKU or tag…")}
        pageSize={12}
        initialSort={{ key: 'unitsSold', dir: 'desc' }}
        empty={
          <EmptyState
            icon={Package}
            title={loading ? at("Reading products…") : at("Nothing here yet")}
            body={at("No product matches this status and search.")}
            action={
              <Link href="/admin/products/new" className={adminButton.primary}>
                <PackagePlus className="h-4 w-4" />
                {at("New product")}</Link>
            }
          />
        }
        mobileRow={(product) => (
          <div className="flex items-start gap-3">
            <img
              src={product.image}
              alt=""
              className="h-14 w-14 shrink-0 rounded-xl bg-slate-50 object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-black text-slate-900">
                {product.title}
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-slate-400">
                {product.brand} · {product.sku}
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-black text-slate-900">
                  {formatCurrency(product.price)}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10.5px] font-black',
                    stockTone(product.stock)
                  )}
                >
                  {product.stock === 0 ? at("Out of stock") : `${product.stock} in stock`}
                </span>
                <StatusBadge
                  label={product.deletedAt ? at("deleted") : product.status}
                  tone={product.deletedAt ? 'rose' : STATUS_TONE[product.status]}
                  className="capitalize"
                />
              </span>
              <span className="mt-2 flex gap-2">
                <Link
                  href={`/admin/products/${product.id}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[12px] font-bold text-slate-600"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {at("Edit")}</Link>
                {product.deletedAt ? (
                  <button
                    type="button"
                    onClick={() => void restore(product)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[12px] font-bold text-emerald-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {at("Restore")}</button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDeleting(product);
                      setHardDelete(false);
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-[12px] font-bold text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {at("Delete")}</button>
                )}
              </span>
            </span>
          </div>
        )}
      />

      <Modal
        open={deleting != null}
        onClose={() => {
          setDeleting(null);
          setHardDelete(false);
        }}
        title={`Delete ${deleting?.title ?? 'product'}?`}
        subtitle={at("This writes to the database.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setDeleting(null);
                setHardDelete(false);
              }}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={() => void remove()}
              disabled={busy}
              className={adminButton.danger}
            >
              <Trash2 className="h-4 w-4" />
              {busy ? at("Deleting…") : hardDelete ? at("Delete permanently") : at("Delete product")}
            </button>
          </>
        }
      >
        {deleting && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <img
                src={deleting.image}
                alt=""
                className="h-12 w-12 shrink-0 rounded-xl bg-white object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-black text-slate-900">{deleting.title}</p>
                <p className="text-[11.5px] font-medium text-slate-500">
                  {deleting.sku} · {formatNumber(deleting.unitsSold)} {at("sold")}</p>
              </div>
            </div>

            <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">
              {at("The product disappears from the storefront immediately. By default the row is kept and marked deleted, so past orders that contain it still show the right name and image.")}</p>

            <div className="border-t border-slate-100 pt-3.5">
              <Toggle
                checked={hardDelete}
                onChange={setHardDelete}
                label={at("Delete permanently")}
                description={at("Removes the row entirely. Only do this for a product that was never ordered — order history referencing it will lose its details.")}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
