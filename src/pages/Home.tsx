import { useMemo } from 'react';
import { CalendarDays, Images, Music as MusicIcon, PenLine } from 'lucide-react';
import { useData } from '@/lib/data';
import { useMe } from '@/lib/session';
import { fmtDateTime, useNow } from '@/lib/utils';
import { WELCOMES } from '@/lib/config';
import { Empty } from '@/components/ui';
import { WritingCard } from '@/components/Paper';
import { Flower, Heart } from '@/components/Decor';
import { seenAt, type Tab } from '@/components/Shell';

export function Home({ go }: { go: (t: Tab, sub?: string) => void }) {
  const { letters, notes, music, memories, activities, welcomes } = useData();
  const me = useMe();
  const now = useNow();

  const welcome = useMemo(() => {
    const list = welcomes?.length ? welcomes : WELCOMES;
    const d = new Date();
    return list[(Math.floor(d.getTime() / 86400000) * 4 + Math.floor(d.getHours() / 6)) % list.length];
  }, [welcomes]);
  const greet = now.getHours() < 5 ? 'Still up' : now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';

  const recent = [...letters, ...notes].filter((w) => w.status === 'published')
    .sort((a, b) => (b.createdAt?.getTime() ?? Date.now()) - (a.createdAt?.getTime() ?? Date.now())).slice(0, 3);
  const seen = seenAt('letters');

  const quick = [
    { tab: 'letters' as Tab, icon: PenLine, label: 'Write a letter', sub: `${letters.filter((l) => l.status === 'published').length} letters · ${notes.filter((n) => n.status === 'published').length} notes` },
    { tab: 'music' as Tab, icon: MusicIcon, label: 'Share a song', sub: `${music.length} on the shelf` },
    { tab: 'memories' as Tab, icon: Images, label: 'Pin a memory', sub: `${memories.length} pinned` },
  ];

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-[2rem] border border-beige bg-gradient-to-br from-blush/60 via-cream to-beige/60 px-6 py-10 text-center shadow-soft sm:py-14">
        <Flower className="absolute -left-4 -top-4 h-20 w-20 rotate-12 text-rose/25" />
        <Flower className="absolute -bottom-6 -right-3 h-24 w-24 -rotate-12 text-rose/25" />
        <p className="flex items-center justify-center gap-2 text-sm text-choc/80"><CalendarDays className="h-4 w-4" />
          {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · {now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
        </p>
        <h1 className="mt-3 text-5xl sm:text-6xl">Nika &amp; Rei</h1>
        <p className="mt-2 font-display text-xl italic text-choc sm:text-2xl">A little place for everything we leave unsaid.</p>
        <p className="mx-auto mt-6 max-w-md text-choc/85">{greet}, {me}. {welcome}</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {quick.map((q) => (
          <button key={q.tab} onClick={() => go(q.tab)} className="flex items-center gap-4 rounded-2xl border border-beige bg-white/60 p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:bg-white">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-blush text-cocoa"><q.icon className="h-5 w-5" /></span>
            <span><span className="block font-display text-xl text-cocoa">{q.label}</span><span className="text-sm text-taupe">{q.sub}</span></span>
          </button>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-3xl">Recently left</h2>
        {recent.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((w) => <WritingCard key={w.id} w={w} isNew={w.author !== me && (w.createdAt?.getTime() ?? 0) > seen} onClick={() => go('letters', w.id)} />)}
          </div>
        ) : <Empty icon={<PenLine className="h-8 w-8" />} text="Maybe today is a good day to write something." />}
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-3xl">On the shelf</h2>
          {music.length ? (
            <ul className="space-y-2">
              {music.slice(0, 3).map((t) => (
                <li key={t.id}>
                  <button onClick={() => go('music')} className="flex w-full items-center gap-3 rounded-2xl border border-beige bg-white/60 p-3 text-left hover:bg-white">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-cocoa text-blush"><MusicIcon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium text-cocoa">{t.title}</span><span className="block truncate text-sm text-taupe">{t.artist || 'Unknown artist'} · from {t.author}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <Empty icon={<MusicIcon className="h-8 w-8" />} text="No songs left here yet." />}
        </section>

        <section>
          <h2 className="mb-3 text-3xl">Lately</h2>
          {activities.length ? (
            <ul className="space-y-3 rounded-2xl border border-beige bg-white/60 p-4">
              {activities.slice(0, 8).map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <Heart className="mt-1 h-3 w-3 shrink-0 text-rose" />
                  <span className="flex-1"><b className="font-semibold text-cocoa">{a.who}</b> {a.text}</span>
                  <time className="shrink-0 text-xs text-taupe">{fmtDateTime(a.createdAt)}</time>
                </li>
              ))}
            </ul>
          ) : <Empty icon={<Heart className="h-8 w-8" />} text="Nothing yet. The first thing left will show up here." />}
        </section>
      </div>
    </div>
  );
}
