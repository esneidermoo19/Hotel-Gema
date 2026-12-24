import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Choices, Empty, PageHeader, RoomTag, statusLabel } from '../components/ui';
import { useHotel } from '../lib/context';
import { addDays, monthName, nightsBetween, shortDate, weekday } from '../lib/format';
import { roomState } from '../lib/hotel';
import type { ReservationStatus } from '../types';

const DAYS = 14;
const BARS: Partial<Record<ReservationStatus, string>> = {
  pendiente: 'bg-[#f2b84b] text-ink',
  confirmada: 'bg-amethyst text-white',
  en_casa: 'bg-sapphire text-white',
  finalizada: 'bg-[#b9c7c1] text-ink',
};

export function CalendarioScreen() {
  const { data, openReservation, newReservation } = useHotel();
  const [start, setStart] = useState(() => addDays(data.today, -1));
  const [floor, setFloor] = useState(0);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const end = addDays(start, DAYS);
  const rooms = data.rooms.filter((r) => r.active);
  const floors = [...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b);
  const month = monthName(days[Math.floor(DAYS / 2)]);

  return (
    <>
      <PageHeader title="Calendario" subtitle={month[0].toUpperCase() + month.slice(1)}>
        <button className="btn btn-plain px-3" aria-label="Semana anterior" onClick={() => setStart(addDays(start, -7))}><ChevronLeft size={20} aria-hidden /></button>
        <button className="btn btn-plain" onClick={() => setStart(addDays(data.today, -1))}>Hoy</button>
        <button className="btn btn-plain px-3" aria-label="Semana siguiente" onClick={() => setStart(addDays(start, 7))}><ChevronRight size={20} aria-hidden /></button>
      </PageHeader>

      {floors.length > 1 && (
        <div className="mb-4">
          <Choices label="Piso" value={floor} onChange={setFloor} options={[{ value: 0, label: 'Todos' }, ...floors.map((f) => ({ value: f, label: `Piso ${f}` }))]} />
        </div>
      )}

      <div className="panel">
        {rooms.length === 0 ? <Empty>Todavía no hay habitaciones activas.</Empty> : (
          <div className="overflow-x-auto overscroll-x-contain"><div className="min-w-[880px]">
            <div className="flex border-b border-line">
              <div className="sticky left-0 z-10 w-20 shrink-0 border-r border-line bg-white lg:w-52" />
              {days.map((d) => (
                <div key={d} className={`flex-1 py-2 text-center text-[15px] ${d === data.today ? 'bg-mint font-medium text-pine-deep' : 'text-muted'}`}>
                  <span className="block">{weekday(d)}</span>
                  <span className="font-display text-2xl leading-none text-ink">{Number(d.slice(8))}</span>
                </div>
              ))}
            </div>
            {rooms.filter((r) => !floor || r.floor === floor).map((room) => (
              <div key={room.id} className="flex border-b border-line last:border-0">
                <div className="sticky left-0 z-10 flex w-20 shrink-0 items-center gap-3 border-r border-line bg-white px-4 py-2 lg:w-52">
                  <RoomTag number={room.number} state={roomState(room, data.reservations)} />
                  <span className="hidden min-w-0 truncate text-[15px] lg:block">{room.type}</span>
                </div>
                <div className="relative flex flex-1">
                  {days.map((d) => (
                    <button
                      key={d} disabled={d < data.today}
                      aria-label={`Reservar la ${room.number} desde el ${shortDate(d)}`}
                      onClick={() => newReservation({ roomId: room.id, checkIn: d })}
                      className={`flex-1 border-r border-line/60 last:border-0 enabled:hover:bg-emerald-wash ${d === data.today ? 'bg-emerald-wash/50' : ''}`}
                    />
                  ))}
                  {data.reservations
                    .filter((r) => r.room_id === room.id && BARS[r.status] && r.check_in < end && r.check_out >= start)
                    .map((r) => {
                      // Las estancias van de mediodía a mediodía, por eso el medio día extra.
                      const from = Math.max(0, nightsBetween(start, r.check_in) + 0.5);
                      const to = Math.min(DAYS, nightsBetween(start, r.check_out) + 0.5);
                      return (
                        <button
                          key={r.id} onClick={() => openReservation(r.id)}
                          aria-label={`${r.guest_name}, ${statusLabel(r.status)}, del ${shortDate(r.check_in)} al ${shortDate(r.check_out)}`}
                          title={`${r.guest_name}, ${statusLabel(r.status).toLowerCase()}`}
                          className={`stay absolute inset-y-2.5 truncate px-3.5 text-left text-[15px] font-medium hover:brightness-110 ${BARS[r.status]}`}
                          style={{ left: `calc(${(from / DAYS) * 100}% + 1px)`, width: `calc(${((to - from) / DAYS) * 100}% - 2px)` }}
                        >
                          {r.guest_name}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div></div>
        )}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
        {(Object.keys(BARS) as ReservationStatus[]).map((s) => (
          <li key={s} className="flex items-center gap-2"><span className={`stay h-3.5 w-7 ${BARS[s]}`} />{statusLabel(s)}</li>
        ))}
      </ul>
      <p className="mt-2 text-[15px] text-muted">Toca un día vacío para reservar esa habitación.</p>
    </>
  );
}
