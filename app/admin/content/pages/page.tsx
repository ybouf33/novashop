'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  FileText,
  Globe,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminCard,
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
import { SITE_PAGES, type PageKind, type SitePage } from '@/lib/site-pages';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

const KIND_META: Record<PageKind, { label: string; tone: BadgeTone }> = {
  commerce: { label: 'Commerce', tone: 'emerald' },
  informational: { label: 'Informational', tone: 'sky' },
  support: { label: 'Support', tone: 'purple' },
  legal: { label: 'Legal', tone: 'slate' },
  account: { label: 'Account', tone: 'amber' },
};

const FILTERS: { key: PageKind | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'commerce', label: 'Commerce' },
  { key: 'informational', label: 'Informational' },
  { key: 'support', label: 'Support' },
  { key: 'legal', label: 'Legal' },
  { key: 'account', label: 'Account' },
];

export default function AdminContentPagesPage() {
  const [kind, setKind] = useState<PageKind | 'all'>('all');
  const [indexing, setIndexing] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<SitePage | null>(null);

  const indexableOf = (page: SitePage) => indexing[page.path] ?? page.indexable;

  const rows = useMemo(
    () => (kind === 'all' ? SITE_PAGES : SITE_PAGES.filter((page) => page.kind === kind)),
    [kind]
  );

  const indexedCount = SITE_PAGES.filter(indexableOf).length;

  const columns: Column<SitePage>[] = [
    {
      key: 'title',
      header: 'Page',
      sortValue: (page) => page.title,
      render: (page) => (
        <span className="min-w-0">
          <span className="block truncate font-bold text-slate-900">{page.title}</span>
          <span className="block truncate font-mono text-[11px] text-slate-400">{page.path}</span>
        </span>
      ),
    },
    {
      key: 'kind',
      header: 'Type',
      sortValue: (page) => page.kind,
      render: (page) => {
        const meta = KIND_META[page.kind];
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      key: 'note',
      header: 'Summary',
      sortValue: (page) => page.note,
      hideOnMobile: true,
      render: (page) => <span className="text-[11.5px]">{page.note}</span>,
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      sortValue: (page) => page.updatedAt,
      hideOnMobile: true,
      render: (page) => page.updatedAt,
    },
    {
      key: 'indexable',
      header: 'Indexing',
      sortValue: (page) => (indexableOf(page) ? 1 : 0),
      render: (page) => (
        <span className="flex items-center gap-2.5">
          <Toggle
            checked={indexableOf(page)}
            onChange={(next) => setIndexing((current) => ({ ...current, [page.path]: next }))}
          />
          <span
            className={cn(
              'text-[11px] font-bold',
              indexableOf(page) ? 'text-emerald-600' : 'text-slate-400'
            )}
          >
            {indexableOf(page) ? 'Indexed' : 'noindex'}
          </span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (page) => (
        <span className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setEditing(page)}
            aria-label={`Edit SEO for ${page.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <Link
            href={page.path}
            aria-label={`Open ${page.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Pages"
        subtitle="Every storefront route, its indexing rule and its SEO metadata."
        actions={
          <button type="button" className={adminButton.primary}>
            <Plus className="h-4 w-4" />
            New page
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pages" value={formatNumber(SITE_PAGES.length)} hint="live routes" />
        <StatCard label="Indexable" value={formatNumber(indexedCount)} hint="listed in the sitemap" />
        <StatCard
          label="Excluded"
          value={formatNumber(SITE_PAGES.length - indexedCount)}
          hint="noindex, e.g. bag and checkout"
        />
        <StatCard
          label="Legal pages"
          value={formatNumber(SITE_PAGES.filter((page) => page.kind === 'legal').length)}
          hint="reviewed August 2026"
        />
      </div>

      <div className="-mx-4 mt-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => setKind(filter.key)}
            aria-pressed={kind === filter.key}
            className={cn(
              'min-h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              kind === filter.key
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(page) => page.path}
        searchable={(page) => `${page.title} ${page.path} ${page.note}`}
        searchPlaceholder="Search pages…"
        pageSize={16}
        initialSort={{ key: 'title', dir: 'asc' }}
        empty={<EmptyState icon={FileText} title="No pages match" body="Clear the search to see them all." />}
        mobileRow={(page) => {
          const meta = KIND_META[page.kind];
          return (
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-black text-slate-900">
                    {page.title}
                  </span>
                  <span className="block truncate font-mono text-[11px] font-medium text-slate-400">
                    {page.path}
                  </span>
                </span>
                <StatusBadge label={meta.label} tone={meta.tone} />
              </div>
              <p className="mt-1.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
                {page.note}
              </p>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <span
                  className={cn(
                    'flex items-center gap-1.5 text-[11.5px] font-bold',
                    indexableOf(page) ? 'text-emerald-600' : 'text-slate-400'
                  )}
                >
                  <Globe className="h-3.5 w-3.5" />
                  {indexableOf(page) ? 'Indexed' : 'noindex'}
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  Updated {page.updatedAt}
                </span>
              </div>
            </div>
          );
        }}
      />

      <AdminCard title="How indexing is enforced" className="mt-3">
        <ul className="space-y-2.5">
          <InfoRow
            icon={Search}
            title="robots.txt and the sitemap"
            body="Both are generated from lib/site-pages.ts — the same list shown above — and served at /robots.txt and /sitemap.xml."
          />
          <InfoRow
            icon={ShieldCheck}
            title="Per-page robots metadata"
            body="Account, checkout and admin routes also export robots: { index: false } directly, which wins over anything set here."
          />
          <InfoRow
            icon={Globe}
            title="Toggles here are session-local"
            body="Flipping indexing updates this screen only. The generated feed reads the module, so a real change means editing lib/site-pages.ts."
          />
        </ul>
      </AdminCard>

      <Modal
        open={editing != null}
        onClose={() => setEditing(null)}
        title={editing ? `SEO — ${editing.title}` : 'SEO'}
        subtitle={editing ? editing.path : undefined}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className={adminButton.secondary}>
              Cancel
            </button>
            <button type="button" onClick={() => setEditing(null)} className={adminButton.primary}>
              Save
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormField label="Meta title" hint="Aim for 50–60 characters.">
            <input
              defaultValue={editing ? `${editing.title} — VegasTech` : ''}
              className={adminInput}
            />
          </FormField>
          <FormField label="Meta description" hint="Aim for 140–160 characters.">
            <textarea
              defaultValue={editing?.note ?? ''}
              rows={3}
              className={cn(adminInput, 'min-h-20 resize-y py-2.5 leading-relaxed')}
            />
          </FormField>
          <FormField label="Canonical URL">
            <input
              defaultValue={editing ? `https://novashop.example${editing.path}` : ''}
              className={adminInput}
            />
          </FormField>
          <FormField label="Open Graph image">
            <input placeholder="https://…" className={adminInput} />
          </FormField>
        </div>
      </Modal>
    </>
  );
}

function InfoRow({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-black text-slate-900">{title}</span>
        <span className="block text-[11.5px] font-medium leading-relaxed text-slate-400">
          {body}
        </span>
      </span>
    </li>
  );
}
