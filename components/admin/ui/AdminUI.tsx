'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * Admin UI primitives. Deliberately separate from `components/ui/**`: the admin
 * panel has its own visual language (dense, slate-on-white, 2xl radii) and
 * sharing components with the storefront would drag one design into the other.
 */

import React, { useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Inbox,
  type LucideIcon,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatDelta } from '@/lib/format';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------ page header -- */

export function AdminPageHeader({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const at = useAdminTranslation();
  return (
    <div className="mb-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">{at(title)}</h1>
          {subtitle && (
            <p className="mt-1 text-[13px] font-medium leading-relaxed text-slate-500">{at(subtitle)}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------- surfaces -- */

export function AdminCard({
  title,
  subtitle,
  actions,
  className,
  bodyClassName,
  children,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  const at = useAdminTranslation();
  return (
    <section className={cn('rounded-2xl border border-slate-200/70 bg-white', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[13.5px] font-black tracking-tight text-slate-900">{at(title)}</h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[11.5px] font-medium text-slate-400">{at(subtitle)}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------- stat card -- */

export function StatCard({
  label,
  value,
  delta,
  hint,
  icon: Icon,
  tone,
  /** Some metrics improve as they fall (refunds, abandonment). */
  invertDelta = false,
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  icon?: LucideIcon;
  tone?: BadgeTone;
  invertDelta?: boolean;
}) {
  const at = useAdminTranslation();
  const good = delta === undefined ? true : invertDelta ? delta <= 0 : delta >= 0;
  const Trend = (delta ?? 0) >= 0 ? TrendingUp : TrendingDown;

  const valueColor = tone
    ? {
        amber: 'text-amber-600',
        sky: 'text-sky-600',
        emerald: 'text-emerald-600',
        rose: 'text-rose-600',
        slate: 'text-slate-600',
        purple: 'text-purple-600',
      }[tone]
    : 'text-slate-900';

  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11.5px] font-black uppercase tracking-wider text-slate-400">{at(label)}</p>
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className={cn("mt-2 text-[22px] font-black leading-none tracking-tight", valueColor)}>
        {value}
      </p>
      <div className="mt-2 flex items-center gap-2">
        {delta !== undefined && (
          <span
            className={cn(
              'flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10.5px] font-black',
              good ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            )}
          >
            <Trend className="h-3 w-3" />
            {formatDelta(delta)}
          </span>
        )}
        {hint && <span className="truncate text-[11px] font-medium text-slate-400">{at(hint)}</span>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- status badge -- */

export type BadgeTone = 'amber' | 'sky' | 'emerald' | 'rose' | 'slate' | 'purple';

const TONE_CLASS: Record<BadgeTone, string> = {
  amber: 'bg-amber-50 text-amber-700',
  sky: 'bg-sky-50 text-sky-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
  slate: 'bg-slate-100 text-slate-600',
  purple: 'bg-purple-50 text-purple-700',
};

export function StatusBadge({
  label,
  tone = 'slate',
  dot = false,
  className,
}: {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  const at = useAdminTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-black capitalize',
        TONE_CLASS[tone],
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {at(label)}
    </span>
  );
}

/* --------------------------------------------------------------- buttons -- */

export const adminButton = {
  primary:
    'flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700 disabled:opacity-60',
  secondary:
    'flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[12.5px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 disabled:opacity-60',
  ghost:
    'flex min-h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[12.5px] font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900',
  danger:
    'flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 text-[12.5px] font-bold text-rose-600 transition-colors hover:bg-rose-50',
};

/* ---------------------------------------------------------------- toggle -- */

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}) {
  const at = useAdminTranslation();
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={at(label)}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-purple-600' : 'bg-slate-200'
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 start-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
          checked && 'translate-x-5'
        )}
      />
    </button>
  );

  if (!label) return control;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[12.5px] font-bold text-slate-900">{at(label)}</p>
        {description && (
          <p className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
            {at(description)}
          </p>
        )}
      </div>
      {control}
    </div>
  );
}

/* ------------------------------------------------------------ form field -- */

export const adminInput =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-300 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-50';

export function FormField({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  const at = useAdminTranslation();
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline gap-1 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
        {at(label)}
        {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-[11px] font-bold text-rose-600">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-[11px] font-medium text-slate-400">{at(hint)}</span>
      )}
    </label>
  );
}

/* ----------------------------------------------------------------- modal -- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  width?: string;
}) {
  const at = useAdminTranslation();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label={at("Close dialog")}
        onClick={onClose}
        className="animate-in fade-in absolute inset-0 bg-slate-900/50 duration-150"
      />
      {/* Bottom sheet on phones, centred dialog from `sm` up. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={at(title)}
        className={cn(
          'animate-in slide-in-from-bottom-4 fade-in relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white duration-200 sm:rounded-3xl',
          width
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[15px] font-black tracking-tight text-slate-900">{at(title)}</h2>
            {subtitle && (
              <p className="mt-0.5 text-[12px] font-medium text-slate-400">{at(subtitle)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={at("Close")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- empty state -- */

export function EmptyState({
  title,
  body,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  body?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
}) {
  const at = useAdminTranslation();
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50">
        <Icon className="h-6 w-6 text-slate-300" />
      </div>
      <h3 className="mt-4 text-[14.5px] font-black tracking-tight text-slate-900">{at(title)}</h3>
      {body && (
        <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] font-medium leading-relaxed text-slate-400">
          {at(body)}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ data table -- */

export interface Column<T> {
  key: string;
  header: string;
  /** Omit to make a column display-only. */
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  className?: string;
  /** Hidden below `sm` — used to keep phone tables to the essentials. */
  hideOnMobile?: boolean;
  align?: 'right';
}

export interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  /** Fields concatenated for the search box. Omit to hide search. */
  searchable?: (row: T) => string;
  searchPlaceholder?: string;
  pageSize?: number;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  /** Rendered as the whole row on phones; the table is `hidden sm:table`. */
  mobileRow?: (row: T) => React.ReactNode;
  href?: (row: T) => string;
  toolbar?: React.ReactNode;
  empty?: React.ReactNode;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchable,
  searchPlaceholder = 'Search…',
  pageSize = 10,
  initialSort,
  mobileRow,
  href,
  toolbar,
  empty,
}: DataTableProps<T>) {
  const at = useAdminTranslation();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(1);
  const searchId = useId();

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle || !searchable) return rows;
    return rows.filter((row) => searchable(row).toLowerCase().includes(needle));
  }, [rows, query, searchable]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const column = columns.find((c) => c.key === sort.key);
    if (!column?.sortValue) return filtered;
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const left = column.sortValue!(a);
      const right = column.sortValue!(b);
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor;
      return String(left).localeCompare(String(right)) * factor;
    });
  }, [filtered, sort, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  // Filtering can shrink the list under the current page; clamp instead of
  // resetting so sorting a page you are already on keeps you there.
  const current = Math.min(page, pageCount);
  const visible = sorted.slice((current - 1) * pageSize, current * pageSize);

  const toggleSort = (key: string) => {
    setSort((existing) =>
      existing?.key === key
        ? { key, dir: existing.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
    setPage(1);
  };

  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white">
      {(searchable || toolbar) && (
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          {searchable && (
            <div className="relative sm:max-w-xs sm:flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id={searchId}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder={at(searchPlaceholder)}
                aria-label={at(searchPlaceholder)}
                className={cn(adminInput, 'ps-9')}
              />
            </div>
          )}
          {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
        </div>
      )}

      {visible.length === 0 ? (
        empty ?? <EmptyState title={at("Nothing to show")} body={at("Try a different search or filter.")} />
      ) : (
        <>
          {/* Phones get stacked cards; a 7-column table cannot be made usable at 375px. */}
          {mobileRow && (
            <ul className="divide-y divide-slate-100 sm:hidden">
              {visible.map((row) => {
                const content = <div className="px-4 py-3.5">{mobileRow(row)}</div>;
                return (
                  <li key={rowKey(row)}>
                    {href ? (
                      <Link href={href(row)} className="block transition-colors hover:bg-slate-50">
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className={cn('overflow-x-auto', mobileRow && 'hidden sm:block')}>
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={cn(
                        'px-4 py-2.5 text-start text-[10.5px] font-black uppercase tracking-wider text-slate-400',
                        column.align === 'right' && 'text-end',
                        column.hideOnMobile && 'hidden md:table-cell'
                      )}
                    >
                      {column.sortValue ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(column.key)}
                          className={cn(
                            'inline-flex items-center gap-1 transition-colors hover:text-slate-700',
                            column.align === 'right' && 'flex-row-reverse'
                          )}
                        >
                          {at(column.header)}
                          {sort?.key === column.key &&
                            (sort.dir === 'asc' ? (
                              <ArrowUp className="h-3 w-3" />
                            ) : (
                              <ArrowDown className="h-3 w-3" />
                            ))}
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((row) => (
                  <tr key={rowKey(row)} className="transition-colors hover:bg-slate-50/70">
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          'px-4 py-3 align-middle text-[12.5px] font-medium text-slate-600',
                          column.align === 'right' && 'text-end',
                          column.hideOnMobile && 'hidden md:table-cell',
                          column.className
                        )}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pageCount > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
          <p className="text-[11.5px] font-bold text-slate-400">
            {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, sorted.length)} {" " + at("of")}{' '}
            {sorted.length}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
              aria-label={at("Previous page")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:text-purple-600 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1 text-[11.5px] font-black text-slate-600">
              {current} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current === pageCount}
              aria-label={at("Next page")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:text-purple-600 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
