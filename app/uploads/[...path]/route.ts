import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { BASE_UPLOAD_DIR, getMimeType } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { path: pathSegments = [] } = await context.params;

    if (!pathSegments.length) {
      return new NextResponse('File Not Found', { status: 404 });
    }

    // Sanitize path against directory traversal
    const safeSubPath = path.normalize(path.join(...pathSegments)).replace(/^(\.\.[\/\\])+/, '');
    const absoluteFilePath = path.join(BASE_UPLOAD_DIR, safeSubPath);

    // Ensure the resolved file path stays inside the BASE_UPLOAD_DIR
    if (!absoluteFilePath.startsWith(BASE_UPLOAD_DIR)) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    let stats: fs.Stats;
    try {
      stats = await fsp.stat(absoluteFilePath);
    } catch {
      return new NextResponse('File Not Found', { status: 404 });
    }

    if (!stats.isFile()) {
      return new NextResponse('File Not Found', { status: 404 });
    }

    const fileSize = stats.size;
    const contentType = getMimeType(absoluteFilePath);
    const rangeHeader = request.headers.get('range');

    // Handle range requests (crucial for video seeking and media players)
    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${fileSize}`,
          },
        });
      }

      const chunksize = end - start + 1;
      const fileStream = fs.createReadStream(absoluteFilePath, { start, end });
      // Convert Node.js readable stream to Web ReadableStream
      const webStream = new ReadableStream({
        start(controller) {
          fileStream.on('data', (chunk) => {
            controller.enqueue(chunk);
          });
          fileStream.on('end', () => {
            controller.close();
          });
          fileStream.on('error', (err) => {
            controller.error(err);
          });
        },
        cancel() {
          fileStream.destroy();
        },
      });

      return new NextResponse(webStream as any, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunksize),
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // Full file response
    const fileStream = fs.createReadStream(absoluteFilePath);
    const webStream = new ReadableStream({
      start(controller) {
        fileStream.on('data', (chunk) => {
          controller.enqueue(chunk);
        });
        fileStream.on('end', () => {
          controller.close();
        });
        fileStream.on('error', (err) => {
          controller.error(err);
        });
      },
      cancel() {
        fileStream.destroy();
      },
    });

    return new NextResponse(webStream as any, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(fileSize),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Error serving upload file:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

export async function HEAD(request: NextRequest, context: RouteContext) {
  try {
    const { path: pathSegments = [] } = await context.params;

    if (!pathSegments.length) {
      return new NextResponse(null, { status: 404 });
    }

    const safeSubPath = path.normalize(path.join(...pathSegments)).replace(/^(\.\.[\/\\])+/, '');
    const absoluteFilePath = path.join(BASE_UPLOAD_DIR, safeSubPath);

    if (!absoluteFilePath.startsWith(BASE_UPLOAD_DIR)) {
      return new NextResponse(null, { status: 403 });
    }

    const stats = await fsp.stat(absoluteFilePath);
    if (!stats.isFile()) {
      return new NextResponse(null, { status: 404 });
    }

    const contentType = getMimeType(absoluteFilePath);

    return new NextResponse(null, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(stats.size),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
