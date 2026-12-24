import { useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { addDays, longDate, money, nightsBetween, parseAmount, plural, shortDate } from '../lib/format';
import { isActive, isRoomFree, roomState, stayTotal } from '../lib/hotel';
import type { Method, Reservation } from '../types';
import { Choices, ErrorNote, Field, METHODS, methodLabel, Modal, RoomTag, StatusPill } from './ui';

type View = 'detalle' | 'pago' | 'salida' | 'fechas' | 'descuento' | 'cancelar';

export function ReservationModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { data } = useHotel();
  const [view, setView] = useState<View>('detalle');
  const r = data.reservations.find((x) => x.id === id);
  if (!r) return null;
  const back = () => setView('detalle');

  return (
    <Modal title={r.code} onClose={onClose}>
      <div className="mb-5 flex items-start gap-4">
        <RoomTag number={r.room_number} className="w-14" />
        <div className="min-w-0">
          <h3 className="text-2xl leading-tight break-words">{r.guest_name}</h3>
          <p className="mt-1 mb-2 text-muted">
            {r.room_type}, {plural(r.adults, 'adulto', 'adultos')}
            {r.children > 0 && ` y ${plural(r.children, 'niño', 'niños')}`}
          </p>
          <StatusPill status={r.status} />
        </div>
      </div>
      {view === 'detalle' && <Detail r={r} setView={setView} onClose={onClose} />}
      {view === 'pago' && <PaymentForm r={r} onDone={back} />}
      {view === 'salida' && <CheckOutForm r={r} onDone={onClose} onBack={back} />}
      {view === 'fechas' && <DatesForm r={r} onDone={back} />}
      {view === 'descuento' && <DiscountForm r={r} onDone={back} />}
      {view === 'cancelar' && <CancelForm r={r} onDone={onClose} onBack={back} />}
    </Modal>
  );
}

