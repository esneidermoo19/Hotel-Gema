import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { RoomState } from '../lib/hotel';
import type { Method, ReservationStatus } from '../types';

const ROOM_STATES: Record<RoomState, { label: string; tag: string }> = {
  libre: { label: 'Lista', tag: 'bg-emerald text-white' },
  ocupada: { label: 'Ocupada', tag: 'bg-sapphire text-white' },
  sucia: { label: 'Por limpiar', tag: 'bg-[#f2b84b] text-ink' },
  mantenimiento: { label: 'Mantenimiento', tag: 'bg-ruby text-white' },
};
export const roomStateLabel = (state: RoomState) => ROOM_STATES[state].label;

/** Placa de habitación con talla esmeralda; el color indica su estado. */
export function RoomTag({ number, state, size = 'md' }: { number: string; state?: RoomState; size?: 'md' | 'lg' }) {
  return (
    <span
      title={state && roomStateLabel(state)}
      className={`cut grid shrink-0 place-items-center font-display font-extrabold tabular-nums ${
        size === 'lg' ? 'size-16 text-xl' : 'size-11 text-sm'
      } ${state ? ROOM_STATES[state].tag : 'bg-pine text-white'}`}
    >
      {number}
    </span>
  );
}

const STATUSES: Record<ReservationStatus, { label: string; className: string }> = {
  pendiente: { label: 'Pendiente', className: 'bg-topaz-wash text-topaz' },
  confirmada: { label: 'Confirmada', className: 'bg-amethyst-wash text-amethyst' },
  en_casa: { label: 'Alojado', className: 'bg-sapphire-wash text-sapphire' },
  finalizada: { label: 'Finalizada', className: 'bg-ground text-muted' },
  cancelada: { label: 'Cancelada', className: 'bg-ruby-wash text-ruby' },
};
export const statusLabel = (status: ReservationStatus) => STATUSES[status].label;

export function Pill({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
export const StatusPill = ({ status }: { status: ReservationStatus }) => (
  <Pill className={STATUSES[status].className}>{STATUSES[status].label}</Pill>
);

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="text-[28px] leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Field({ label, hint, className = '', children }: {
  label: string; hint?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

/** Ventana modal nativa: atrapa el foco y se cierra con Escape. En móvil sube desde abajo. */
export function Modal({ title, onClose, children, wide }: {
  title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className={`sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-xl bg-white p-0 text-ink sm:m-auto sm:rounded-xl ${
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white py-2 pr-2 pl-5">
        <h2 id={id} className="min-w-0 text-lg">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-ground">
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-md bg-ruby-wash px-4 py-3 font-medium text-ruby">
      {children}
    </p>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="px-5 py-10 text-center text-muted">{children}</div>
);

export function Choices<T extends string | number>({ label, value, onChange, options }: {
  label: string; value: T | null; onChange: (value: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-10 rounded-md border px-3 text-sm font-semibold ${
            o.value === value ? 'border-pine bg-pine text-white' : 'border-line bg-white hover:border-emerald'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const METHODS: { value: Method; label: string }[] = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia' },
];
export const methodLabel = (method: Method) => METHODS.find((m) => m.value === method)!.label;

export function Gem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path fill="#1c6b55" d="M9 2h14l7 7v14l-7 7H9l-7-7V9z" />
      <path fill="#3fbf95" d="M12 8h8l4 4v8l-4 4h-8l-4-4v-8z" />
      <path fill="#a9ead0" d="M9 2h14l-3 6h-8z" />
      <path fill="#0f4f40" d="M12 24h8l3 6H9z" />
      <path fill="#7fdcb9" d="M9 2l3 6-4 4-6-3z" />
      <path fill="#146049" d="M30 23l-7 7-3-6 4-4z" />
    </svg>
  );
}
