import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Loader2, Mail, Pencil, PenLine, StickyNote, Trash2 } from 'lucide-react';
import { useData } from '@/lib/data';
import { useMe } from '@/lib/session';
import { ConflictError, logActivity, newId, removeItem, saveDoc } from '@/lib/db';
import { FONTS, INKS, PAPERS, bodyStyle, font, paper } from '@/lib/papers';
import type { Kind, Person, Writing } from '@/lib/types';
import { cn, errMsg, fmtDate } from '@/lib/utils';
import { seenAt } from '@/components/Shell';
import { WritingCard } from '@/components/Paper';
import { Flower } from '@/components/Decor';
import { Button, Chip, ConfirmDialog, ConflictDialog, Empty, Input, Label, PersonPicker, useToast } from '@/components/ui';

type View = { mode: 'list' } | { mode: 'read'; id: string } | { mode: 'edit'; id?: string; kind: Kind };
const colOf = (k: Kind) => (k === 'letter' ? 'letters' : 'notes');

export function Letters({ openId }: { openId?: string }) {
  const { letters, notes } = useData();
  const me = useMe();
  const all = useMemo(() => [...letters, ...notes], [letters, notes]);
  const [view, setView] = useState<View>(() => {
    const w = openId && all.find((x) => x.id === openId);
    return w ? { mode: 'read', id: w.id } : { mode: 'list' };
  });
  const [filter, setFilter] = useState<'all' | 'letter' | 'note' | 'draft'>('all');
  const [since] = useState(() => seenAt('letters'));
  useEffect(() => { const t = () => localStorage.setItem('nr-seen-letters', String(Date.now())); t(); return t; }, []);

  if (view.mode === 'read') {
    const w = all.find((x) => x.id === view.id);
    return <Reader w={w} onBack={() => setView({ mode: 'list' })} onEdit={() => w && setView({ mode: 'edit', id: w.id, kind: w.kind })} />;
  }
  if (view.mode === 'edit') {
    const w = view.id ? all.find((x) => x.id === view.id) : undefined;
    return (
      <Editor
        key={view.id ?? 'new-' + view.kind} initial={w} kind={view.kind}
        onClose={() => setView(w && w.status === 'published' ? { mode: 'read', id: w.id } : { mode: 'list' })}
        onDone={(id) => setView({ mode: 'read', id })}
      />
    );
  }

  const byDate = (a: Writing, b: Writing) => (b.createdAt?.getTime() ?? Date.now()) - (a.createdAt?.getTime() ?? Date.now());
  const published = all.filter((w) => w.status === 'published');
  const drafts = all.filter((w) => w.status === 'draft' && w.author === me);
  const shown = (filter === 'draft' ? drafts : filter === 'all' ? published : published.filter((w) => w.kind === filter)).sort(byDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-5xl">Letters &amp; Notes</h1><p className="mt-1 text-choc/75">Long things, small things, things said quietly.</p></div>
        <div className="flex gap-2">
          <Button onClick={() => setView({ mode: 'edit', kind: 'letter' })}><PenLine className="h-4 w-4" />Write a letter</Button>
          <Button variant="soft" onClick={() => setView({ mode: 'edit', kind: 'note' })}><StickyNote className="h-4 w-4" />Leave a note</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {([['all', 'All'], ['letter', 'Letters'], ['note', 'Notes'], ['draft', `My drafts${drafts.length ? ` (${drafts.length})` : ''}`]] as const).map(([k, l]) => (
          <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Chip>
        ))}
      </div>

      {shown.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((w) => (
            <WritingCard key={w.id} w={w} isNew={w.status === 'published' && w.author !== me && (w.createdAt?.getTime() ?? 0) > since}
              onClick={() => setView(w.status === 'draft' ? { mode: 'edit', id: w.id, kind: w.kind } : { mode: 'read', id: w.id })} />
          ))}
        </div>
      ) : filter === 'draft' ? (
        <Empty icon={<Pencil className="h-8 w-8" />} text="No drafts waiting. Drafts are only shown to the person who wrote them." />
      ) : (
        <Empty icon={<Mail className="h-10 w-10" />} text="Maybe today is a good day to write something.">
          <Button onClick={() => setView({ mode: 'edit', kind: 'letter' })}>Write the first letter</Button>
        </Empty>
      )}
    </div>
  );
}

