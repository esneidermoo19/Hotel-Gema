import { useState, type FormEvent } from 'react';
import { Choices, Empty, ErrorNote, Field, METHODS, methodLabel, Modal, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { dateTime, money, parseAmount } from '../lib/format';
import type { Method, Payment } from '../types';

export function CajaScreen() {
  const { data, isAdmin, openReservation } = useHotel();
  const [tab, setTab] = useState<'turno' | 'pagos' | 'cierres'>('turno');
  const [closing, setClosing] = useState(false);
  const [voiding, setVoiding] = useState<Payment | null>(null);

  const current = data.payments.filter((p) => !p.closure_id);
  const sum = (method: Method) => current.filter((p) => p.method === method && !p.void_reason).reduce((s, p) => s + p.amount, 0);
  const opening = data.closures[0]?.next_opening_cash ?? 0;
  const expected = Math.round((opening + sum('efectivo')) * 100) / 100;
  const list = tab === 'turno' ? current : data.payments;

  return (
    <>
      <PageHeader
        title="Caja"
        subtitle={data.closures[0] ? `Turno abierto desde el ${dateTime(data.closures[0].closed_at, data.timeZone)}` : 'Primer turno'}
      >
        <button className="btn btn-primary" onClick={() => setClosing(true)}>Cerrar turno</button>
      </PageHeader>

      <dl className="panel mb-6 grid grid-cols-2 divide-line max-md:[&>div:nth-child(-n+2)]:border-b max-md:[&>div:nth-child(odd)]:border-r md:grid-cols-4 md:divide-x [&>div]:border-line [&>div]:px-5 [&>div]:py-4">
        <div className="bg-emerald-wash">
          <dt className="text-[15px]">Efectivo en caja</dt>
          <dd className="text-2xl font-medium text-pine tabular-nums lg:text-3xl">{money(expected)}</dd>
        </div>
        {METHODS.map((m) => (
          <div key={m.value}>
            <dt className="text-[15px] text-muted">{m.value === 'efectivo' ? 'Cobrado en efectivo' : m.label}</dt>
            <dd className="text-2xl font-medium text-pine tabular-nums lg:text-3xl">{money(sum(m.value))}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-4">
        <Choices
          label="Vista" value={tab} onChange={setTab}
          options={[{ value: 'turno', label: 'Pagos del turno' }, { value: 'pagos', label: 'Todos los pagos' }, { value: 'cierres', label: 'Cierres anteriores' }]}
        />
      </div>

      <div className="panel">
        {tab === 'cierres' ? (
          data.closures.length === 0 ? <Empty>Todavía no se ha cerrado ningún turno.</Empty> : (
            <ul className="trays">
              {data.closures.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-4 px-5 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{dateTime(c.closed_at, data.timeZone)}, {c.closed_by}</p>
                    <p className="text-[15px] text-muted">
                      Esperado {money(c.opening_cash + c.cash_sales)}, contado {money(c.counted_cash)}{c.notes && `. ${c.notes}`}
                    </p>
                  </div>
                  <p className={`font-medium whitespace-nowrap tabular-nums ${c.difference === 0 ? 'text-emerald' : 'cut bg-pine-deep px-3 py-1 text-white'}`}>
                    {c.difference === 0 ? 'Cuadrado' : c.difference > 0 ? `Sobran ${money(c.difference)}` : `Faltan ${money(-c.difference)}`}
                  </p>
                </li>
              ))}
            </ul>
          )
        ) : list.length === 0 ? <Empty>Los pagos aparecerán aquí al cobrar una reserva o un consumo.</Empty> : (
          <ul className="trays">
            {list.slice(0, 200).map((p) => {
              const guest = data.reservations.find((r) => r.id === p.reservation_id);
              return (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3">
                  <div className={`min-w-0 flex-1 ${p.void_reason ? 'text-muted' : ''}`}>
                    <p className={`font-medium ${p.void_reason ? 'line-through' : ''}`}>
                      {guest ? <button className="text-left hover:text-emerald hover:underline" onClick={() => openReservation(guest.id)}>{p.concept}, {guest.guest_name}</button> : p.concept}
                    </p>
                    <p className="text-[15px] text-muted">{p.folio}, {dateTime(p.created_at, data.timeZone)}, {methodLabel(p.method).toLowerCase()}, {p.created_by}</p>
                    {p.void_reason && <p className="text-[15px] text-pine">Anulado: {p.void_reason}</p>}
                  </div>
                  <div className="text-right">
                    <p className={`font-medium tabular-nums ${p.void_reason ? 'text-muted line-through' : ''}`}>{money(p.amount)}</p>
                    {isAdmin && !p.void_reason && !p.closure_id && (
                      <button className="min-h-8 text-[15px] font-medium text-emerald hover:underline" onClick={() => setVoiding(p)}>Anular</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {tab === 'pagos' && list.length > 200 && <p className="mt-3 text-[15px] text-muted">Se muestran los 200 pagos más recientes.</p>}

      {closing && <CloseShift expected={expected} opening={opening} cash={sum('efectivo')} onClose={() => setClosing(false)} />}
      {voiding && <VoidPayment payment={voiding} onClose={() => setVoiding(null)} />}
    </>
  );
}

function CloseShift({ expected, opening, cash, onClose }: { expected: number; opening: number; cash: number; onClose: () => void }) {
  const { busy, error, setError, run } = useAction();
  const [counted, setCounted] = useState('');
  const [next, setNext] = useState(String(opening));
  const [notes, setNotes] = useState('');
  const difference = Math.round((parseAmount(counted) - expected) * 100) / 100;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = { counted: parseAmount(counted), next_opening: parseAmount(next), notes };
    if (!(body.counted >= 0) || !(body.next_opening >= 0)) return setError('Escribe los dos importes.');
    if (await run(() => api('POST', '/hotel/shift/close', body), 'Turno cerrado')) onClose();
  };
  return (
    <Modal title="Cerrar turno" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <p>
          En la caja debería haber <strong className="tabular-nums">{money(expected)}</strong>: {money(opening)} con que empezó el turno y {money(cash)} cobrados en efectivo.
        </p>
        <Field
          label="Efectivo que contaste"
          hint={Number.isNaN(difference) ? undefined : difference === 0 ? 'Cuadra exacto.' : difference > 0 ? `Sobran ${money(difference)}.` : `Faltan ${money(-difference)}.`}
        >
          <input className="input" inputMode="decimal" autoFocus value={counted} onChange={(e) => setCounted(e.target.value)} />
        </Field>
        <Field label="Efectivo que dejas para el siguiente turno">
          <input className="input" inputMode="decimal" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Field label="Observaciones (opcional)"><input className="input" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Cerrando…' : 'Cerrar turno'}</button>
      </form>
    </Modal>
  );
}

function VoidPayment({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const { busy, error, run } = useAction();
  const [reason, setReason] = useState('');
  return (
    <Modal title={`Anular ${payment.folio}`} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => api('POST', `/admin/payments/${payment.id}/void`, { reason }), 'Pago anulado')) onClose();
        }}
      >
        <p>
          {payment.concept}, {money(payment.amount)}. {payment.charge_id ? 'También se anula la venta.' : 'El importe vuelve a quedar pendiente en la reserva.'}
        </p>
        <Field label="Motivo"><input className="input" required maxLength={120} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-danger" disabled={busy}>{busy ? 'Anulando…' : 'Anular pago'}</button>
      </form>
    </Modal>
  );
}
