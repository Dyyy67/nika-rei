import type { SVGProps } from 'react';

export function Flower(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden {...p}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="24" cy="12" rx="6.5" ry="10" opacity=".85" transform={`rotate(${a} 24 24)`} />)}
      <circle cx="24" cy="24" r="5" fill="#FFF8F0" />
    </svg>
  );
}
export function Sprig(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden {...p}>
      <path d="M2 14c14-10 34-10 60 0" />
      {[12, 24, 36, 48].map((x, i) => <path key={x} d={`M${x} ${12 + (i % 2 ? 1 : 0)}c-2-5 1-8 5-8c1 4-1 7-5 8z`} fill="currentColor" opacity=".5" stroke="none" />)}
    </svg>
  );
}
export function Heart(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
      <path d="M12 21s-7.5-4.6-9.4-9.3C1.2 8.2 3.3 5 6.6 5c2 0 3.7 1.1 5.4 3.2C13.7 6.1 15.4 5 17.4 5c3.3 0 5.4 3.2 4 6.7C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}
export function Envelope(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden {...p}>
      <rect x="2" y="2" width="44" height="30" rx="4" /><path d="M3 5l21 16L45 5" />
    </svg>
  );
}
