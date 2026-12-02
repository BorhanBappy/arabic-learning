'use client';

import { useEffect, useState } from 'react';
import type { Ayah } from '@/lib/parseAyah';
import Tajweed from '@/components/Tajweed';
import { TAJWEED_RULES, type TajweedRule } from '@/lib/tajweedRules';

export default function AyahList({ ayahs }: { ayahs: Ayah[] }) {
  const [selected, setSelected] = useState<Ayah | null>(null);
  const [rule, setRule] = useState<TajweedRule | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRule(null);
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <details className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700">
        <summary className="cursor-pointer font-medium">রঙের নিয়ম (তাজবীদ)</summary>
        <p className="mt-2 text-xs text-slate-500">কোনো রঙে ট্যাপ করলে তার নিয়ম দেখতে পাবেন।</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TAJWEED_RULES.map(r => (
            <button
              key={r.cls}
              type="button"
              onClick={() => setRule(r)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 transition hover:bg-brand-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <span className={`inline-block h-3 w-3 rounded-full bg-current tj-${r.cls}`} />
              {r.label}
            </button>
          ))}
        </div>
      </details>

      <div className="space-y-3">
        {ayahs.map((a, i) => (
          <button
            key={i}
            onClick={() => setSelected(a)}
            dir="rtl"
            lang="ar"
            className="block w-full rounded-xl px-4 py-3 text-right font-arabic text-3xl leading-[2.4] transition hover:bg-brand-50 dark:hover:bg-slate-800"
          >
            <Tajweed text={a.arabic} />
          </button>
        ))}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <p className="mb-3 text-sm text-slate-500">{selected.label}</p>

            <p
              dir="rtl"
              lang="ar"
              className="mb-4 text-center font-arabic text-3xl leading-[2.2]"
            >
              <Tajweed text={selected.arabic} />
            </p>

            <div className="mb-3">
              <p className="text-xs font-semibold text-brand-600">বাংলা উচ্চারণ</p>
              <p>{selected.uccharon}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-brand-600">বাংলা অর্থ</p>
              <p>{selected.meaning}</p>
            </div>

            <button
              onClick={() => setSelected(null)}
              className="mt-5 w-full rounded-lg bg-brand-600 py-2 text-white hover:bg-brand-700"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}

      {rule && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setRule(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <span className={`inline-block h-4 w-4 rounded-full bg-current tj-${rule.cls}`} />
                {rule.label}
              </h2>
              <span dir="rtl" lang="ar" className={`font-arabic text-2xl tj-${rule.cls}`}>
                {rule.arabicName}
              </span>
            </div>

            <p className="mb-3 font-semibold leading-relaxed">{rule.heading}</p>

            <div className="mb-3 space-y-2 leading-relaxed">
              <p>
                <span className="font-bold text-brand-600">নিয়ম :</span> {rule.niyom[0]}
              </p>
              {rule.niyom.slice(1).map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>

            {rule.letters && (
              <div className="mb-3">
                <p className="text-sm font-semibold text-brand-600">
                  হরফ{rule.lettersNote ? ` (${rule.lettersNote})` : ''} :
                </p>
                <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-[2]">
                  {rule.letters}
                </p>
              </div>
            )}

            <div>
              <p className="mb-1 font-bold text-brand-600">মেছাল :</p>
              <ul className="space-y-2">
                {rule.examples.map((ex, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700"
                  >
                    <span className="text-sm">{ex.uccharon}</span>
                    <span dir="rtl" lang="ar" className="font-arabic text-2xl">
                      <Tajweed text={ex.arabic} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => setRule(null)}
              className="mt-5 w-full rounded-lg bg-brand-600 py-2 text-white hover:bg-brand-700"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </>
  );
}
