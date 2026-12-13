import type { CSSProperties } from 'react';

const flower = (x: number, y: number) =>
  [[0, -6], [6, -2], [4, 5], [-4, 5], [-6, -2]].map(([dx, dy]) => `<circle cx='${x + dx}' cy='${y + dy}' r='4.5'/>`).join('') +
  `<circle cx='${x}' cy='${y}' r='2.5' fill='#FFF8F0' fill-opacity='.9'/>`;
const floralSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='150' height='150'><g fill='#D9A6B2' fill-opacity='.4'>${flower(30, 32)}${flower(108, 98)}</g><g fill='#A58F85' fill-opacity='.3'><circle cx='100' cy='24' r='2'/><circle cx='38' cy='110' r='2'/><circle cx='70' cy='64' r='1.5'/></g></svg>`;

export interface Paper { label: string; ruled: boolean; css: CSSProperties; swatch: string }
export const PAPERS: Record<string, Paper> = {
  cream: { label: 'Classic cream', ruled: true, swatch: '#FFF8F0', css: { backgroundColor: '#FFF8F0', borderColor: '#EADFD3' } },
  pink: { label: 'Pastel pink', ruled: true, swatch: '#F7DDE3', css: { backgroundColor: '#F7E1E6', borderColor: '#EFC3CD' } },
  vintage: {
    label: 'Vintage letter', ruled: false, swatch: '#EBDDBF',
    css: { backgroundColor: '#F0E3C8', backgroundImage: 'radial-gradient(ellipse at center, rgba(255,255,255,.35), rgba(165,120,60,.18))', borderColor: '#CDB48A', boxShadow: 'inset 0 0 40px rgba(140,100,50,.18)' },
  },
  white: { label: 'Minimalist white', ruled: false, swatch: '#FFFFFF', css: { backgroundColor: '#FFFFFF', borderColor: '#EADFD3' } },
  kraft: {
    label: 'Brown kraft', ruled: false, swatch: '#C9A57B',
    css: { backgroundColor: '#CFAE86', backgroundImage: 'repeating-linear-gradient(45deg, rgba(90,62,54,.04) 0 2px, transparent 2px 5px)', borderColor: '#A98558' },
  },
  floral: {
    label: 'Floral', ruled: false, swatch: '#FFF1F1',
    css: { backgroundColor: '#FFF4F2', backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(floralSvg)}")`, borderColor: '#F0CBD2' },
  },
  scrapbook: {
    label: 'Soft scrapbook', ruled: false, swatch: '#F6EBDD',
    css: { backgroundColor: '#FAF1E4', backgroundImage: 'radial-gradient(circle, rgba(165,143,133,.35) 1px, transparent 1.6px)', backgroundSize: '16px 16px', borderColor: '#E3D2BD' },
  },
};
export const paper = (id: string) => PAPERS[id] ?? PAPERS.cream;

export interface FontOpt { label: string; family: string; size: string; ruledSize?: string }
export const FONTS: Record<string, FontOpt> = {
  serif: { label: 'Elegant serif', family: "'Cormorant Garamond', serif", size: '1.3rem' },
  hand: { label: 'Handwriting', family: "'Caveat', cursive", size: '1.55rem' },
  type: { label: 'Typewriter', family: "'Special Elite', monospace", size: '1rem' },
  sans: { label: 'Modern sans', family: "'DM Sans', sans-serif", size: '1.02rem' },
  round: { label: 'Soft rounded', family: "'Quicksand', sans-serif", size: '1.08rem' },
};
export const font = (id: string) => FONTS[id] ?? FONTS.serif;

export const INKS = ['#3B2925', '#5A3E36', '#A58F85', '#A8566B', '#6E4A5E', '#4F5D4A'];

/** Text-area/body style: ruled paper gets real writing lines. */
export function bodyStyle(paperId: string, fontId: string, color: string): CSSProperties {
  const f = font(fontId);
  const ruled = paper(paperId).ruled;
  return {
    fontFamily: f.family, fontSize: f.size, color,
    lineHeight: ruled ? '32px' : '1.85',
    ...(ruled ? {
      backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent 31px, rgba(90,62,54,.14) 31px, rgba(90,62,54,.14) 32px)',
      backgroundAttachment: 'local',
    } : {}),
  };
}