function Line({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-2 ${strong ? 'text-lg font-bold' : ''}`}>
      <dt className={strong ? '' : 'text-muted'}>{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  );
}

const balanceLabel = (balance: number) => (balance < 0 ? 'A favor del huésped' : 'Saldo pendiente');

function Detail({ r, setView, onClose }: { r: Reservation; setView: (v: View) => void; onClose: () => void }) {
  const { data, isAdmin, notify } = useHotel();
  const { busy, error, run } = useAction();
  const nights = nightsBetween(r.check_in, r.check_out);
  const charges = data.charges.filter((c) => c.reservation_id === r.id && !c.voided);
  const payments = data.payments.filter((p) => p.reservation_id === r.id && !p.void_reason);
  const room = data.rooms.find((x) => x.id === r.room_id);
  const state = room && roomState(room, data.reservations);
  const canArrive = r.status === 'confirmada' && r.check_in <= data.today;

  const act = async (path: string, message: string, close = false) => {
    if (await run(() => api('POST', `/hotel/reservations/${r.id}/${path}`), message)) {
      if (close) onClose();
    }
  };

  return (
    <div className="space-y-5">
      <dl className="divide-y divide-line border-y border-line">
        <Line label="Llegada" value={longDate(r.check_in)} />
        <Line label="Salida" value={longDate(r.check_out)} />
        <Line label="Canal" value={r.origin} />
        <Line
          label={`${plural(nights, 'noche', 'noches')} a ${money(r.rate)}${r.discount_pct ? `, ${r.discount_pct} % de descuento` : ''}, con impuestos`}
          value={money(r.total)}
        />
        {charges.map((c) => (
          <Line
            key={c.id}
            label={
              <>
                {c.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
                {isAdmin && r.status === 'en_casa' && (
                  <button
                    className="ml-2 font-medium text-emerald underline" disabled={busy}
                    onClick={() => run(() => api('POST', `/admin/charges/${c.id}/void`), 'Consumo anulado')}
                  >
                    Anular
                  </button>
                )}
              </>
            }
            value={money(c.total)}
          />
        ))}
        {payments.map((p) => (
          <Line key={p.id} label={`${p.concept}, ${methodLabel(p.method).toLowerCase()}`} value={money(-p.amount)} />
        ))}
        <Line strong label={r.balance === 0 ? 'Cuenta saldada' : balanceLabel(r.balance)} value={money(Math.abs(r.balance))} />
      </dl>

      {r.notes && <p className="cut bg-emerald-wash px-4 py-3">{r.notes}</p>}
      <ErrorNote>{error}</ErrorNote>
      {canArrive && state !== 'libre' && (
        <p className="text-muted">
          Para registrar la entrada, la habitación {r.room_number} debe estar limpia y desocupada.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {r.status === 'pendiente' && (
          <button className="btn btn-primary" disabled={busy} onClick={() => act('confirm', 'Reserva confirmada')}>Confirmar reserva</button>
        )}
        {canArrive && (
          <button
            className="btn btn-primary" disabled={busy || state !== 'libre'}
            onClick={() => act('check-in', `Entrada registrada en la ${r.room_number}`, true)}
          >
            Registrar entrada
          </button>
        )}
        {r.status === 'en_casa' && (
          <button className="btn btn-primary" disabled={busy} onClick={() => setView('salida')}>Registrar salida</button>
        )}
        {r.balance !== 0 && (
          <button className="btn btn-plain" onClick={() => setView('pago')}>
            {r.balance > 0 ? 'Registrar pago' : 'Registrar devolución'}
          </button>
        )}
        {isActive(r) && (
          <button className="btn btn-plain" onClick={() => setView('fechas')}>
            {r.status === 'en_casa' ? 'Cambiar salida' : 'Cambiar fechas o habitación'}
          </button>
        )}
        {isActive(r) && isAdmin && <button className="btn btn-plain" onClick={() => setView('descuento')}>Descuento</button>}
        <button
          className="btn btn-plain"
          onClick={async () => {
            const guest = data.guests.find((g) => g.id === r.guest_id);
            const text = [r.guest_name, guest?.phone, guest?.email, `${r.code}, habitación ${r.room_number}, ${shortDate(r.check_in)} a ${shortDate(r.check_out)}`]
              .filter(Boolean).join('\n');
            await navigator.clipboard.writeText(text).then(() => notify('Datos copiados'), () => notify('El navegador no permitió copiar'));
          }}
        >
          Copiar datos
        </button>
        {(r.status === 'pendiente' || r.status === 'confirmada') && (
          <button className="btn text-pine underline underline-offset-4 hover:bg-emerald-wash" onClick={() => setView('cancelar')}>Cancelar reserva</button>
        )}
      </div>
    </div>
  );
}

const Actions = ({ busy, label, onBack, danger }: { busy: boolean; label: string; onBack: () => void; danger?: boolean }) => (
  <div className="flex flex-wrap gap-2">
    <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy}>{busy ? 'Guardando…' : label}</button>
    <button type="button" className="btn btn-plain" onClick={onBack}>Volver</button>
  </div>
);

function PaymentForm({ r, onDone }: { r: Reservation; onDone: () => void }) {
  const { busy, error, setError, run } = useAction();
  const [amount, setAmount] = useState(String(Math.abs(r.balance)));
  const [method, setMethod] = useState<Method>('efectivo');
  const refund = r.balance < 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!(value > 0)) return setError('Escribe un importe mayor que cero.');
    if (await run(() => api('POST', `/hotel/reservations/${r.id}/payments`, { amount: value, method }), refund ? 'Devolución registrada' : 'Pago registrado')) onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label={refund ? 'Importe devuelto' : 'Importe recibido'} hint={`${balanceLabel(r.balance)}: ${money(Math.abs(r.balance))}`}>
        <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
      </Field>
      <Choices label="Método" value={method} onChange={setMethod} options={METHODS} />
      <ErrorNote>{error}</ErrorNote>
      <Actions busy={busy} label={refund ? 'Registrar devolución' : 'Registrar pago'} onBack={onDone} />
    </form>
  );
}

function CheckOutForm({ r, onDone, onBack }: { r: Reservation; onDone: () => void; onBack: () => void }) {
  const { data } = useHotel();
  const { busy, error, run } = useAction();
  const [method, setMethod] = useState<Method>('efectivo');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run(
      () => api('POST', `/hotel/reservations/${r.id}/check-out`, { method: r.balance === 0 ? null : method }),
      `Salida registrada. La ${r.room_number} queda por limpiar`
    );
    if (ok) onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      {r.check_out > data.today && (
        <p className="cut bg-emerald-wash px-4 py-3">
          La salida estaba prevista para el {longDate(r.check_out)}. Se cobra la estancia completa; si no corresponde, vuelve y cambia la fecha de salida primero.
        </p>
      )}
      {r.balance === 0 ? (
        <p>La cuenta está saldada. No hay nada que cobrar.</p>
      ) : (
        <>
          <p className="text-3xl font-medium text-pine tabular-nums">{money(Math.abs(r.balance))}</p>
          <p className="-mt-4 text-muted">{r.balance > 0 ? 'Se cobra ahora con:' : 'Se devuelve al huésped con:'}</p>
          <Choices label="Método" value={method} onChange={setMethod} options={METHODS} />
        </>
      )}
      <ErrorNote>{error}</ErrorNote>
      <Actions busy={busy} label={r.balance > 0 ? 'Cobrar y registrar salida' : 'Registrar salida'} onBack={onBack} />
    </form>
  );
}

function DatesForm({ r, onDone }: { r: Reservation; onDone: () => void }) {
  const { data } = useHotel();
  const { busy, error, setError, run } = useAction();
  const [checkIn, setCheckIn] = useState(r.check_in);
  const [checkOut, setCheckOut] = useState(r.check_out);
  const [roomId, setRoomId] = useState(r.room_id);
  const staying = r.status === 'en_casa';
  const valid = Boolean(checkIn && checkOut && checkOut > checkIn);
  const rooms = data.rooms.filter(
    (x) => x.id === r.room_id ||
      (x.active && x.capacity >= r.adults + r.children && valid && isRoomFree(x.id, checkIn, checkOut, data.reservations, r.id))
  );
  const free = valid && isRoomFree(roomId, checkIn, checkOut, data.reservations, r.id);
  const rate = roomId === r.room_id ? r.rate : (data.rooms.find((x) => x.id === roomId)?.rate ?? r.rate);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return setError('La salida debe ser posterior a la llegada.');
    if (!free) return setError('La habitación ya está reservada en esas fechas.');
    if (await run(() => api('PATCH', `/hotel/reservations/${r.id}`, { room_id: roomId, check_in: checkIn, check_out: checkOut }), 'Reserva actualizada')) onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Llegada">
          <input
            className="input" type="date" required disabled={staying} value={checkIn}
            min={r.check_in < data.today ? r.check_in : data.today} onChange={(e) => setCheckIn(e.target.value)}
          />
        </Field>
        <Field label="Salida">
          <input
            className="input" type="date" required value={checkOut}
            min={checkIn ? addDays(checkIn, 1) : undefined} onChange={(e) => setCheckOut(e.target.value)}
          />
        </Field>
      </div>
      <Field label="Habitación" hint={staying ? 'Con el huésped alojado solo se puede cambiar la salida.' : undefined}>
        <select className="input" disabled={staying} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
          {rooms.map((x) => <option key={x.id} value={x.id}>{x.number}, {x.type}, {money(x.id === r.room_id ? r.rate : x.rate)} por noche</option>)}
        </select>
      </Field>
      {valid && (
        <p>
          {free
            ? <>Nuevo total: <strong className="tabular-nums">{money(stayTotal(rate, nightsBetween(checkIn, checkOut), r.tax_rate, r.discount_pct))}</strong></>
            : 'La habitación ya está reservada en esas fechas. Elige otra.'}
        </p>
      )}
      <ErrorNote>{error}</ErrorNote>
      <Actions busy={busy} label="Guardar cambios" onBack={onDone} />
    </form>
  );
}

function DiscountForm({ r, onDone }: { r: Reservation; onDone: () => void }) {
  const { busy, error, setError, run } = useAction();
  const [value, setValue] = useState(String(r.discount_pct));
  const pct = parseAmount(value);
  const valid = pct >= 0 && pct <= 100;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return setError('Escribe un porcentaje entre 0 y 100.');
    if (await run(() => api('POST', `/admin/reservations/${r.id}/discount`, { percent: pct }), 'Descuento guardado')) onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <Field
        label="Descuento sobre la estancia (%)"
        hint={valid && `Total con descuento: ${money(stayTotal(r.rate, nightsBetween(r.check_in, r.check_out), r.tax_rate, pct))}`}
      >
        <input className="input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      </Field>
      <ErrorNote>{error}</ErrorNote>
      <Actions busy={busy} label="Guardar descuento" onBack={onDone} />
    </form>
  );
}

function CancelForm({ r, onDone, onBack }: { r: Reservation; onDone: () => void; onBack: () => void }) {
  const { busy, error, run } = useAction();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(() => api('POST', `/hotel/reservations/${r.id}/cancel`), 'Reserva cancelada')) onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <p>
        La habitación {r.room_number} quedará libre del {longDate(r.check_in)} al {longDate(r.check_out)}. No se puede deshacer.
        {r.paid > 0 && ` El huésped ya pagó ${money(r.paid)}; después podrás registrar la devolución.`}
      </p>
      <ErrorNote>{error}</ErrorNote>
      <Actions busy={busy} label="Cancelar reserva" onBack={onBack} danger />
    </form>
  );
}

