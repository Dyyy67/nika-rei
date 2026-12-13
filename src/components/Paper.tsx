import { Flower } from './Decor';
import { bodyStyle, paper } from '@/lib/papers';
import type { Writing } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Envelope } from './Decor';
import { StickyNote } from 'lucide-react';

export function WritingCard({ w, onClick, isNew }: { w: Writing; onClick: () => void; isNew?: boolean }) {
  const p = paper(w.paper);
  const Icon = w.kind === 'letter' ? Envelope : StickyNote;
  return (
    <button onClick={onClick} style={p.css} className="group relative flex min-h-[11rem] flex-col rounded-2xl border p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="mb-2 flex items-center justify-between text-xs" style={{ color: '#5A3E36' }}>
        <span className="flex items-center gap-1.5 uppercase tracking-wider opacity-70"><Icon className="h-4 w-4" />{w.kind}</span>
        <span className="flex items-center gap-1.5">
          {w.status === 'draft' && <span className="rounded-full bg-cocoa/10 px-2 py-0.5">Draft</span>}
          {isNew && <span className="rounded-full bg-rose px-2 py-0.5 text-cocoa">New</span>}
        </span>
      </div>
      <h3 className="mb-1 line-clamp-1 text-2xl leading-tight" style={{ fontFamily: bodyStyle(w.paper, w.font, w.color).fontFamily, color: w.color }}>{w.title || 'Untitled'}</h3>
      <p className="line-clamp-3 flex-1 whitespace-pre-wrap text-[0.95rem] opacity-90" style={{ ...bodyStyle('white', w.font, w.color), lineHeight: 1.5 }}>{w.body}</p>
      <div className="mt-3 flex items-center justify-between text-xs opacity-70" style={{ color: '#3B2925' }}>
        <span className="font-hand text-base">— {w.author}</span>
        <span>{(w.createdAt ?? new Date()).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
      </div>
      <Flower className={cn('absolute -right-2 -top-2 h-7 w-7 rotate-12 text-rose/70 transition group-hover:rotate-45')} />
    </button>
  );
}
