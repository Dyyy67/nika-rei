import { createContext, forwardRef, useCallback, useContext, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn, errMsg } from '@/lib/utils';
import { PEOPLE, type Person } from '@/lib/config';
import { Flower } from './Decor';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
  {
    variants: {
      variant: {
        primary: 'bg-choc text-cream shadow-soft hover:bg-cocoa',
        soft: 'bg-blush text-cocoa hover:bg-rose/60',
        ghost: 'text-choc hover:bg-beige',
        outline: 'border border-taupe/50 text-choc hover:bg-beige/60',
        danger: 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
      },
      size: { md: 'h-11 px-5 text-sm', sm: 'h-9 px-4 text-sm', icon: 'h-11 w-11' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...p }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...p} />
));

const field = 'w-full rounded-xl border border-beige bg-white/70 px-4 text-cocoa outline-none transition placeholder:text-taupe focus:border-rose focus:ring-2 focus:ring-blush';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(field, 'h-11', className)} {...p} />
));
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(field, 'min-h-[96px] py-3', className)} {...p} />
));
export const Label = ({ children }: { children: ReactNode }) => (
  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taupe">{children}</label>
);

export function Chip({ active, children, className, ...p }: { active?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn('h-10 rounded-full border px-4 text-sm transition', active ? 'border-rose bg-blush text-cocoa' : 'border-beige bg-white/60 text-choc hover:bg-beige/60', className)}
      {...p}
    >
      {children}
    </button>
  );
}

export function PersonPicker({ value, onChange, label = 'From' }: { value: Person; onChange: (p: Person) => void; label?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex gap-2">
        {PEOPLE.map((p) => <Chip key={p} active={value === p} onClick={() => onChange(p)}>{p}</Chip>)}
      </div>
    </div>
  );
}

export function Modal({ open, onOpenChange, title, description, children, wide }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: ReactNode; wide?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-fade-in bg-cocoa/40 backdrop-blur-[2px]" />
        <Dialog.Content
          className={cn('fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-1.5rem)] -translate-x-1/2 -translate-y-1/2 animate-fade-in overflow-y-auto rounded-3xl border border-beige bg-cream p-5 shadow-lift focus:outline-none sm:p-6', wide ? 'max-w-xl' : 'max-w-md')}
        >
          <Dialog.Title className="font-display text-2xl text-cocoa">{title}</Dialog.Title>
          <Dialog.Description className={description ? 'mt-1 text-sm text-choc/75' : 'sr-only'}>{description ?? title}</Dialog.Description>
          <div className="mt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmDialog({ open, onClose, title, body, confirmLabel = 'Delete', cancelLabel = 'Keep it', onConfirm }: {
  open: boolean; onClose: () => void; title: string; body: string; confirmLabel?: string; cancelLabel?: string; onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Modal open={open} onOpenChange={(o) => !o && !busy && onClose()} title={title} description={body}>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onClose} disabled={busy}>{cancelLabel}</Button>
        <Button
          variant="danger" disabled={busy}
          onClick={async () => {
            setBusy(true);
            try { await onConfirm(); onClose(); } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
          }}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}{confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function ConflictDialog({ open, who, onMine, onTheirs }: { open: boolean; who?: string; onMine: () => void; onTheirs: () => void }) {
  return (
    <Modal open={open} onOpenChange={() => {}} title="Someone changed this first" description={`${who ?? 'Someone'} edited this while you were working. Which version should we keep?`}>
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onTheirs}>Use their version</Button>
        <Button onClick={onMine}>Keep mine</Button>
      </div>
    </Modal>
  );
}

export function Loading({ label = 'Opening our little world…' }: { label?: string }) {
  return (
    <div className="grid place-items-center gap-3 py-16 text-taupe" role="status">
      <Flower className="h-10 w-10 animate-spin-slow text-rose" />
      <p className="font-display text-lg italic">{label}</p>
    </div>
  );
}

export function Empty({ icon, text, children }: { icon: ReactNode; text: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center gap-3 rounded-3xl border border-dashed border-taupe/40 bg-white/40 px-6 py-14 text-center">
      <div className="text-rose">{icon}</div>
      <p className="max-w-xs font-display text-2xl italic text-cocoa">{text}</p>
      {children}
    </div>
  );
}

type ToastKind = 'ok' | 'err';
const ToastCtx = createContext<(m: string, k?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; m: string; k: ToastKind }[]>([]);
  const push = useCallback((m: string, k: ToastKind = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, m, k }]);
    setTimeout(() => setItems((s) => s.filter((i) => i.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={cn('animate-rise rounded-2xl px-4 py-3 text-sm shadow-lift', i.k === 'err' ? 'bg-red-50 text-red-900' : 'bg-cocoa text-cream')}>{i.m}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
