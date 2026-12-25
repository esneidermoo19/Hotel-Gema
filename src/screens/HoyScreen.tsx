import { ChevronRight, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { ErrorNote, Field, Modal, PageHeader, Pill, RoomSwatch, RoomTag, roomStateLabel } from '../components/ui';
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
  const floors = [...new Set(rooms.map((r) => r.room.floor))].sort((a, b) => b - a);
  const states: RoomState[] = ['libre', 'ocupada', 'sucia', 'mantenimiento'];
  const [day, date] = longDate(data.today).split(', ');

  return (
    <>
      <PageHeader title={day[0].toUpperCase() + day.slice(1)} subtitle={date} />

      <section aria-label="Habitaciones ahora" className="panel mb-9 grid lg:grid-cols-[17rem_1fr]">
        <dl className="grid gap-x-5 border-line min-[380px]:grid-cols-2 p-5 max-lg:border-b lg:block lg:divide-y lg:divide-line lg:border-r lg:py-3">
          {states.map((state) => (
            <div key={state} className="flex items-center gap-2 py-2 lg:gap-3 lg:py-3">
              <RoomSwatch state={state} />
              <dt className="flex-1 text-[15px] lg:text-[17px]">{roomStateLabel(state)}</dt>
              <dd className="text-2xl font-medium text-pine tabular-nums lg:text-3xl">{count(state)}</dd>
            </div>
          ))}
        </dl>
        {/* El hotel en alzado: cada piso es una hilera y el último queda arriba. */}
        <div className="divide-y divide-line px-5 lg:self-center">
          {floors.map((floor) => (
            <div key={floor} className="flex items-center gap-4 py-3">
              <h2 className="w-14 shrink-0 text-[15px] text-muted">Piso {floor}</h2>
              <ul className="flex flex-wrap gap-1.5 lg:gap-3">
                {rooms.filter((r) => r.room.floor === floor).map(({ room, state }) => (
                  <li key={room.id}>
                    <Window
                      number={room.number} state={state} roomId={room.id}
                      stay={data.reservations.find((r) => r.room_id === room.id && r.status === 'en_casa')}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-9 lg:grid-cols-3">
        <DayList
          title="Llegadas" items={arrivals}
          empty={<>No quedan llegadas por hoy. <button className="btn-link" onClick={() => newReservation()}>Crear una reserva</button></>}
          note={(r) => r.check_in < data.today ? <Pill className="bg-pine-deep text-white">Debía llegar el {shortDate(r.check_in)}</Pill>
            : r.status === 'pendiente' ? <Pill className="hatch text-pine-deep">Sin confirmar</Pill>
            : <>Hasta el {shortDate(r.check_out)}</>}
        />
        <DayList
          title="Salidas" items={departures} empty="No quedan salidas por hoy."
          note={(r) => r.check_out < data.today ? <Pill className="bg-pine-deep text-white">Debía salir el {shortDate(r.check_out)}</Pill>
            : r.balance > 0 ? <>Debe {money(r.balance)}</> : <>Cuenta saldada</>}
        />
        <Tasks tasks={data.tasks} />
      </div>
    </>
  );
}

function Window({ number, state, stay, roomId }: { number: string; state: RoomState; stay?: Reservation; roomId: string }) {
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
      className="block hover:opacity-75"
    >
      <RoomTag number={number} state={state} className="w-11 lg:w-16" />
    </button>
  );
}

function DayList({ title, items, empty, note }: {
  title: string; items: Reservation[]; empty: ReactNode; note: (r: Reservation) => ReactNode;
}) {
  const { openReservation } = useHotel();
  return (
    <section>
      <h2 className="mb-3 flex items-baseline justify-between text-xl">
        {title} <span className="text-muted">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ul className="trays">
          {items.map((r) => (
            <li key={r.id}>
              <button onClick={() => openReservation(r.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-emerald-wash">
                <RoomTag number={r.room_number} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.guest_name}</span>
                  <span className="text-[15px] text-muted">{note(r)}</span>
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
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xl">Tareas <span className="sr-only">{plural(pending, 'pendiente', 'pendientes')}</span></h2>
        <button className="btn-link -my-2" onClick={() => setAdding(true)}><Plus size={18} aria-hidden /> Agregar</button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {sorted.length === 0 ? (
        <p className="text-muted">Sin tareas. Deja aquí los avisos para el siguiente turno.</p>
      ) : (
        <ul className="trays">
          {sorted.map((t) => (
            <li key={t.id}>
              <label className="flex items-start gap-3 px-5 py-3 hover:bg-emerald-wash">
                <input
                  type="checkbox" className="mt-0.5 size-5 shrink-0 accent-emerald" checked={Boolean(t.done_at)}
                  onChange={(e) => {
                    const done = e.target.checked;
                    void run(() => api('PATCH', `/hotel/tasks/${t.id}`, { done }), done ? 'Tarea completada' : 'Tarea reabierta');
                  }}
                />
                <span className={`min-w-0 break-words ${t.done_at ? 'text-muted line-through' : ''}`}>
                  <span className="font-medium">{t.title}</span>
                  {t.urgent && !t.done_at && <> <Pill className="bg-pine-deep text-white">Urgente</Pill></>}
                  {t.detail && <span className="block text-[15px] text-muted">{t.detail}</span>}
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
        <label className="flex min-h-11 items-center gap-3 font-medium">
          <input type="checkbox" className="size-5 accent-emerald" checked={task.urgent} onChange={(e) => setTask({ ...task, urgent: e.target.checked })} />
          Es urgente
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Agregar tarea'}</button>
      </form>
    </Modal>
  );
}
