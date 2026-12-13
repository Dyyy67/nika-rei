import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Home as HomeIcon, Images, Music as MusicIcon, PenLine, WifiOff, type LucideIcon } from 'lucide-react';
import { useData } from '@/lib/data';
import { useMe, useSession } from '@/lib/session';
import { cn } from '@/lib/utils';
import { Loading } from './ui';
import { Flower, Heart } from './Decor';
import { Home } from '@/pages/Home';
import { Letters } from '@/pages/Letters';
import { Music } from '@/pages/Music';
import { Memories } from '@/pages/Memories';

export type Tab = 'home' | 'letters' | 'music' | 'memories';
const TABS: { id: Tab; label: string; short: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', short: 'Home', icon: HomeIcon },
  { id: 'letters', label: 'Letters & Notes', short: 'Letters', icon: PenLine },
  { id: 'music', label: 'Music', short: 'Music', icon: MusicIcon },
  { id: 'memories', label: 'Our Memories', short: 'Memories', icon: Images },
];
const parseHash = () => {
  const [t, sub] = location.hash.slice(1).split('/');
  return { tab: (TABS.some((x) => x.id === t) ? t : 'home') as Tab, sub };
};
export const seenAt = (k: string) => Number(localStorage.getItem('nr-seen-' + k) || 0);

export function Shell() {
  const { loading, error, letters, notes, music, memories } = useData();
  const { setMe, lock } = useSession();
  const me = useMe();
  const [route, setRoute] = useState(parseHash);
  const [, tick] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const h = () => setRoute(parseHash());
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('hashchange', h); window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('hashchange', h); window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => { tick((n) => n + 1); window.scrollTo({ top: 0 }); }, [route.tab]);

  const go = (tab: Tab, sub?: string) => { location.hash = sub ? `${tab}/${sub}` : tab; };
  const isNew = (items: { author: string; createdAt: Date | null; status?: string }[], k: string) =>
    items.some((x) => x.status !== 'draft' && x.author !== me && x.createdAt && x.createdAt.getTime() > seenAt(k));
  const dots: Partial<Record<Tab, boolean>> = {
    letters: route.tab !== 'letters' && isNew([...letters, ...notes], 'letters'),
    music: route.tab !== 'music' && isNew(music, 'music'),
    memories: route.tab !== 'memories' && isNew(memories, 'memories'),
  };

  return (
    <div className="min-h-[100dvh] pb-28 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-beige/80 bg-cream/85 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <button onClick={() => go('home')} className="flex items-center gap-2 font-display text-2xl text-cocoa">
            <Flower className="h-6 w-6 text-rose" /> Nika &amp; Rei
          </button>
          <nav className="hidden gap-1 md:flex" aria-label="Main">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => go(t.id)} className={cn('relative flex items-center gap-2 rounded-full px-4 py-2 text-sm transition', route.tab === t.id ? 'bg-blush text-cocoa' : 'text-choc hover:bg-beige')}>
                <t.icon className="h-4 w-4" />{t.label}
                {dots[t.id] && <span className="h-2 w-2 rounded-full bg-rose" aria-label="new" />}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-1 text-sm">
            <button onClick={() => setMe(me === 'Nika' ? 'Rei' : 'Nika')} className="rounded-full border border-beige bg-white/60 px-3 py-1.5 text-choc hover:bg-beige/60" title="Switch who you are">
              {me}
            </button>
            <button onClick={lock} className="rounded-full px-3 py-1.5 text-taupe hover:text-choc">Lock</button>
          </div>
        </div>
      </header>

      {!online && (
        <div className="flex items-center justify-center gap-2 bg-beige px-4 py-2 text-sm text-choc"><WifiOff className="h-4 w-4" /> You&rsquo;re offline. Changes will wait until you&rsquo;re back.</div>
      )}
      {error && <div className="bg-red-50 px-4 py-2 text-center text-sm text-red-900">{error}</div>}

      <main className="mx-auto max-w-5xl px-4 pt-6 md:pt-10">
        {loading ? <Loading /> : (
          <AnimatePresence mode="wait">
            <motion.div key={route.tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {route.tab === 'home' && <Home go={go} />}
              {route.tab === 'letters' && <Letters openId={route.sub} />}
              {route.tab === 'music' && <Music />}
              {route.tab === 'memories' && <Memories />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <footer className="mx-auto mt-16 flex max-w-5xl items-center justify-center gap-1.5 px-4 text-sm text-taupe">
        Made for Nika &amp; Rei <Heart className="h-3 w-3 text-rose" />
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-beige bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Main">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map((t) => (
            <li key={t.id}>
              <button onClick={() => go(t.id)} className={cn('relative flex h-16 w-full flex-col items-center justify-center gap-1 text-xs', route.tab === t.id ? 'text-cocoa' : 'text-taupe')} aria-current={route.tab === t.id ? 'page' : undefined}>
                <span className={cn('grid h-8 w-14 place-items-center rounded-full transition', route.tab === t.id && 'bg-blush')}><t.icon className="h-5 w-5" /></span>
                {t.short}
                {dots[t.id] && <span className="absolute right-[28%] top-2 h-2.5 w-2.5 rounded-full bg-rose ring-2 ring-cream" aria-label="new" />}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
