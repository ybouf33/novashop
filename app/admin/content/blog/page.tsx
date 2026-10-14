'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Eye,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  Sparkles,
  Globe,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  User,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  DataTable,
  EmptyState,
  Modal,
  StatCard,
  StatusBadge,
  adminButton,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type DbBlogPost, type BlogPostStatus } from '@/lib/db/queries';

const CATEGORY_FILTERS = ['All', 'Style', 'Tech', 'Beauty', 'Home', 'Behind the scenes'] as const;
type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

export default function AdminBlogPage() {
  const at = useAdminTranslation();
  const [posts, setPosts] = useState<DbBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'published' | 'rejected'>('all');
  const [deleting, setDeleting] = useState<DbBlogPost | null>(null);
  const [rejecting, setRejecting] = useState<DbBlogPost | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/blog?includeTranslations=1&status=all');
      const data = await response.json();
      if (data.posts) setPosts(data.posts);
      else setError(data.error || 'Failed to load posts.');
    } catch {
      setError('Could not reach the database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingPosts = useMemo(() => posts.filter((p) => p.status === 'pending'), [posts]);
  const publishedPosts = useMemo(() => posts.filter((p) => p.status === 'published'), [posts]);
  const rejectedPosts = useMemo(() => posts.filter((p) => p.status === 'rejected'), [posts]);

  const rows = useMemo(() => {
    return posts
      .filter((post) => {
        if (category !== 'All' && post.category !== category) return false;
        if (statusFilter !== 'all' && post.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        // Pending posts first, then newest
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (b.status === 'pending' && a.status !== 'pending') return 1;
        return b.publishedAt.localeCompare(a.publishedAt);
      });
  }, [posts, category, statusFilter]);

  const handleUpdateStatus = async (slug: string, nextStatus: BlogPostStatus, reason = '') => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/blog/${slug}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, rejectionReason: reason }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(
          nextStatus === 'published'
            ? 'Article approved and published live!'
            : 'Article status updated.'
        );
        setRejecting(null);
        setRejectionReason('');
        await load();
      } else {
        setError(data.error || 'Failed to update status.');
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/blog/${deleting.slug}`, { method: 'DELETE' });
      if (response.ok) {
        setNotice(`Removed “${deleting.title}”.`);
        await load();
      } else {
        setError('Failed to delete post.');
      }
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  const handleTranslateAll = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/blog/translate-all', {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(`Successfully translated blog posts with AI (${data.translatedCount ?? 0} translations updated).`);
        await load();
      } else {
        setError(data.error || 'Failed to auto-translate blog posts.');
      }
    } catch {
      setError('Could not reach the server.');
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<DbBlogPost>[] = [
    {
      key: 'title',
      header: 'Article',
      sortValue: (post) => post.title,
      render: (post) => (
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-16 shrink-0 rounded-lg overflow-hidden border border-slate-100 bg-slate-100">
            <img src={post.cover} alt="" className="h-full w-full object-cover" loading="lazy" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="block truncate font-bold text-slate-900 text-xs">{post.title}</span>
            </div>
            <span className="block truncate font-mono text-[11px] text-slate-400">
              {at("/blog/")}{post.slug}
            </span>
            {post.rejectionReason && (
              <span className="block text-[10.5px] font-semibold text-rose-600 truncate max-w-xs">
                {at("Feedback:")}{post.rejectionReason}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Moderation',
      render: (post) => (
        <div>
          {post.status === 'published' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" />
              {at("Published")}</span>
          ) : post.status === 'pending' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold border border-amber-200 animate-pulse">
              <Clock className="w-3 h-3" />
              {at("Pending Review")}</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 px-2 py-0.5 text-[10px] font-bold border border-rose-200">
              <XCircle className="w-3 h-3" />
              {at("Needs Revision")}</span>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortValue: (post) => post.category,
      render: (post) => <StatusBadge label={post.category} tone="purple" />,
    },
    {
      key: 'author',
      header: 'Author',
      sortValue: (post) => post.author,
      hideOnMobile: true,
      render: (post) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="block truncate font-bold text-xs text-slate-800">{post.author}</span>
            {post.authorId ? (
              <span className="bg-purple-50 text-purple-700 text-[9px] font-black uppercase px-1.5 py-0.2 rounded-sm border border-purple-200">
                {at("Customer")}</span>
            ) : (
              <span className="bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.2 rounded-sm">
                {at("Team")}</span>
            )}
          </div>
          <span className="block truncate text-[11px] text-slate-400">
            {post.authorEmail || post.authorRole}
          </span>
        </div>
      ),
    },
    {
      key: 'publishedAt',
      header: 'Date',
      sortValue: (post) => post.publishedAt,
      render: (post) => <span className="whitespace-nowrap text-xs text-slate-600">{formatDate(post.publishedAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (post) => (
        <div className="flex items-center justify-end gap-1">
          {/* 1-Click Approve for pending posts */}
          {post.status === 'pending' && (
            <button
              type="button"
              onClick={() => handleUpdateStatus(post.slug, 'published')}
              title={at("Confirm & Publish Live")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{at("Confirm & Publish")}</span>
            </button>
          )}

          {/* Reject button for pending posts */}
          {post.status === 'pending' && (
            <button
              type="button"
              onClick={() => {
                setRejecting(post);
                setRejectionReason('');
              }}
              title={at("Reject with feedback")}
              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors"
            >
              {at("Reject")}</button>
          )}

          {post.status === 'published' && (
            <Link
              href={`/blog/${post.slug}`}
              target="_blank"
              title={at("View Live")}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
            >
              <Eye className="h-3.5 w-3.5" />
            </Link>
          )}

          <Link
            href={`/admin/content/blog/${post.slug}`}
            title={at("Edit")}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setDeleting(post)}
            title={at("Delete")}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={at("Blog & Editorial Moderation")}
        subtitle={at("Manage official articles and verify customer-submitted blog posts before publishing live.")}
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleTranslateAll}
              disabled={busy}
              className={adminButton.secondary}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
              ) : (
                <Sparkles className="h-4 w-4 text-purple-600" />
              )}
              {at("Translate All with AI")}</button>
            <Link href="/admin/content/blog/product" className={adminButton.secondary}><Sparkles className="h-4 w-4" />{at("Product → Blog AI")}</Link>
            <Link href="/admin/content/blog/new" className={adminButton.primary}>
              <Plus className="h-4 w-4" />
              {at("New Article")}</Link>
          </div>
        }
      />

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:text-emerald-900">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:text-rose-900">
            ×
          </button>
        </div>
      )}

      {/* Moderation Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard label={at("Total Articles")} value={String(posts.length)} icon={Newspaper} />
        <StatCard
          label={at("Pending Verification")}
          value={String(pendingPosts.length)}
          icon={Clock}
        />
        <StatCard label={at("Published Live")} value={String(publishedPosts.length)} icon={CheckCircle2} />
        <StatCard label={at("Revision Needed")} value={String(rejectedPosts.length)} icon={AlertCircle} />
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-2xl w-fit">
        {[
          { key: 'all', label: `All Articles (${posts.length})` },
          { key: 'pending', label: `🟡 Pending Approval (${pendingPosts.length})` },
          { key: 'published', label: `🟢 Published (${publishedPosts.length})` },
          { key: 'rejected', label: `🔴 Rejected (${rejectedPosts.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key as any)}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all',
              statusFilter === tab.key
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            )}
          >
            {at(tab.label)}
          </button>
        ))}
      </div>

      <AdminCard title={at("Articles Queue")} subtitle={at("Verify community posts and manage editorial content.")}>
        <DataTable<DbBlogPost>
          columns={columns}
          rows={rows}
          rowKey={(post) => post.slug}
          searchable={(post) => `${post.title} ${post.author} ${post.excerpt}`}
          empty={
            <EmptyState
              icon={Newspaper}
              title={at("No posts found")}
              body={at("No articles match your selected filters.")}
            />
          }
        />
      </AdminCard>

      {/* Rejection Modal */}
      {rejecting && (
        <Modal
          open={!!rejecting}
          onClose={() => setRejecting(null)}
          title={at("Reject Article & Provide Feedback")}
          subtitle={`Provide feedback to ${rejecting.author} explaining what adjustments are needed before publishing.`}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {at("Reason for Rejection / Revision Note")}</label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder={at("e.g. Please format the paragraphs and ensure all product recommendations include specific model names.")}
                className="w-full p-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-600 font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRejecting(null)}
                className={adminButton.secondary}
              >
                {at("Cancel")}</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(rejecting.slug, 'rejected', rejectionReason)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
              >
                {at("Confirm Rejection")}</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deleting && (
        <Modal
          open={!!deleting}
          onClose={() => setDeleting(null)}
          title={`Delete “${deleting.title}”?`}
          subtitle={at("This permanently deletes the article and all its translations from the database.")}
        >
          <div className="flex items-center justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={() => setDeleting(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-xs"
            >
              {at("Delete Article")}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
