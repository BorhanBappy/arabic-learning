'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, X } from 'lucide-react';
import MakhrajDiagram from '@/components/MakhrajDiagram';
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

  // আওয়াজ: ফাইল থাকলে ফাইল, না থাকলে ব্রাউজারের আরবি ভয়েস
  const play = useCallback(
    (key: string, speakText: string) => {
      stopAll();
      setMsg('');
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
    [assets.audio, stopAll]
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
