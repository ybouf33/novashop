'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Check,
  MessageSquareQuote,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  ThumbsUp,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Square,
  RotateCcw,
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
import { productPathById } from '@/lib/products';
import { formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DbReview } from '@/lib/db/queries';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

const STATUS_META: Record<ReviewStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Pending', tone: 'amber' },
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'rose' },
};

const FILTERS: { key: ReviewStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All Reviews' },
  { key: 'pending', label: 'Pending Queue' },
  { key: 'approved', label: 'Published' },
  { key: 'rejected', label: 'Rejected' },
];

/** Spam markers */
const SPAM_MARKERS = [
  'click here',
  'www.',
  'http',
  'discount codes',
  'cheaper prices',
  'free money',
  'whatsapp',
  'telegram',
  'crypto',
  'bitcoin',
];

function looksLikeSpam(review: DbReview) {
  const haystack = `${review.title} ${review.body}`.toLowerCase();
  return SPAM_MARKERS.some((marker) => haystack.includes(marker));
}

export default function AdminReviewsPage() {
  const at = useAdminTranslation();
  const [reviews, setReviews] = useState<DbReview[]>([]);
  const [products, setProducts] = useState<{ id: number; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ReviewStatus | 'all'>('all');
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [editingReview, setEditingReview] = useState<DbReview | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<DbReview | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New review form
  const [newForm, setNewForm] = useState({
    productId: 0,
    author: '',
    authorEmail: '',
    rating: 5,
    title: '',
    body: '',
    verifiedPurchase: true,
    status: 'approved' as ReviewStatus,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [resReviews, resProducts] = await Promise.all([
        fetch('/api/admin/reviews?status=all', { cache: 'no-store' }),
        fetch('/api/products', { cache: 'no-store' }),
      ]);

      if (resReviews.ok) {
        const data = await resReviews.json();
        if (data.reviews) setReviews(data.reviews);
      } else {
        setError('Failed to fetch reviews from database.');
      }

      if (resProducts.ok) {
        const pData = await resProducts.json();
        if (Array.isArray(pData.products)) {
          setProducts(pData.products.map((p: any) => ({ id: p.id, title: p.title })));
          if (pData.products.length > 0 && newForm.productId === 0) {
            setNewForm((prev) => ({ ...prev, productId: pData.products[0].id }));
          }
        }
      }
    } catch {
      setError('Could not reach the database server.');
    } finally {
      setLoading(false);
    }
  }, [newForm.productId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecide = async (review: DbReview, nextStatus: ReviewStatus) => {
    setBusyId(review.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.ok) {
        setReviews((current) =>
          current.map((r) => (r.id === review.id ? { ...r, status: nextStatus } : r))
        );
        setNotice(`Review by ${review.author} marked as ${nextStatus}.`);
        setTimeout(() => setNotice(null), 3500);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to update review status.');
      }
    } catch {
      setError('An error occurred while updating the review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews/${editingReview.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: editingReview.author,
          authorEmail: editingReview.authorEmail,
          rating: editingReview.rating,
          title: editingReview.title,
          body: editingReview.body,
          status: editingReview.status,
          verifiedPurchase: editingReview.verifiedPurchase,
        }),
      });

      if (res.ok) {
        setReviews((current) =>
          current.map((r) => (r.id === editingReview.id ? editingReview : r))
        );
        setEditingReview(null);
        setNotice('Review updated successfully.');
        setTimeout(() => setNotice(null), 3500);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to update review.');
      }
    } catch {
      setError('Failed to update review.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create review');

      setCreateOpen(false);
      setNewForm({
        productId: products[0]?.id || 0,
        author: '',
        authorEmail: '',
        rating: 5,
        title: '',
        body: '',
        verifiedPurchase: true,
        status: 'approved',
      });
      setNotice('Review added successfully to database.');
      setTimeout(() => setNotice(null), 3500);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting.id);
    try {
      const res = await fetch(`/api/admin/reviews/${deleting.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setReviews((current) => current.filter((r) => r.id !== deleting.id));
        setNotice(`Deleted review by “${deleting.author}”.`);
        setTimeout(() => setNotice(null), 3500);
        setDeleting(null);
      } else {
        setError('Failed to delete review.');
      }
    } catch {
      setError('Could not reach server to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkAction = async (action: 'approved' | 'rejected' | 'delete') => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      for (const id of selectedIds) {
        if (action === 'delete') {
          await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
        } else {
          await fetch(`/api/admin/reviews/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: action }),
          });
        }
      }
      setSelectedIds([]);
      setNotice(`Bulk ${action} completed on selected reviews.`);
      setTimeout(() => setNotice(null), 3500);
      await load();
    } catch {
      setError('An error occurred during bulk operation.');
    } finally {
      setBusy(false);
      setBulkDeleting(false);
    }
  };

  const counts = useMemo(() => {
    const base: Record<ReviewStatus | 'all', number> = {
      all: reviews.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    reviews.forEach((review) => {
      if (base[review.status] !== undefined) {
        base[review.status] += 1;
      }
    });
    return base;
  }, [reviews]);

  const rows = useMemo(() => {
    return reviews
      .filter((r) => {
        if (filter !== 'all' && r.status !== filter) return false;
        if (ratingFilter !== 'all' && r.rating !== ratingFilter) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const matchAuthor = r.author.toLowerCase().includes(q);
          const matchEmail = (r.authorEmail || '').toLowerCase().includes(q);
          const matchProduct = (r.productTitle || '').toLowerCase().includes(q);
          const matchTitle = r.title.toLowerCase().includes(q);
          const matchBody = r.body.toLowerCase().includes(q);
          if (!matchAuthor && !matchEmail && !matchProduct && !matchTitle && !matchBody) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
  }, [reviews, filter, ratingFilter, query]);

  const averageRating = useMemo(() => {
    const approved = reviews.filter((r) => r.status === 'approved');
    if (approved.length === 0) return 0;
    return approved.reduce((sum, r) => sum + r.rating, 0) / approved.length;
  }, [reviews]);

  const flagged = useMemo(() => reviews.filter(looksLikeSpam).length, [reviews]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === rows.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.id));
    }
  };

  return (
    <>
      <AdminPageHeader
        title={at("Reviews Moderation")}
        subtitle={at("Manage, approve, reject, or edit customer reviews stored directly in the SQLite database.")}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className={adminButton.secondary}
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {at("Refresh")}</button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className={adminButton.primary}
            >
              <Plus className="h-4 w-4" />
              {at("Add Review")}</button>
          </div>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-600 hover:text-emerald-900"
          >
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
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-600 hover:text-rose-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={at("Awaiting review")}
          value={formatNumber(counts.pending)}
          hint={at("in the pending queue")}
        />
        <StatCard
          label={at("Published reviews")}
          value={formatNumber(counts.approved)}
          hint={at("live on the storefront")}
        />
        <StatCard
          label={at("Store Avg Rating")}
          value={averageRating > 0 ? averageRating.toFixed(2) : '—'}
          hint={at("across published reviews")}
        />
        <StatCard
          label={at("Spam flagged")}
          value={formatNumber(flagged)}
          hint={at("matched link or spam markers")}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="mt-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Status Tabs */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
            {FILTERS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setFilter(option.key)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                  filter === option.key
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                <span>{at(option.label)}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] font-black',
                    filter === option.key ? 'bg-purple-800/60 text-white' : 'bg-slate-200 text-slate-700'
                  )}
                >
                  {counts[option.key]}
                </span>
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder={at("Search author, product, review…")}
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

        {/* Rating Filters & Bulk Selection Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs font-bold text-slate-500">
            <span className="text-[11px] text-slate-400">{at("Rating:")}</span>
            <button
              type="button"
              onClick={() => setRatingFilter('all')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs transition-colors',
                ratingFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {at("All stars")}</button>
            {[5, 4, 3, 2, 1].map((stars) => (
              <button
                key={stars}
                type="button"
                onClick={() => setRatingFilter(stars)}
                className={cn(
                  'flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors',
                  ratingFilter === stars
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                <span>{stars}</span>
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              </button>
            ))}
          </div>

          {/* Bulk Actions if items are selected */}
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">
                {selectedIds.length} {at("selected")}</span>
              <button
                type="button"
                onClick={() => void handleBulkAction('approved')}
                disabled={busy}
                className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                {at("Bulk Approve")}</button>
              <button
                type="button"
                onClick={() => void handleBulkAction('rejected')}
                disabled={busy}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {at("Bulk Reject")}</button>
              <button
                type="button"
                onClick={() => void handleBulkAction('delete')}
                disabled={busy}
                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                {at("Bulk Delete")}</button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <AdminCard>
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-purple-600" />
            </div>
          </AdminCard>
        ) : rows.length === 0 ? (
          <AdminCard>
            <EmptyState
              icon={MessageSquareQuote}
              title={at("No reviews found")}
              body={
                query || ratingFilter !== 'all'
                  ? at("No reviews match your current filter and search criteria.")
                  : at("Nothing is waiting in this queue.")
              }
            />
          </AdminCard>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2 text-xs font-bold text-slate-400">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="flex items-center gap-1.5 text-slate-600 hover:text-purple-600"
              >
                {selectedIds.length === rows.length ? (
                  <CheckSquare className="h-4 w-4 text-purple-600" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
                <span>{at("Select All (")}{rows.length})</span>
              </button>
              <span>{at("Showing") + " "}{rows.length} {" " + at("reviews")}</span>
            </div>

            <ul className="space-y-3">
              {rows.map((review) => {
                const status = review.status;
                const meta = STATUS_META[status] || STATUS_META.approved;
                const spam = looksLikeSpam(review);
                const isBusy = busyId === review.id;
                const isSelected = selectedIds.includes(review.id);

                return (
                  <li
                    key={review.id}
                    className={cn(
                      'rounded-2xl border bg-white p-4 transition-all sm:p-5',
                      isSelected ? 'border-purple-500 bg-purple-50/10 ring-2 ring-purple-100' : '',
                      spam && status === 'pending'
                        ? 'border-rose-200 shadow-xs'
                        : !isSelected
                          ? 'border-slate-200'
                          : ''
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleSelect(review.id)}
                          className="mt-0.5 text-slate-400 hover:text-purple-600"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-purple-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }, (_, index) => (
                                <Star
                                  key={index}
                                  className={cn(
                                    'h-3.5 w-3.5',
                                    index < review.rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300'
                                  )}
                                />
                              ))}
                            </span>
                            <StatusBadge label={at(meta.label)} tone={meta.tone} dot />
                            {review.verifiedPurchase && (
                              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-black uppercase tracking-wider text-emerald-600">
                                <BadgeCheck className="h-3.5 w-3.5" />
                                {at("Verified Purchase")}</span>
                            )}
                          </div>
                          <p className="mt-1.5 text-[13.5px] font-black text-slate-900">
                            {review.title}
                          </p>
                          <p className="text-[11.5px] font-bold text-slate-400">
                            <span className="font-extrabold text-slate-700">{review.author}</span>
                            {review.authorEmail && (
                              <span className="font-normal text-slate-400">
                                {' '}
                                ({review.authorEmail})
                              </span>
                            )}{' '}
                            {at("on")}{' '}
                            <Link
                              href={productPathById(review.productId)}
                              target="_blank"
                              className="font-bold text-purple-600 hover:text-purple-700"
                            >
                              {review.productTitle || `Product #${review.productId}`}
                            </Link>{' '}
                            · {formatDate(review.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-400">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          {formatNumber(review.helpful)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingReview(review)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-purple-50 hover:text-purple-600"
                          title={at("Edit review")}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(review)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          title={at("Delete review")}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {spam && (
                      <p className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-[11.5px] font-bold leading-relaxed text-rose-700">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {at("Flagged automatically: this review contains promotional links or keywords.")}</p>
                    )}

                    <p className="mt-2.5 text-[12.5px] font-medium leading-relaxed text-slate-600">
                      {review.body}
                    </p>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        disabled={status === 'approved' || isBusy}
                        onClick={() => handleDecide(review, 'approved')}
                        className={cn(
                          'flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[12px] font-bold transition-colors sm:flex-none',
                          status === 'approved'
                            ? 'cursor-default bg-emerald-50 text-emerald-700 opacity-90'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {status === 'approved' ? at("Approved") : at("Approve")}
                      </button>
                      <button
                        type="button"
                        disabled={status === 'rejected' || isBusy}
                        onClick={() => handleDecide(review, 'rejected')}
                        className={cn(
                          'flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12px] font-bold transition-colors sm:flex-none',
                          status === 'rejected'
                            ? 'cursor-default border-rose-200 bg-rose-50 text-rose-700 opacity-90'
                            : 'border-slate-200 bg-white text-slate-500 hover:border-rose-200 hover:text-rose-600'
                        )}
                      >
                        <X className="h-3.5 w-3.5" />
                        {status === 'rejected' ? at("Rejected") : at("Reject")}
                      </button>
                      {status !== 'pending' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecide(review, 'pending')}
                          className={cn(
                            adminButton.ghost,
                            'flex min-h-9 flex-1 items-center justify-center gap-1 text-xs sm:flex-none'
                          )}
                        >
                          <RotateCcw className="h-3 w-3" />
                          {at("Set Pending")}</button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Add Review Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={at("Add Customer Review")}
        subtitle={at("Directly add or import a verified customer product review to the database.")}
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
              onClick={handleCreateReview}
              disabled={busy}
              className={adminButton.primary}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {at("Save review")}</button>
          </>
        }
      >
        <form onSubmit={handleCreateReview} className="space-y-3.5">
          <FormField label={at("Target Product")}>
            <select
              value={newForm.productId}
              onChange={(e) => setNewForm({ ...newForm, productId: Number(e.target.value) })}
              className={adminInput}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label={at("Author Name")}>
              <input
                required
                placeholder={at("Sarah M.")}
                value={newForm.author}
                onChange={(e) => setNewForm({ ...newForm, author: e.target.value })}
                className={adminInput}
              />
            </FormField>
            <FormField label={at("Author Email")}>
              <input
                type="email"
                placeholder={at("sarah@example.com")}
                value={newForm.authorEmail}
                onChange={(e) => setNewForm({ ...newForm, authorEmail: e.target.value })}
                className={adminInput}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label={at("Star Rating")}>
              <select
                value={newForm.rating}
                onChange={(e) => setNewForm({ ...newForm, rating: Number(e.target.value) })}
                className={adminInput}
              >
                <option value={5}>{at("5 Stars ★★★★★")}</option>
                <option value={4}>{at("4 Stars ★★★★☆")}</option>
                <option value={3}>{at("3 Stars ★★★☆☆")}</option>
                <option value={2}>{at("2 Stars ★★☆☆☆")}</option>
                <option value={1}>{at("1 Star ★☆☆☆☆")}</option>
              </select>
            </FormField>
            <FormField label={at("Status")}>
              <select
                value={newForm.status}
                onChange={(e) => setNewForm({ ...newForm, status: e.target.value as ReviewStatus })}
                className={adminInput}
              >
                <option value="approved">{at("Approved (Live)")}</option>
                <option value="pending">{at("Pending")}</option>
                <option value="rejected">{at("Rejected")}</option>
              </select>
            </FormField>
          </div>

          <FormField label={at("Review Headline / Title")}>
            <input
              required
              placeholder={at("Excellent quality and fast shipping!")}
              value={newForm.title}
              onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
              className={adminInput}
            />
          </FormField>

          <FormField label={at("Review Body")}>
            <textarea
              required
              rows={4}
              placeholder={at("Write the review content…")}
              value={newForm.body}
              onChange={(e) => setNewForm({ ...newForm, body: e.target.value })}
              className={cn(adminInput, 'min-h-24 resize-y py-2.5 leading-relaxed')}
            />
          </FormField>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={newForm.verifiedPurchase}
              onChange={(e) => setNewForm({ ...newForm, verifiedPurchase: e.target.checked })}
              className="h-4 w-4 rounded-sm border-slate-300 text-purple-600 focus:ring-purple-500"
            />
            <span>{at("Mark as Verified Purchase")}</span>
          </label>
        </form>
      </Modal>

      {/* Edit Review Modal */}
      <Modal
        open={editingReview != null}
        onClose={() => setEditingReview(null)}
        title={at("Edit Customer Review")}
        subtitle={at("Modify review details and update ratings in the database.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingReview(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={busy}
              className={adminButton.primary}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {at("Save changes")}</button>
          </>
        }
      >
        {editingReview && (
          <form onSubmit={handleSaveEdit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <FormField label={at("Author Name")}>
                <input
                  required
                  value={editingReview.author}
                  onChange={(e) => setEditingReview({ ...editingReview, author: e.target.value })}
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Author Email")}>
                <input
                  type="email"
                  value={editingReview.authorEmail || ''}
                  onChange={(e) =>
                    setEditingReview({ ...editingReview, authorEmail: e.target.value })
                  }
                  className={adminInput}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label={at("Star Rating")}>
                <select
                  value={editingReview.rating}
                  onChange={(e) =>
                    setEditingReview({ ...editingReview, rating: Number(e.target.value) })
                  }
                  className={adminInput}
                >
                  <option value={5}>{at("5 Stars ★★★★★")}</option>
                  <option value={4}>{at("4 Stars ★★★★☆")}</option>
                  <option value={3}>{at("3 Stars ★★★☆☆")}</option>
                  <option value={2}>{at("2 Stars ★★☆☆☆")}</option>
                  <option value={1}>{at("1 Star ★☆☆☆☆")}</option>
                </select>
              </FormField>
              <FormField label={at("Status")}>
                <select
                  value={editingReview.status}
                  onChange={(e) =>
                    setEditingReview({
                      ...editingReview,
                      status: e.target.value as ReviewStatus,
                    })
                  }
                  className={adminInput}
                >
                  <option value="approved">{at("Approved")}</option>
                  <option value="pending">{at("Pending")}</option>
                  <option value="rejected">{at("Rejected")}</option>
                </select>
              </FormField>
            </div>

            <FormField label={at("Review Title")}>
              <input
                required
                value={editingReview.title}
                onChange={(e) => setEditingReview({ ...editingReview, title: e.target.value })}
                className={adminInput}
              />
            </FormField>

            <FormField label={at("Review Body")}>
              <textarea
                required
                rows={4}
                value={editingReview.body}
                onChange={(e) => setEditingReview({ ...editingReview, body: e.target.value })}
                className={cn(adminInput, 'min-h-24 resize-y py-2.5 leading-relaxed')}
              />
            </FormField>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={editingReview.verifiedPurchase}
                onChange={(e) =>
                  setEditingReview({ ...editingReview, verifiedPurchase: e.target.checked })
                }
                className="h-4 w-4 rounded-sm border-slate-300 text-purple-600 focus:ring-purple-500"
              />
              <span>{at("Verified Purchase")}</span>
            </label>
          </form>
        )}
      </Modal>

      {/* Delete Review Modal */}
      {deleting && (
        <Modal
          open={!!deleting}
          onClose={() => setDeleting(null)}
          title={`Delete review by “${deleting.author}”?`}
          subtitle={at("This permanently deletes the review from the database and updates the product's average rating.")}
          footer={
            <>
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className={adminButton.secondary}
              >
                {at("Cancel")}</button>
              <button
                type="button"
                disabled={busyId === deleting.id}
                onClick={handleDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                {busyId === deleting.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {at("Delete Review")}</button>
            </>
          }
        >
          <p className="text-xs font-medium text-slate-600">
            {at("Are you sure you want to delete this review? Product aggregate rating and review counters will be automatically recalculated.")}</p>
        </Modal>
      )}
    </>
  );
}
