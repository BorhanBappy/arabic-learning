'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { LETTERS } from '@/lib/arabicLetters';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
type Sub = { id: string; url: string; at: number };

const baseId = (key: string) => (key.endsWith('-name') ? key.slice(0, -5) : key);
const labelOf = (key: string) => {
  const l = LETTERS.find(x => x.id === baseId(key));
  return l ? `${l.ch} ${l.nameBn} (${key.endsWith('-name') ? 'নাম' : 'আওয়াজ'})` : key;
};
const order = (key: string) => LETTERS.findIndex(x => x.id === baseId(key)) * 2 + (key.endsWith('-name') ? 1 : 0);

export default function AdminPanel() {
  const [pw, setPw] = useState('');
  const [authed, setAuthed] = useState(false);
  const [subs, setSubs] = useState<Record<string, Sub[]>>({});
  const [pub, setPub] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (password: string) => {
    setBusy(true);
    try {
      const r = await fetch(`${basePath}/api/submissions/`, { headers: { 'x-admin-password': password }, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        sessionStorage.removeItem('adminPw');
        setAuthed(false);
        setMsg(j.error || 'লোড হয়নি');
        return;
      }
      sessionStorage.setItem('adminPw', password);
      setSubs(j.subs);
      setPub(j.pub);
      setAuthed(true);
    } catch {
      setMsg('নেটওয়ার্ক সমস্যা');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('adminPw');
    if (saved) { setPw(saved); load(saved); }
  }, [load]);

  const act = async (action: 'approve' | 'delete', id: string) => {
    if (action === 'delete' && !window.confirm('মুছে ফেলবেন?')) return;
    setBusy(true);
    const r = await fetch(`${basePath}/api/submissions/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': pw },
      body: JSON.stringify({ action, id }),
    }).catch(() => null);
    setBusy(false);
    if (!r || !r.ok) {
      setMsg((r && (await r.json().catch(() => ({}))).error) || 'হয়নি');
      return;
    }
    await load(pw);
    setMsg(action === 'approve' ? 'সবার জন্য সেভ হয়েছে।' : 'মুছে গেছে।');
  };

  if (!authed) {
    return (
      <form onSubmit={e => { e.preventDefault(); load(pw); }} className="mx-auto mt-10 max-w-sm space-y-3">
        <h1 className="text-xl font-bold">অ্যাডমিন</h1>
        <input
          type="password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          placeholder="পাসওয়ার্ড"
          className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
        />
        <button disabled={busy || !pw} className="rounded-lg bg-brand-600 px-4 py-2 text-white hover:bg-brand-700 disabled:opacity-50">
          ঢুকুন
        </button>
        {msg && <p className="text-sm text-amber-700 dark:text-amber-300">{msg}</p>}
      </form>
    );
  }

  const keys = Array.from(new Set([...Object.keys(subs), ...Object.keys(pub)])).sort((a, b) => order(a) - order(b));
  const btn =
    'inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-brand-50 dark:border-slate-600 dark:hover:bg-slate-800 disabled:opacity-50';

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
        <h1 className="text-2xl font-bold">অ্যাডমিন: জমা পড়া ভয়েস</h1>
        <button
          onClick={() => { sessionStorage.removeItem('adminPw'); setAuthed(false); setPw(''); }}
          className={btn}
        >
          বেরিয়ে যান
        </button>
      </header>
      {msg && <p className="text-sm text-emerald-700 dark:text-emerald-300">{msg}</p>}
      {keys.length === 0 && <p className="text-slate-500">কোনো জমা নেই।</p>}

      {keys.map(key => (
        <section key={key} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <h2 className="mb-2 font-semibold">
            {labelOf(key)} <span className="text-xs font-normal text-slate-500">· {(subs[key] ?? []).length}/5 জমা</span>
          </h2>
          {pub[key] && (
            <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 p-2 dark:bg-emerald-900/20">
              <span className="text-xs text-emerald-700 dark:text-emerald-200">এখন চালু আছে</span>
              <audio controls src={pub[key]} className="h-8" />
              <button disabled={busy} onClick={() => act('delete', `letters/${key}`)} className={btn}>
                <Trash2 className="h-3 w-3" /> সরান
              </button>
            </div>
          )}
          <ul className="space-y-2">
            {[...(subs[key] ?? [])].sort((a, b) => a.at - b.at).map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2">
                <span className="w-5 text-xs text-slate-500">{i + 1}</span>
                <audio controls src={s.url} className="h-8" />
                <button disabled={busy} onClick={() => act('approve', s.id)} className={btn}>
                  <Check className="h-3 w-3" /> এটা সেভ করুন
                </button>
                <button disabled={busy} onClick={() => act('delete', s.id)} className={btn}>
                  <Trash2 className="h-3 w-3" /> মুছুন
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
