'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Plus, Star, Tag } from 'lucide-react';
import {
  AdminPageHeader,
  DataTable,
  EmptyState,
  FormField,
  Modal,
  StatCard,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { PRODUCTS, ALL_BRANDS } from '@/lib/products';
import { formatCurrency, formatNumber } from '@/lib/format';

interface BrandRow {
  name: string;
  products: number;
  live: number;
  unitsSold: number;
  revenue: number;
  rating: number;
  groups: string[];
  cover: string;
  featured: boolean;
}

function buildRows(): BrandRow[] {
  return ALL_BRANDS.map((name) => {
    const items = PRODUCTS.filter((product) => product.brand === name);
    const revenue = items.reduce((sum, product) => sum + product.price * product.unitsSold, 0);
    const rating =
      items.reduce((sum, product) => sum + product.rating, 0) / Math.max(items.length, 1);
    return {
      name,
      products: items.length,
      live: items.filter((product) => product.status === 'active').length,
      unitsSold: items.reduce((sum, product) => sum + product.unitsSold, 0),
      revenue,
      rating,
      groups: [...new Set(items.map((product) => product.group))],
      cover: items[0]?.image ?? '',
      // "Featured" brands are the ones the storefront's brand rail leads with.
      featured: revenue > 200_000,
    };
  });
}

export default function AdminBrandsPage() {
  const rows = useMemo(buildRows, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [newBrandFeatured, setNewBrandFeatured] = useState(true);

  const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);
  const best = [...rows].sort((a, b) => b.revenue - a.revenue)[0];

  const columns: Column<BrandRow>[] = [
    {
      key: 'name',
      header: 'Brand',
      sortValue: (row) => row.name,
      render: (row) => (
        <span className="flex items-center gap-3">
          <img
            src={row.cover}
            alt=""
            className="h-9 w-9 shrink-0 rounded-xl bg-slate-50 object-cover"
          />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate font-black text-slate-900">{row.name}</span>
              {row.featured && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-purple-600" />}
            </span>
            <span className="block truncate text-[11px] text-slate-400">
              {row.groups.join(' · ')}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'products',
      header: 'Products',
      sortValue: (row) => row.products,
      align: 'right',
      render: (row) => (
        <span className="whitespace-nowrap">
          <span className="font-bold text-slate-800">{row.products}</span>
          <span className="text-[11px] text-slate-400"> · {row.live} live</span>
        </span>
      ),
    },
    {
      key: 'unitsSold',
      header: 'Units sold',
      sortValue: (row) => row.unitsSold,
      align: 'right',
      hideOnMobile: true,
      render: (row) => formatNumber(row.unitsSold),
    },
    {
      key: 'rating',
      header: 'Avg rating',
      sortValue: (row) => row.rating,
      align: 'right',
      hideOnMobile: true,
      render: (row) => (
        <span className="inline-flex items-center gap-1">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          <span className="font-bold text-slate-700">{row.rating.toFixed(1)}</span>
        </span>
      ),
    },
    {
      key: 'revenue',
      header: 'Revenue',
      sortValue: (row) => row.revenue,
      align: 'right',
      render: (row) => (
        <span className="font-black text-slate-900">{formatCurrency(row.revenue)}</span>
      ),
    },
    {
      key: 'share',
      header: 'Share',
      sortValue: (row) => row.revenue,
      hideOnMobile: true,
      render: (row) => {
        const share = totalRevenue > 0 ? row.revenue / totalRevenue : 0;
        return (
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
              <span
                className="block h-full rounded-full bg-purple-600"
                style={{ width: `${Math.max(share * 100, 2)}%` }}
              />
            </span>
            <span className="text-[11px] font-bold text-slate-400">
              {(share * 100).toFixed(1)}%
            </span>
          </span>
        );
      },
    },
    {
      key: 'status',
      header: '',
      align: 'right',
      render: (row) =>
        row.featured ? <StatusBadge label="Featured" tone="purple" /> : null,
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Brands"
        subtitle="Derived from the catalog — every product's brand becomes a storefront filter."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={adminButton.primary}>
            <Plus className="h-4 w-4" />
            New brand
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Brands" value={formatNumber(rows.length)} hint="in the catalog" />
        <StatCard
          label="Top brand"
          value={best ? best.name : '—'}
          hint={best ? `${formatCurrency(best.revenue)} revenue` : undefined}
        />
        <StatCard
          label="Featured"
          value={formatNumber(rows.filter((row) => row.featured).length)}
          hint="shown in the brand rail"
        />
      </div>

      <div className="mt-4">
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.name}
          searchable={(row) => `${row.name} ${row.groups.join(' ')}`}
          searchPlaceholder="Search brands…"
          initialSort={{ key: 'revenue', dir: 'desc' }}
          pageSize={12}
          empty={
            <EmptyState icon={Tag} title="No brands match" body="Clear the search to see them all." />
          }
          toolbar={
            <Link href="/brands" className={adminButton.ghost}>
              View storefront rail
            </Link>
          }
          mobileRow={(row) => (
            <div className="flex items-start gap-3">
              <img
                src={row.cover}
                alt=""
                className="h-12 w-12 shrink-0 rounded-xl bg-slate-50 object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[13px] font-black text-slate-900">{row.name}</span>
                  {row.featured && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-purple-600" />}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-slate-400">
                  {row.products} products · {formatNumber(row.unitsSold)} sold
                </span>
                <span className="mt-1 block text-[13px] font-black text-slate-900">
                  {formatCurrency(row.revenue)}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-bold text-slate-500">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {row.rating.toFixed(1)}
              </span>
            </div>
          )}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New brand"
        subtitle="Brands are derived from products in the demo, so this is a preview of the form."
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={adminButton.secondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={adminButton.primary}
            >
              Create brand
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormField label="Brand name" required>
            <input placeholder="e.g. Patagonia" className={adminInput} />
          </FormField>
          <FormField label="Website">
            <input placeholder="https://…" className={adminInput} />
          </FormField>
          <FormField label="Logo URL" hint="Square image works best in the brand rail.">
            <input placeholder="https://…" className={adminInput} />
          </FormField>
          <div className="border-t border-slate-100 pt-3.5">
            <Toggle
              checked={newBrandFeatured}
              onChange={setNewBrandFeatured}
              label="Feature in the brand rail"
              description="Appears on the home page and /brands."
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
