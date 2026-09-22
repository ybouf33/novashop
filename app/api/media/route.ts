import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { deleteMedia, listMedia, recordMedia } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

import { BASE_UPLOAD_DIR, ensureUploadDir } from '@/lib/uploads';

const ALLOWED_FOLDERS = new Set(['products', 'categories', 'blog', 'promos', 'avatars', 'general', 'branding', 'store']);

const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

const VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

const MAX_IMAGE = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO = 100 * 1024 * 1024; // 100 MB

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const folder = searchParams.get('folder');
  const limit = Number(searchParams.get('limit')) || 300;

  const allMedia = listMedia(limit);
  if (!folder || folder === 'all') {
    return NextResponse.json({ media: allMedia });
  }

  const filtered = allMedia.filter((item) => {
    return item.url.startsWith(`/uploads/${folder}/`);
  });

  return NextResponse.json({ media: filtered });
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Send a multipart/form-data body.' }, { status: 400 });
  }

  const files = form.getAll('files').filter((entry): entry is File => entry instanceof File);
  if (!files.length) {
    return NextResponse.json({ error: 'No files received.' }, { status: 400 });
  }

  const rawFolder = (form.get('folder') as string)?.toLowerCase().trim() || 'general';
  const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'general';
  const itemName = (form.get('itemName') as string)?.trim() || (form.get('title') as string)?.trim() || '';
  const productIdRaw = form.get('productId');
  const productId = productIdRaw ? Number(productIdRaw) : null;

  const targetDir = path.join(BASE_UPLOAD_DIR, folder);
  await fs.mkdir(targetDir, { recursive: true });

  const saved = [];
  const rejected: { name: string; reason: string }[] = [];

  const baseSlug = itemName ? slugify(itemName) : '';

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const extension = IMAGE_TYPES[file.type] ?? VIDEO_TYPES[file.type];
    if (!extension) {
      rejected.push({ name: file.name, reason: `${file.type || 'Unknown type'} is not allowed.` });
      continue;
    }

    const kind = IMAGE_TYPES[file.type] ? 'image' : 'video';
    const limit = kind === 'image' ? MAX_IMAGE : MAX_VIDEO;
    if (file.size > limit) {
      rejected.push({
        name: file.name,
        reason: `Over the ${Math.round(limit / 1024 / 1024)} MB limit for ${kind}s.`,
      });
      continue;
    }

    // Meaningful & professional filename:
    // e.g. "nike-air-max-270-1-k9f2.webp" or "men-shoes-k9f2.jpg"
    const fileOriginalName = file.name.replace(/\.[^.]+$/, '');
    const cleanOriginalSlug = slugify(fileOriginalName) || 'media';
    const prefix = baseSlug || cleanOriginalSlug;
    const shortId = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
    const indexSuffix = files.length > 1 ? `-${i + 1}` : '';
    const filename = `${prefix}${indexSuffix}-${shortId}.${extension}`;

    const filePath = path.join(targetDir, filename);
    await fs.writeFile(filePath, Buffer.from(await file.arrayBuffer()));

    const publicUrl = `/uploads/${folder}/${filename}`;
    const cleanAlt = (itemName || fileOriginalName).replace(/[-_]+/g, ' ').trim();

    saved.push(
      recordMedia({
        url: publicUrl,
        name: filename,
        kind,
        sizeBytes: file.size,
        alt: cleanAlt,
        productId: Number.isFinite(productId) ? productId : null,
      })
    );
  }

  if (!saved.length) {
    return NextResponse.json({ error: 'Nothing could be saved.', rejected }, { status: 415 });
  }

  return NextResponse.json({ media: saved, rejected, folder }, { status: 201 });
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: 'Pass ?id=.' }, { status: 400 });
  }

  const all = listMedia(500);
  const target = all.find((m) => m.id === id);

  deleteMedia(id);

  if (target?.url && target.url.startsWith('/uploads/')) {
    const relativePath = target.url.replace(/^\/uploads\//, '');
    const absolutePath = path.join(BASE_UPLOAD_DIR, relativePath);
    try {
      await fs.unlink(absolutePath);
    } catch {
      // File might have already been moved/removed on disk
    }
  }

  return NextResponse.json({ ok: true });
}
