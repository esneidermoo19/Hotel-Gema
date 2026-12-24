import { useState } from 'react';
import { Choices, Empty, ErrorNote, Field, Modal, PageHeader, RoomTag, roomStateLabel } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { money, plural, shortDate } from '../lib/format';
import { roomState, type RoomState } from '../lib/hotel';
import type { Room, RoomStatus } from '../types';

export function HabitacionesScreen() {
  const { data } = useHotel();
  const [filter, setFilter] = useState<RoomState | 'todas'>('todas');
  const [repairing, setRepairing] = useState<Room | null>(null);
  const rooms = data.rooms.filter((r) => r.active).map((room) => ({ room, state: roomState(room, data.reservations) }));
  const shown = rooms.filter((r) => filter === 'todas' || r.state === filter);
  const floors = [...new Set(shown.map((r) => r.room.floor))].sort((a, b) => a - b);
  const option = (state: RoomState) => ({ value: state, label: `${roomStateLabel(state)} (${rooms.filter((r) => r.state === state).length})` });

  return (
    <>
      <PageHeader title="Habitaciones" />
      <div className="mb-6">
        <Choices
          label="Estado" value={filter} onChange={setFilter}
          options={[{ value: 'todas', label: `Todas (${rooms.length})` }, option('libre'), option('ocupada'), option('sucia'), option('mantenimiento')]}
        />
      </div>
      {shown.length === 0 && <div className="panel"><Empty>Ninguna habitación en este estado.</Empty></div>}
      <div className="space-y-7">
        {floors.map((floor) => (
          <section key={floor}>
            <h2 className="mb-2 text-lg">Piso {floor}</h2>
            <ul className="panel divide-y divide-line">
              {shown.filter((r) => r.room.floor === floor).map(({ room, state }) => (
                <RoomRow key={room.id} room={room} state={state} onRepair={() => setRepairing(room)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {repairing && <RepairForm room={repairing} onClose={() => setRepairing(null)} />}
    </>
  );
}

function RoomRow({ room, state, onRepair }: { room: Room; state: RoomState; onRepair: () => void }) {
  const { data, openReservation } = useHotel();
  const { busy, error, run } = useAction();
  const stay = data.reservations.find((r) => r.room_id === room.id && r.status === 'en_casa');
  const setStatus = (status: RoomStatus, message: string) =>
    run(() => api('PATCH', `/hotel/rooms/${room.id}/status`, { status, notes: '' }), message);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
      <RoomTag number={room.number} state={state} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{room.type}</p>
        <p className="text-sm text-muted">Hasta {plural(room.capacity, 'persona', 'personas')}, {money(room.rate)} por noche</p>
        <p className="text-sm">
          {roomStateLabel(state)}
          {stay && <> por <button className="font-semibold text-emerald underline" onClick={() => openReservation(stay.id)}>{stay.guest_name}</button> hasta el {shortDate(stay.check_out)}</>}
          {state === 'ocupada' && room.status === 'sucia' && ', pide limpieza'}
          {room.notes && `: ${room.notes}`}
        </p>
      </div>
      <div className="flex gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
        {room.status !== 'limpia' && (
          <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => setStatus('limpia', `La ${room.number} está lista`)}>
            {room.status === 'mantenimiento' ? 'Ya funciona' : 'Marcar limpia'}
          </button>
        )}
        {room.status === 'limpia' && (
          <button className="btn btn-sm btn-plain" disabled={busy} onClick={() => setStatus('sucia', `La ${room.number} queda por limpiar`)}>Por limpiar</button>
        )}
        {room.status !== 'mantenimiento' && <button className="btn btn-sm btn-plain" onClick={onRepair}>Mantenimiento</button>}
      </div>
      {error && <div className="w-full"><ErrorNote>{error}</ErrorNote></div>}
    </li>
  );
}

function RepairForm({ room, onClose }: { room: Room; onClose: () => void }) {
  const { busy, error, run } = useAction();
  const [notes, setNotes] = useState('');
  return (
    <Modal title={`Mantenimiento en la ${room.number}`} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => api('PATCH', `/hotel/rooms/${room.id}/status`, { status: 'mantenimiento', notes }), `La ${room.number} pasa a mantenimiento`)) onClose();
        }}
      >
        <Field label="Qué hay que arreglar" hint="Mientras tanto no se podrá registrar ninguna entrada en ella.">
          <input className="input" autoFocus maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Pasar a mantenimiento'}</button>
      </form>
    </Modal>
  );
}