function Reader({ w, onBack, onEdit }: { w?: Writing; onBack: () => void; onEdit: () => void }) {
  const toast = useToast();
  const me = useMe();
  const [del, setDel] = useState(false);
  if (!w) return <div className="space-y-4"><Button variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4" />Back</Button><Empty icon={<Mail className="h-8 w-8" />} text="This one has been taken away." /></div>;
  const p = paper(w.paper);
  const f = font(w.font);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4" />All letters &amp; notes</Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}><Pencil className="h-4 w-4" />Edit</Button>
          <Button variant="danger" size="sm" onClick={() => setDel(true)}><Trash2 className="h-4 w-4" />Delete</Button>
        </div>
      </div>
      <article style={p.css} className="relative animate-rise rounded-3xl border p-6 shadow-lift sm:p-10">
        <Flower className="absolute right-5 top-5 h-9 w-9 rotate-12 text-rose/70" />
        <p className="font-hand text-2xl" style={{ color: '#5A3E36' }}>{fmtDate(w.createdAt)}</p>
        <h1 className="mt-2 pr-10 leading-tight" style={{ fontFamily: f.family, color: w.color, fontSize: '2.2rem' }}>{w.title || 'Untitled'}</h1>
        <div className="mt-6 whitespace-pre-wrap break-words" style={bodyStyle(w.paper, w.font, w.color)}>{w.body}</div>
        <p className="mt-8 text-right font-hand text-3xl" style={{ color: w.color }}>— {w.author}</p>
        {w.updatedAt && w.createdAt && w.updatedAt.getTime() - w.createdAt.getTime() > 120000 && (
          <p className="mt-2 text-right text-xs opacity-60">edited {fmtDate(w.updatedAt)}</p>
        )}
      </article>
      <ConfirmDialog open={del} onClose={() => setDel(false)} title={`Delete this ${w.kind}?`}
        body="This removes it for both of you and can't be undone."
        onConfirm={async () => {
          await removeItem(colOf(w.kind), w.id);
          if (w.status === 'published') logActivity(me, `removed a ${w.kind}`);
          toast('Deleted.'); onBack();
        }} />
    </div>
  );
}

function AutoArea({ value, onChange, style, placeholder, minRows }: { value: string; onChange: (v: string) => void; style: React.CSSProperties; placeholder: string; minRows: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const el = ref.current; if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }, [value, style.fontFamily, style.fontSize]);
  return <textarea ref={ref} rows={minRows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
    className="block w-full resize-none overflow-hidden bg-transparent outline-none placeholder:opacity-40" style={style} />;
}

