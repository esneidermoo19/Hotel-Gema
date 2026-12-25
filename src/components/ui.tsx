import { CircleAlert, X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { emeraldCut, octagon, shine } from '../lib/gem';
import type { RoomState } from '../lib/hotel';
import type { Method, ReservationStatus } from '../types';

const ROOM_STATES: Record<RoomState, string> = {
  libre: 'Lista',
  ocupada: 'Ocupada',
  sucia: 'Por limpiar',
  mantenimiento: 'Mantenimiento',
};
export const roomStateLabel = (state: RoomState) => ROOM_STATES[state];

const W = 80;
const H = 96;
const SHAPE = octagon(W, H, 2, 22).join(' ');
const FILLS: Record<RoomState, { fill: string; ink: string }> = {
  libre: { fill: '#fff', ink: 'var(--color-emerald)' },
  ocupada: { fill: 'var(--color-pine)', ink: '#fff' },
  sucia: { fill: 'var(--color-jade)', ink: 'var(--color-pine-deep)' },
  mantenimiento: { fill: 'var(--color-emerald-wash)', ink: 'var(--color-pine-deep)' },
};

/** Número de habitación. Contorno: lista. Oscura: ocupada. Media: por limpiar. Rayada: mantenimiento. */
export function RoomTag({ number, state, className = 'w-11' }: { number: string; state?: RoomState; className?: string }) {
  const { fill, ink } = state ? FILLS[state] : { fill: 'var(--color-emerald-wash)', ink: 'var(--color-pine)' };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`block h-auto shrink-0 ${className}`} role="img" aria-label={`Habitación ${number}`}>
      <polygon points={SHAPE} fill={fill} stroke={state ? 'var(--color-emerald)' : 'none'} strokeWidth={3} />
      {state === 'mantenimiento' && (
        <path d="M6 33 33 6M6 51 51 6M29 90 74 45M47 90 74 63" stroke="var(--color-jade)" strokeWidth={5} />
      )}
      <text
        x={W / 2} y={H / 2} dy="0.35em" textAnchor="middle" fill={ink}
        className="font-sans font-semibold" fontSize={number.length <= 3 ? 30 : 92 / number.length}
      >
        {number}
      </text>
    </svg>
  );
}

/** Muestra del estado para las leyendas. */
export const RoomSwatch = ({ state }: { state: RoomState }) => (
  <svg viewBox={`0 0 ${W} ${H}`} className="h-6 shrink-0" aria-hidden>
    <polygon points={SHAPE} fill={FILLS[state].fill} stroke="var(--color-emerald)" strokeWidth={6} />
    {state === 'mantenimiento' && <path d="M8 60 60 8M20 88 72 36" stroke="var(--color-emerald)" strokeWidth={7} />}
  </svg>
);

const STATUSES: Record<ReservationStatus, { label: string; className: string }> = {
  pendiente: { label: 'Pendiente', className: 'hatch text-pine-deep' },
  confirmada: { label: 'Confirmada', className: 'bg-mint text-pine-deep' },
  en_casa: { label: 'Alojado', className: 'bg-emerald text-white' },
  finalizada: { label: 'Finalizada', className: 'bg-ground text-muted' },
  cancelada: { label: 'Cancelada', className: 'bg-ground text-muted line-through' },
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
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 pt-6 lg:pt-9">
      <div>
        <h1 className="text-3xl leading-tight text-pine lg:text-4xl">{title}</h1>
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
      className={`sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto bg-white p-0 text-ink sm:m-auto ${
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white py-2 pr-3 pl-5 text-pine">
        <h2 id={id} className="min-w-0 text-xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center hover:bg-emerald-wash focus-visible:-outline-offset-4">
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
    <p role="alert" className="cut flex items-start gap-3 bg-pine-deep px-4 py-3 font-medium text-white">
      <CircleAlert size={20} className="mt-0.5 shrink-0 text-mint" aria-hidden />
      <span className="min-w-0">{children}</span>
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
            o.value === value ? 'bg-pine text-white' : 'choice'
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

const LIGHT = -2.2; // arriba a la izquierda
const cutStone = emeraldCut(W, H, 25, 6.5, 2);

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
