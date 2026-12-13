import { useEffect, useRef, useState } from 'react';
import { Loader2, Music as MusicIcon, Pause, Pencil, Play, Plus, Trash2, Upload, X } from 'lucide-react';
import { useData } from '@/lib/data';
import { useMe } from '@/lib/session';
import { ConflictError, audioType, discardChunks, loadTrackUrl, logActivity, newId, removeTrack, saveDoc, uploadAudio } from '@/lib/db';
import { MAX_AUDIO_MB, type Person } from '@/lib/config';
import type { Track } from '@/lib/types';
import { cn, errMsg, fmtDate, fmtDuration } from '@/lib/utils';
import { seenAt } from '@/components/Shell';
import { Button, ConfirmDialog, ConflictDialog, Empty, Input, Label, Modal, PersonPicker, Textarea, useToast } from '@/components/ui';

let current: HTMLAudioElement | null = null; // only one track plays at a time

export function Music() {
  const { music } = useData();
  const me = useMe();
  const [modal, setModal] = useState<'new' | Track | null>(null);
  const [del, setDel] = useState<Track | null>(null);
  const toast = useToast();
  const [since] = useState(() => seenAt('music'));
  useEffect(() => { const t = () => localStorage.setItem('nr-seen-music', String(Date.now())); t(); return t; }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-5xl">Music</h1><p className="mt-1 text-choc/75">Songs we&rsquo;ve left on the shelf for each other.</p></div>
        <Button onClick={() => setModal('new')}><Plus className="h-4 w-4" />Add a song</Button>
      </div>
      {music.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {music.map((t) => <TrackCard key={t.id} t={t} isNew={t.author !== me && (t.createdAt?.getTime() ?? 0) > since} onEdit={() => setModal(t)} onDelete={() => setDel(t)} />)}
        </div>
      ) : (
        <Empty icon={<MusicIcon className="h-10 w-10" />} text="No songs left here yet."><Button onClick={() => setModal('new')}>Add the first song</Button></Empty>
      )}
      {modal && <TrackModal track={modal === 'new' ? undefined : modal} onClose={() => setModal(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete this song?" body="The song and its audio will be removed for both of you. This can't be undone."
        onConfirm={async () => { if (!del) return; await removeTrack(del.id); logActivity(me, 'removed a song'); toast('Song deleted.'); }} />
    </div>
  );
}

function TrackCard({ t, isNew, onEdit, onDelete }: { t: Track; isNew: boolean; onEdit: () => void; onDelete: () => void }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => { if (current === ref.current) current = null; }, []);

  async function toggle() {
    const a = ref.current; if (!a) return;
    if (!a.paused) return a.pause();
    if (current && current !== a) current.pause();
    current = a; setLoading(true); setFailed(false);
    try { if (!a.src) a.src = await loadTrackUrl(t); await a.play(); } catch { setFailed(true); } finally { setLoading(false); }
  }

  return (
    <article className="relative flex gap-4 rounded-3xl border border-beige bg-white/60 p-4 shadow-soft sm:p-5">
      {isNew && <span className="absolute -top-2 left-5 rounded-full bg-rose px-2.5 py-0.5 text-xs text-cocoa">New</span>}
      <div className="relative h-20 w-20 shrink-0 self-start sm:h-24 sm:w-24">
        <div className={cn('h-full w-full animate-spin-slow rounded-full shadow-soft', !playing && '[animation-play-state:paused]')}
          style={{ background: 'repeating-radial-gradient(circle at center, #3B2925 0 2px, #4b352f 2px 4px)' }}>
          <div className="absolute inset-[33%] grid place-items-center rounded-full bg-blush"><div className="h-1.5 w-1.5 rounded-full bg-cocoa" /></div>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-2xl leading-tight">{t.title}</h3>
        <p className="truncate text-sm text-choc/80">{t.artist || 'Unknown artist'}</p>
        <p className="text-xs text-taupe">Left by {t.author} · {fmtDate(t.createdAt)}</p>
        {t.message && <p className="mt-2 font-hand text-xl leading-snug text-choc">&ldquo;{t.message}&rdquo;</p>}

        <div className="mt-3 flex items-center gap-3">
          <button onClick={toggle} aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-choc text-cream shadow-soft transition hover:bg-cocoa active:scale-95">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1">
            <input type="range" min={0} max={dur || 0} step={0.1} value={cur} aria-label="Playback position"
              onChange={(e) => { if (ref.current) ref.current.currentTime = Number(e.target.value); setCur(Number(e.target.value)); }}
              className="h-6 w-full cursor-pointer accent-[#5A3E36]" style={{ background: 'transparent' }} />
            <div className="-mt-1 flex justify-between text-xs tabular-nums text-taupe"><span>{fmtDuration(cur)}</span><span>{fmtDuration(dur)}</span></div>
          </div>
        </div>
        {failed && <p className="mt-1 text-xs text-red-800">This file couldn&rsquo;t be played. Try again, or re-upload it.</p>}
        <audio ref={ref} preload="none"
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setCur(0); }} onError={() => setFailed(true)} />

        <div className="mt-2 flex gap-1">
          <Button variant="ghost" size="sm" onClick={onEdit}><Pencil className="h-3.5 w-3.5" />Edit</Button>
          <Button variant="ghost" size="sm" className="text-red-800 hover:bg-red-50" onClick={onDelete}><Trash2 className="h-3.5 w-3.5" />Delete</Button>
        </div>
      </div>
    </article>
  );
}

