import path from 'node:path';
import fs from 'node:fs/promises';

/**
 * Directory where uploaded media files are stored.
 * By default, this is `<cwd>/public/uploads`.
 * Can be overridden with process.env.UPLOADS_DIR if needed.
 */
export const BASE_UPLOAD_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(process.cwd(), 'public', 'uploads');

export const MIME_TYPES: Record<string, string> = {
  // Images
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  bmp: 'image/bmp',
  // Videos
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogg: 'video/ogg',
  // Audio
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  // Documents
  pdf: 'application/pdf',
};

export function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase().replace(/^\./, '');
  return MIME_TYPES[ext] || 'application/octet-stream';
}

export async function ensureUploadDir(folder = ''): Promise<string> {
  const targetDir = folder ? path.join(BASE_UPLOAD_DIR, folder) : BASE_UPLOAD_DIR;
  await fs.mkdir(targetDir, { recursive: true });
  return targetDir;
}
