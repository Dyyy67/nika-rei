import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInAnonymously, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, authReady, db } from './firebase';
import { PEOPLE, type Person } from './config';

type Status = 'checking' | 'locked' | 'unlocked';
interface Ctx {
  status: Status; me: Person | null; setMe: (p: Person) => void;
  verify: (word: string) => Promise<void>; enter: () => Promise<void>; lock: () => void;
}
const SessionCtx = createContext<Ctx>(null!);
export const useSession = () => useContext(SessionCtx);
export function useMe(): Person {
  const { me } = useSession();
  return me ?? 'Nika';
}
const SESSION_MS = 12 * 60 * 60 * 1000; // must match the 12h in firestore.rules

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('checking');
  const [me, setMeState] = useState<Person | null>(() => {
    const v = localStorage.getItem('nr-me');
    return (PEOPLE as readonly string[]).includes(v ?? '') ? (v as Person) : null;
  });

  useEffect(() => {
    let timer: number | undefined;
    let unsub: (() => void) | undefined;
    let cancelled = false;
    authReady.then(() => {
      if (cancelled) return;
      unsub = onAuthStateChanged(auth, async (user) => {
        window.clearTimeout(timer);
        if (!user) return setStatus('locked');
        try {
          // Probe: this read is only allowed by the security rules if this browser has unlocked.
          await getDoc(doc(db, 'settings', 'shared'));
          setStatus('unlocked');
          timer = window.setTimeout(() => signOut(auth), SESSION_MS);
        } catch {
          setStatus((s) => (s === 'unlocked' ? s : 'locked'));
        }
      });
    });
    return () => { cancelled = true; unsub?.(); window.clearTimeout(timer); };
  }, []);

  /** Asks Firestore's security rules to compare the word with the private secret. Throws permission-denied if wrong. */
  const verify = useCallback(async (word: string) => {
    await authReady;
    const cred = auth.currentUser ?? (await signInAnonymously(auth)).user;
    await setDoc(doc(db, 'unlocked', cred.uid), { word: word.trim().toLowerCase(), at: serverTimestamp() });
  }, []);
  const enter = useCallback(async () => {
    setStatus('unlocked');
    window.setTimeout(() => signOut(auth), SESSION_MS);
  }, []);
  const lock = useCallback(() => { setStatus('locked'); signOut(auth); }, []);
  const setMe = useCallback((p: Person) => { localStorage.setItem('nr-me', p); setMeState(p); }, []);

  const value = useMemo(() => ({ status, me, setMe, verify, enter, lock }), [status, me, setMe, verify, enter, lock]);
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}
