import type { Zone } from '@/lib/arabicLetters';

// মুখ ও গলার পাশ থেকে কাটা চিত্র (বাঁ দিকে ঠোঁট, ডান দিকে গলা)
export default function MakhrajDiagram({ zone, className = '' }: { zone: Zone; className?: string }) {
  return (
    <svg
      viewBox="0 0 300 300"
      className={className}
      role="img"
      aria-label={`মাখরাজ: ${zone.title}`}
    >
      {/* মাথা/মুখমণ্ডল */}
      <path
        d="M110 18 C72 20 58 58 62 88 L34 110 Q31 118 42 120 L56 122 L54 133 Q44 141 53 148 Q44 156 53 164 L57 184 Q56 212 78 234 L126 262 L190 294 L272 294 L272 42 C246 22 170 12 110 18 Z"
        className="fill-amber-50 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-500"
        strokeWidth="2"
      />
      {/* নাকের ভেতরের ফাঁকা */}
      <path
        d="M74 112 C96 80 176 78 232 96 L236 112 C190 104 130 104 82 126 Z"
        className="fill-sky-100 stroke-sky-300 dark:fill-sky-950 dark:stroke-sky-700"
        strokeWidth="1.5"
      />
      {/* মুখ গহ্বর */}
      <path
        d="M62 140 C100 104 170 100 198 118 C214 126 224 134 228 150 L236 150 L236 262 L226 262 L226 214 C200 206 150 214 104 206 C78 202 64 196 62 184 Z"
        className="fill-rose-50 dark:fill-slate-900"
      />
      {/* ওপরের তালু (শক্ত + নরম) */}
      <path
        d="M64 140 C100 108 168 104 198 120 C214 128 222 138 224 156"
        fill="none"
        className="stroke-slate-500 dark:stroke-slate-300"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* আলজিভ */}
      <path d="M222 140 q8 8 4 22 q-6 4 -8 -8 z" className="fill-rose-300 stroke-rose-400" strokeWidth="1" />
      {/* জিহ্বা */}
      <path
        d="M66 178 C86 160 128 160 160 160 C196 160 222 176 232 202 L228 230 C170 224 120 210 86 200 C70 196 62 188 66 178 Z"
        className="fill-rose-300 stroke-rose-500 dark:fill-rose-400/80"
        strokeWidth="1.5"
      />
      {/* ওপরের দাঁত */}
      <path d="M58 138 h10 v22 q-5 6 -10 0 z" className="fill-white stroke-slate-500" strokeWidth="1.5" />
      {/* নিচের দাঁত */}
      <path d="M58 170 h10 v20 q-5 6 -10 0 z" className="fill-white stroke-slate-500" strokeWidth="1.5" />
      {/* ঠোঁট */}
      <path d="M44 132 Q36 148 50 152 Q60 150 60 140 Z" className="fill-rose-400 stroke-rose-500" strokeWidth="1" />
      <path d="M46 152 Q38 170 54 176 Q64 172 62 162 Z" className="fill-rose-400 stroke-rose-500" strokeWidth="1" />
      {/* গলা ও স্বরযন্ত্র */}
      <path d="M236 150 L236 270" className="stroke-slate-500 dark:stroke-slate-300" strokeWidth="2" fill="none" />
      <path d="M226 262 L236 262 M228 270 L236 266" className="stroke-slate-500" strokeWidth="2" fill="none" />

      {/* লেবেল */}
      <g className="fill-slate-500 dark:fill-slate-400" fontSize="13">
        <text x="150" y="88" textAnchor="middle">নাক</text>
        <text x="34" y="204" textAnchor="middle">ঠোঁট</text>
        <text x="150" y="190" textAnchor="middle">জিহ্বা</text>
        <text x="254" y="210" textAnchor="middle">গলা</text>
        <text x="138" y="130" textAnchor="middle" opacity="0.8">তালু</text>
      </g>

      {/* চিহ্নিত স্থান */}
      {zone.marks.map((m, i) => (
        <ellipse
          key={i}
          cx={m.x}
          cy={m.y}
          rx={m.rx}
          ry={m.ry}
          transform={m.rot ? `rotate(${m.rot} ${m.x} ${m.y})` : undefined}
          className="fill-red-500/45 stroke-red-600"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
