import {
  BedDouble, CalendarDays, ChartColumn, ConciergeBell, LogOut, Menu, NotebookText, Plus, Settings, Sun, UsersRound, Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useHotel } from '../lib/context';
import { Gem, Modal } from './ui';

interface Item {
  path: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const ITEMS: Item[] = [
  { path: 'hoy', label: 'Hoy', icon: Sun },
  { path: 'calendario', label: 'Calendario', icon: CalendarDays },
  { path: 'reservas', label: 'Reservas', icon: NotebookText },
  { path: 'habitaciones', label: 'Habitaciones', icon: BedDouble },
  { path: 'huespedes', label: 'Huéspedes', icon: UsersRound },
  { path: 'consumos', label: 'Consumos', icon: ConciergeBell },
  { path: 'caja', label: 'Caja', icon: Wallet },
  { path: 'reportes', label: 'Reportes', icon: ChartColumn },
  { path: 'ajustes', label: 'Ajustes', icon: Settings, adminOnly: true },
];
const TABS = ['hoy', 'calendario', 'reservas', 'habitaciones'];

export function Shell({ path, onLogout, children }: { path: string; onLogout: () => void; children: ReactNode }) {
  const { me, isAdmin, newReservation } = useHotel();
  const [menuOpen, setMenuOpen] = useState(false);
  const items = ITEMS.filter((i) => !i.adminOnly || isAdmin);
  const current = path === 'nueva-reserva' ? 'reservas' : path;
  const role = isAdmin ? 'Administración' : 'Recepción';

  return (
    <div className="lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-pine text-white lg:flex">
        <a href="#/hoy" className="flex items-center gap-3 px-5 pt-6 pb-5 font-display text-xl font-extrabold tracking-tight">
          <Gem className="size-9" /> Hotel Gema
        </a>
        <button className="btn mx-4 mb-5 bg-[#a9ead0] text-pine-deep hover:bg-white" onClick={() => newReservation()}>
          <Plus size={18} aria-hidden /> Nueva reserva
        </button>
        <nav aria-label="Principal" className="flex-1 space-y-0.5 px-3">
          {items.map(({ path: p, label, icon: Icon }) => (
            <a
              key={p} href={`#/${p}`} aria-current={current === p ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-md px-3 font-medium ${
                current === p ? 'bg-white text-pine' : 'text-white/85 hover:bg-pine-soft hover:text-white'
              }`}
            >
              <Icon size={19} aria-hidden /> {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-white/15 p-4">
          <div className="min-w-0">
            <p className="truncate font-semibold">{me.name}</p>
            <p className="text-sm text-white/75">{role}</p>
          </div>
          <button onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión" className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-pine-soft">
            <LogOut size={19} aria-hidden />
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-20 flex items-center justify-between bg-pine px-4 py-2 text-white lg:hidden">
          <a href="#/hoy" className="flex min-h-11 items-center gap-2.5 font-display text-lg font-extrabold tracking-tight">
            <Gem className="size-8" /> Hotel Gema
          </a>
          <button className="btn btn-sm bg-[#a9ead0] text-pine-deep" onClick={() => newReservation()}>
            <Plus size={18} aria-hidden /> Reserva
          </button>
        </div>
        <main className="mx-auto max-w-[1240px] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-12">{children}</main>
      </div>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {items.filter((i) => TABS.includes(i.path)).map(({ path: p, label, icon: Icon }) => (
          <a
            key={p} href={`#/${p}`} aria-current={current === p ? 'page' : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${current === p ? 'text-emerald' : 'text-muted'}`}
          >
            <Icon size={22} strokeWidth={current === p ? 2.5 : 2} aria-hidden />
            {label}
          </a>
        ))}
        <button
          onClick={() => setMenuOpen(true)}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${TABS.includes(current) ? 'text-muted' : 'text-emerald'}`}
        >
          <Menu size={22} aria-hidden /> Más
        </button>
      </nav>

      {menuOpen && (
        <Modal title={me.name} onClose={() => setMenuOpen(false)}>
          <p className="-mt-2 mb-3 text-muted">{role}</p>
          <ul className="divide-y divide-line">
            {items.filter((i) => !TABS.includes(i.path)).map(({ path: p, label, icon: Icon }) => (
              <li key={p}>
                <a href={`#/${p}`} onClick={() => setMenuOpen(false)} className="flex min-h-13 items-center gap-3 font-semibold">
                  <Icon size={20} className="text-emerald" aria-hidden /> {label}
                </a>
              </li>
            ))}
            <li>
              <button onClick={onLogout} className="flex min-h-13 w-full items-center gap-3 font-semibold text-ruby">
                <LogOut size={20} aria-hidden /> Cerrar sesión
              </button>
            </li>
          </ul>
        </Modal>
      )}
    </div>
  );
}
