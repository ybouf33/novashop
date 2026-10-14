import { NextResponse } from 'next/server';
import fs from 'node:fs';
import { DB_PATH, checkpointDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Flush any unwritten WAL logs directly into novashop.db
    checkpointDb();

    if (!fs.existsSync(DB_PATH)) {
      return NextResponse.json({ error: 'Database file not found at ' + DB_PATH }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(DB_PATH);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.sqlite3',
        'Content-Disposition': 'attachment; filename="novashop.db"',
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (err: any) {
    console.error('Failed to export database:', err);
    return NextResponse.json({ error: err.message || 'Failed to download database.' }, { status: 500 });
  }
}
