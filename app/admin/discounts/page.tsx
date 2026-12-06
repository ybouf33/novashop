'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Package,
  Pencil,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Ticket,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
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
  type BadgeTone,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DbDiscount, DbDiscountScope, DbDiscountType } from '@/lib/db/queries';

interface ProductOption {
  id: number;
  title: string;
  price: number;
  image: string;
  category: string;
}

const TYPE_META: Record<
  DbDiscountType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  percent: { label: 'Percentage', icon: Percent },
  fixed: { label: 'Fixed amount', icon: Tag },
  shipping: { label: 'Free shipping', icon: Truck },
};

function getTodayDateString(timezone?: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const part = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const formatted = `${part('year')}-${part('month')}-${part('day')}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) return formatted;
  } catch {}
  return new Date().toISOString().slice(0, 10);
}

function getDiscountStatus(
  discount: DbDiscount,
  today: string
): { label: string; tone: BadgeTone; usableNow: boolean } {
  if (!discount.active) {
    return { label: 'Paused', tone: 'slate', usableNow: false };
  }
  if (discount.startsAt && today < discount.startsAt) {
    return { label: 'Scheduled', tone: 'amber', usableNow: false };
  }
  if (discount.endsAt && today > discount.endsAt) {
    return { label: 'Expired', tone: 'rose', usableNow: false };
  }
  if (discount.limit > 0 && discount.used >= discount.limit) {
    return { label: 'Limit reached', tone: 'rose', usableNow: false };
  }
  return { label: 'Active', tone: 'emerald', usableNow: true };
}

export default function AdminDiscountsPage() {
  const at = useAdminTranslation();
  const { settings, formatCurrency } = useStoreSettings();

  const [discounts, setDiscounts] = useState<DbDiscount[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInactive, setShowInactive] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DbDiscount | null>(null);
  const [deleting, setDeleting] = useState<DbDiscount | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const today = useMemo(() => getTodayDateString(settings.timezone), [settings.timezone]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [resDiscounts, resProducts] = await Promise.all([
        fetch('/api/admin/discounts', { cache: 'no-store' }),
        fetch('/api/products', { cache: 'no-store' }),
      ]);

      if (resDiscounts.ok) {
        const data = await resDiscounts.json();
        setDiscounts(Array.isArray(data.discounts) ? data.discounts : []);
      } else {
        const data = await resDiscounts.json().catch(() => ({}));
        setError(data.error || 'Failed to load discounts.');
      }

      if (resProducts.ok) {
        const pData = await resProducts.json();
        if (Array.isArray(pData.products)) {
          setProducts(
            pData.products.map((p: { id: number; title: string; price?: number; image?: string; category?: string; group?: string }) => ({
              id: Number(p.id),
              title: String(p.title),
              price: Number(p.price || 0),
              image: String(p.image || ''),
              category: String(p.category || p.group || ''),
            }))
          );
        }
      }
    } catch {
      setError('Could not connect to the database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const discountValue = (discount: DbDiscount) => {
    if (discount.type === 'percent') return `${discount.value}% off`;
    if (discount.type === 'fixed') return `${formatCurrency(discount.value)} off`;
    return at('Free shipping');
  };

  const scopeSummary = (discount: DbDiscount) => {
    if (discount.appliesTo !== 'products') return at('All products');
    const count = discount.productIds.length;
    const names = discount.productIds
      .map((id) => productMap.get(id)?.title)
      .filter(Boolean)
      .slice(0, 2);
    if (names.length > 0 && count <= 2) return names.join(', ');
    if (names.length > 0) return `${names[0]} +${count - 1} more`;
    return `${count} ${count === 1 ? 'product' : 'products'}`;
  };

  const rows = useMemo(
    () =>
      discounts.filter((d) => showInactive || getDiscountStatus(d, today).usableNow),
    [discounts, showInactive, today]
  );

  const activeCount = useMemo(
    () => discounts.filter((d) => getDiscountStatus(d, today).usableNow).length,
    [discounts, today]
  );
  const redemptions = useMemo(
    () => discounts.reduce((sum, d) => sum + d.used, 0),
    [discounts]
  );
  const best = useMemo(
    () => [...discounts].sort((a, b) => b.used - a.used)[0],
    [discounts]
  );

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(null), 1_800);
    } catch {
      setCopied(null);
    }
  };

  const toggleActive = async (discount: DbDiscount, next: boolean) => {
    setBusyId(discount.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/discounts/${discount.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update discount.');
      setDiscounts((prev) => prev.map((d) => (d.id === discount.id ? data.discount : d)));
      setNotice(`Discount ${discount.code} ${next ? 'activated' : 'paused'}.`);
      setTimeout(() => setNotice(null), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update discount.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/discounts/${deleting.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete discount.');
      setDiscounts((prev) => prev.filter((d) => d.id !== deleting.id));
      setNotice(`Deleted discount code "${deleting.code}".`);
      setDeleting(null);
      setTimeout(() => setNotice(null), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete discount.');
    } finally {
      setBusyId(null);
    }
  };

  const formatWindow = (discount: DbDiscount) => {
    if (!discount.startsAt && !discount.endsAt) return at('Always active');
    if (discount.startsAt && discount.endsAt) {
      return `${formatDate(discount.startsAt)} → ${formatDate(discount.endsAt)}`;
    }
    if (discount.startsAt) return `From ${formatDate(discount.startsAt)}`;
    return `Until ${formatDate(discount.endsAt)}`;
  };

  const columns: Column<DbDiscount>[] = [
    {
      key: 'code',
      header: 'Code',
      sortValue: (discount) => discount.code,
      render: (discount) => {
        const Icon = TYPE_META[discount.type].icon;
        return (
          <span className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5">
                <span className="font-mono text-[12.5px] font-black text-slate-900">
                  {discount.code}
                </span>
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    void copy(discount.code);
                  }}
                  aria-label={`Copy ${discount.code}`}
                  className="text-slate-300 transition-colors hover:text-purple-600"
                >
                  <Copy className="h-3 w-3" />
                </button>
                {copied === discount.code && (
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600">
                    {at('Copied')}
                  </span>
                )}
              </span>
              <span className="block truncate text-[11px] text-slate-400">
                {discount.description || scopeSummary(discount)}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: 'value',
      header: 'Value',
      sortValue: (discount) => discount.value,
      render: (discount) => (
        <span className="font-bold text-slate-700">{discountValue(discount)}</span>
      ),
    },
    {
      key: 'scope',
      header: 'Applies to',
      sortValue: (discount) => (discount.appliesTo === 'products' ? discount.productIds.length : 999999),
      hideOnMobile: true,
      render: (discount) => (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
            discount.appliesTo === 'products'
              ? 'bg-purple-50 text-purple-700'
              : 'bg-slate-100 text-slate-600'
          )}
        >
          <Package className="h-3 w-3" />
          <span className="max-w-[160px] truncate">{scopeSummary(discount)}</span>
        </span>
      ),
    },
    {
      key: 'minSpend',
      header: 'Min spend',
      sortValue: (discount) => discount.minSpend,
      align: 'right',
      hideOnMobile: true,
      render: (discount) =>
        discount.minSpend > 0 ? (
          formatCurrency(discount.minSpend)
        ) : (
          <span className="text-slate-400">{at('None')}</span>
        ),
    },
    {
      key: 'used',
      header: 'Used',
      sortValue: (discount) => discount.used,
      align: 'right',
      render: (discount) => {
        const share = discount.limit > 0 ? discount.used / discount.limit : 0;
        return (
          <span className="inline-block whitespace-nowrap text-end">
            <span className="block text-[12px] font-black text-slate-900">
              {formatNumber(discount.used)}
              {discount.limit > 0 && (
                <span className="font-medium text-slate-400"> / {formatNumber(discount.limit)}</span>
              )}
            </span>
            {discount.limit > 0 && (
              <span className="mt-1 block h-1 w-20 overflow-hidden rounded-full bg-slate-100">
                <span
                  className={cn(
                    'block h-full rounded-full',
                    share > 0.85 ? 'bg-rose-500' : 'bg-purple-600'
                  )}
                  style={{ width: `${Math.min(share * 100, 100)}%` }}
                />
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: 'window',
      header: 'Active window',
      sortValue: (discount) => discount.endsAt || '9999-12-31',
      hideOnMobile: true,
      render: (discount) => (
        <span className="whitespace-nowrap text-[11.5px]">{formatWindow(discount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (discount) => (getDiscountStatus(discount, today).usableNow ? 1 : 0),
      align: 'right',
      render: (discount) => {
        const st = getDiscountStatus(discount, today);
        return (
          <span className="flex items-center justify-end gap-2">
            <StatusBadge label={at(st.label)} tone={st.tone} dot />
            <Toggle
              checked={discount.active}
              disabled={busyId === discount.id}
              onChange={(next) => void toggleActive(discount, next)}
            />
            <button
              type="button"
              onClick={() => {
                setEditing(discount);
                setModalOpen(true);
              }}
              aria-label={`Edit ${discount.code}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-purple-50 hover:text-purple-600"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(discount)}
              aria-label={`Delete ${discount.code}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </span>
        );
      },
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at('Discounts')}
        subtitle={at('Coupon codes shoppers can enter at checkout, with date periods and product targeting.')}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className={adminButton.secondary}
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {at('Refresh')}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className={adminButton.primary}
            >
              <Plus className="h-4 w-4" />
              {at('New discount')}
            </button>
          </div>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600" />
            {error}
          </span>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:text-rose-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={at('Active codes')} value={formatNumber(activeCount)} hint={at('usable right now')} />
        <StatCard label={at('Redemptions')} value={formatNumber(redemptions)} hint={at('all time')} />
        <StatCard
          label={at('Most used')}
          value={best ? best.code : '—'}
          hint={best ? `${formatNumber(best.used)} redemptions` : undefined}
        />
        <StatCard
          label={at('Total codes')}
          value={formatNumber(discounts.length)}
          hint={at('including expired')}
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Loader2 className="h-7 w-7 animate-spin text-purple-600" />
          </div>
        ) : (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(discount) => discount.id}
            searchable={(discount) =>
              `${discount.code} ${discount.description} ${scopeSummary(discount)}`
            }
            searchPlaceholder={at('Search codes…')}
            initialSort={{ key: 'used', dir: 'desc' }}
            empty={
              <EmptyState
                icon={Ticket}
                title={at('No discounts yet')}
                body={at('Create your first coupon code with custom dates and product targeting.')}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setModalOpen(true);
                    }}
                    className={adminButton.primary}
                  >
                    <Plus className="h-4 w-4" />
                    {at('New discount')}
                  </button>
                }
              />
            }
            toolbar={
              <label className="flex shrink-0 items-center gap-2 text-[12px] font-bold text-slate-500">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(event) => setShowInactive(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                {at('Show paused & expired')}
              </label>
            }
            mobileRow={(discount) => {
              const Icon = TYPE_META[discount.type].icon;
              const st = getDiscountStatus(discount, today);
              return (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[13px] font-black text-slate-900">
                          {discount.code}
                        </span>
                        <StatusBadge label={at(st.label)} tone={st.tone} />
                      </span>
                      <span className="mt-0.5 block text-[11.5px] font-medium text-slate-400">
                        {discount.description || scopeSummary(discount)}
                      </span>
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <span className="text-[12px] font-bold text-slate-700">
                      {discountValue(discount)} · {scopeSummary(discount)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(discount);
                          setModalOpen(true);
                        }}
                        className="text-xs font-bold text-purple-600"
                      >
                        {at('Edit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(discount)}
                        className="text-xs font-bold text-rose-600"
                      >
                        {at('Delete')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            }}
          />
        )}
      </div>

      <DiscountModal
        open={modalOpen}
        editing={editing}
        products={products}
        currencySymbol={settings.currency}
        formatCurrency={formatCurrency}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={(saved, isEdit) => {
          setModalOpen(false);
          setEditing(null);
          if (isEdit) {
            setDiscounts((prev) => prev.map((d) => (d.id === saved.id ? saved : d)));
            setNotice(`Updated discount "${saved.code}".`);
          } else {
            setDiscounts((prev) => [saved, ...prev]);
            setNotice(`Created discount "${saved.code}".`);
          }
          setTimeout(() => setNotice(null), 3500);
        }}
      />

      {deleting && (
        <Modal
          open={!!deleting}
          onClose={() => setDeleting(null)}
          title={`Delete discount "${deleting.code}"?`}
          subtitle={at('Shoppers will no longer be able to apply this code at checkout.')}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} className={adminButton.secondary}>
                {at('Cancel')}
              </button>
              <button
                type="button"
                disabled={busyId === deleting.id}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId === deleting.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {at('Delete')}
              </button>
            </>
          }
        >
          <p className="text-xs font-medium text-slate-600">
            {at('This permanently removes the discount code from the database.')}
          </p>
        </Modal>
      )}
    </>
  );
}

function DiscountModal({
  open,
  editing,
  products,
  currencySymbol,
  formatCurrency,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: DbDiscount | null;
  products: ProductOption[];
  currencySymbol: string;
  formatCurrency: (v: number) => string;
  onClose: () => void;
  onSaved: (discount: DbDiscount, isEdit: boolean) => void;
}) {
  const at = useAdminTranslation();
  const [type, setType] = useState<DbDiscountType>('percent');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [value, setValue] = useState('10');
  const [minSpend, setMinSpend] = useState('');
  const [limit, setLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [appliesTo, setAppliesTo] = useState<DbDiscountScope>('all');
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [active, setActive] = useState(true);
  const [productQuery, setProductQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setProductQuery('');
    if (editing) {
      setType(editing.type);
      setCode(editing.code);
      setDescription(editing.description);
      setValue(editing.type === 'shipping' ? '0' : String(editing.value));
      setMinSpend(editing.minSpend > 0 ? String(editing.minSpend) : '');
      setLimit(editing.limit > 0 ? String(editing.limit) : '');
      setStartsAt(editing.startsAt);
      setEndsAt(editing.endsAt);
      setAppliesTo(editing.appliesTo);
      setSelectedProductIds(editing.productIds);
      setActive(editing.active);
    } else {
      setType('percent');
      setCode('');
      setDescription('');
      setValue('10');
      setMinSpend('');
      setLimit('');
      setStartsAt(new Date().toISOString().slice(0, 10));
      setEndsAt('');
      setAppliesTo('all');
      setSelectedProductIds([]);
      setActive(true);
    }
  }, [open, editing]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, productQuery]);

  const toggleProduct = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setError(null);
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) {
      setError('Please enter a discount code.');
      return;
    }
    if (type !== 'shipping') {
      const numVal = Number(value);
      if (!Number.isFinite(numVal) || numVal <= 0) {
        setError('Discount value must be greater than 0.');
        return;
      }
      if (type === 'percent' && numVal > 100) {
        setError('Percentage discount cannot exceed 100%.');
        return;
      }
    }
    if (startsAt && endsAt && endsAt < startsAt) {
      setError('End date must be on or after the start date.');
      return;
    }
    if (appliesTo === 'products' && selectedProductIds.length === 0) {
      setError('Select at least one product for this discount.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: cleanCode,
        description: description.trim(),
        type,
        value: type === 'shipping' ? 0 : Number(value),
        minSpend: minSpend ? Number(minSpend) : 0,
        limit: limit ? parseInt(limit, 10) : 0,
        startsAt,
        endsAt,
        appliesTo,
        productIds: appliesTo === 'products' ? selectedProductIds : [],
        active,
      };

      const url = editing ? `/api/admin/discounts/${editing.id}` : '/api/admin/discounts';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.discount) {
        throw new Error(data.error || 'Failed to save discount.');
      }
      onSaved(data.discount, Boolean(editing));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save discount.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `${at('Edit discount')} · ${editing.code}` : at('New discount')}
      subtitle={at('Saved to the database and active immediately at checkout.')}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            {at('Cancel')}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className={adminButton.primary}
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editing ? at('Save changes') : at('Create discount')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={at('Code')} required hint={at('Shoppers type this at checkout.')}>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s/g, ''))}
              placeholder="AUTUMN20"
              className={cn(adminInput, 'font-mono uppercase')}
            />
          </FormField>

          <FormField label={at('Description')} hint={at('Optional internal or promo note.')}>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="20% off selected gaming gear"
              className={adminInput}
            />
          </FormField>
        </div>

        <div>
          <p className="mb-1.5 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
            {at('Type')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(TYPE_META) as DbDiscountType[]).map((key) => {
              const meta = TYPE_META[key];
              const Icon = meta.icon;
              const isSelected = type === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-bold transition-colors',
                    isSelected
                      ? 'border-purple-600 bg-purple-50 text-purple-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {at(meta.label)}
                </button>
              );
            })}
          </div>
        </div>

        {type !== 'shipping' && (
          <FormField label={type === 'percent' ? at('Percentage off') : at('Amount off')} required>
            <div className="relative">
              <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[11px] font-black text-slate-400">
                {type === 'percent' ? '%' : currencySymbol}
              </span>
              <input
                value={value}
                onChange={(event) => setValue(event.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
                className={cn(adminInput, type === 'percent' ? 'ps-8' : 'ps-12')}
              />
            </div>
          </FormField>
        )}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={at('Minimum spend')} hint={at('Leave blank for none.')}>
            <input
              value={minSpend}
              onChange={(event) => setMinSpend(event.target.value.replace(/[^0-9.]/g, ''))}
              inputMode="decimal"
              placeholder="0"
              className={adminInput}
            />
          </FormField>
          <FormField label={at('Usage limit')} hint={at('Blank means unlimited.')}>
            <input
              value={limit}
              onChange={(event) => setLimit(event.target.value.replace(/[^0-9]/g, ''))}
              inputMode="numeric"
              placeholder="∞"
              className={adminInput}
            />
          </FormField>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={at('Starts')} hint={at('Blank = active immediately.')}>
            <input
              type="date"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className={adminInput}
            />
          </FormField>
          <FormField label={at('Ends')} hint={at('Blank = never expires.')}>
            <input
              type="date"
              value={endsAt}
              min={startsAt || undefined}
              onChange={(event) => setEndsAt(event.target.value)}
              className={adminInput}
            />
          </FormField>
        </div>

        {/* Product Scope */}
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11.5px] font-black uppercase tracking-wider text-slate-500">
            {at('Applies to')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAppliesTo('all')}
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                appliesTo === 'all'
                  ? 'border-purple-600 bg-purple-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-purple-200'
              )}
            >
              {at('All products')}
            </button>
            <button
              type="button"
              onClick={() => setAppliesTo('products')}
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                appliesTo === 'products'
                  ? 'border-purple-600 bg-purple-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-purple-200'
              )}
            >
              {at('Specific products')} ({selectedProductIds.length})
            </button>
          </div>

          {appliesTo === 'products' && (
            <div className="mt-2 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder={at('Search products to include…')}
                  className={cn(adminInput, 'bg-white ps-8 text-xs')}
                />
              </div>
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5">
                {filteredProducts.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">{at('No matching products.')}</p>
                ) : (
                  filteredProducts.map((product) => {
                    const checked = selectedProductIds.includes(product.id);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => toggleProduct(product.id)}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-xs transition-colors',
                          checked ? 'bg-purple-50 text-purple-900' : 'hover:bg-slate-50 text-slate-700'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            checked
                              ? 'border-purple-600 bg-purple-600 text-white'
                              : 'border-slate-300 bg-white'
                          )}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        {product.image && (
                          <img
                            src={product.image}
                            alt=""
                            className="h-7 w-7 shrink-0 rounded-md object-cover bg-slate-100"
                          />
                        )}
                        <span className="min-w-0 flex-1 truncate font-bold">{product.title}</span>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                          {formatCurrency(product.price)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <Toggle
          checked={active}
          onChange={setActive}
          label={at('Discount active')}
          description={at('Paused codes cannot be redeemed even within their date window.')}
        />
      </div>
    </Modal>
  );
}
