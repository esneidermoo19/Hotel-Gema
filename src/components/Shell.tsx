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
    <>
      <div className="sticky top-0 z-20 bg-pine text-white">
        <div className="mx-auto flex max-w-[1320px] items-center gap-x-6 px-4 py-2 sm:px-6 lg:flex-wrap lg:px-10 xl:flex-nowrap">
          <a href="#/hoy" className="flex min-h-11 items-center gap-2.5 font-brand text-2xl whitespace-nowrap focus-visible:outline-mint">
            <Gem className="h-9" /> Hotel Gema
          </a>
          <nav aria-label="Principal" className="hidden flex-1 gap-x-1 lg:order-last lg:flex lg:basis-full xl:order-none xl:basis-auto xl:justify-center">
            {items.map(({ path: p, label }) => (
              <a
                key={p} href={`#/${p}`} aria-current={current === p ? 'page' : undefined}
                className={`grid min-h-11 place-items-center px-2.5 focus-visible:outline-mint ${
                  current === p ? 'font-medium shadow-[inset_0_-3px_var(--color-mint)]' : 'text-white/80 hover:text-white'
                }`}
              >
                {label}
              </a>
            ))}
          </nav>
          <button className="btn btn-sm btn-light ml-auto" onClick={() => newReservation()}>
            <Plus size={18} aria-hidden /> Reserva
          </button>
          <button onClick={onLogout} aria-label={`Cerrar la sesión de ${me.name}`} title={`${me.name}, ${role}. Cerrar sesión`} className="-ml-4 hidden size-11 shrink-0 place-items-center text-white/85 hover:text-mint focus-visible:outline-mint lg:grid">
            <LogOut size={20} aria-hidden />
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[1320px] px-4 pb-28 sm:px-6 lg:px-10 lg:pb-16">{children}</main>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-muted lg:hidden">
        {items.filter((i) => TABS.includes(i.path)).map((i) => (
          <a key={i.path} href={`#/${i.path}`} aria-current={current === i.path ? 'page' : undefined} className={TAB}>
            <TabIcon icon={i.icon} active={current === i.path} /> {i.label}
          </a>
        ))}
        <button onClick={() => setMenuOpen(true)} className={TAB}>
          <TabIcon icon={Menu} active={!TABS.includes(current)} /> Más
        </button>
      </nav>

      {menuOpen && (
        <Modal title={me.name} onClose={() => setMenuOpen(false)}>
          <p className="-mt-2 mb-3 text-muted">{role}</p>
          <ul className="divide-y divide-line">
            {items.filter((i) => !TABS.includes(i.path)).map(({ path: p, label, icon: Icon }) => (
              <li key={p}>
                <a href={`#/${p}`} onClick={() => setMenuOpen(false)} className="flex min-h-13 items-center gap-3 font-medium">
                  <Icon size={20} className="text-emerald" aria-hidden /> {label}
                </a>
              </li>
            ))}
            <li>
              <button onClick={onLogout} className="flex min-h-13 w-full items-center gap-3 font-medium text-pine">
                <LogOut size={20} aria-hidden /> Cerrar sesión
              </button>
            </li>
          </ul>
        </Modal>
      )}
    </>
  );
}

const TAB = 'flex min-h-17 flex-col items-center justify-center gap-0.5 text-[13px] focus-visible:-outline-offset-4 aria-[current]:font-medium aria-[current]:text-pine';

const TabIcon = ({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) => (
  <span className={`cut grid h-8 w-12 place-items-center ${active ? 'bg-pine text-white' : ''}`}>
    <Icon size={21} aria-hidden />
  </span>
);
