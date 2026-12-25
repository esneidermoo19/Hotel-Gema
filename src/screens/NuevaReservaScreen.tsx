import { useMemo, useState, type FormEvent } from 'react';
import { Choices, ErrorNote, Field, METHODS, PageHeader, RoomTag } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { addDays, money, nightsBetween, normalize, parseAmount, plural, shortDate } from '../lib/format';
import { isRoomFree, stayTotal } from '../lib/hotel';
import { go } from '../lib/route';
import type { Method } from '../types';

const ORIGINS = ['Directo', 'Teléfono', 'Página web', 'Booking.com', 'Expedia', 'Airbnb', 'Agencia'];

export function NuevaReservaScreen({ roomId: presetRoom, checkIn: presetDate, guestId: presetGuest }: {
  roomId: string | null; checkIn: string | null; guestId: string | null;
}) {
  const { data } = useHotel();
  const { busy, error, setError, run } = useAction();
  const firstDay = presetDate && /^\d{4}-\d{2}-\d{2}$/.test(presetDate) && presetDate >= data.today ? presetDate : data.today;

  const [checkIn, setCheckIn] = useState(firstDay);
  const [checkOut, setCheckOut] = useState(addDays(firstDay, 1));
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [roomId, setRoomId] = useState(presetRoom);
  const [guestId, setGuestId] = useState(presetGuest);
  const [guest, setGuest] = useState({ name: '', document_id: '', phone: '', email: '', country: '' });
  const [origin, setOrigin] = useState('Directo');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'confirmada' | 'pendiente'>('confirmada');
  const [deposit, setDeposit] = useState('');
  const [method, setMethod] = useState<Method>('efectivo');

  const validDates = Boolean(checkIn && checkOut && checkIn >= data.today && checkOut > checkIn);
  const nights = validDates ? nightsBetween(checkIn, checkOut) : 0;
  const available = validDates
    ? data.rooms.filter((r) => r.active && r.capacity >= adults + children && isRoomFree(r.id, checkIn, checkOut, data.reservations))
    : [];
  // Si al cambiar las fechas la habitación deja de estar libre, deja de estar elegida.
  const room = available.find((r) => r.id === roomId);
  const total = room ? stayTotal(room.rate, nights, data.taxRate) : 0;
  const known = data.guests.find((g) => g.id === guestId);
  const matches = useMemo(() => {
    const q = normalize(guest.name.trim());
    if (q.length < 2) return [];
    return data.guests.filter((g) => normalize(`${g.name} ${g.document_id ?? ''}`).includes(q)).slice(0, 4);
  }, [guest.name, data.guests]);

  const changeCheckIn = (value: string) => {
    setCheckIn(value);
    if (value && checkOut <= value) setCheckOut(addDays(value, Math.max(nights, 1)));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validDates) return setError('Revisa las fechas: la salida debe ser posterior a la llegada.');
    if (!room) return setError('Elige una habitación.');
    if (!known && !guest.name.trim()) return setError('Escribe el nombre del huésped.');
    const paid = deposit.trim() ? parseAmount(deposit) : 0;
    if (!(paid >= 0)) return setError('El anticipo no es un importe válido.');
    if (paid > total) return setError('El anticipo no puede superar el total.');
    const ok = await run(
      () => api('POST', '/hotel/reservations', {
        guest_id: known?.id ?? null, guest: known ? {} : guest, room_id: room.id, check_in: checkIn, check_out: checkOut,
        adults, children, origin, status, notes, deposit: paid, deposit_method: paid > 0 ? method : null,
      }),
      `Reserva creada en la ${room.number}`
    );
    if (ok) go('reservas');
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="Nueva reserva" />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="panel p-5">
            <h2 className="mb-4 text-xl">Estancia</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Llegada" className="max-sm:col-span-2">
                <input className="input" type="date" min={data.today} value={checkIn} onChange={(e) => changeCheckIn(e.target.value)} />
              </Field>
              <Field label="Salida" className="max-sm:col-span-2">
                <input className="input" type="date" min={checkIn ? addDays(checkIn, 1) : undefined} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
              </Field>
              <Field label="Adultos">
                <select className="input" value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}
                </select>
              </Field>
              <Field label="Niños">
                <select className="input" value={children} onChange={(e) => setChildren(Number(e.target.value))}>
                  {[0, 1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
                </select>
              </Field>
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="mb-4 text-xl">Habitación</h2>
            {!validDates ? <p className="text-muted">Elige unas fechas válidas para ver qué está libre.</p>
              : available.length === 0 ? <p className="text-muted">No hay habitaciones libres para {plural(adults + children, 'persona', 'personas')} en esas fechas.</p>
              : (
                <div role="radiogroup" aria-label="Habitación" className="grid gap-2 sm:grid-cols-2">
                  {available.map((r) => (
                    <label
                      key={r.id}
                      className={`cut flex cursor-pointer items-center gap-3 p-3 has-focus-visible:outline-3 has-focus-visible:-outline-offset-5 has-focus-visible:outline-current ${
                        r.id === room?.id ? 'bg-pine text-white [&_.text-muted]:text-white/80' : 'bg-ground hover:bg-emerald-wash'
                      }`}
                    >
                      <input type="radio" name="room" className="sr-only" checked={r.id === room?.id} onChange={() => setRoomId(r.id)} />
                      <RoomTag number={r.number} state={r.id === room?.id ? 'libre' : undefined} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{r.type}</span>
                        <span className="text-[15px] text-muted">
                          {r.status === 'mantenimiento' ? 'En mantenimiento ahora' : `Hasta ${plural(r.capacity, 'persona', 'personas')}`}
                        </span>
                      </span>
                      <span className="font-medium tabular-nums">{money(r.rate)}</span>
                    </label>
                  ))}
                </div>
              )}
          </section>

          <section className="panel p-5">
            <h2 className="mb-4 text-xl">Huésped</h2>
            {known ? (
              <div className="flex items-center justify-between gap-4 bg-ground px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{known.name}</p>
                  <p className="truncate text-[15px] text-muted">{[known.document_id, known.phone].filter(Boolean).join(', ') || 'Ya registrado'}</p>
                </div>
                <button type="button" className="btn-link" onClick={() => setGuestId(null)}>Cambiar</button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Nombre completo">
                    <input className="input" autoComplete="off" value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} />
                  </Field>
                  {matches.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[15px] text-muted">Ya registrados:</span>
                      {matches.map((g) => (
                        <button key={g.id} type="button" className="btn btn-sm btn-plain" onClick={() => setGuestId(g.id)}>{g.name}</button>
                      ))}
                    </div>
                  )}
                </div>
                <Field label="Documento o pasaporte">
                  <input className="input" autoComplete="off" value={guest.document_id} onChange={(e) => setGuest({ ...guest, document_id: e.target.value })} />
                </Field>
                <Field label="Teléfono">
                  <input className="input" type="tel" autoComplete="off" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} />
                </Field>
                <Field label="Correo (opcional)">
                  <input className="input" type="email" autoComplete="off" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value.trim() })} />
                </Field>
                <Field label="País (opcional)">
                  <input className="input" autoComplete="off" value={guest.country} onChange={(e) => setGuest({ ...guest, country: e.target.value })} />
                </Field>
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Canal">
                <select className="input" value={origin} onChange={(e) => setOrigin(e.target.value)}>
                  {ORIGINS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Nota (opcional)">
                <input className="input" maxLength={500} placeholder="Llega tarde, cuna, dieta…" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            </div>
          </section>
        </div>

        <aside className="panel space-y-4 p-5 lg:sticky lg:top-6">
          <div>
            <p className="text-muted">{room ? `Habitación ${room.number}, ${plural(nights, 'noche', 'noches')}` : 'Elige una habitación'}</p>
            <p className="text-4xl font-medium text-pine tabular-nums">{money(total)}</p>
            {room && (
              <p className="text-[15px] text-muted">
                {shortDate(checkIn)} a {shortDate(checkOut)}, incluye {Math.round(data.taxRate * 1000) / 10} % de impuestos
              </p>
            )}
          </div>
          <Choices
            label="Estado" value={status} onChange={setStatus}
            options={[{ value: 'confirmada', label: 'Confirmada' }, { value: 'pendiente', label: 'Por confirmar' }]}
          />
          <Field label="Anticipo recibido (opcional)">
            <input className="input" inputMode="decimal" placeholder="0" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
          </Field>
          {parseAmount(deposit) > 0 && <Choices label="Método del anticipo" value={method} onChange={setMethod} options={METHODS} />}
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Guardando…' : 'Crear reserva'}</button>
          <button type="button" className="btn btn-plain w-full" onClick={() => go('reservas')}>Descartar</button>
        </aside>
      </div>
    </form>
  );
}
