'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Ban,
  Calendar,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  EmptyState,
  FormField,
  Modal,
  StatCard,
  StatusBadge,
  adminButton,
  adminInput,
  type BadgeTone,
} from '@/components/admin/ui/AdminUI';
import { Sparkline } from '@/components/admin/charts/Charts';
import type { Customer, CustomerTier, Review } from '@/lib/admin/data';
import { ORDER_STATUS_META, orderItemCount, type Order } from '@/lib/orders';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

const TIER_META: Record<CustomerTier, { label: string; tone: BadgeTone }> = {
  vip: { label: 'VIP', tone: 'purple' },
  returning: { label: 'Returning', tone: 'sky' },
  new: { label: 'New', tone: 'emerald' },
};

interface AdminCustomerDetailProps {
  customer: Customer & { phone?: string; isVerified?: boolean };
  orders: Order[];
  reviews: Review[];
}

export function AdminCustomerDetail({
  customer: initialCustomer,
  orders,
  reviews,
}: AdminCustomerDetailProps) {
  const at = useAdminTranslation();
  const router = useRouter();
  const [customer, setCustomer] = useState(initialCustomer);
  const [emailOpen, setEmailOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Edit draft form state
  const [draft, setDraft] = useState({
    name: customer.name,
    email: customer.email,
    phone: customer.phone || '',
    location: customer.location || '',
    tier: customer.tier,
    isVerified: Boolean(customer.isVerified),
  });

  const tierKey = (customer.tier as CustomerTier) in TIER_META ? (customer.tier as CustomerTier) : 'new';
  const meta = TIER_META[tierKey] || { label: customer.tier, tone: 'slate' };

  const spendFromOrders = orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrdersCount = Math.max(customer.orders, orders.length);
  const totalSpent = Math.max(customer.spent, spendFromOrders);
  const averageOrder = totalOrdersCount > 0 ? totalSpent / totalOrdersCount : 0;

  const trend = Array.from({ length: 8 }, (_, index) => {
    const base = totalSpent / 8;
    return Math.round(base * (0.6 + ((index * 7) % 9) / 10));
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update customer');

      setCustomer((prev) => ({
        ...prev,
        name: draft.name,
        email: draft.email,
        phone: draft.phone,
        location: draft.location,
        tier: draft.tier,
        isVerified: draft.isVerified,
      }));
      setEditOpen(false);
      setMessage({ type: 'success', text: 'Customer details updated successfully.' });
      router.refresh();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCustomer = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete customer');

      router.push('/admin/customers');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
      setDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link
        href="/admin/customers"
        className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {at("All customers")}</Link>

      <AdminPageHeader
        title={customer.name}
        subtitle={`${customer.location || 'No location set'} · joined ${formatDate(customer.joinedAt)}`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className={adminButton.secondary}
            >
              <Pencil className="h-4 w-4" />
              {at("Edit details")}</button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className={adminButton.danger}
            >
              <Trash2 className="h-4 w-4" />
              {at("Delete")}</button>
            <button
              type="button"
              onClick={() => setEmailOpen(true)}
              className={adminButton.primary}
            >
              <Mail className="h-4 w-4" />
              {at("Email")}</button>
          </>
        }
      />

      {message && (
        <div
          className={cn(
            'mb-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold',
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          )}
        >
          {message.text}
        </div>
      )}

      {blocked && (
        <p className="animate-in fade-in mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-bold text-rose-700 duration-150">
          {at("Blocked for this session. A blocked account cannot sign in or check out.")}</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={at("Lifetime value")}
          value={formatCurrency(totalSpent)}
          hint={at("all completed orders")}
        />
        <StatCard label={at("Orders")} value={formatNumber(totalOrdersCount)} hint={at("since joining")} />
        <StatCard label={at("Average order")} value={formatCurrency(averageOrder)} hint={at("spend ÷ orders")} />
        <StatCard
          label={at("Last order")}
          value={formatDate(customer.lastOrderAt)}
          hint={orders.length > 0 ? orders[0].id : at("no orders recorded yet")}
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <AdminCard
            title={at("Order history")}
            subtitle={
              orders.length > 0
                ? `${orders.length} matching ${orders.length === 1 ? 'order' : 'orders'} · ${formatCurrency(spendFromOrders)}`
                : undefined
            }
            bodyClassName={orders.length > 0 ? 'p-0' : undefined}
          >
            {orders.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status] || {
                    label: order.status,
                    tone: 'slate',
                  };
                  return (
                    <li key={order.id}>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50 sm:px-5"
                      >
                        <span className="flex -space-x-2">
                          {order.items.slice(0, 3).map((item, idx) => (
                            <img
                              key={`${item.productId}-${idx}`}
                              src={item.image}
                              alt=""
                              className="h-8 w-8 rounded-lg border-2 border-white bg-slate-50 object-cover"
                            />
                          ))}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-[12.5px] font-black text-slate-900">
                              {order.id}
                            </span>
                            <StatusBadge label={statusMeta.label} tone={statusMeta.tone as BadgeTone} />
                          </span>
                          <span className="mt-0.5 block text-[11.5px] font-medium text-slate-400">
                            {formatDate(order.placedAt)} · {orderItemCount(order)} {at("items")}</span>
                        </span>
                        <span className="shrink-0 text-[12.5px] font-black text-slate-900">
                          {formatCurrency(order.total)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={ShoppingBag}
                title={at("No orders yet")}
                body={`${customer.name} hasn't placed any orders in the store yet.`}
              />
            )}
          </AdminCard>

          <AdminCard title={at("Reviews left")} subtitle={`${reviews.length} in total`}>
            {reviews.length > 0 ? (
              <ul className="space-y-3">
                {reviews.map((review) => (
                  <li key={review.id} className="rounded-2xl bg-slate-50 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-black text-slate-900">
                          {review.title}
                        </p>
                        <p className="text-[11px] font-bold text-slate-400">
                          {review.productTitle} · {formatDate(review.createdAt)}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-0.5">
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            className={cn(
                              'h-3 w-3',
                              index < review.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            )}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="mt-2 text-[12px] font-medium leading-relaxed text-slate-500">
                      {review.body}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] font-medium text-slate-400">
                {at("No reviews from this customer yet.")}</p>
            )}
          </AdminCard>
        </div>

        <div className="space-y-3">
          <AdminCard title={at("Profile")}>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-[14px] font-black text-white">
                {customer.avatarInitials || customer.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-black text-slate-900">{customer.name}</p>
                <div className="flex items-center gap-2">
                  <StatusBadge label={at(meta.label)} tone={meta.tone} dot />
                  {customer.isVerified && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600">
                      <CheckCircle className="h-3 w-3" /> {at("Verified")}</span>
                  )}
                </div>
              </div>
            </div>
            <ul className="mt-3.5 space-y-2 border-t border-slate-100 pt-3.5">
              <IconRow icon={Mail} value={customer.email} />
              <IconRow icon={Phone} value={customer.phone || 'No phone provided'} />
              <IconRow icon={MapPin} value={customer.location || 'No location set'} />
              <IconRow icon={Calendar} value={`Joined ${formatDate(customer.joinedAt)}`} />
            </ul>
          </AdminCard>

          <AdminCard title={at("Spend trend")} subtitle={at("Lifetime value distribution")}>
            <Sparkline values={trend} className="h-12 w-full" />
            <p className="mt-2.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
              {at("Total lifetime customer spend recorded in store database:")}{formatCurrency(totalSpent)}.
            </p>
          </AdminCard>

          <AdminCard title={at("Segments")}>
            <ul className="flex flex-wrap gap-1.5">
              {[
                meta.label,
                totalOrdersCount >= 5 ? 'Frequent buyer' : 'Standard buyer',
                totalSpent >= 500 ? 'High spend' : 'Standard spend',
                customer.location ? (customer.location.split(', ')[1] ?? customer.location) : 'Global',
              ].map((tag) => (
                <li
                  key={tag}
                  className="flex items-center gap-1.5 rounded-xl bg-purple-50 px-2.5 py-1.5 text-[11.5px] font-bold text-purple-700"
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </li>
              ))}
            </ul>
          </AdminCard>
        </div>
      </div>

      {/* Edit Customer Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit ${customer.name}`}
        subtitle={at("Update customer profile information and customer tier.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={busy}
              className={adminButton.primary}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {at("Save changes")}</button>
          </>
        }
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <FormField label={at("Full Name")}>
            <input
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className={adminInput}
            />
          </FormField>
          <FormField label={at("Email Address")}>
            <input
              type="email"
              required
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className={adminInput}
            />
          </FormField>
          <FormField label={at("Phone Number")}>
            <input
              type="tel"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              placeholder={at("+1 (555) 000-0000")}
              className={adminInput}
            />
          </FormField>
          <FormField label={at("Location / City")}>
            <input
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              placeholder={at("e.g. San Francisco, CA")}
              className={adminInput}
            />
          </FormField>
          <FormField label={at("Customer Tier")}>
            <select
              value={draft.tier}
              onChange={(e) => setDraft({ ...draft, tier: e.target.value as CustomerTier })}
              className={adminInput}
            >
              <option value="new">{at("New")}</option>
              <option value="returning">{at("Returning")}</option>
              <option value="vip">{at("VIP")}</option>
            </select>
          </FormField>
        </form>
      </Modal>

      {/* Delete Customer Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete customer ${customer.name}?`}
        subtitle={at("This will permanently delete this customer and all associated sessions.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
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
          {at("Are you sure you want to delete")}<strong className="text-slate-900">{customer.email}</strong>{at("? This action cannot be undone.")}</p>
      </Modal>

      {/* Email Modal */}
      <Modal
        open={emailOpen}
        onClose={() => setEmailOpen(false)}
        title={`Email ${customer.name}`}
        subtitle={`Send an email notification to ${customer.email}.`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEmailOpen(false)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={() => {
                alert(`Email queued to ${customer.email}`);
                setEmailOpen(false);
              }}
              className={adminButton.primary}
            >
              {at("Send email")}</button>
          </>
        }
      >
        <div className="space-y-3">
          <input placeholder={at("Subject")} className={adminInput} />
          <textarea
            rows={5}
            placeholder={at("Write your message…")}
            className={cn(adminInput, 'min-h-32 resize-y py-2.5 leading-relaxed')}
          />
        </div>
      </Modal>
    </>
  );
}

function IconRow({
  icon: Icon,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
}) {
  return (
    <li className="flex items-center gap-2.5 text-[12px] font-medium text-slate-500">
      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span className="truncate">{value}</span>
    </li>
  );
}
