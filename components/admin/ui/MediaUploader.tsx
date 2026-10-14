'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useRef, useState } from 'react';
import { Film, ImagePlus, Loader2, Star, Trash2, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface UploadedMedia {
  id: number;
  url: string;
  name: string;
  kind: 'image' | 'video';
  sizeBytes: number;
}

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml,video/mp4,video/webm,video/quicktime';

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function MediaUploader({
  media,
  onChange,
  productId,
  folder = 'products',
  itemName = '',
  coverIndex = 0,
  onCoverChange,
}: {
  media: UploadedMedia[];
  onChange: (next: UploadedMedia[]) => void;
  productId?: number;
  folder?: string;
  itemName?: string;
  coverIndex?: number;
  onCoverChange?: (index: number) => void;
}) {
  const at = useAdminTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  const images = media.filter((entry) => entry.kind === 'image');
  const videos = media.filter((entry) => entry.kind === 'video');

  const upload = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;

      setUploading(true);
      setProblems([]);
      const form = new FormData();
      list.forEach((file) => form.append('files', file));
      if (productId != null) form.append('productId', String(productId));
      if (folder) form.append('folder', folder);
      if (itemName) form.append('itemName', itemName);

      try {
        const response = await fetch('/api/media', { method: 'POST', body: form });
        const data = (await response.json()) as {
          media?: UploadedMedia[];
          rejected?: { name: string; reason: string }[];
          error?: string;
        };
        if (data.rejected?.length) {
          setProblems(data.rejected.map((entry) => `${entry.name}: ${entry.reason}`));
        }
        if (data.media?.length) {
          onChange([...media, ...data.media]);
        } else if (!data.rejected?.length) {
          setProblems([data.error ?? 'Upload failed.']);
        }
      } catch {
        setProblems(['Could not reach the server. The file may be too large.']);
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = '';
      }
    },
    [media, onChange, productId, folder, itemName]
  );

  const removeAt = async (entry: UploadedMedia) => {
    onChange(media.filter((item) => item.id !== entry.id));
    await fetch(`/api/media?id=${entry.id}`, { method: 'DELETE' }).catch(() => undefined);
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void upload(event.dataTransfer.files);
        }}
        className={cn(
          'rounded-2xl border-2 border-dashed p-5 text-center transition-colors',
          dragging ? 'border-purple-400 bg-purple-50' : 'border-slate-200 bg-slate-50'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(event) => event.target.files && void upload(event.target.files)}
        />
        <span className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-purple-600 shadow-sm">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
        </span>
        <p className="text-[13px] font-black text-slate-900">
          {uploading ? at("Uploading media…") : at("Drop images and videos here")}
        </p>
        <p className="mt-0.5 text-[11.5px] font-medium text-slate-400">
          {at("JPG, PNG, WebP, AVIF, GIF, SVG up to 15 MB · MP4, WebM, MOV up to 100 MB")}</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-[12px] font-black text-white transition-colors hover:bg-slate-800 disabled:opacity-50 active:scale-95"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {at("Choose files")}</button>
      </div>

      {problems.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-rose-50 px-3.5 py-3">
          {problems.map((problem) => (
            <li key={problem} className="flex items-start gap-2 text-[11.5px] font-bold text-rose-700">
              <X className="mt-px h-3.5 w-3.5 shrink-0" />
              {problem}
            </li>
          ))}
        </ul>
      )}

      {images.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-500">
            {at("Uploaded Photos (")}{images.length})
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {images.map((entry, index) => (
              <figure
                key={entry.id || entry.url}
                className={cn(
                  'group relative overflow-hidden rounded-xl border bg-slate-50',
                  index === coverIndex ? 'border-purple-500 ring-2 ring-purple-100' : 'border-slate-200'
                )}
              >
                <img src={entry.url} alt={entry.name} className="aspect-square w-full object-cover" />
                {index === coverIndex && (
                  <figcaption className="absolute inset-x-0 bottom-0 bg-purple-600/90 py-0.5 text-center text-[9.5px] font-black uppercase tracking-wider text-white">
                    {at("Cover")}</figcaption>
                )}
                <span className="absolute end-1 top-1 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  {onCoverChange && index !== coverIndex && (
                    <button
                      type="button"
                      onClick={() => onCoverChange(index)}
                      aria-label={`Make ${entry.name} the cover image`}
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/90 text-slate-600 hover:text-purple-600 shadow-xs"
                      title={at("Set as main cover")}
                    >
                      <Star className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void removeAt(entry)}
                    aria-label={`Remove ${entry.name}`}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-white/90 text-slate-600 hover:text-rose-600 shadow-xs"
                    title={at("Delete image")}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              </figure>
            ))}
          </div>
        </div>
      )}

      {videos.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-500">
            {at("Uploaded Videos (")}{videos.length})
          </p>
          <ul className="space-y-2">
            {videos.map((entry) => (
              <li
                key={entry.id || entry.url}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5"
              >
                <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
                  <Film className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-bold text-slate-800">
                    {entry.name}
                  </span>
                  <span className="block text-[11px] font-medium text-slate-400">
                    {formatSize(entry.sizeBytes)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void removeAt(entry)}
                  aria-label={`Remove ${entry.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
