import { del, list, put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { LETTERS } from '@/lib/arabicLetters';

export const dynamic = 'force-dynamic';

const VALID = new Set(LETTERS.flatMap(l => [l.id, `${l.id}-name`]));
const MAX_BYTES = 2 * 1024 * 1024;

function authorized(password: unknown) {
  const expected = process.env.VOICE_ADMIN_PASSWORD;
  return !!expected && typeof password === 'string' && password === expected;
}

// সবার জন্য: { "ba": "https://...?v=123", "ba-name": "..." }
export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({});
  try {
    const { blobs } = await list({ prefix: 'letters/', limit: 200 });
    const out: Record<string, string> = {};
    for (const b of blobs) {
      out[b.pathname.replace(/^letters\//, '')] = `${b.url}?v=${b.uploadedAt.getTime()}`;
    }
    return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({});
  }
}

export async function POST(req: Request) {
  const form = await req.formData();
  if (!authorized(form.get('password'))) return NextResponse.json({ error: 'পাসওয়ার্ড ভুল' }, { status: 401 });
  const key = String(form.get('key') ?? '');
  const file = form.get('file');
  if (!VALID.has(key) || !(file instanceof Blob)) return NextResponse.json({ error: 'ভুল অনুরোধ' }, { status: 400 });
  if (!file.type.startsWith('audio/') && !file.type.startsWith('video/webm')) {
    return NextResponse.json({ error: 'শুধু অডিও ফাইল চলবে' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'ফাইল ২ MB-এর বেশি' }, { status: 413 });
  const blob = await put(`letters/${key}`, file, {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: file.type,
    cacheControlMaxAge: 60,
  });
  return NextResponse.json({ key, url: `${blob.url}?v=${Date.now()}` });
}

export async function DELETE(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!authorized(body.password)) return NextResponse.json({ error: 'পাসওয়ার্ড ভুল' }, { status: 401 });
  if (!VALID.has(body.key)) return NextResponse.json({ error: 'ভুল অনুরোধ' }, { status: 400 });
  const { blobs } = await list({ prefix: `letters/${body.key}`, limit: 5 });
  const hit = blobs.find(b => b.pathname === `letters/${body.key}`);
  if (hit) await del(hit.url);
  return NextResponse.json({ ok: true });
}
