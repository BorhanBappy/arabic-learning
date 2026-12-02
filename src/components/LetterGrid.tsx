'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CloudUpload, Download, Mic, Square, Trash2, Upload, Volume2, X } from 'lucide-react';
import MakhrajDiagram from '@/components/MakhrajDiagram';
import { deleteClip, extFor, getClip, listClipKeys, putClip } from '@/lib/customAudio';
import { AREA_LABEL, LETTERS, ZONES, zoneById, type Letter, type Zone } from '@/lib/arabicLetters';

export type AssetMap = {
  audio: Record<string, string>;  // "ba" -> "ba.mp3", "ba-name" -> "ba-name.mp3"
  images: Record<string, string>; // "ba" or zone id -> "file.png"
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const FILTERS: { key: 'all' | Zone['area']; label: string }[] = [
  { key: 'all', label: 'সব' },
  { key: 'jawf', label: 'জাওফ' },
  { key: 'halq', label: 'গলা' },
  { key: 'jibba', label: 'জিহ্বা' },
  { key: 'thot', label: 'ঠোঁট' },
];

const weightClass: Record<Letter['weight'], string> = {
  'মোটা': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
  'পাতলা': 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200',
  'অবস্থাভেদে': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200',
};

export default function LetterGrid({ assets }: { assets: AssetMap }) {
  const [filter, setFilter] = useState<'all' | Zone['area']>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [showNasal, setShowNasal] = useState(false);
  const [msg, setMsg] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const list = useMemo(
    () => LETTERS.filter(l => filter === 'all' || zoneById(l.zone).area === filter),
    [filter]
  );
  const idx = openId ? LETTERS.findIndex(l => l.id === openId) : -1;
  const letter = idx >= 0 ? LETTERS[idx] : null;
  const zone = letter ? zoneById(letter.zone) : null;

  const stopAll = useCallback(() => {
    audioRef.current?.pause();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const close = useCallback(() => {
    stopAll();
    setOpenId(null);
    setShowNasal(false);
    setMsg('');
  }, [stopAll]);

  const go = useCallback(
    (d: number) => {
      if (idx < 0) return;
      stopAll();
      setMsg('');
      setOpenId(LETTERS[(idx + d + LETTERS.length) % LETTERS.length].id);
    },
    [idx, stopAll]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  // নিজের ভয়েস (IndexedDB)
  const [custom, setCustom] = useState<Set<string>>(new Set());
  const [recKey, setRecKey] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  // সবার জন্য সেভ করা ভয়েস (সার্ভারে)
  const [shared, setShared] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listClipKeys().then(k => setCustom(new Set(k.map(String)))).catch(() => {});
    fetch(`${basePath}/api/voice/`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : {}))
      .then(setShared)
      .catch(() => {});
  }, []);

  const askPassword = () => {
    let pw = sessionStorage.getItem('voicePw');
    if (!pw) {
      pw = window.prompt('পাসওয়ার্ড দিন') || '';
      if (pw) sessionStorage.setItem('voicePw', pw);
    }
    return pw;
  };

  const shareClip = useCallback(async (key: string) => {
    const blob = await getClip(key);
    const password = askPassword();
    if (!blob || !password) return;
    setBusy(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.set('key', key);
      fd.set('password', password);
      fd.set('file', blob, key);
      const r = await fetch(`${basePath}/api/voice/`, { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 401) sessionStorage.removeItem('voicePw');
        setMsg(j.error || 'আপলোড হয়নি।');
      } else {
        setShared(s => ({ ...s, [key]: j.url }));
        setMsg('সবার জন্য সেভ হয়েছে।');
      }
    } catch {
      setMsg('নেটওয়ার্ক সমস্যা, আপলোড হয়নি।');
    } finally {
      setBusy(false);
    }
  }, []);

  const unshareClip = useCallback(async (key: string) => {
    const password = askPassword();
    if (!password) return;
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch(`${basePath}/api/voice/`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, password }),
      });
      if (!r.ok) {
        if (r.status === 401) sessionStorage.removeItem('voicePw');
        setMsg((await r.json().catch(() => ({}))).error || 'মোছা হয়নি।');
      } else {
        setShared(s => { const n = { ...s }; delete n[key]; return n; });
        setMsg('সার্ভার থেকে মুছে গেছে।');
      }
    } catch {
      setMsg('নেটওয়ার্ক সমস্যা।');
    } finally {
      setBusy(false);
    }
  }, []);

  const saveClip = useCallback(async (key: string, blob: Blob) => {
    await putClip(key, blob);
    setCustom(s => new Set(s).add(key));
  }, []);

  const removeClip = useCallback(async (key: string) => {
    await deleteClip(key);
    setCustom(s => { const n = new Set(s); n.delete(key); return n; });
  }, []);

  const startRec = useCallback(async (key: string) => {
    setMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        setRecKey(null);
        saveClip(key, new Blob(chunks, { type: rec.mimeType })).catch(() => setMsg('সেভ করা যায়নি।'));
      };
      recRef.current = rec;
      rec.start();
      setRecKey(key);
    } catch {
      setMsg('মাইক্রোফোন চালু করা যায়নি। ব্রাউজারে মাইক্রোফোনের অনুমতি দিন (https বা localhost লাগে)।');
    }
  }, [saveClip]);

  const stopRec = useCallback(() => recRef.current?.stop(), []);

  const downloadClip = useCallback(async (key: string) => {
    const blob = await getClip(key);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${key}.${extFor(blob)}`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  // আওয়াজ: এই ডিভাইসের ভয়েস, সবার ভয়েস, ফাইল, না থাকলে ব্রাউজারের আরবি ভয়েস
  const play = useCallback(
    async (key: string, speakText: string) => {
      stopAll();
      setMsg('');
      if (custom.has(key)) {
        const blob = await getClip(key).catch(() => undefined);
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = new Audio(url);
          audioRef.current = a;
          a.onended = () => URL.revokeObjectURL(url);
          a.play().catch(() => setMsg('অডিও চালানো যায়নি।'));
          return;
        }
      }
      if (shared[key]) {
        const a = new Audio(shared[key]);
        audioRef.current = a;
        a.play().catch(() => setMsg('অডিও চালানো যায়নি।'));
        return;
      }
      const file = assets.audio[key];
      if (file) {
        const a = new Audio(`${basePath}/audio/letters/${encodeURIComponent(file)}`);
        audioRef.current = a;
        a.play().catch(() => setMsg('অডিও চালানো যায়নি।'));
        return;
      }
      if (!('speechSynthesis' in window)) {
        setMsg('এই ব্রাউজারে আওয়াজ চালানো যায় না। public/audio/letters/ ফোল্ডারে অডিও ফাইল দিন।');
        return;
      }
      const speak = () => {
        const voices = window.speechSynthesis.getVoices();
        const ar = voices.find(v => v.lang.toLowerCase().startsWith('ar'));
        if (!ar) {
          setMsg('এই ডিভাইসে আরবি ভয়েস নেই। public/audio/letters/ ফোল্ডারে অডিও ফাইল দিলে সেটাই বাজবে।');
          return;
        }
        const u = new SpeechSynthesisUtterance(speakText);
        u.lang = ar.lang;
        u.voice = ar;
        u.rate = 0.6;
        window.speechSynthesis.speak(u);
      };
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.onvoiceschanged = null;
          speak();
        };
        setTimeout(speak, 400);
      } else {
        speak();
      }
    },
    [assets.audio, custom, shared, stopAll]
  );

  const imgFor = (l: Letter) => assets.images[l.id] ?? assets.images[l.zone];
  const sameZone = letter ? LETTERS.filter(l => l.zone === letter.zone && l.id !== letter.id) : [];
  const nasal = ZONES.find(z => z.id === 'khaishum')!;

  return (
    <>
      <div className="flex flex-wrap gap-2" role="tablist">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              filter === f.key
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-slate-300 hover:bg-brand-50 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div dir="rtl" className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
        {list.map(l => (
          <button
            key={l.id}
            onClick={() => setOpenId(l.id)}
            className="flex flex-col items-center rounded-xl border border-slate-200 bg-white py-3 shadow-sm transition hover:border-brand-500 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <span lang="ar" className="font-arabic text-5xl leading-[1.6]">{l.ch}</span>
            <span dir="ltr" className="text-xs text-slate-600 dark:text-slate-300">{l.nameBn}</span>
          </button>
        ))}
      </div>

      <button
        onClick={() => { setShowNasal(true); setOpenId(null); }}
        className="w-full rounded-xl border border-dashed border-slate-300 p-3 text-left text-sm hover:bg-brand-50 dark:border-slate-700 dark:hover:bg-slate-800"
      >
        <span className="font-semibold">খাইশুম (গুন্নাহর স্থান)</span>
        <span className="block text-slate-500">নাকের বাঁশি, ছবিসহ দেখতে ট্যাপ করুন।</span>
      </button>

      {(letter && zone) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onClick={close}>
          <div
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <button onClick={() => go(-1)} aria-label="আগের হরফ" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-sm text-slate-500">{idx + 1} / {LETTERS.length}</span>
              <div className="flex items-center">
                <button onClick={() => go(1)} aria-label="পরের হরফ" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button onClick={close} aria-label="বন্ধ" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="text-center">
              <div lang="ar" className="font-arabic text-8xl leading-[1.5]">{letter.ch}</div>
              <div className="text-lg font-semibold">{letter.nameBn}</div>
              <div className="mt-2 flex justify-center gap-2">
                <button
                  onClick={() => play(letter.id, letter.id === 'alif' ? 'أَ' : `${letter.ch}َ`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-white hover:bg-brand-700"
                >
                  <Volume2 className="h-4 w-4" /> আওয়াজ
                </button>
                <button
                  onClick={() => play(`${letter.id}-name`, letter.arName)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-600 px-4 py-2 text-brand-700 hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800"
                >
                  <Volume2 className="h-4 w-4" /> নাম
                </button>
              </div>
              {msg && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{msg}</p>}

              <details className="mt-3 rounded-lg border border-slate-200 p-2 text-left text-sm dark:border-slate-700">
                <summary className="cursor-pointer font-semibold text-brand-600">আমার ভয়েস (রেকর্ড / আপলোড)</summary>
                <p className="mt-1 text-xs text-slate-500">
                  রেকর্ড আগে এই ডিভাইসে থাকে, শুনে টেস্ট করুন। ঠিক হলে "সবার জন্য সেভ" চাপলে সবাই শুনতে পাবে (পাসওয়ার্ড লাগবে)।
                </p>
                {([
                  { key: letter.id, label: 'আওয়াজ' },
                  { key: `${letter.id}-name`, label: 'নাম' },
                ]).map(slot => {
                  const has = custom.has(slot.key);
                  const rec = recKey === slot.key;
                  const btn = 'inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-brand-50 dark:border-slate-600 dark:hover:bg-slate-800';
                  return (
                    <div key={slot.key} className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="w-14 font-medium">{slot.label}</span>
                      {rec ? (
                        <button onClick={stopRec} className={`${btn} border-red-500 text-red-600`}>
                          <Square className="h-3 w-3" /> থামান
                        </button>
                      ) : (
                        <button onClick={() => startRec(slot.key)} disabled={recKey !== null} className={btn}>
                          <Mic className="h-3 w-3" /> রেকর্ড
                        </button>
                      )}
                      <label className={`${btn} cursor-pointer`}>
                        <Upload className="h-3 w-3" /> আপলোড
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={e => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) saveClip(slot.key, f).catch(() => setMsg('সেভ করা যায়নি।'));
                          }}
                        />
                      </label>
                      {has && (
                        <>
                          <button onClick={() => play(slot.key, '')} className={btn}><Volume2 className="h-3 w-3" /> শুনুন</button>
                          <button onClick={() => shareClip(slot.key)} disabled={busy} className={btn}><CloudUpload className="h-3 w-3" /> সবার জন্য সেভ</button>
                          <button onClick={() => downloadClip(slot.key)} className={btn}><Download className="h-3 w-3" /> ডাউনলোড</button>
                          <button onClick={() => removeClip(slot.key)} className={btn}><Trash2 className="h-3 w-3" /> মুছুন</button>
                        </>
                      )}
                      {shared[slot.key] && (
                        <>
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">সবার জন্য সেভ আছে</span>
                          <button onClick={() => unshareClip(slot.key)} disabled={busy} className={btn}><Trash2 className="h-3 w-3" /> সার্ভার থেকে মুছুন</button>
                        </>
                      )}
                    </div>
                  );
                })}
              </details>
            </div>

            <div className="mt-4">
              {imgFor(letter) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${basePath}/images/makhraj/${encodeURIComponent(imgFor(letter))}`}
                  alt={`${letter.nameBn}-এর মাখরাজ`}
                  className="mx-auto max-h-72 w-full rounded-lg object-contain"
                />
              ) : (
                <MakhrajDiagram zone={zone} className="mx-auto w-full max-w-[280px]" />
              )}
              <p className="mt-1 text-center text-xs text-slate-500">লাল চিহ্নিত জায়গা থেকে হরফটি বের হয়</p>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-brand-600">
                  মাখরাজ
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-normal text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {AREA_LABEL[zone.area]} · নং {zone.no}
                  </span>
                </p>
                <p className="font-medium">{zone.title}</p>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{zone.where}</p>
              </div>

              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-brand-600">
                  উচ্চারণ কীভাবে হবে
                  <span className={`rounded px-1.5 py-0.5 text-xs font-normal ${weightClass[letter.weight]}`}>{letter.weight}</span>
                </p>
                <p className="leading-relaxed">{letter.how}</p>
              </div>

              {sameZone.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-brand-600">একই মাখরাজের অন্য হরফ</p>
                  <div className="mt-1 flex gap-2">
                    {sameZone.map(l => (
                      <button
                        key={l.id}
                        onClick={() => { stopAll(); setMsg(''); setOpenId(l.id); }}
                        lang="ar"
                        className="rounded-lg border border-slate-200 px-3 py-1 font-arabic text-3xl hover:bg-brand-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        {l.ch}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="rounded-lg bg-slate-100 p-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                সঠিক উচ্চারণের জন্য কোনো কারী বা উস্তাদের কাছে শুনে মিলিয়ে নিন।
              </p>
            </div>
          </div>
        </div>
      )}

      {showNasal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onClick={close}>
          <div
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">খাইশুম (নাকের বাঁশি)</h2>
              <button onClick={close} aria-label="বন্ধ" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <MakhrajDiagram zone={nasal} className="mx-auto w-full max-w-[280px]" />
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{nasal.where}</p>
            <p className="mt-2 leading-relaxed">
              গুন্নাহ মানে নাকের ভেতর থেকে আসা মিষ্টি সুর। নুন (ن) বা মীম (م) তাশদীদযুক্ত হলে, এবং ইখফা, ইদগাম ও ইকলাবে এই সুর এক আলিফ (২ হরকত) পরিমাণ টানতে হয়।
            </p>
          </div>
        </div>
      )}
    </>
  );
}
