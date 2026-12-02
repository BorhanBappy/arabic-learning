export type Ayah = {
  label: string;
  arabic: string;
  uccharon: string;
  meaning: string;
};

export type AyahDoc = {
  arabicTitle: string;
  ayahs: Ayah[];
};

export const AYAH_MODULES = ['quran', 'dua'];

function parseFields(lines: string[]) {
  const data: Record<string, string> = {};
  for (const line of lines) {
    const i = line.indexOf(':');
    if (i === -1) continue;
    data[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return data;
}

export function parseAyahDoc(md: string): AyahDoc {
  const raw = md.replace(/\r\n/g, '\n');
  const [head, ...blocks] = raw.split(/^## /m);
  const meta = parseFields(head.split('\n'));

  const ayahs: Ayah[] = blocks.map(block => {
    const [label, ...rest] = block.split('\n');
    const f = parseFields(rest);
    return {
      label: label.trim(),
      arabic: f.arabic ?? '',
      uccharon: f.uccharon ?? '',
      meaning: f.meaning ?? '',
    };
  });

  return { arabicTitle: meta.arabic_title ?? '', ayahs };
}
