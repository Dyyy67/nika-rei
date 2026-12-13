import { useState, useRef } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';

type Look = { body: string; shade: string; ear: string; patch?: string; belly: string };

const PINK: Look = { body: '#F6B8C8', shade: '#E593A9', ear: '#FBD9E2', belly: '#FFE9EF' };
const BROWN: Look = { body: '#FFFFFF', shade: '#E8DED4', ear: '#F6C9CF', patch: '#A9744F', belly: '#FFFFFF' };

const SOUNDS = ['meow~', 'mew!', 'purr…', 'nya~', '♥'];

function CatSvg({ look, flip, sleepy }: { look: Look; flip?: boolean; sleepy?: boolean }) {
  return (
    <svg viewBox="0 0 100 90" className="h-full w-full overflow-visible" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
      {/* tail */}
      <g style={{ transformOrigin: '78px 70px', animation: 'cat-tail 2.2s ease-in-out infinite' }}>
        <path d="M78 72 C98 70 98 46 88 42" fill="none" stroke={look.patch ?? look.shade} strokeWidth="7" strokeLinecap="round" />
      </g>
      {/* body */}
      <ellipse cx="50" cy="70" rx="30" ry="18" fill={look.body} />
      {look.patch && <path d="M62 54 C80 56 84 76 66 84 C56 80 54 62 62 54Z" fill={look.patch} opacity=".95" />}
      <ellipse cx="50" cy="76" rx="16" ry="10" fill={look.belly} opacity=".7" />
      {/* paws */}
      <ellipse cx="36" cy="86" rx="8" ry="4.5" fill={look.body} stroke={look.shade} strokeWidth="1" />
      <ellipse cx="64" cy="86" rx="8" ry="4.5" fill={look.body} stroke={look.shade} strokeWidth="1" />
      {/* ears */}
      <path d="M26 28 L30 6 L46 20Z" fill={look.patch ?? look.body} />
      <path d="M74 28 L70 6 L54 20Z" fill={look.body} />
      <path d="M31 22 L32 12 L40 19Z" fill={look.ear} />
      <path d="M69 22 L68 12 L60 19Z" fill={look.ear} />
      {/* head */}
      <ellipse cx="50" cy="38" rx="27" ry="23" fill={look.body} />
      {look.patch && <path d="M23 36 C24 20 40 14 46 20 C44 34 36 46 26 48 C23 44 22 40 23 36Z" fill={look.patch} />}
      {/* cheeks */}
      <ellipse cx="32" cy="47" rx="5" ry="3" fill="#F29CB0" opacity=".55" />
      <ellipse cx="68" cy="47" rx="5" ry="3" fill="#F29CB0" opacity=".55" />
      {/* eyes */}
      {sleepy ? (
        <>
          <path d="M34 38 Q40 43 46 38" stroke="#3B2925" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M54 38 Q60 43 66 38" stroke="#3B2925" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <g style={{ transformOrigin: '50px 38px', animation: 'cat-blink 4s infinite' }}>
          <ellipse cx="40" cy="38" rx="3.6" ry="4.6" fill="#3B2925" />
          <ellipse cx="60" cy="38" rx="3.6" ry="4.6" fill="#3B2925" />
          <circle cx="41.4" cy="36.4" r="1.2" fill="#fff" />
          <circle cx="61.4" cy="36.4" r="1.2" fill="#fff" />
        </g>
      )}
      {/* nose + mouth */}
      <path d="M47.5 45 L52.5 45 L50 48Z" fill="#E07A93" />
      <path d="M50 48 Q46 53 42 50 M50 48 Q54 53 58 50" stroke="#3B2925" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* whiskers */}
      <g stroke={look.shade} strokeWidth="1.2" strokeLinecap="round">
        <path d="M26 46 L12 43 M26 49 L12 51" />
        <path d="M74 46 L88 43 M74 49 L88 51" />
      </g>
    </svg>
  );
}

function Cat({ look, flip, className }: { look: Look; flip?: boolean; className?: string }) {
  const controls = useAnimationControls();
  const [say, setSay] = useState<{ id: number; text: string } | null>(null);
  const [sleepy, setSleepy] = useState(false);
  const n = useRef(0);
  const timer = useRef<number>();

  const react = async () => {
    const i = n.current++ % 5;
    const text = SOUNDS[Math.floor(Math.random() * SOUNDS.length)];
    setSay({ id: Date.now(), text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setSay(null); setSleepy(false); }, 1500);
    if (navigator.vibrate) navigator.vibrate(15);
    if (i === 0) await controls.start({ y: [0, -26, 0, -10, 0], transition: { duration: 0.7 } });          // jump
    else if (i === 1) await controls.start({ rotate: [0, -12, 12, -8, 8, 0], transition: { duration: 0.7 } }); // wiggle
    else if (i === 2) { setSleepy(true); await controls.start({ scaleY: [1, 0.88, 1], scaleX: [1, 1.08, 1], transition: { duration: 0.9 } }); } // purr squish
    else if (i === 3) await controls.start({ rotate: [0, 360], transition: { duration: 0.7 } });            // spin
    else await controls.start({ x: [0, flip ? 10 : -10, 0], y: [0, -8, 0, -8, 0], transition: { duration: 0.8 } }); // happy hop
  };

  return (
    <div className={`pointer-events-auto relative ${className ?? ''}`}>
      <AnimatePresence>
        {say && (
          <motion.span
            key={say.id}
            initial={{ opacity: 0, y: 6, scale: 0.8 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            exit={{ opacity: 0, y: -14 }}
            className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 font-hand text-base text-cocoa shadow-soft"
          >
            {say.text}
          </motion.span>
        )}
      </AnimatePresence>
      <motion.button
        type="button"
        aria-label="Pet the cat"
        animate={controls}
        whileTap={{ scale: 0.92 }}
        whileHover={{ y: -3 }}
        onClick={react}
        className="block h-full w-full cursor-pointer select-none outline-none"
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        <CatSvg look={look} flip={flip} sleepy={sleepy} />
      </motion.button>
    </div>
  );
}

export function Cats() {
  return (
    <>
      <style>{`
        @keyframes cat-tail { 0%,100% { transform: rotate(-8deg) } 50% { transform: rotate(14deg) } }
        @keyframes cat-blink { 0%,92%,100% { transform: scaleY(1) } 95% { transform: scaleY(0.1) } }
        @keyframes cat-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
      `}</style>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-end justify-between px-2 pb-[4.5rem] sm:px-6 sm:pb-3">
        <Cat look={PINK} className="h-16 w-[4.5rem] sm:h-20 sm:w-24" />
        <Cat look={BROWN} flip className="h-16 w-[4.5rem] sm:h-20 sm:w-24" />
      </div>
    </>
  );
}