function TrackModal({ track, onClose }: { track?: Track; onClose: () => void }) {
  const me = useMe();
  const toast = useToast();
  const idRef = useRef(track?.id ?? newId('music'));
  const cancelRef = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(track?.title ?? '');
  const [artist, setArtist] = useState(track?.artist ?? '');
  const [message, setMessage] = useState(track?.message ?? '');
  const [author, setAuthor] = useState<Person>(track?.author ?? me);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState<Record<string, any> | null>(null);
  const uploaded = useRef<{ chunks: number; type: string; size: number } | null>(null);
  const busy = progress !== null;

  function pick(f: File | null) {
    setError('');
    if (!f) return setFile(null);
    if (!audioType(f)) { setFile(null); return setError('That doesn’t look like an audio file. Try MP3, M4A, WAV, OGG, AAC or FLAC.'); }
    if (f.size > MAX_AUDIO_MB * 1024 * 1024) { setFile(null); return setError(`That file is too large. The limit is ${MAX_AUDIO_MB} MB.`); }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  }

  async function save(force = false) {
    if (!title.trim()) return setError('Give the song a title.');
    if (!track && !file && !uploaded.current) return setError('Choose an audio file to upload.');
    setError(''); setProgress(0);
    try {
      let extra: Record<string, unknown> = {};
      if (!track) {
        if (!uploaded.current) {
          const type = audioType(file!)!;
          cancelRef.current = false;
          const chunks = await uploadAudio(idRef.current, file!, setProgress, cancelRef);
          uploaded.current = { chunks, type, size: file!.size };
        }
        const u = uploaded.current;
        extra = { chunkCount: u.chunks, contentType: u.type, size: u.size };
      }
      await saveDoc('music', idRef.current, track ? (force ? 'force' : track.rev) : null,
        { title: title.trim(), artist: artist.trim(), message: message.trim(), author, ...extra });
      if (!track) logActivity(me, `added a song, “${title.trim().slice(0, 60)}”`);
      else logActivity(me, `updated a song, “${title.trim().slice(0, 60)}”`);
      toast(track ? 'Saved.' : 'Song added.'); onClose();
    } catch (e) {
      setProgress(null);
      if (e instanceof ConflictError) return setConflict(e.current);
      if ((e as { code?: string })?.code === 'storage/canceled') return;
      // Upload finished but metadata failed: remove the orphaned file so nothing is left behind.
      if (!track && uploaded.current) { discardChunks(idRef.current).catch(() => {}); uploaded.current = null; }
      setError(errMsg(e));
    }
  }

  function close() { cancelRef.current = true; if (!track && uploaded.current) discardChunks(idRef.current).catch(() => {}); onClose(); }

  return (
    <Modal open onOpenChange={(o) => !o && close()} title={track ? 'Edit song details' : 'Add a song'}
      description={track ? undefined : 'Only upload music you own or are allowed to share.'}>
      <div className="space-y-4">
        {!track && (
          <label className={cn('flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition', file ? 'border-rose bg-blush/40' : 'border-taupe/40 hover:bg-beige/50')}>
            <Upload className="h-6 w-6 text-choc" />
            <span className="text-sm text-choc">{file ? file.name : `Choose an audio file (up to ${MAX_AUDIO_MB} MB)`}</span>
            <input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac,.opus" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          </label>
        )}
        <div><Label>Title</Label><Input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} disabled={busy} /></div>
        <div><Label>Artist</Label><Input value={artist} maxLength={200} onChange={(e) => setArtist(e.target.value)} disabled={busy} /></div>
        <div><Label>A little message</Label><Textarea value={message} maxLength={1000} onChange={(e) => setMessage(e.target.value)} disabled={busy} placeholder="Why this one?" /></div>
        <PersonPicker label="Left by" value={author} onChange={setAuthor} />
        {progress !== null && (
          <div role="progressbar" aria-valuenow={Math.round(progress * 100)} className="h-2 overflow-hidden rounded-full bg-beige">
            <div className="h-full rounded-full bg-rose transition-all" style={{ width: `${Math.max(4, progress * 100)}%` }} />
          </div>
        )}
        {error && <p className="text-sm text-red-800" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>{busy ? <><X className="h-4 w-4" />Cancel</> : 'Close'}</Button>
          <Button onClick={() => save()} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{track ? 'Save' : 'Upload'}</Button>
        </div>
      </div>
      <ConflictDialog open={!!conflict} who={conflict?.author} onTheirs={() => { setConflict(null); onClose(); }} onMine={() => { setConflict(null); save(true); }} />
    </Modal>
  );
}
