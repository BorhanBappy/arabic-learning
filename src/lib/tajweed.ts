export type TajweedClass =
  | 'g'   // গুন্নাহ (নুন/মীম তাশদীদ)
  | 'ik'  // ইখফা
  | 'ig'  // ইদগাম (গুন্নাহসহ)
  | 'iw'  // ইদগাম (গুন্নাহ ছাড়া)
  | 'iq'  // ইকলাব
  | 'q'   // কলকলা
  | 'm'   // মাদ্দ (স্বাভাবিক)
  | 'mp'  // মাদ্দ আরিদ (ওয়াকফে)
  | 'ml'  // মাদ্দ (দীর্ঘ)
  | 's';  // নীরব (হামযাতুল ওয়াসল / লাম শামসিয়্যা)

export type Segment = { text: string; cls?: TajweedClass };

const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const SHADDA = '\u0651';
const SUKUN = '\u0652';
const MADDAH = '\u0653';
const DAGGER = '\u0670';
const TANWEEN = ['\u064B', '\u064C', '\u064D'];
const WASLA = '\u0671'; // ٱ
const TATWEEL = '\u0640';

const SHAMS = 'تثدذرزسشصضطظلن';
const IKHFA = 'تثجدذزسشصضطظفقك';
const IDGHAM_GHUNNA = 'ينمو';
const IDGHAM_NO = 'لر';
const QALQALA = 'قطبجد';
const HAMZA = 'ءأإؤئ';

type Unit = { word: number; chars: string[]; cls: (TajweedClass | undefined)[] };

function parse(text: string): Unit[] {
  const units: Unit[] = [];
  text
    .split(/\s+/)
    .filter(Boolean)
    .forEach((w, wi) => {
      const re = /(\P{Mn})(\p{Mn}*)/gu;
      let m: RegExpExecArray | null;
      while ((m = re.exec(w))) {
        const chars = Array.from(m[0]);
        units.push({ word: wi, chars, cls: chars.map(() => undefined) });
      }
    });
  return units;
}

const base = (u: Unit) => u.chars[0];
const has = (u: Unit, ch: string) => u.chars.indexOf(ch) > 0;
const isTanween = (u: Unit) => TANWEEN.some(t => has(u, t));
const hasVowel = (u: Unit) =>
  has(u, FATHA) || has(u, DAMMA) || has(u, KASRA) || isTanween(u);

function paint(u: Unit, c: TajweedClass, force = true) {
  u.chars.forEach((_, k) => {
    if (force || !u.cls[k]) u.cls[k] = c;
  });
}

function paintMarks(u: Unit, c: TajweedClass) {
  u.chars.forEach((ch, k) => {
    if (ch === DAGGER || ch === MADDAH) u.cls[k] = c;
  });
}

