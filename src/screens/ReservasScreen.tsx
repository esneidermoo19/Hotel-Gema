import { Download } from 'lucide-react';
import { useState } from 'react';
import { Choices, Empty, PageHeader, RoomTag, StatusPill, statusLabel } from '../components/ui';
import { useHotel } from '../lib/context';
import { money, normalize, plural, shortDate } from '../lib/format';
import { isActive, toCsv } from '../lib/hotel';
import type { Reservation, ReservationStatus } from '../types';

type Filter = 'activas' | ReservationStatus;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'activas', label: 'Activas' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'confirmada', label: 'Confirmadas' },
  { value: 'en_casa', label: 'Alojados' },
  { value: 'finalizada', label: 'Finalizadas' },
  { value: 'cancelada', label: 'Canceladas' },
];

export function ReservasScreen() {
  const { data, openReservation, newReservation } = useHotel();
  const [filter, setFilter] = useState<Filter>('activas');
  const [query, setQuery] = useState('');
  const q = normalize(query.trim());

  // Al buscar se mira en todas: quien busca un nombre no sabe en qué estado está.
  const list = data.reservations.filter((r) =>
    q ? normalize(`${r.guest_name} ${r.code} ${r.room_number}`).includes(q) : filter === 'activas' ? isActive(r) : r.status === filter
  );
  if (!q && (filter === 'finalizada' || filter === 'cancelada')) list.reverse();

  return (
    <>
      <PageHeader title="Reservas" subtitle={plural(list.length, 'reserva', 'reservas')}>
        <button className="btn btn-plain" disabled={!list.length} onClick={() => download(list, data.today)}>
          <Download size={18} aria-hidden /> Descargar lista
        </button>
      </PageHeader>
      <div className="mb-4 space-y-3">
        <input
          className="input max-w-md" type="search" aria-label="Buscar reservas" placeholder="Buscar por huésped, código o habitación"
          value={query} onChange={(e) => setQuery(e.target.value)}
        />
        {!q && <Choices label="Estado" value={filter} onChange={setFilter} options={FILTERS} />}
      </div>

      <div className="panel overflow-hidden">
        {list.length === 0 ? (
          <Empty>
            {q ? `Nada coincide con “${query.trim()}”.` : 'No hay reservas en este estado.'}{' '}
            <button className="btn-link" onClick={() => newReservation()}>Crear una reserva</button>
          </Empty>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => openReservation(r.id)}
                  className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-ground md:grid-cols-[auto_1.6fr_1.2fr_1fr_120px_120px]"
                >
                  <RoomTag number={r.room_number} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{r.guest_name}</span>
                    <span className="text-sm text-muted">{r.code}<span className="md:hidden">, {shortDate(r.check_in)} a {shortDate(r.check_out)}</span></span>
                  </span>
                  <span className="hidden md:block">{shortDate(r.check_in)} a {shortDate(r.check_out)}</span>
                  <span className="hidden text-muted md:block">{r.origin}</span>
                  <span className="hidden md:block"><StatusPill status={r.status} /></span>
                  <span className="text-right">
                    <span className="block font-semibold tabular-nums">{money(r.total)}</span>
                    <span className="hidden text-sm text-muted md:block">{r.balance > 0 && isActive(r) ? `Debe ${money(r.balance)}` : ''}</span>
                    <span className="md:hidden"><StatusPill status={r.status} /></span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function download(list: Reservation[], today: string) {
  const csv = toCsv([
    ['Código', 'Huésped', 'Habitación', 'Llegada', 'Salida', 'Estado', 'Canal', 'Total', 'Pagado', 'Saldo'],
    ...list.map((r) => [
      r.code, r.guest_name, r.room_number, r.check_in, r.check_out, statusLabel(r.status), r.origin,
      // Coma decimal: es lo que espera Excel en español.
      ...[r.total, r.paid, r.balance].map((n) => n.toFixed(2).replace('.', ',')),
    ]),
  ]);
  // El BOM hace que Excel lea bien las tildes.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `reservas-${today}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
