import { tajweed } from '@/lib/tajweed';

export default function Tajweed({ text }: { text: string }) {
  return (
    <>
      {tajweed(text).map((seg, i) =>
        seg.cls ? (
          <span key={i} className={`tj-${seg.cls}`}>
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}