function Editor({ initial, kind, onClose, onDone }: { initial?: Writing; kind: Kind; onClose: () => void; onDone: (id: string) => void }) {
  const me = useMe();
  const toast = useToast();
  const { letters, notes } = useData();
  const [f, setF] = useState({
    kind: initial?.kind ?? kind, title: initial?.title ?? '', body: initial?.body ?? '', author: (initial?.author ?? me) as Person,
    paper: initial?.paper ?? 'cream', font: initial?.font ?? (kind === 'note' ? 'hand' : 'serif'), color: initial?.color ?? INKS[0],
  });
  const idRef = useRef(initial?.id ?? newId(colOf(kind)));
  const baseRev = useRef<number | null>(initial?.rev ?? null);
  const status = useRef<'draft' | 'published'>(initial?.status ?? 'draft');
  const latest = useRef(f); latest.current = f;
  const [saved, setSaved] = useState(!!initial);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [conflict, setConflict] = useState<Record<string, any> | null>(null);
  const [pendingNext, setPendingNext] = useState<'draft' | 'published'>('draft');
  const [confirmDel, setConfirmDel] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF((s) => ({ ...s, [k]: v })); setDirty(true); };
  const hasContent = !!(f.title.trim() || f.body.trim());
  const live = [...letters, ...notes].find((x) => x.id === idRef.current);
  const behind = !!live && baseRev.current !== null && live.rev > baseRev.current;

  async function persist(next: 'draft' | 'published', force = false) {
    const snap = latest.current;
    setSaveState('saving'); setPendingNext(next);
    try {
      const rev = await saveDoc(colOf(snap.kind), idRef.current, force ? 'force' : baseRev.current, {
        kind: snap.kind, title: snap.title.trim(), body: snap.body, author: snap.author, paper: snap.paper, font: snap.font, color: snap.color, status: next,
      });
      baseRev.current = rev;
      const wasDraft = status.current === 'draft';
      status.current = next;
      setSaved(true); setSaveState('saved');
      if (latest.current === snap) setDirty(false);
      return { wasDraft };
    } catch (e) {
      setSaveState('error');
      if (e instanceof ConflictError) setConflict(e.current);
      else toast(errMsg(e), 'err');
      return null;
    }
  }

  // Debounced draft autosave (only drafts; published pieces save when you press Save).
  useEffect(() => {
    if (!dirty || status.current !== 'draft' || !hasContent || saveState === 'saving' || conflict) return;
    const t = setTimeout(() => { persist('draft'); }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, dirty, saveState, conflict]);

  async function publish() {
    if (!f.body.trim()) return toast('Write something first.', 'err');
    setBusy(true);
    const r = await persist('published');
    setBusy(false);
    if (r) {
      logActivity(me, `${r.wasDraft ? 'left' : 'updated'} ${f.kind === 'letter' ? 'a letter' : 'a note'}${f.title.trim() ? `, “${f.title.trim().slice(0, 60)}”` : ''}`);
      toast(r.wasDraft ? 'Published.' : 'Saved.');
      onDone(idRef.current);
    }
  }
  async function leave() {
    if (dirty && status.current === 'draft' && hasContent) { setBusy(true); const r = await persist('draft'); setBusy(false); if (!r) return; }
    else if (dirty && status.current === 'published') return setConfirmLeave(true);
    onClose();
  }
  function takeTheirs() {
    const c = conflict!;
    baseRev.current = c.rev;
    setF({ kind: c.kind, title: c.title, body: c.body, author: c.author, paper: c.paper, font: c.font, color: c.color });
    status.current = c.status; setDirty(false); setConflict(null); setSaveState('idle');
  }

  const p = paper(f.paper);
  const fo = font(f.font);
  const style = bodyStyle(f.paper, f.font, f.color);
  const isLetter = f.kind === 'letter';

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={leave} disabled={busy}><ArrowLeft className="h-4 w-4" />Back</Button>
        <p className="flex items-center gap-1.5 text-sm text-taupe" role="status">
          {saveState === 'saving' && <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving…</>}
          {saveState === 'saved' && !dirty && <><Check className="h-3.5 w-3.5" />{status.current === 'draft' ? 'Draft saved' : 'Saved'}</>}
          {saveState === 'error' && 'Not saved yet'}
          {saveState === 'idle' && !dirty && (saved ? 'Up to date' : '')}
          {dirty && saveState !== 'saving' && 'Unsaved changes'}
        </p>
      </div>

      {behind && <p className="rounded-2xl bg-beige px-4 py-3 text-sm">Someone changed this while you were writing. When you save, you&rsquo;ll choose which version to keep.</p>}

      <div className="space-y-4 rounded-3xl border border-beige bg-white/50 p-4 shadow-soft">
        {!saved && (
          <div><Label>Type</Label><div className="flex gap-2">
            <Chip active={isLetter} onClick={() => set('kind', 'letter')}>Letter</Chip>
            <Chip active={!isLetter} onClick={() => set('kind', 'note')}>Short note</Chip>
          </div></div>
        )}
        <PersonPicker value={f.author} onChange={(v) => set('author', v)} />
        <div>
          <Label>Paper</Label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(PAPERS).map(([id, pp]) => (
              <button key={id} type="button" title={pp.label} aria-label={pp.label} aria-pressed={f.paper === id} onClick={() => set('paper', id)}
                className={cn('h-10 w-10 rounded-full border-2 transition', f.paper === id ? 'border-choc scale-110' : 'border-beige')} style={{ background: pp.swatch }} />
            ))}
          </div>
          <p className="mt-1 text-xs text-taupe">{p.label}</p>
        </div>
        <div>
          <Label>Handwriting &amp; type</Label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(FONTS).map(([id, ff]) => (
              <Chip key={id} active={f.font === id} onClick={() => set('font', id)} style={{ fontFamily: ff.family }}>{ff.label}</Chip>
            ))}
          </div>
        </div>
        <div>
          <Label>Ink</Label>
          <div className="flex gap-2">
            {INKS.map((c) => (
              <button key={c} type="button" aria-label={`Ink ${c}`} aria-pressed={f.color === c} onClick={() => set('color', c)}
                className={cn('h-9 w-9 rounded-full border-2 transition', f.color === c ? 'scale-110 border-rose ring-2 ring-blush' : 'border-cream')} style={{ background: c }} />
            ))}
          </div>
        </div>
      </div>

      <div style={p.css} className="relative rounded-3xl border p-6 shadow-lift sm:p-10">
        <Flower className="absolute right-5 top-5 h-8 w-8 rotate-12 text-rose/70" />
        <p className="font-hand text-2xl" style={{ color: '#5A3E36' }}>{fmtDate(initial?.createdAt ?? new Date())}</p>
        <input value={f.title} onChange={(e) => set('title', e.target.value)} maxLength={200} placeholder={isLetter ? 'Dear…' : 'A title (optional)'}
          aria-label="Title" className="mt-2 w-full bg-transparent pr-10 leading-tight outline-none placeholder:opacity-40" style={{ fontFamily: fo.family, color: f.color, fontSize: '2.1rem' }} />
        <div className="mt-5">
          <AutoArea value={f.body} onChange={(v) => set('body', v)} style={style} minRows={isLetter ? 12 : 5}
            placeholder={isLetter ? 'Start writing…' : 'A few words…'} />
        </div>
        <p className="mt-6 text-right font-hand text-3xl" style={{ color: f.color }}>— {f.author}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>{saved && <Button variant="danger" size="sm" onClick={() => setConfirmDel(true)}><Trash2 className="h-4 w-4" />Delete</Button>}</div>
        <div className="flex gap-2">
          {status.current === 'draft' && (
            <Button variant="outline" disabled={!hasContent || busy || saveState === 'saving'} onClick={async () => { const r = await persist('draft'); if (r) toast('Draft saved.'); }}>Save draft</Button>
          )}
          <Button disabled={busy || saveState === 'saving'} onClick={publish}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{status.current === 'draft' ? 'Publish' : 'Save changes'}</Button>
        </div>
      </div>

      <ConflictDialog open={!!conflict} who={conflict?.author} onTheirs={takeTheirs}
        onMine={async () => { setConflict(null); const r = await persist(pendingNext, true); if (r && pendingNext === 'published') onDone(idRef.current); }} />
      <ConfirmDialog open={confirmDel} onClose={() => setConfirmDel(false)} title={`Delete this ${f.kind}?`} body="This removes it for both of you and can't be undone."
        onConfirm={async () => { await removeItem(colOf(f.kind), idRef.current); if (status.current === 'published') logActivity(me, `removed a ${f.kind}`); toast('Deleted.'); onClose(); }} />
      <ConfirmDialog open={confirmLeave} onClose={() => setConfirmLeave(false)} title="Leave without saving?" body="Your changes to this piece haven't been saved yet." confirmLabel="Leave" cancelLabel="Keep writing"
        onConfirm={() => { onClose(); }} />
    </div>
  );
}
