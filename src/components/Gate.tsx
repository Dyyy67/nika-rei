import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Flower, Heart } from './Decor';
import { Button } from './ui';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/utils';

export function Gate() {
  const { verify, enter } = useSession();
  const [word, setWord] = useState('');
  const [show, setShow] = useState(false);
  const [state, setState] = useState<'idle' | 'busy' | 'ok'>('idle');
  const [err, setErr] = useState('');
  const [shake, setShake] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const petals = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    left: (i * 73) % 100, size: 14 + ((i * 11) % 18), delay: (i * 1.3) % 9, dur: 14 + ((i * 5) % 10), rose: i % 3 === 0,
  })), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!word.trim() || state !== 'idle') return;
    setState('busy'); setErr('');
    try {
      await verify(word);
      setState('ok');
      await new Promise((r) => setTimeout(r, 1200));
      await enter();
    } catch (e) {
      setState('idle'); setShake((n) => n + 1);
      const code = (e as { code?: string })?.code ?? '';
      setErr(code.includes('permission-denied') ? 'Not quite. Try again.'
        : "We couldn't reach our little world. Check your connection and try again.");
      inputRef.current?.focus();
    }
  }

  return (
    <motion.main
      className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-gradient-to-b from-blush/70 via-cream to-cream px-5"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }} transition={{ duration: 1 }}
    >
      {petals.map((p, i) => (
        <motion.span
          key={i} aria-hidden className={cn('pointer-events-none absolute -top-10', p.rose ? 'text-rose/40' : 'text-blush')}
          style={{ left: `${p.left}%` }}
          animate={{ y: ['-5vh', '110vh'], x: [0, 24, -16, 10], rotate: [0, 120, 240, 360] }}
          transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: 'linear' }}
        >
          <Flower style={{ width: p.size, height: p.size }} />
        </motion.span>
      ))}

      <motion.div
        key={shake}
        className="relative w-full max-w-sm rounded-[2rem] border border-beige bg-cream/90 p-8 text-center shadow-lift"
        initial={{ y: 12, opacity: 0 }} animate={shake ? { x: [0, -8, 8, -5, 5, 0], y: 0, opacity: 1 } : { y: 0, opacity: 1 }}
        transition={{ duration: shake ? 0.4 : 0.9, delay: shake ? 0 : 0.2 }}
      >
        <AnimatePresence mode="wait">
          {state === 'ok' ? (
            <motion.div key="ok" className="grid place-items-center gap-3 py-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <motion.div initial={{ scale: 0.2, rotate: -20 }} animate={{ scale: [0.2, 1.25, 1], rotate: 0 }} transition={{ duration: 0.8 }}>
                <Heart className="h-14 w-14 text-rose" />
              </motion.div>
              <p className="font-display text-3xl italic text-cocoa">Welcome in.</p>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={submit} exit={{ opacity: 0 }}>
              <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }} className="mx-auto mb-4 w-fit">
                <Heart className="h-7 w-7 text-rose" />
              </motion.div>
              <h1 className="text-4xl leading-tight">Enter the secret word.</h1>
              <div className="relative mt-7">
                <input
                  ref={inputRef} autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false}
                  type={show ? 'text' : 'password'} value={word} onChange={(e) => setWord(e.target.value)} aria-label="Secret word"
                  placeholder="· · · · ·"
                  className="h-14 w-full rounded-2xl border border-beige bg-white/80 px-5 pr-12 text-center text-lg tracking-widest text-cocoa outline-none transition placeholder:text-taupe focus:border-rose focus:ring-2 focus:ring-blush"
                />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide word' : 'Show word'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-taupe hover:text-choc">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-3 min-h-[1.5rem] text-sm text-choc/80" role="alert">{err}</p>
              <Button type="submit" className="mt-2 h-12 w-full" disabled={state === 'busy' || !word.trim()}>
                {state === 'busy' && <Loader2 className="h-4 w-4 animate-spin" />}Enter our little world
              </Button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.main>
  );
}
