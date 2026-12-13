import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useEffect, useState } from 'react';

export const cn = (...a: ClassValue[]) => twMerge(clsx(a));
export const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'just now';
export const fmtDateTime = (d: Date | null) =>
  d ? d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'just now';
export const fmtDuration = (s: number) => {
  if (!isFinite(s) || s < 0) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};
export const ts = (d: Date | null) => (d ? d.getTime() : Date.now());

export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function errMsg(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  if (code.includes('permission-denied') || code.includes('unauthorized') || code.includes('unauthenticated'))
    return 'Your session may have ended. Please reopen the site and enter the secret word again.';
  if (code.includes('unavailable') || code.includes('network') || code.includes('retry-limit'))
    return "Couldn't reach our little world. Check your connection and try again.";
  if (code.includes('canceled')) return 'Cancelled.';
  return 'Something went wrong. Please try again.';
}
