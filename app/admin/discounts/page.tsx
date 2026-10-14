'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useMemo, useState } from 'react';
import { Copy, Percent, Plus, Tag, Ticket, Truck } from 'lucide-react';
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
import { DISCOUNTS, type Discount, type DiscountType } from '@/lib/admin/data';
import { formatCurrency, formatDate, formatNumber, getCurrencySymbol } from '@/lib/format';
import { cn } from '@/lib/utils';

const TYPE_META: Record<DiscountType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  percent: { label: 'Percentage', icon: Percent },
  fixed: { label: 'Fixed amount', icon: Tag },
  shipping: { label: 'Free shipping', icon: Truck },
};

function discountValue(discount: Discount) {
  if (discount.type === 'percent') return `${discount.value}% off`;
  if (discount.type === 'fixed') return `${formatCurrency(discount.value)} off`;
  return 'Free shipping';
}

export default function AdminDiscountsPage() {
  const at = useAdminTranslation();
  /** Active flags can be toggled in-session; the dataset itself is static. */
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const [showInactive, setShowInactive] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const isActive = (discount: Discount) => overrides[discount.id] ?? discount.active;

  const rows = useMemo(
    () => DISCOUNTS.filter((discount) => showInactive || (overrides[discount.id] ?? discount.active)),
    [showInactive, overrides]
  );

  const activeCount = DISCOUNTS.filter(isActive).length;
  const redemptions = DISCOUNTS.reduce((sum, discount) => sum + discount.used, 0);
  const best = [...DISCOUNTS].sort((a, b) => b.used - a.used)[0];

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(null), 1_800);
    } catch {
      // Clipboard can be blocked by permissions; failing quietly is fine here.
      setCopied(null);
    }
  };

  const columns: Column<Discount>[] = [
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
                    {at("Copied")}</span>
                )}
              </span>
              <span className="block truncate text-[11px] text-slate-400">
                {discount.description}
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
      key: 'minSpend',
      header: 'Min spend',
      sortValue: (discount) => discount.minSpend,
      align: 'right',
      hideOnMobile: true,
      render: (discount) =>
        discount.minSpend > 0 ? formatCurrency(discount.minSpend) : <span className="text-slate-400">{at("None")}</span>,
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
      sortValue: (discount) => discount.endsAt,
      hideOnMobile: true,
      render: (discount) => (
        <span className="whitespace-nowrap text-[11.5px]">
          {formatDate(discount.startsAt)} → {formatDate(discount.endsAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (discount) => (isActive(discount) ? 1 : 0),
      align: 'right',
      render: (discount) => (
        <span className="flex items-center justify-end gap-2.5">
          <StatusBadge
            label={isActive(discount) ? at("Active") : at("Paused")}
            tone={isActive(discount) ? 'emerald' : 'slate'}
            dot
          />
          <Toggle
            checked={isActive(discount)}
            onChange={(next) =>
              setOverrides((current) => ({ ...current, [discount.id]: next }))
            }
          />
        </span>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Discounts")}
        subtitle={at("Coupon codes shoppers can enter at checkout, plus automatic shipping offers.")}
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className={adminButton.primary}>
            <Plus className="h-4 w-4" />
            {at("New discount")}</button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={at("Active codes")} value={formatNumber(activeCount)} hint={at("usable right now")} />
        <StatCard label={at("Redemptions")} value={formatNumber(redemptions)} hint={at("all time")} />
        <StatCard
          label={at("Most used")}
          value={best ? best.code : '—'}
          hint={best ? `${formatNumber(best.used)} redemptions` : undefined}
        />
        <StatCard
          label={at("Total codes")}
          value={formatNumber(DISCOUNTS.length)}
          hint={at("including expired")}
        />
      </div>

      <div className="mt-4">
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(discount) => discount.id}
          searchable={(discount) => `${discount.code} ${discount.description}`}
          searchPlaceholder={at("Search codes…")}
          initialSort={{ key: 'used', dir: 'desc' }}
          empty={
            <EmptyState
              icon={Ticket}
              title={at("No discounts match")}
              body={at("Clear the search, or create a new code.")}
              action={
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className={adminButton.primary}
                >
                  <Plus className="h-4 w-4" />
                  {at("New discount")}</button>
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
              {at("Show paused")}</label>
          }
          mobileRow={(discount) => {
            const Icon = TYPE_META[discount.type].icon;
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
                      <StatusBadge
                        label={isActive(discount) ? at("Active") : at("Paused")}
                        tone={isActive(discount) ? 'emerald' : 'slate'}
                      />
                    </span>
                    <span className="mt-0.5 block text-[11.5px] font-medium text-slate-400">
                      {discount.description}
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span className="text-[12px] font-bold text-slate-700">
                    {discountValue(discount)}
                    {discount.minSpend > 0 && (
                      <span className="font-medium text-slate-400">
                        {' '}
                        {at("over")}{formatCurrency(discount.minSpend)}
                      </span>
                    )}
                  </span>
                  <span className="text-[11.5px] font-bold text-slate-400">
                    {formatNumber(discount.used)} {at("used")}</span>
                </div>
              </div>
            );
          }}
        />
      </div>

      <NewDiscountModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}

function NewDiscountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const at = useAdminTranslation();
  const [type, setType] = useState<DiscountType>('percent');
  const [code, setCode] = useState('');
  const [value, setValue] = useState('10');
  const [minSpend, setMinSpend] = useState('');
  const [limit, setLimit] = useState('');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={at("New discount")}
      subtitle={at("Demo only — codes are not persisted.")}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            {at("Cancel")}</button>
          <button type="button" onClick={onClose} className={adminButton.primary}>
            {at("Create discount")}</button>
        </>
      }
    >
      <div className="space-y-3.5">
        <FormField label={at("Code")} required hint={at("Shoppers type this at checkout.")}>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s/g, ''))}
            placeholder={at("AUTUMN20")}
            className={cn(adminInput, 'font-mono')}
          />
        </FormField>

        <div>
          <p className="mb-1.5 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
            {at("Type")}</p>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(TYPE_META) as DiscountType[]).map((key) => {
              const meta = TYPE_META[key];
              const Icon = meta.icon;
              const active = type === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-bold transition-colors',
                    active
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
          <FormField label={type === 'percent' ? at("Percentage off") : at("Amount off")} required>
            <div className="relative">
              <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                {type === 'percent' ? '%' : getCurrencySymbol()}
              </span>
              <input
                value={value}
                onChange={(event) => setValue(event.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
                className={cn(adminInput, 'ps-8')}
              />
            </div>
          </FormField>
        )}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={at("Minimum spend")} hint={at("Leave blank for none.")}>
            <input
              value={minSpend}
              onChange={(event) => setMinSpend(event.target.value.replace(/[^0-9.]/g, ''))}
              inputMode="decimal"
              placeholder={at("0")}
              className={adminInput}
            />
          </FormField>
          <FormField label={at("Usage limit")} hint={at("Blank means unlimited.")}>
            <input
              value={limit}
              onChange={(event) => setLimit(event.target.value.replace(/[^0-9]/g, ''))}
              inputMode="numeric"
              placeholder={at("∞")}
              className={adminInput}
            />
          </FormField>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={at("Starts")}>
            <input type="date" className={adminInput} />
          </FormField>
          <FormField label={at("Ends")}>
            <input type="date" className={adminInput} />
          </FormField>
        </div>
      </div>
    </Modal>
  );
}
