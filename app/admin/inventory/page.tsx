'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Boxes, Check, Minus, Plus, RefreshCw, RotateCcw } from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  DataTable,
  EmptyState,
  FormField,
  Modal,
  StatCard,
  StatusBadge,
  adminButton,
  adminInput,
  type BadgeTone,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { PRODUCTS, type CatalogProduct } from '@/lib/products';
import { formatCurrency, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

const LOW_STOCK = 20;
const CRITICAL_STOCK = 5;

type StockFilter = 'all' | 'critical' | 'low' | 'healthy' | 'out';

const FILTERS: { key: StockFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'out', label: 'Out of stock' },
  { key: 'critical', label: `≤ ${CRITICAL_STOCK}` },
  { key: 'low', label: `≤ ${LOW_STOCK}` },
  { key: 'healthy', label: 'Healthy' },
];

function stockState(stock: number): { label: string; tone: BadgeTone } {
  if (stock === 0) return { label: 'Out of stock', tone: 'rose' };
  if (stock <= CRITICAL_STOCK) return { label: 'Critical', tone: 'rose' };
  if (stock <= LOW_STOCK) return { label: 'Low', tone: 'amber' };
  return { label: 'Healthy', tone: 'emerald' };
}

export default function AdminInventoryPage() {
  const at = useAdminTranslation();
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StockFilter>('all');
  const [restockOpen, setRestockOpen] = useState(false);
  const [restockAmount, setRestockAmount] = useState('25');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const response = await fetch('/api/products?includeDeleted=1');
      const data = await response.json();
      if (data.products) setProducts(data.products);
    } catch {
      setError('Could not load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const adjust = async (product: CatalogProduct, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    setProducts((current) =>
      current.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
    );

    try {
      await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: nextStock }),
      });
    } catch {
      // Revert on error
      await load();
    }
  };

  const rows = useMemo(() => {
    return products.filter((product) => {
      const stock = product.stock;
      switch (filter) {
        case 'out':
          return stock === 0;
        case 'critical':
          return stock > 0 && stock <= CRITICAL_STOCK;
        case 'low':
          return stock > 0 && stock <= LOW_STOCK;
        case 'healthy':
          return stock > LOW_STOCK;
        default:
          return true;
      }
    });
  }, [filter, products]);

  const units = products.reduce((sum, product) => sum + product.stock, 0);
  const value = products.reduce((sum, product) => sum + product.price * product.stock, 0);
  const lowCount = products.filter((product) => {
    const stock = product.stock;
    return stock > 0 && stock <= LOW_STOCK;
  }).length;
  const outCount = products.filter((product) => product.stock === 0).length;

  const handleBulkRestock = async () => {
    setBusy(true);
    const amount = Number(restockAmount) || 0;
    const targets = products.filter((p) => p.stock <= LOW_STOCK);

    try {
      await Promise.all(
        targets.map((p) =>
          fetch(`/api/products/${p.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stock: p.stock + amount }),
          })
        )
      );
      await load();
      setRestockOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<CatalogProduct>[] = [
    {
      key: 'title',
      header: 'Product',
      sortValue: (product) => product.title,
      render: (product) => (
        <span className="flex items-center gap-3">
          <img
            src={product.image}
            alt=""
            className="h-9 w-9 shrink-0 rounded-xl bg-slate-50 object-cover"
          />
          <span className="min-w-0">
            <Link
              href={`/admin/products/${product.id}`}
              className="block truncate font-bold text-slate-900 hover:text-purple-600"
            >
              {product.title}
            </Link>
            <span className="block truncate text-[11px] text-slate-400">{product.brand}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'sku',
      header: 'SKU',
      sortValue: (product) => product.sku,
      hideOnMobile: true,
      render: (product) => <span className="font-mono text-[11.5px]">{product.sku}</span>,
    },
    {
      key: 'group',
      header: 'Category',
      sortValue: (product) => product.group,
      hideOnMobile: true,
      render: (product) => product.group,
    },
    {
      key: 'state',
      header: 'State',
      sortValue: (product) => product.stock,
      render: (product) => {
        const state = stockState(product.stock);
        return <StatusBadge label={state.label} tone={state.tone} dot />;
      },
    },
    {
      key: 'value',
      header: 'Stock value',
      sortValue: (product) => product.price * product.stock,
      align: 'right',
      hideOnMobile: true,
      render: (product) => formatCurrency(product.price * product.stock),
    },
    {
      key: 'stock',
      header: 'On hand',
      sortValue: (product) => product.stock,
      align: 'right',
      render: (product) => {
        const stock = product.stock;
        return (
          <span className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => adjust(product, -1)}
              disabled={stock === 0}
              aria-label={`Decrease ${product.title} stock`}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-purple-200 hover:text-purple-600 disabled:opacity-40"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-10 text-center text-[12.5px] font-black tabular-nums text-slate-900">
              {stock}
            </span>
            <button
              type="button"
              onClick={() => adjust(product, 1)}
              aria-label={`Increase ${product.title} stock`}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              <Plus className="h-3 w-3" />
            </button>
          </span>
        );
      },
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Inventory")}
        subtitle={`Reorder point is ${LOW_STOCK} units; anything at ${CRITICAL_STOCK} or below is critical.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => void load()}
              className={adminButton.secondary}
              disabled={loading}
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {at("Refresh")}</button>
            <button
              type="button"
              onClick={() => setRestockOpen(true)}
              className={adminButton.primary}
            >
              <Boxes className="h-4 w-4" />
              {at("Bulk restock")}</button>
          </>
        }
      />

      {error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          <AlertTriangle className="mt-px h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={at("Units on hand")} value={formatNumber(units)} hint={at("across all products")} />
        <StatCard label={at("Stock value")} value={formatCurrency(value)} hint={at("price × units")} />
        <StatCard label={at("Low stock")} value={formatNumber(lowCount)} hint={`at or below ${LOW_STOCK}`} />
        <StatCard label={at("Out of stock")} value={formatNumber(outCount)} hint={at("cannot be sold")} />
      </div>

      <div className="-mx-4 mt-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setFilter(option.key)}
            aria-pressed={filter === option.key}
            className={cn(
              'min-h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              filter === option.key
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
            )}
          >
            {at(option.label)}
          </button>
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(product) => product.id}
        searchable={(product) => `${product.title} ${product.sku} ${product.brand} ${product.group}`}
        searchPlaceholder={at("Search by name, SKU or brand…")}
        pageSize={12}
        initialSort={{ key: 'stock', dir: 'asc' }}
        empty={
          <EmptyState
            icon={Check}
            title={at("Nothing in this bucket")}
            body={at("No product currently matches this stock filter.")}
          />
        }
        mobileRow={(product) => {
          const stock = product.stock;
          const state = stockState(stock);
          return (
            <div>
              <div className="flex items-start gap-3">
                <img
                  src={product.image}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-xl bg-slate-50 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-black text-slate-900">
                    {product.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] font-medium text-slate-400">
                    {product.sku}
                  </span>
                  <span className="mt-1 inline-block">
                    <StatusBadge label={state.label} tone={state.tone} dot />
                  </span>
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <span className="text-[11.5px] font-bold text-slate-400">
                  {formatCurrency(product.price * stock)} {at("value")}</span>
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjust(product, -1)}
                    disabled={stock === 0}
                    aria-label={`Decrease ${product.title} stock`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-[13px] font-black tabular-nums text-slate-900">
                    {stock}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjust(product, 1)}
                    aria-label={`Increase ${product.title} stock`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </span>
              </div>
            </div>
          );
        }}
      />

      <AdminCard
        title={at("Needs attention first")}
        subtitle={at("Lowest stock, highest demand")}
        className="mt-3"
        bodyClassName="p-0"
      >
        <ul className="divide-y divide-slate-100">
          {products
            .filter((product) => product.stock <= LOW_STOCK)
            .sort((a, b) => b.unitsSold / (b.stock + 1) - a.unitsSold / (a.stock + 1))
            .slice(0, 6)
            .map((product) => {
              const stock = product.stock;
              return (
                <li key={product.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <AlertTriangle
                    className={cn(
                      'h-4 w-4 shrink-0',
                      stock <= CRITICAL_STOCK ? 'text-rose-500' : 'text-amber-500'
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="block truncate text-[12.5px] font-bold text-slate-900 hover:text-purple-600"
                    >
                      {product.title}
                    </Link>
                    <span className="block text-[11px] font-medium text-slate-400">
                      {formatNumber(product.unitsSold)} {at("sold all time")}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => adjust(product, Number(restockAmount) || 25)}
                    className="shrink-0 rounded-xl bg-purple-50 px-3 py-1.5 text-[11.5px] font-bold text-purple-700 transition-colors hover:bg-purple-100"
                  >
                    +{Number(restockAmount) || 25}
                  </button>
                  <span className="w-10 shrink-0 text-end text-[12.5px] font-black text-slate-900 tabular-nums">
                    {stock}
                  </span>
                </li>
              );
            })}
        </ul>
      </AdminCard>

      <Modal
        open={restockOpen}
        onClose={() => setRestockOpen(false)}
        title={at("Bulk restock")}
        subtitle={`Adds units to every product at or below ${LOW_STOCK}.`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRestockOpen(false)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={() => void handleBulkRestock()}
              disabled={busy}
              className={adminButton.primary}
            >
              {busy ? at("Restocking...") : `Restock ${lowCount + outCount} products`}
            </button>
          </>
        }
      >
        <FormField label={at("Units to add")} hint={at("Applied to every low or out-of-stock product.")}>
          <input
            value={restockAmount}
            onChange={(event) => setRestockAmount(event.target.value.replace(/[^0-9]/g, ''))}
            inputMode="numeric"
            className={adminInput}
          />
        </FormField>
      </Modal>
    </>
  );
}