export function tajweed(text: string): Segment[] {
  const units = parse(text);
  const last = units.length - 1;

  // সামনের কার্যকর অক্ষর (হামযাতুল ওয়াসল বাদ দিয়ে)
  const nextIdx = (i: number, carrier = false) => {
    let j = i + 1;
    if (
      carrier &&
      units[j] &&
      units[j].word === units[i].word &&
      base(units[j]) === 'ا' &&
      units[j].chars.length === 1
    ) {
      j++;
    }
    while (units[j] && base(units[j]) === WASLA) j++;
    return j;
  };

  // ১) নীরব: হামযাতুল ওয়াসল ও লাম শামসিয়্যা
  units.forEach((u, i) => {
    if (base(u) === WASLA) paint(u, 's');
    if (
      base(u) === 'ل' &&
      u.chars.length === 1 &&
      i > 0 &&
      base(units[i - 1]) === WASLA &&
      units[i + 1] &&
      SHAMS.includes(base(units[i + 1])) &&
      has(units[i + 1], SHADDA)
    ) {
      paint(u, 's');
    }
  });

  // ২) গুন্নাহ: নুন/মীম তাশদীদযুক্ত
  units.forEach(u => {
    if ((base(u) === 'ن' || base(u) === 'م') && has(u, SHADDA)) paint(u, 'g');
  });

  // ৩) নুন সাকিন / তানবীন / মীম সাকিন
  units.forEach((u, i) => {
    const isN = base(u) === 'ن' && !hasVowel(u) && !has(u, SHADDA);
    const isT = isTanween(u);
    const isM = base(u) === 'م' && !hasVowel(u) && !has(u, SHADDA);
    if (!isN && !isT && !isM) return;

    const carrier = isT && has(u, '\u064B');
    const j = nextIdx(i, carrier);
    const nx = units[j];
    if (!nx) return;
    const nb = base(nx);
    const same = nx.word === u.word;

    let c: TajweedClass | undefined;
    if (isM) {
      if (nb === 'ب') c = 'ik';
      else if (nb === 'م' && !same) c = 'ig';
    } else if (nb === 'ب') c = 'iq';
    else if (!same && IDGHAM_GHUNNA.includes(nb)) c = 'ig';
    else if (!same && IDGHAM_NO.includes(nb)) c = 'iw';
    else if (IKHFA.includes(nb)) c = 'ik';

    if (!c) return;
    paint(u, c);
    if (carrier && j > i + 1) paint(units[i + 1], c);
    if (c === 'ig' || c === 'iw') paint(nx, c);
  });

  // ৪) কলকলা: সাকিনযুক্ত ق ط ب ج د, এবং আয়াতের শেষে (ওয়াকফে)
  units.forEach((u, i) => {
    if (QALQALA.includes(base(u)) && (has(u, SUKUN) || i === last)) {
      paint(u, 'q', false);
    }
  });

  // ৫) মাদ্দ
  units.forEach((u, i) => {
    const b = base(u);
    const prev = units[i - 1];
    const prevSame = prev && prev.word === u.word;
    const long = has(u, MADDAH) || b === 'آ';

    let kind: 'unit' | 'marks' | null = null;
    if (b === TATWEEL && has(u, DAGGER)) kind = 'unit';
    else if (has(u, DAGGER)) kind = 'marks';
    else if (b === '\u06E5' || b === '\u06E6') kind = 'unit';
    else if (b === 'آ' && prevSame && has(prev, FATHA)) kind = 'unit';
    else if (u.chars.filter(c => c !== MADDAH).length === 1 && prevSame) {
      if (b === 'ا' && has(prev, FATHA) && !isTanween(prev)) kind = 'unit';
      else if (b === 'و' && has(prev, DAMMA)) kind = 'unit';
      else if ((b === 'ي' || b === 'ى') && has(prev, KASRA)) kind = 'unit';
    }
    if (!kind) return;

    const rawNext = units[i + 1];
    if (rawNext && base(rawNext) === WASLA && !long) return; // ওয়াসলে মাদ্দ পড়ে যায়

    let c: TajweedClass = 'm';
    if (long) c = 'ml';
    else if (rawNext) {
      const sameWord = rawNext.word === u.word;
      if (HAMZA.includes(base(rawNext))) c = 'ml';
      else if (i + 1 === last) c = 'mp';
      else if (sameWord && (has(rawNext, SUKUN) || has(rawNext, SHADDA))) c = 'ml';
    }

    if (kind === 'unit') paint(u, c, false);
    else paintMarks(u, c);
  });

  // সেগমেন্ট তৈরি
  const out: Segment[] = [];
  const push = (text: string, cls?: TajweedClass) => {
    const lastSeg = out[out.length - 1];
    if (lastSeg && lastSeg.cls === cls) lastSeg.text += text;
    else out.push({ text, cls });
  };
  units.forEach((u, i) => {
    u.chars.forEach((ch, k) => push(ch, u.cls[k]));
    if (units[i + 1] && units[i + 1].word !== u.word) push(' ');
  });
  return out;
}
