import { ChevronRight, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { ErrorNote, Field, Modal, PageHeader, Pill, RoomTag } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { longDate, money, plural, shortDate } from '../lib/format';
import { dayLists, roomState, type RoomState } from '../lib/hotel';
import type { Reservation, Task } from '../types';

export function HoyScreen() {
  const { data, newReservation } = useHotel();
  const { arrivals, departures } = dayLists(data);
  const rooms = data.rooms.filter((r) => r.active).map((room) => ({ room, state: roomState(room, data.reservations) }));
  const count = (state: RoomState) => rooms.filter((r) => r.state === state).length;
  const legend: [RoomState, string, string][] = [
    ['libre', 'bg-emerald', 'listas'],
    ['ocupada', 'bg-sapphire', 'ocupadas'],
    ['sucia', 'bg-[#f2b84b]', 'por limpiar'],
    ['mantenimiento', 'bg-ruby', 'en mantenimiento'],
  ];
  const date = longDate(data.today);

  return (
    <>
      <PageHeader title={date[0].toUpperCase() + date.slice(1)} />

      <section aria-label="Habitaciones ahora" className="mb-8">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] justify-items-start gap-3">
          {rooms.map(({ room, state }) => {
            const stay = data.reservations.find((r) => r.room_id === room.id && r.status === 'en_casa');
            return <TagButton key={room.id} number={room.number} state={state} stay={stay} roomId={room.id} />;
          })}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          {legend.map(([state, color, label]) => (
            <li key={state} className="flex items-center gap-2">
              <span className={`cut size-3.5 ${color}`} /> <strong className="tabular-nums">{count(state)}</strong> {label}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <DayList
          title="Llegadas" items={arrivals}
          empty={<>No quedan llegadas por hoy. <button className="btn-link" onClick={() => newReservation()}>Crear una reserva</button></>}
          note={(r) => r.check_in < data.today ? <Pill className="bg-ruby-wash text-ruby">Debía llegar el {shortDate(r.check_in)}</Pill>
            : r.status === 'pendiente' ? <Pill className="bg-topaz-wash text-topaz">Sin confirmar</Pill>
            : <>Hasta el {shortDate(r.check_out)}</>}
        />
        <DayList
          title="Salidas" items={departures} empty="No quedan salidas por hoy."
          note={(r) => r.check_out < data.today ? <Pill className="bg-ruby-wash text-ruby">Debía salir el {shortDate(r.check_out)}</Pill>
            : r.balance > 0 ? <>Debe {money(r.balance)}</> : <>Cuenta saldada</>}
        />
        <Tasks tasks={data.tasks} />
      </div>
    </>
  );
}

function TagButton({ number, state, stay, roomId }: { number: string; state: RoomState; stay?: Reservation; roomId: string }) {
  const { openReservation, newReservation, data } = useHotel();
  const label = { libre: 'lista, crear reserva', ocupada: `ocupada por ${stay?.guest_name}`, sucia: 'por limpiar', mantenimiento: 'en mantenimiento' }[state];
  return (
    <button
      aria-label={`Habitación ${number}, ${label}`}
      onClick={() => {
        if (stay) openReservation(stay.id);
        else if (state === 'libre') newReservation({ roomId, checkIn: data.today });
        else window.location.hash = '/habitaciones';
      }}
      className="rounded-xl hover:brightness-110"
    >
      <RoomTag number={number} state={state} size="lg" />
    </button>
  );
}

function DayList({ title, items, empty, note }: {
  title: string; items: Reservation[]; empty: ReactNode; note: (r: Reservation) => ReactNode;
}) {
  const { openReservation } = useHotel();
  return (
    <section className="panel">
      <h2 className="flex items-baseline justify-between px-5 pt-4 pb-3 text-lg">
        {title} <span className="text-muted tabular-nums">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="border-t border-line px-5 py-6 text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {items.map((r) => (
            <li key={r.id}>
              <button onClick={() => openReservation(r.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-ground">
                <RoomTag number={r.room_number} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.guest_name}</span>
                  <span className="text-sm text-muted">{note(r)}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Tasks({ tasks }: { tasks: Task[] }) {
  const { error, run } = useAction();
  const [adding, setAdding] = useState(false);
  const sorted = [...tasks].sort(
    (a, b) => Number(Boolean(a.done_at)) - Number(Boolean(b.done_at)) || Number(b.urgent) - Number(a.urgent)
  );
  const pending = tasks.filter((t) => !t.done_at).length;

  return (
    <section className="panel">
      <div className="flex items-center justify-between pt-2 pr-3 pb-1 pl-5">
        <h2 className="text-lg">Tareas <span className="sr-only">{plural(pending, 'pendiente', 'pendientes')}</span></h2>
        <button className="btn-link px-2" onClick={() => setAdding(true)}><Plus size={18} aria-hidden /> Agregar</button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {sorted.length === 0 ? (
        <p className="border-t border-line px-5 py-6 text-muted">Sin tareas. Deja aquí los avisos para el siguiente turno.</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {sorted.map((t) => (
            <li key={t.id}>
              <label className="flex items-start gap-3 px-5 py-3 hover:bg-ground">
                <input
                  type="checkbox" className="mt-0.5 size-5 shrink-0 accent-emerald" checked={Boolean(t.done_at)}
                  onChange={(e) => {
                    const done = e.target.checked;
                    void run(() => api('PATCH', `/hotel/tasks/${t.id}`, { done }), done ? 'Tarea completada' : 'Tarea reabierta');
                  }}
                />
                <span className={`min-w-0 break-words ${t.done_at ? 'text-muted line-through' : ''}`}>
                  <span className="font-semibold">{t.title}</span>
                  {t.urgent && !t.done_at && <> <Pill className="bg-ruby-wash text-ruby">Urgente</Pill></>}
                  {t.detail && <span className="block text-sm text-muted">{t.detail}</span>}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {adding && <TaskForm onClose={() => setAdding(false)} />}
    </section>
  );
}

function TaskForm({ onClose }: { onClose: () => void }) {
  const { busy, error, run } = useAction();
  const [task, setTask] = useState({ title: '', detail: '', urgent: false });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(() => api('POST', '/hotel/tasks', task), 'Tarea agregada')) onClose();
  };
  return (
    <Modal title="Agregar tarea" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Qué hay que hacer">
          <input className="input" required maxLength={200} autoFocus value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} />
        </Field>
        <Field label="Detalle (opcional)">
          <input className="input" maxLength={500} value={task.detail} onChange={(e) => setTask({ ...task, detail: e.target.value })} />
        </Field>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 accent-emerald" checked={task.urgent} onChange={(e) => setTask({ ...task, urgent: e.target.checked })} />
          Es urgente
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Agregar tarea'}</button>
      </form>
    </Modal>
  );
}
