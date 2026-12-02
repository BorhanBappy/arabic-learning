import { del, list, put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { LETTERS } from '@/lib/arabicLetters';

export const dynamic = 'force-dynamic';

const VALID = new Set(LETTERS.flatMap(l => [l.id, `${l.id}-name`]));
const MAX_PER_KEY = 5;
const MAX_BYTES = 2 * 1024 * 1024;

const isAdmin = (req: Request) => {
  const expected = process.env.VOICE_ADMIN_PASSWORD;
  return !!expected && req.headers.get('x-admin-password') === expected;
};
// জমা দিতে VOICE_SUBMIT_PASSWORD (বা অ্যাডমিন পাসওয়ার্ড) লাগে
const canSubmit = (pw: unknown) => {
  if (typeof pw !== 'string' || !pw) return false;
  return pw === process.env.VOICE_SUBMIT_PASSWORD || pw === process.env.VOICE_ADMIN_PASSWORD;
};
const noStore = { 'Cache-Control': 'no-store' };

// অ্যাডমিন: সব জমা { "ba": [{ id, url, at }] } এবং চালু থাকা ভয়েস
export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'পাসওয়ার্ড ভুল' }, { status: 401 });
  const subs: Record<string, { id: string; url: string; at: number }[]> = {};
  const { blobs } = await list({ prefix: 'submissions/', limit: 1000 });
  for (const b of blobs) {
    const key = b.pathname.split('/')[1];
    (subs[key] ??= []).push({ id: b.pathname, url: b.url, at: b.uploadedAt.getTime() });
  }
  const pub: Record<string, string> = {};
  const { blobs: live } = await list({ prefix: 'letters/', limit: 200 });
  for (const b of live) pub[b.pathname.replace(/^letters\//, '')] = `${b.url}?v=${b.uploadedAt.getTime()}`;
  return NextResponse.json({ subs, pub }, { headers: noStore });
}

// পাসওয়ার্ড জানা যে কেউ জমা দিতে পারবে। প্রতি আওয়াজ/নামে সর্বোচ্চ ৫টি।
export async function POST(req: Request) {
  const form = await req.formData();
  if (!canSubmit(form.get('password'))) return NextResponse.json({ error: 'পাসওয়ার্ড ভুল' }, { status: 401 });
  const key = String(form.get('key') ?? '');
  const file = form.get('file');
  if (!VALID.has(key) || !(file instanceof Blob)) return NextResponse.json({ error: 'ভুল অনুরোধ' }, { status: 400 });
  if (!file.type.startsWith('audio/') && !file.type.startsWith('video/webm')) {
    return NextResponse.json({ error: 'শুধু অডিও ফাইল চলবে' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'ফাইল ২ MB-এর বেশি' }, { status: 413 });
  const { blobs } = await list({ prefix: `submissions/${key}/`, limit: 10 });
  if (blobs.length >= MAX_PER_KEY) {
    return NextResponse.json({ error: 'এই আওয়াজের জন্য ৫টি জমা পূর্ণ। অ্যাডমিন দেখে নেওয়ার পর আবার চেষ্টা করুন।' }, { status: 409 });
  }
  await put(`submissions/${key}/${Date.now()}`, file, { access: 'public', addRandomSuffix: true, contentType: file.type });
  return NextResponse.json({ ok: true });
}

// অ্যাডমিন: { action: 'approve' | 'delete', id }
// delete-এ id "letters/<key>" হলে চালু থাকা ভয়েস সরে যায়
export async function PATCH(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'পাসওয়ার্ড ভুল' }, { status: 401 });
  const { action, id } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !/^(submissions|letters)\//.test(id)) {
    return NextResponse.json({ error: 'ভুল অনুরোধ' }, { status: 400 });
  }
  const { blobs } = await list({ prefix: id.split('/').slice(0, 2).join('/'), limit: 50 });
  const hit = blobs.find(b => b.pathname === id);
  if (!hit) return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });

  if (action === 'delete') {
    await del(hit.url);
    return NextResponse.json({ ok: true });
  }
  if (action === 'approve' && id.startsWith('submissions/')) {
    const key = id.split('/')[1];
    if (!VALID.has(key)) return NextResponse.json({ error: 'ভুল কী' }, { status: 400 });
    const data = await fetch(hit.url).then(r => r.blob());
    await put(`letters/${key}`, data, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: data.type || 'audio/webm',
      cacheControlMaxAge: 60,
    });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'ভুল অনুরোধ' }, { status: 400 });
}
