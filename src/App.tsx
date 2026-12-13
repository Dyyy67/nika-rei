import { AnimatePresence, motion } from 'framer-motion';
import { SessionProvider, useSession } from '@/lib/session';
import { DataProvider } from '@/lib/data';
import { ToastProvider, Button, Loading } from '@/components/ui';
import { Gate } from '@/components/Gate';
import { Shell } from '@/components/Shell';
import { Heart } from '@/components/Decor';
import { PEOPLE } from '@/lib/config';
import { Cats } from '@/components/Cats';

function WhoPicker() {
  const { setMe } = useSession();
  return (
    <main className="grid min-h-[100dvh] place-items-center px-5">
      <div className="animate-rise text-center">
        <Heart className="mx-auto mb-4 h-7 w-7 text-rose" />
        <h1 className="text-4xl">Who&rsquo;s here?</h1>
        <p className="mt-2 text-choc/70">So we know who&rsquo;s leaving what.</p>
        <div className="mt-8 flex justify-center gap-3">
          {PEOPLE.map((p) => <Button key={p} size="md" className="h-12 min-w-28" onClick={() => setMe(p)}>{p}</Button>)}
        </div>
      </div>
    </main>
  );
}

function Root() {
  const { status, me } = useSession();
  let view: JSX.Element;
  let key: string;
  if (status === 'checking') { key = 'c'; view = <div className="grid min-h-[100dvh] place-items-center"><Loading label="One moment…" /></div>; }
  else if (status === 'locked') { key = 'g'; view = <Gate />; }
  else if (!me) { key = 'w'; view = <WhoPicker />; }
  else { key = 's'; view = <DataProvider><Shell /></DataProvider>; }
  return (
    <AnimatePresence mode="wait">
      <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>{view}</motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return <ToastProvider><SessionProvider><Root /><Cats /></SessionProvider></ToastProvider>;
}
