import { ChevronRight, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { ErrorNote, Field, Modal, Pill, RoomTag } from '../components/ui';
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
  const legend: [RoomState, string, string][] = [
    ['libre', 'text-[#5cc9a2]', 'listas'],
    ['ocupada', 'text-[#8fb0ff]', 'ocupadas'],
    ['sucia', 'text-[#f4b02e]', 'por limpiar'],
    ['mantenimiento', 'text-[#ff8ba5]', 'en mantenimiento'],
  ];
  const [day, date] = longDate(data.today).split(', ');

  return (
    <>
      <section aria-label="Habitaciones ahora" className="case mb-9 grid items-center gap-x-12 gap-y-7 pt-5 pb-10 lg:grid-cols-[1fr_1.35fr] lg:pt-6 lg:pb-14">
        <div>
          <h1 className="text-[44px] leading-[0.95] lg:text-[76px]">
            {day[0].toUpperCase() + day.slice(1)}
            <span className="block text-[24px] leading-tight text-mint lg:mt-2 lg:text-[34px]">{date}</span>
          </h1>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1 lg:mt-10 lg:block lg:space-y-1">
            {legend.map(([state, color, label]) => (
              <li key={state} className="flex items-baseline gap-2 lg:text-xl">
                <span className={`font-display text-2xl lg:w-12 lg:text-5xl ${color}`}>{count(state)}</span> {label}
              </li>
            ))}
          </ul>
        </div>
        {/* El hotel en alzado: cada piso es una hilera y el último queda arriba. */}
        <div className="space-y-2 lg:space-y-3">
          {floors.map((floor) => (
            <ul key={floor} aria-label={`Piso ${floor}`} className="flex flex-wrap justify-center gap-2 lg:gap-3">
              {rooms.filter((r) => r.room.floor === floor).map(({ room, state }) => (
                <li key={room.id}>
                  <Window
                    number={room.number} state={state} roomId={room.id}
                    stay={data.reservations.find((r) => r.room_id === room.id && r.status === 'en_casa')}
                  />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-9 lg:grid-cols-3">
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
      className="block transition-transform hover:-translate-y-1 focus-visible:outline-mint"
    >
      <RoomTag number={number} state={state} className="w-15 lg:w-[88px]" />
    </button>
  );
}

function DayList({ title, items, empty, note }: {
  title: string; items: Reservation[]; empty: ReactNode; note: (r: Reservation) => ReactNode;
}) {
  const { openReservation } = useHotel();
  return (
    <section>
      <h2 className="mb-3 flex items-baseline justify-between text-3xl">
        {title} <span className="text-emerald">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ul className="trays">
          {items.map((r) => (
            <li key={r.id}>
              <button onClick={() => openReservation(r.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-emerald-wash">
                <RoomTag number={r.room_number} status={r.status} />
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
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-3xl leading-normal">Tareas <span className="sr-only">{plural(pending, 'pendiente', 'pendientes')}</span></h2>
        <button className="btn-link px-2" onClick={() => setAdding(true)}><Plus size={18} aria-hidden /> Agregar</button>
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
                  {t.urgent && !t.done_at && <> <Pill className="bg-ruby-wash text-ruby">Urgente</Pill></>}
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
