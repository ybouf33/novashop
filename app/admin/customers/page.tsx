'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Loader2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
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
  adminButton,
  adminInput,
  type BadgeTone,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CustomerTier } from '@/lib/admin/data';

interface DbCustomer {
  id: number;
  name: string;
  email: string;
  phone: string;
  location: string;
  initials: string;
  avatar: string;
  tier: CustomerTier | string;
  orders: number;
  spent: number;
  joinedAt: string;
  lastOrderAt: string | null;
  isVerified: boolean;
}

const TIER_META: Record<string, { label: string; tone: BadgeTone }> = {
  vip: { label: 'VIP', tone: 'purple' },
  returning: { label: 'Returning', tone: 'sky' },
  new: { label: 'New', tone: 'emerald' },
};

const FILTERS: { key: CustomerTier | 'all'; label: string }[] = [
  { key: 'all', label: 'All Customers' },
  { key: 'vip', label: 'VIP' },
  { key: 'returning', label: 'Returning' },
  { key: 'new', label: 'New' },
];

export default function AdminCustomersPage() {
  const at = useAdminTranslation();
  const [customers, setCustomers] = useState<DbCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState<CustomerTier | 'all'>('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<DbCustomer | null>(null);
  const [deleteCustomer, setDeleteCustomer] = useState<DbCustomer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // New Customer Form State
  const [newForm, setNewForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    tier: 'new' as CustomerTier,
    password: '',
  });

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/customers', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load customers');
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load customers from database');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const counts = useMemo(() => {
    const base: Record<string, number> = {
      all: customers.length,
      vip: 0,
      returning: 0,
      new: 0,
    };
    customers.forEach((c) => {
      const t = c.tier || 'new';
      if (base[t] !== undefined) base[t] += 1;
      else base.new += 1;
    });
    return base;
  }, [customers]);

  const filteredRows = useMemo(() => {
    let result = customers;
    if (tier !== 'all') {
      result = result.filter((c) => (c.tier || 'new') === tier);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.phone && c.phone.toLowerCase().includes(q)) ||
          (c.location && c.location.toLowerCase().includes(q))
      );
    }
    return result;
  }, [customers, tier, query]);

  const lifetimeSpent = useMemo(
    () => customers.reduce((sum, c) => sum + (c.spent || 0), 0),
    [customers]
  );
  const totalOrders = useMemo(
    () => customers.reduce((sum, c) => sum + (c.orders || 0), 0),
    [customers]
  );
  const avgSpend = useMemo(
    () => (customers.length > 0 ? lifetimeSpent / customers.length : 0),
    [customers, lifetimeSpent]
  );

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create customer');

      setCreateOpen(false);
      setNewForm({
        name: '',
        email: '',
        phone: '',
        location: '',
        tier: 'new',
        password: '',
      });
      setSuccess('Customer account created successfully.');
      setTimeout(() => setSuccess(null), 4000);
      await loadCustomers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCustomer) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/customers/${editCustomer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editCustomer.name,
          email: editCustomer.email,
          phone: editCustomer.phone,
          location: editCustomer.location,
          tier: editCustomer.tier,
          isVerified: editCustomer.isVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update customer');

      setEditCustomer(null);
      setSuccess('Customer updated successfully.');
      setTimeout(() => setSuccess(null), 4000);
      await loadCustomers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!deleteCustomer) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/customers/${deleteCustomer.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete customer');

      setDeleteCustomer(null);
      setSuccess('Customer removed successfully.');
      setTimeout(() => setSuccess(null), 4000);
      await loadCustomers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCSV = () => {
    if (customers.length === 0) return;
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Location', 'Tier', 'Orders', 'Spent', 'JoinedAt'];
    const rows = customers.map((c) => [
      c.id,
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.email}"`,
      `"${c.phone || ''}"`,
      `"${c.location || ''}"`,
      c.tier || 'new',
      c.orders || 0,
      c.spent || 0,
      c.joinedAt,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `novashop-customers-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: Column<DbCustomer>[] = [
    {
      key: 'name',
      header: 'Customer',
      sortValue: (c) => c.name,
      render: (c) => (
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[11px] font-black text-purple-700">
            {c.initials || c.name.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <Link
              href={`/admin/customers/${c.id}`}
              className="block truncate font-bold text-slate-900 hover:text-purple-600"
            >
              {c.name}
            </Link>
            <span className="block truncate text-[11px] text-slate-400">{c.email}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'location',
      header: 'Location / Phone',
      sortValue: (c) => c.location,
      hideOnMobile: true,
      render: (c) => (
        <div>
          <span className="block text-xs font-medium text-slate-700">{c.location || '—'}</span>
          {c.phone && <span className="block text-[10.5px] text-slate-400">{c.phone}</span>}
        </div>
      ),
    },
    {
      key: 'tier',
      header: 'Tier',
      sortValue: (c) => c.tier,
      render: (c) => {
        const meta = TIER_META[c.tier] || { label: c.tier || 'New', tone: 'emerald' };
        return <StatusBadge label={at(meta.label)} tone={meta.tone} dot />;
      },
    },
    {
      key: 'orders',
      header: 'Orders',
      sortValue: (c) => c.orders,
      align: 'right',
      render: (c) => <span className="font-bold text-slate-700">{c.orders || 0}</span>,
    },
    {
      key: 'spent',
      header: 'Lifetime value',
      sortValue: (c) => c.spent,
      align: 'right',
      render: (c) => (
        <span className="font-black text-slate-900">{formatCurrency(c.spent || 0)}</span>
      ),
    },
    {
      key: 'joinedAt',
      header: 'Joined',
      sortValue: (c) => c.joinedAt,
      align: 'right',
      hideOnMobile: true,
      render: (c) => formatDate(c.joinedAt),
    },
    {
      key: 'actions' as any,
      header: '',
      align: 'right',
      render: (c) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setEditCustomer(c)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-purple-50 hover:text-purple-600"
            title={at("Edit customer")}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteCustomer(c)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            title={at("Delete customer")}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Customers")}
        subtitle={`${customers.length} registered customer accounts in database, ${formatNumber(totalOrders)} orders placed.`}
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={customers.length === 0}
              className={adminButton.secondary}
            >
              <Download className="h-4 w-4" />
              {at("Export CSV")}</button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className={adminButton.primary}
            >
              <UserPlus className="h-4 w-4" />
              {at("Add customer")}</button>
          </>
        }
      />

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <UserCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          {success}
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={at("Total customers")}
          value={formatNumber(customers.length)}
          hint={`${counts.vip || 0} VIP shoppers`}
        />
        <StatCard
          label={at("Lifetime spend")}
          value={formatCurrency(lifetimeSpent)}
          hint={at("Across all database accounts")}
        />
        <StatCard
          label={at("Completed orders")}
          value={formatNumber(totalOrders)}
          hint={at("From registered customers")}
        />
        <StatCard
          label={at("Avg. customer value")}
          value={formatCurrency(avgSpend)}
          hint={at("Lifetime value ÷ customers")}
        />
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Tier filter tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
          {FILTERS.map((f) => {
            const count = counts[f.key] ?? 0;
            const active = tier === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setTier(f.key)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                  active
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                <span>{at(f.label)}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] font-black',
                    active ? 'bg-purple-800/60 text-white' : 'bg-slate-200 text-slate-700'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder={at("Search customers…")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(adminInput, 'ps-9 text-xs')}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-3xl border border-slate-100 bg-white">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : filteredRows.length > 0 ? (
          <DataTable
            rows={filteredRows}
            columns={columns}
            rowKey={(c) => c.id}
            initialSort={{ key: 'spent', dir: 'desc' }}
          />
        ) : (
          <EmptyState
            icon={Users}
            title={at("No customers found")}
            body={
              query
                ? `No customer matching "${query}". Try another search term.`
                : at("No customer accounts registered yet in this category.")
            }
          />
        )}
      </div>

      {/* Add Customer Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={at("Add New Customer")}
        subtitle={at("Create a customer account directly in the database.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleCreateCustomer}
              disabled={busy}
              className={adminButton.primary}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {at("Create customer")}</button>
          </>
        }
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3.5">
          <FormField label={at("Full Name")}>
            <input
              required
              placeholder={at("Jane Doe")}
              value={newForm.name}
              onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
              className={adminInput}
            />
          </FormField>
          <FormField label={at("Email Address")}>
            <input
              type="email"
              required
              placeholder={at("jane@example.com")}
              value={newForm.email}
              onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
              className={adminInput}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={at("Phone Number")}>
              <input
                type="tel"
                placeholder={at("+1 (555) 000-0000")}
                value={newForm.phone}
                onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
                className={adminInput}
              />
            </FormField>
            <FormField label={at("Location / City")}>
              <input
                placeholder={at("New York, NY")}
                value={newForm.location}
                onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
                className={adminInput}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={at("Initial Tier")}>
              <select
                value={newForm.tier}
                onChange={(e) => setNewForm({ ...newForm, tier: e.target.value as CustomerTier })}
                className={adminInput}
              >
                <option value="new">{at("New")}</option>
                <option value="returning">{at("Returning")}</option>
                <option value="vip">{at("VIP")}</option>
              </select>
            </FormField>
            <FormField label={at("Temporary Password")} hint={at("Optional, default provided.")}>
              <input
                type="password"
                placeholder={at("NovaCustomer123!")}
                value={newForm.password}
                onChange={(e) => setNewForm({ ...newForm, password: e.target.value })}
                className={adminInput}
              />
            </FormField>
          </div>
        </form>
      </Modal>

      {/* Quick Edit Customer Modal */}
      <Modal
        open={editCustomer != null}
        onClose={() => setEditCustomer(null)}
        title={editCustomer ? `Edit ${editCustomer.name}` : at("Edit Customer")}
        subtitle={at("Update customer profile information and tier.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditCustomer(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleUpdateCustomer}
              disabled={busy}
              className={adminButton.primary}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {at("Save changes")}</button>
          </>
        }
      >
        {editCustomer && (
          <form onSubmit={handleUpdateCustomer} className="space-y-3.5">
            <FormField label={at("Full Name")}>
              <input
                required
                value={editCustomer.name}
                onChange={(e) => setEditCustomer({ ...editCustomer, name: e.target.value })}
                className={adminInput}
              />
            </FormField>
            <FormField label={at("Email Address")}>
              <input
                type="email"
                required
                value={editCustomer.email}
                onChange={(e) => setEditCustomer({ ...editCustomer, email: e.target.value })}
                className={adminInput}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label={at("Phone Number")}>
                <input
                  type="tel"
                  value={editCustomer.phone || ''}
                  onChange={(e) => setEditCustomer({ ...editCustomer, phone: e.target.value })}
                  placeholder={at("+1 (555) 000-0000")}
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Location / City")}>
                <input
                  value={editCustomer.location || ''}
                  onChange={(e) => setEditCustomer({ ...editCustomer, location: e.target.value })}
                  placeholder={at("San Francisco, CA")}
                  className={adminInput}
                />
              </FormField>
            </div>
            <FormField label={at("Customer Tier")}>
              <select
                value={editCustomer.tier}
                onChange={(e) =>
                  setEditCustomer({ ...editCustomer, tier: e.target.value as CustomerTier })
                }
                className={adminInput}
              >
                <option value="new">{at("New")}</option>
                <option value="returning">{at("Returning")}</option>
                <option value="vip">{at("VIP")}</option>
              </select>
            </FormField>
          </form>
        )}
      </Modal>

      {/* Delete Customer Confirmation Modal */}
      <Modal
        open={deleteCustomer != null}
        onClose={() => setDeleteCustomer(null)}
        title={deleteCustomer ? `Delete ${deleteCustomer.name}?` : at("Delete Customer")}
        subtitle={at("This action will permanently delete this customer account from the database.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteCustomer(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleDeleteCustomer}
              disabled={busy}
              className={adminButton.danger}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {at("Delete customer")}</button>
          </>
        }
      >
        <p className="text-xs font-medium text-slate-600">
          {at("Are you sure you want to delete")}<strong className="text-slate-900">{deleteCustomer?.email}</strong>{at("? All customer data and authentication sessions will be removed permanently.")}</p>
      </Modal>
    </>
  );
}
