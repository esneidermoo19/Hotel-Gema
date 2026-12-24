import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { emeraldCut, octagon, shine } from '../lib/gem';
import type { RoomState } from '../lib/hotel';
import type { Method, ReservationStatus } from '../types';

type Stone = 'esmeralda' | 'zafiro' | 'topacio' | 'rubi' | 'amatista' | 'cuarzo';

/** Color base de cada piedra y tinta legible sobre su tabla. */
const STONES: Record<Stone, { base: string; ink: string }> = {
  esmeralda: { base: '#0b7d5a', ink: '#fff' },
  zafiro: { base: '#2453ba', ink: '#fff' },
  topacio: { base: '#f4b02e', ink: '#2b1a00' },
  rubi: { base: '#b41e45', ink: '#fff' },
  amatista: { base: '#6d45ad', ink: '#fff' },
  cuarzo: { base: '#c6d2cc', ink: '#0c211b' },
};
const ROOM_STATES: Record<RoomState, { label: string; stone: Stone }> = {
  libre: { label: 'Lista', stone: 'esmeralda' },
  ocupada: { label: 'Ocupada', stone: 'zafiro' },
  sucia: { label: 'Por limpiar', stone: 'topacio' },
  mantenimiento: { label: 'Mantenimiento', stone: 'rubi' },
};
export const roomStateLabel = (state: RoomState) => ROOM_STATES[state].label;

const W = 80;
const H = 96;
const cutStone = emeraldCut(W, H, 25, 6.5, 2);
const LIGHT = -2.2; // arriba a la izquierda

/** Una habitación es una piedra: su color dice el estado y lleva el número en la tabla. */
export function RoomTag({ number, state, status, className = 'w-11' }: {
  number: string; state?: RoomState; status?: ReservationStatus; className?: string;
}) {
  const stone = state ? ROOM_STATES[state].stone : status ? STATUSES[status].stone : 'cuarzo';
  const { base, ink } = STONES[stone];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`block h-auto shrink-0 ${className}`} role="img" aria-label={`Habitación ${number}`}>
      <polygon points={octagon(W, H, 0, 25).join(' ')} fill={base} />
      {cutStone.facets.map((f, i) => {
        const v = shine(f, LIGHT) - 0.5;
        return <polygon key={i} points={f.points.join(' ')} fill={v > 0 ? '#fff' : '#000'} fillOpacity={Math.abs(v) * 0.95} />;
      })}
      <text
        x={W / 2} y={H / 2} dy="0.35em" textAnchor="middle" fill={ink}
        className="font-sans font-semibold" fontSize={number.length <= 3 ? 27 : 84 / number.length}
      >
        {number}
      </text>
    </svg>
  );
}

const STATUSES: Record<ReservationStatus, { label: string; className: string; stone: Stone }> = {
  pendiente: { label: 'Pendiente', className: 'bg-topaz-wash text-topaz', stone: 'topacio' },
  confirmada: { label: 'Confirmada', className: 'bg-amethyst-wash text-amethyst', stone: 'amatista' },
  en_casa: { label: 'Alojado', className: 'bg-sapphire-wash text-sapphire', stone: 'zafiro' },
  finalizada: { label: 'Finalizada', className: 'bg-ground text-muted', stone: 'cuarzo' },
  cancelada: { label: 'Cancelada', className: 'bg-ruby-wash text-ruby', stone: 'rubi' },
};
export const statusLabel = (status: ReservationStatus) => STATUSES[status].label;

export function Pill({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`inline-block px-2 py-px text-[15px] font-medium whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
export const StatusPill = ({ status }: { status: ReservationStatus }) => (
  <Pill className={STATUSES[status].className}>{STATUSES[status].label}</Pill>
);

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="case mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-6 pb-9 lg:pt-9 lg:pb-11">
      <div>
        <h1 className="text-[40px] leading-none lg:text-[56px]">{title}</h1>
        {subtitle && <p className="mt-2 text-white/80">{subtitle}</p>}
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
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[15px] text-muted">{hint}</span>}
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
      className={`sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-xl bg-white p-0 text-ink sm:m-auto ${
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-mint py-2 pr-4 pl-7 text-pine-deep">
        <h2 id={id} className="min-w-0 text-2xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center hover:bg-white/50 focus-visible:-outline-offset-4">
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
    <p role="alert" className=" cut bg-ruby-wash px-5 py-3 font-medium text-ruby">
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
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`cut min-h-10 px-4 font-medium ${
            o.value === value ? 'bg-pine-deep text-white' : 'bg-pine/10 text-pine hover:bg-pine/20'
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

/** Marca de Hotel Gema. */
export function Gem({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden>
      {cutStone.facets.map((f, i) => <polygon key={i} points={f.points.join(' ')} fill={green(shine(f, LIGHT))} />)}
      <polygon points={cutStone.table.join(' ')} fill="#5cc9a2" />
    </svg>
  );
}

const GREENS = ['#04201a', '#0b4a39', '#0f7355', '#3fae88', '#a9ead0', '#e4fff4'].map((hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
);
/** Verde de esmeralda para un brillo entre 0 y 1. */
export function green(value: number): string {
  const x = value * (GREENS.length - 1);
  const i = Math.min(GREENS.length - 2, Math.floor(x));
  return `rgb(${GREENS[i].map((c, k) => Math.round(c + (GREENS[i + 1][k] - c) * (x - i))).join(' ')})`;
}
