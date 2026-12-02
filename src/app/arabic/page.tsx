import fs from 'node:fs';
import path from 'node:path';
import Shell from '@/components/Shell';
import LetterGrid, { type AssetMap } from '@/components/LetterGrid';
import type { DocEntry } from '@/lib/types';

function readIndex(): DocEntry[] {
  const p = path.join(process.cwd(), 'public', 'doc-index.json');
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

// public/audio/letters/<id>.mp3  এবং  public/images/makhraj/<id বা মাখরাজ-id>.png সরাসরি তুলে নেয়
function scan(dir: string, exts: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  const full = path.join(process.cwd(), 'public', dir);
  if (!fs.existsSync(full)) return out;
  for (const f of fs.readdirSync(full)) {
    const ext = path.extname(f).slice(1).toLowerCase();
    if (!exts.includes(ext)) continue;
    out[path.basename(f, path.extname(f))] = f;
  }
  return out;
}

export const metadata = { title: 'আরবি হরফ ও মাখরাজ' };

export default function ArabicPage() {
  const assets: AssetMap = {
    audio: scan('audio/letters', ['mp3', 'm4a', 'ogg', 'wav', 'webm']),
    images: scan('images/makhraj', ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif']),
  };
  return (
    <Shell entries={readIndex()}>
      <div className="space-y-4">
        <header className="space-y-1 border-b border-slate-200 pb-3 dark:border-slate-800">
          <h1 className="text-2xl font-bold sm:text-3xl">আরবি হরফ ও মাখরাজ</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            কোনো হরফে ট্যাপ করুন: আওয়াজ শুনুন, কোন জায়গা থেকে বের হয় ছবিতে দেখুন এবং উচ্চারণের নিয়ম পড়ুন।
          </p>
        </header>
        <LetterGrid assets={assets} />
      </div>
    </Shell>
  );
}
