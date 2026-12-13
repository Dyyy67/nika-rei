import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { Person } from './config';

export const newId = (col: string) => doc(collection(db, col)).id;

/** Thrown when someone else changed the document after you loaded it. */
export class ConflictError extends Error {
  constructor(public current: Record<string, any>) { super('conflict'); }
}

/**
 * Create-or-update inside a transaction with optimistic revision checking.
 * - baseRev === null: new document (client-generated id, so retries never duplicate)
 * - baseRev === number: only succeeds if the stored `rev` still matches
 * - baseRev === 'force': deliberate overwrite after the user chose "keep mine"
 */
export async function saveDoc(col: string, id: string, baseRev: number | null | 'force', data: Record<string, unknown>) {
  const r = doc(db, col, id);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(r);
    if (!snap.exists()) {
      tx.set(r, { ...data, rev: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      return 1;
    }
    const cur = snap.data();
    if (baseRev !== 'force' && baseRev !== null && cur.rev !== baseRev) throw new ConflictError({ id, ...cur });
    const rev = ((cur.rev as number) ?? 0) + 1;
    tx.update(r, { ...data, rev, updatedAt: serverTimestamp() });
    return rev;
  });
}

export async function logActivity(who: Person, text: string) {
  try { await addDoc(collection(db, 'activities'), { who, text, createdAt: serverTimestamp() }); } catch { /* feed is best-effort */ }
}
export async function removeItem(col: string, id: string) { await deleteDoc(doc(db, col, id)); }

/* ---------- Audio: stored in Firestore as ~500 KB chunks (no paid Storage needed) ---------- */
const CHUNK = 500 * 1024;
const toBase64 = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1] ?? '');
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});

async function deleteChunks(id: string) {
  const snap = await getDocs(collection(db, 'music', id, 'chunks'));
  for (let i = 0; i < snap.docs.length; i += 20) {
    const b = writeBatch(db);
    snap.docs.slice(i, i + 20).forEach((d) => b.delete(d.ref));
    await b.commit();
  }
}
/** Writes the audio chunks. The song's metadata doc is written afterwards, so a half-finished upload never shows up. */
export async function uploadAudio(id: string, file: File, onProgress: (p: number) => void, cancel: { current: boolean }) {
  const n = Math.ceil(file.size / CHUNK);
  try {
    for (let i = 0; i < n; i += 4) {
      if (cancel.current) throw Object.assign(new Error('cancelled'), { code: 'storage/canceled' });
      const b = writeBatch(db);
      for (let j = i; j < Math.min(n, i + 4); j++) {
        b.set(doc(db, 'music', id, 'chunks', String(j).padStart(4, '0')), { i: j, data: await toBase64(file.slice(j * CHUNK, (j + 1) * CHUNK)) });
      }
      await b.commit();
      onProgress(Math.min(n, i + 4) / n);
    }
  } catch (e) { await deleteChunks(id).catch(() => {}); throw e; }
  return n;
}
export async function removeTrack(id: string) { await deleteChunks(id); await deleteDoc(doc(db, 'music', id)); }
export async function discardChunks(id: string) { await deleteChunks(id); }

const urlCache = new Map<string, string>();
export async function loadTrackUrl(t: { id: string; contentType: string }) {
  const hit = urlCache.get(t.id);
  if (hit) return hit;
  const snap = await getDocs(query(collection(db, 'music', t.id, 'chunks'), orderBy('i')));
  const parts = snap.docs.map((d) => {
    const bin = atob(d.data().data as string);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  });
  const url = URL.createObjectURL(new Blob(parts, { type: t.contentType }));
  urlCache.set(t.id, url);
  return url;
}

/* ---------- Photos: resized in the browser, stored as one small Firestore doc each ---------- */
export async function compressImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.82, 0.7, 0.55, 0.4]) {
    const url = c.toDataURL('image/jpeg', q);
    if (url.length <= 900000) return url;
  }
  throw new Error('too big');
}
export const savePhoto = (id: string, data: string) => setDoc(doc(db, 'photos', id), { data });
export const deletePhoto = (id: string) => deleteDoc(doc(db, 'photos', id)).catch(() => {});
const photoCache = new Map<string, string>();
export async function loadPhoto(id: string, v: number) {
  const k = `${id}:${v}`;
  const hit = photoCache.get(k);
  if (hit) return hit;
  const d = await getDoc(doc(db, 'photos', id));
  const data = (d.data()?.data as string) ?? '';
  if (data) photoCache.set(k, data);
  return data;
}

const AUDIO: Record<string, string> = {
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg',
  opus: 'audio/ogg', flac: 'audio/flac', weba: 'audio/webm',
};
export function audioType(f: File): string | null {
  if (f.type.startsWith('audio/')) return f.type;
  return AUDIO[f.name.split('.').pop()?.toLowerCase() ?? ''] ?? null;
}
