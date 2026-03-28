import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'car-meta.json');

async function readMeta(): Promise<Record<string, any>> {
  try {
    const data = await readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return {};
  }
}

async function writeMeta(data: Record<string, any>) {
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

/**
 * GET /api/car-meta?pubkey=xxx
 * Returns stored sidecar metadata for a car (image, taxiPark, etc.)
 */
export async function GET(req: NextRequest) {
  const pubkey = req.nextUrl.searchParams.get('pubkey');
  const meta = await readMeta();
  if (pubkey) {
    return NextResponse.json(meta[pubkey] ?? null);
  }
  // Return all
  return NextResponse.json(meta);
}

/**
 * POST /api/car-meta
 * Body: { pubkey: string, imageUrl?: string, taxiPark?: string }
 * Saves extra metadata for a car that isn't stored on-chain.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { pubkey, ...fields } = body;
    if (!pubkey) {
      return NextResponse.json({ error: 'pubkey required' }, { status: 400 });
    }

    const meta = await readMeta();
    meta[pubkey] = { ...(meta[pubkey] ?? {}), ...fields };
    await writeMeta(meta);

    return NextResponse.json({ success: true, data: meta[pubkey] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
