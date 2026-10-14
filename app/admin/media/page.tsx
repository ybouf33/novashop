'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Folder,
  Grid3x3,
  ImageIcon,
  Link2,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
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
  adminButton,
  adminInput,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface DbMediaAsset {
  id: number;
  url: string;
  name: string;
  kind: 'image' | 'video';
  sizeBytes: number;
  alt: string;
  productId: number | null;
  createdAt: string;
}

const FOLDERS = [
  { id: 'all', label: 'All Files', icon: Folder },
  { id: 'products', label: 'Products', icon: Folder },
  { id: 'categories', label: 'Categories', icon: Folder },
  { id: 'blog', label: 'Blog & Content', icon: Folder },
  { id: 'promos', label: 'Promotions', icon: Folder },
  { id: 'general', label: 'General / Other', icon: Folder },
];

function formatBytes(bytes: number) {
  if (!bytes || bytes === 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getFolderFromUrl(url: string): string {
  if (url.startsWith('/uploads/products/')) return 'products';
  if (url.startsWith('/uploads/categories/')) return 'categories';
  if (url.startsWith('/uploads/blog/')) return 'blog';
  if (url.startsWith('/uploads/promos/')) return 'promos';
  if (url.startsWith('/uploads/avatars/')) return 'avatars';
  if (url.startsWith('/uploads/general/')) return 'general';
  return 'general';
}

export default function AdminMediaPage() {
  const at = useAdminTranslation();
  const [items, setItems] = useState<DbMediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFolder, setActiveFolder] = useState('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [selected, setSelected] = useState<number[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detail, setDetail] = useState<DbMediaAsset | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  // Upload modal form
  const [uploadFolder, setUploadFolder] = useState('products');
  const [uploadItemName, setUploadItemName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async () => {
    try {
      const res = await fetch('/api/media');
      const data = await res.json();
      if (data.media) {
        setItems(data.media);
      }
    } catch (err) {
      console.error('Failed to load media:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const filteredAssets = useMemo(() => {
    return items.filter((item) => {
      if (activeFolder !== 'all') {
        const itemFolder = getFolderFromUrl(item.url);
        if (itemFolder !== activeFolder) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesAlt = item.alt?.toLowerCase().includes(q);
        const matchesUrl = item.url.toLowerCase().includes(q);
        if (!matchesName && !matchesAlt && !matchesUrl) return false;
      }
      return true;
    });
  }, [items, activeFolder, query]);

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    FOLDERS.forEach((f) => {
      if (f.id !== 'all') {
        counts[f.id] = items.filter((item) => getFolderFromUrl(item.url) === f.id).length;
      }
    });
    return counts;
  }, [items]);

  const totalSize = useMemo(() => {
    const bytes = items.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);
    return formatBytes(bytes);
  }, [items]);

  const copy = async (asset: DbMediaAsset) => {
    try {
      const fullUrl = `${window.location.origin}${asset.url}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(asset.id);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  const deleteSingle = async (id: number) => {
    if (!confirm('Are you sure you want to delete this media asset?')) return;
    try {
      const res = await fetch(`/api/media?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        if (detail?.id === id) setDetail(null);
      }
    } catch (err) {
      console.error('Failed to delete media:', err);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFiles.length || uploading) return;

    setUploading(true);
    setUploadError(null);

    const form = new FormData();
    uploadFiles.forEach((file) => form.append('files', file));
    form.append('folder', uploadFolder);
    if (uploadItemName.trim()) {
      form.append('itemName', uploadItemName.trim());
    }

    try {
      const res = await fetch('/api/media', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Failed to upload files.');
      } else {
        if (data.media) {
          setItems((prev) => [...data.media, ...prev]);
        }
        setUploadOpen(false);
        setUploadFiles([]);
        setUploadItemName('');
      }
    } catch {
      setUploadError('Could not connect to the upload server.');
    } finally {
      setUploading(false);
    }
  };

  const columns: Column<DbMediaAsset>[] = [
    {
      key: 'name',
      header: 'File',
      sortValue: (asset) => asset.name,
      render: (asset) => (
        <span className="flex items-center gap-3">
          <img
            src={asset.url}
            alt={asset.alt || asset.name}
            className="h-10 w-10 shrink-0 rounded-lg object-cover bg-slate-100"
            loading="lazy"
          />
          <span className="min-w-0">
            <span className="block truncate font-mono text-[12px] font-bold text-slate-900">
              {asset.name}
            </span>
            <span className="block truncate text-[11px] text-slate-400">
              {formatBytes(asset.sizeBytes)} · {getFolderFromUrl(asset.url)}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'folder',
      header: 'Folder',
      sortValue: (asset) => getFolderFromUrl(asset.url),
      render: (asset) => (
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
          <Folder className="h-3 w-3 text-purple-600" />
          {getFolderFromUrl(asset.url)}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      sortValue: (asset) => asset.sizeBytes,
      align: 'right',
      hideOnMobile: true,
      render: (asset) => formatBytes(asset.sizeBytes),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (asset) => (
        <span className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => void copy(asset)}
            aria-label={`Copy URL for ${asset.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
            title={at("Copy URL")}
          >
            {copied === asset.id ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setDetail(asset)}
            aria-label={`Details for ${asset.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-purple-600"
            title={at("View details")}
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void deleteSingle(asset.id)}
            aria-label={`Delete ${asset.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            title={at("Delete file")}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </span>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={at("Media Library")}
        subtitle={`${formatNumber(items.length)} assets · ${totalSize} total storage · organized by category folders`}
        actions={
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className={adminButton.primary}
          >
            <Upload className="h-4 w-4" />
            {at("Upload files")}</button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label={at("Total assets")} value={String(items.length)} icon={ImageIcon} />
        <StatCard label={at("Storage used")} value={totalSize} icon={Folder} />
        <StatCard
          label={at("Active folder")}
          value={FOLDERS.find((f) => f.id === activeFolder)?.label || 'All'}
          icon={Folder}
        />
      </div>

      {/* Folder Navigation Chips */}
      <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar py-1 w-full max-w-full">
        {FOLDERS.map((folder) => {
          const count = folderCounts[folder.id] ?? 0;
          const isActive = activeFolder === folder.id;
          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => setActiveFolder(folder.id)}
              className={cn(
                'flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-all active:scale-95',
                isActive
                  ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-purple-200 hover:text-purple-600'
              )}
            >
              <folder.icon className="h-3.5 w-3.5" />
              <span>{folder.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] font-black',
                  isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <AdminCard bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder={at("Search by filename or alt text…")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(adminInput, 'ps-9')}
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setView('grid')}
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors',
                  view === 'grid' && 'bg-white text-slate-900 shadow-2xs'
                )}
              >
                <Grid3x3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors',
                  view === 'list' && 'bg-white text-slate-900 shadow-2xs'
                )}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-purple-600" />
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={at("No media found")}
              body={
                query
                  ? at("Try searching with different keywords.")
                  : at("Upload images or photos to organize your store media.")
              }
              action={
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className={adminButton.primary}
                >
                  <Upload className="h-4 w-4" />
                  {at("Upload new file")}</button>
              }
            />
          </div>
        ) : view === 'grid' ? (
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition-all hover:border-purple-300 hover:shadow-md"
              >
                <div className="aspect-square w-full overflow-hidden bg-slate-100">
                  <img
                    src={asset.url}
                    alt={asset.alt || asset.name}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="p-2.5">
                  <p className="truncate font-mono text-[11px] font-bold text-slate-800" title={asset.name}>
                    {asset.name}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {formatBytes(asset.sizeBytes)} · {getFolderFromUrl(asset.url)}
                  </p>
                </div>
                <div className="absolute end-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => void copy(asset)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-700 shadow-xs hover:text-purple-600"
                    title={at("Copy URL")}
                  >
                    {copied === asset.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetail(asset)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-700 shadow-xs hover:text-purple-600"
                    title={at("Details")}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteSingle(asset.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-700 shadow-xs hover:text-rose-600"
                    title={at("Delete")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <DataTable<DbMediaAsset>
            columns={columns}
            rows={filteredAssets}
            rowKey={(row) => row.id}
          />
        )}
      </AdminCard>

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={at("Upload Media")}
        subtitle={at("Files will be saved in organized folders and named with clean item identifiers.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={handleUploadSubmit}
              disabled={uploading || !uploadFiles.length}
              className={adminButton.primary}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {at("Uploading…")}</>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  {at("Upload")}{uploadFiles.length > 0 ? `(${uploadFiles.length})` : ''}
                </>
              )}
            </button>
          </>
        }
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <FormField label={at("Target folder")} required>
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className={adminInput}
            >
              <option value="products">{at("Products (/uploads/products/)")}</option>
              <option value="categories">{at("Categories (/uploads/categories/)")}</option>
              <option value="blog">{at("Blog & Content (/uploads/blog/)")}</option>
              <option value="promos">{at("Promos & Banners (/uploads/promos/)")}</option>
              <option value="general">{at("General Media (/uploads/general/)")}</option>
            </select>
          </FormField>

          <FormField
            label={at("Item name / title")}
            hint={at("Files will be named cleanly based on this title (e.g. 'Air Max 270' → 'air-max-270-1.webp').")}
          >
            <input
              type="text"
              placeholder={at("e.g. Nike Air Max 270")}
              value={uploadItemName}
              onChange={(e) => setUploadItemName(e.target.value)}
              className={adminInput}
            />
          </FormField>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center transition-colors hover:border-purple-300 hover:bg-purple-50/50"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  setUploadFiles(Array.from(e.target.files));
                }
              }}
            />
            <Upload className="mx-auto h-7 w-7 text-purple-600 mb-2" />
            <p className="text-xs font-bold text-slate-800">
              {uploadFiles.length > 0
                ? `${uploadFiles.length} file(s) selected`
                : at("Click or drop files to upload")}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {at("JPG, PNG, WebP, AVIF, GIF, SVG up to 15 MB · MP4, WebM up to 100 MB")}</p>
          </div>

          {uploadError && (
            <p className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">
              {uploadError}
            </p>
          )}
        </form>
      </Modal>

      {/* Asset Detail Modal */}
      <Modal
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={detail?.name ?? 'Asset details'}
        subtitle={detail?.url}
        footer={
          <>
            <button
              type="button"
              onClick={() => detail && void deleteSingle(detail.id)}
              className={adminButton.danger}
            >
              <Trash2 className="h-4 w-4" />
              {at("Delete file")}</button>
            <button
              type="button"
              onClick={() => detail && void copy(detail)}
              className={adminButton.primary}
            >
              <Copy className="h-4 w-4" />
              {at("Copy URL")}</button>
          </>
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
              <img
                src={detail.url}
                alt={detail.alt || detail.name}
                className="max-h-72 w-full object-contain"
              />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-400 font-medium">{at("Folder")}</dt>
                <dd className="font-bold text-slate-800 mt-0.5">{getFolderFromUrl(detail.url)}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-400 font-medium">{at("File size")}</dt>
                <dd className="font-bold text-slate-800 mt-0.5">{formatBytes(detail.sizeBytes)}</dd>
              </div>
              <div className="col-span-2 rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-400 font-medium">{at("Public URL")}</dt>
                <dd className="font-mono text-[11px] font-bold text-slate-800 mt-0.5 break-all">
                  {detail.url}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
