import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Images, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useData } from '@/lib/data';
import { useMe } from '@/lib/session';
import { ConflictError, compressImage, deletePhoto, loadPhoto, logActivity, newId, removeItem, saveDoc, savePhoto } from '@/lib/db';
import { MAX_IMG_MB, type Person } from '@/lib/config';
import type { Memory } from '@/lib/types';
import { cn, errMsg } from '@/lib/utils';
import { seenAt } from '@/components/Shell';
import { Button, ConfirmDialog, ConflictDialog, Empty, Input, Label, Modal, PersonPicker, Textarea, useToast } from '@/components/ui';

const today = () => new Date().toISOString().slice(0, 10);
const prettyDate = (s: string) => { const d = new Date(s + 'T00:00:00'); return isNaN(+d) ? s : d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }); };

export function Memories() {
  const { memories } = useData();
  const me = useMe();
  const toast = useToast();
  const [modal, setModal] = useState<'new' | Memory | null>(null);
  const [del, setDel] = useState<Memory | null>(null);
  const [since] = useState(() => seenAt('memories'));
  useEffect(() => { const t = () => localStorage.setItem('nr-seen-memories', String(Date.now())); t(); return t; }, []);

  const groups = useMemo(() => {
    const sorted = [...memories].sort((a, b) => b.date.localeCompare(a.date));
    const m = new Map<string, Memory[]>();
    sorted.forEach((x) => { const y = x.date.slice(0, 4) || '—'; m.set(y, [...(m.get(y) ?? []), x]); });
    return [...m.entries()];
  }, [memories]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-5xl">Our Memories</h1><p className="mt-1 text-choc/75">Small moments, pinned in place.</p></div>
        <Button onClick={() => setModal('new')}><Plus className="h-4 w-4" />Add a memory</Button>
      </div>

      {groups.length ? (
        <div className="relative">
          <div className="absolute bottom-0 left-3 top-0 w-px bg-taupe/30 md:left-1/2" aria-hidden />
          {groups.map(([year, items]) => (
            <section key={year} className="mb-10">
              <div className="relative mb-6 flex md:justify-center"><span className="relative z-10 ml-0 rounded-full bg-blush px-4 py-1 font-display text-2xl text-cocoa">{year}</span></div>
              <div className="space-y-8">
                {items.map((m, i) => (
                  <article key={m.id} className={cn('relative pl-9 md:w-1/2 md:pl-0', i % 2 === 0 ? 'md:pr-10' : 'md:ml-auto md:pl-10')}>
                    <span className={cn('absolute left-[7px] top-8 h-3 w-3 rounded-full border-2 border-cream bg-rose md:left-auto', i % 2 === 0 ? 'md:-right-1.5' : 'md:-left-1.5')} aria-hidden />
                    <div className={cn('relative rounded-2xl border border-beige bg-white p-3 pb-4 shadow-soft transition hover:shadow-lift', i % 2 ? 'md:rotate-[1deg]' : 'md:-rotate-[1deg]')}>
                      <span className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[-3deg] rounded-sm bg-blush/80" aria-hidden />
                      {(m.createdAt?.getTime() ?? 0) > since && m.author !== me && <span className="absolute -right-2 -top-2 rounded-full bg-rose px-2.5 py-0.5 text-xs text-cocoa">New</span>}
                      {m.photoV > 0 && <MemoryPhoto id={m.id} v={m.photoV} alt={m.title} className="mb-3" />}
                      <div className="px-2">
                        <p className="font-hand text-xl text-taupe">{prettyDate(m.date)}</p>
                        <h3 className="text-2xl leading-tight">{m.title}</h3>
                        {m.description && <p className="mt-1 whitespace-pre-wrap break-words text-[0.95rem] text-choc">{m.description}</p>}
                        <div className="mt-3 flex items-center justify-between">
                          <span className="font-hand text-xl text-choc">— {m.author}</span>
                          <span className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setModal(m)} aria-label={`Edit ${m.title}`}><Pencil className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" className="text-red-800 hover:bg-red-50" onClick={() => setDel(m)} aria-label={`Delete ${m.title}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Empty icon={<Images className="h-10 w-10" />} text="Nothing pinned yet. Start with a small one."><Button onClick={() => setModal('new')}>Add the first memory</Button></Empty>
      )}

      {modal && <MemoryModal memory={modal === 'new' ? undefined : modal} onClose={() => setModal(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete this memory?" body="The memory and its photo will be removed for both of you. This can't be undone."
        onConfirm={async () => { if (!del) return; await removeItem('memories', del.id); await deletePhoto(del.id); logActivity(me, 'removed a memory'); toast('Memory deleted.'); }} />
    </div>
  );
}

function MemoryModal({ memory, onClose }: { memory?: Memory; onClose: () => void }) {
  const me = useMe();
  const toast = useToast();
  const idRef = useRef(memory?.id ?? newId('memories'));
    const [title, setTitle] = useState(memory?.title ?? '');
  const [description, setDescription] = useState(memory?.description ?? '');
  const [date, setDate] = useState(memory?.date ?? today());
  const [author, setAuthor] = useState<Person>(memory?.author ?? me);
  const [photo, setPhoto] = useState<File | null>(null);
  const [keepPhoto, setKeepPhoto] = useState((memory?.photoV ?? 0) > 0);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState<Record<string, any> | null>(null);
    const busy = progress !== null;

  useEffect(() => { if (!photo) return setPreview(null); const u = URL.createObjectURL(photo); setPreview(u); return () => URL.revokeObjectURL(u); }, [photo]);

  function pick(f: File | null) {
    setError('');
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('Please choose an image file.');
    if (f.size > MAX_IMG_MB * 1024 * 1024) return setError(`That photo is too large. The limit is ${MAX_IMG_MB} MB.`);
    setPhoto(f);
  }

  async function save(force = false) {
    if (!title.trim()) return setError('Give this memory a title.');
    if (!date) return setError('Pick a date.');
    setError(''); setProgress(0);
    try {
      let photoV = keepPhoto ? memory?.photoV ?? 0 : 0;
      if (photo) {
        const data = await compressImage(photo);
        photoV = (memory?.photoV ?? 0) + 1;
        await savePhoto(idRef.current, data);
        setProgress(0.8);
      }
      await saveDoc('memories', idRef.current, memory ? (force ? 'force' : memory.rev) : null,
        { title: title.trim(), description: description.trim(), date, author, photoV });
      if (photoV === 0 && memory) deletePhoto(idRef.current);
      logActivity(me, memory ? `updated a memory, “${title.trim().slice(0, 60)}”` : `added a memory, “${title.trim().slice(0, 60)}”`);
      toast(memory ? 'Saved.' : 'Memory added.'); onClose();
    } catch (e) {
      setProgress(null);
      if (e instanceof ConflictError) return setConflict(e.current);
      setError((e as Error)?.message === 'too big' || (e as Error)?.name === 'InvalidStateError' ? 'That photo couldn’t be prepared. Try a different image (JPG or PNG).' : errMsg(e));
    }
  }
  function close() { onClose(); }

  const shown = preview; const existing = !preview && keepPhoto && memory && memory.photoV > 0;
  return (
    <Modal open onOpenChange={(o) => !o && close()} title={memory ? 'Edit memory' : 'Add a memory'}>
      <div className="space-y-4">
        <div><Label>Title</Label><Input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} disabled={busy} /></div>
        <div><Label>When</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={busy} /></div>
        <div><Label>What do you remember?</Label><Textarea value={description} maxLength={5000} onChange={(e) => setDescription(e.target.value)} disabled={busy} /></div>
        <div>
          <Label>Photo (optional)</Label>
          {shown || existing ? (
            <div className="relative">
              {shown ? <img src={shown} alt="Selected" className="aspect-[4/3] w-full rounded-2xl object-cover" /> : <MemoryPhoto id={memory!.id} v={memory!.photoV} alt="Current photo" className="rounded-2xl" />}
              <button type="button" disabled={busy} onClick={() => { setPhoto(null); setKeepPhoto(false); }} aria-label="Remove photo" className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-cocoa/80 text-cream"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-taupe/40 px-4 py-6 text-center text-sm text-choc hover:bg-beige/50">
              <ImagePlus className="h-6 w-6" />Choose a photo (up to {MAX_IMG_MB} MB)
              <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            </label>
          )}
        </div>
        <PersonPicker label="Added by" value={author} onChange={setAuthor} />
        {progress !== null && photo && (
          <div role="progressbar" aria-valuenow={Math.round(progress * 100)} className="h-2 overflow-hidden rounded-full bg-beige"><div className="h-full rounded-full bg-rose transition-all" style={{ width: `${Math.max(4, progress * 100)}%` }} /></div>
        )}
        {error && <p className="text-sm text-red-800" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>{busy ? 'Cancel' : 'Close'}</Button>
          <Button onClick={() => save()} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{memory ? 'Save' : 'Add memory'}</Button>
        </div>
      </div>
      <ConflictDialog open={!!conflict} who={conflict?.author} onTheirs={() => { setConflict(null); onClose(); }} onMine={() => { setConflict(null); save(true); }} />
    </Modal>
  );
}

function MemoryPhoto({ id, v, alt, className }: { id: string; v: number; alt: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let on = true; setSrc(null); loadPhoto(id, v).then((d) => on && (d ? setSrc(d) : setFailed(true))).catch(() => on && setFailed(true)); return () => { on = false; }; }, [id, v]);
  if (failed) return null;
  return src
    ? <img src={src} alt={alt} className={cn('aspect-[4/3] w-full rounded-lg object-cover', className)} />
    : <div className={cn('aspect-[4/3] w-full animate-pulse rounded-lg bg-beige', className)} aria-hidden />;
}
