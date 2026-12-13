import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import type { Activity, Memory, Track, Writing } from './types';

interface DataState {
  letters: Writing[]; notes: Writing[]; music: Track[]; memories: Memory[]; activities: Activity[];
  welcomes: string[] | null; loading: boolean; error: string | null;
}
const Ctx = createContext<DataState>(null!);
export const useData = () => useContext(Ctx);

function conv<T>(d: QueryDocumentSnapshot): T {
  const raw = d.data({ serverTimestamps: 'estimate' });
  const o: Record<string, unknown> = { id: d.id, ...raw };
  for (const k of ['createdAt', 'updatedAt']) o[k] = raw[k]?.toDate?.() ?? null;
  return o as T;
}

const COLS = ['letters', 'notes', 'music', 'memories', 'activities'] as const;

export function DataProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Omit<DataState, 'loading' | 'error' | 'welcomes'>>({
    letters: [], notes: [], music: [], memories: [], activities: [],
  });
  const [ready, setReady] = useState<Set<string>>(new Set());
  const [welcomes, setWelcomes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubs = COLS.map((name) => {
      const q = name === 'activities'
        ? query(collection(db, name), orderBy('createdAt', 'desc'), limit(15))
        : query(collection(db, name), orderBy('createdAt', 'desc'));
      return onSnapshot(
        q,
        (snap) => {
          setS((p) => ({ ...p, [name]: snap.docs.map((d) => conv(d)) }));
          setReady((r) => (r.has(name) ? r : new Set(r).add(name)));
        },
        () => setError("We couldn't load everything. Please reload the page."),
      );
    });
    unsubs.push(onSnapshot(doc(db, 'settings', 'shared'), (d) => setWelcomes(d.data()?.welcomes ?? null), () => {}));
    return () => unsubs.forEach((u) => u());
  }, []);

  return <Ctx.Provider value={{ ...s, welcomes, loading: ready.size < COLS.length && !error, error }}>{children}</Ctx.Provider>;
}
