import { ChevronRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Choices, Empty, ErrorNote, Field, Modal, PageHeader, Pill, StatusPill } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { normalize, plural, shortDate } from '../lib/format';
import type { Guest, GuestTag } from '../types';

const TAGS: { value: GuestTag; label: string }[] = [
  { value: 'regular', label: 'Regular' },
  { value: 'vip', label: 'VIP' },
  { value: 'atencion', label: 'Requiere atención' },
];
const tagStyle = { vip: 'bg-amethyst-wash text-amethyst', atencion: 'bg-topaz-wash text-topaz' };
const TagPill = ({ tag }: { tag: GuestTag }) =>
  tag === 'regular' ? null : <Pill className={tagStyle[tag]}>{TAGS.find((t) => t.value === tag)!.label}</Pill>;

export function HuespedesScreen() {
  const { data } = useHotel();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const q = normalize(query.trim());
  const list = data.guests.filter((g) => normalize(`${g.name} ${g.document_id ?? ''} ${g.email} ${g.phone}`).includes(q));
  const open = data.guests.find((g) => g.id === openId);

  return (
    <>
      <PageHeader title="Huéspedes" subtitle={plural(data.guests.length, 'huésped registrado', 'huéspedes registrados')} />
      <input
        className="input mb-4 max-w-md" type="search" aria-label="Buscar huéspedes" placeholder="Buscar por nombre, documento, correo o teléfono"
        value={query} onChange={(e) => setQuery(e.target.value)}
      />
      <div className="panel overflow-hidden">
        {list.length === 0 ? (
          <Empty>{q ? `Nadie coincide con “${query.trim()}”.` : 'Los huéspedes aparecen aquí al crear su primera reserva.'}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((g) => {
              const stays = data.reservations.filter((r) => r.guest_id === g.id && (r.status === 'finalizada' || r.status === 'en_casa')).length;
              return (
                <li key={g.id}>
                  <button onClick={() => setOpenId(g.id)} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-ground">
                    <span className="min-w-0 flex-1 md:grid md:grid-cols-[1.4fr_1fr_1fr] md:items-center md:gap-4">
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><span className="font-semibold">{g.name}</span><TagPill tag={g.tag} /></span>
                      <span className="block truncate text-sm text-muted md:text-[15px]">{g.phone || g.email || 'Sin contacto'}</span>
                      <span className="hidden text-muted md:block">{stays ? plural(stays, 'estancia', 'estancias') : 'Aún no se ha alojado'}</span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {open && <GuestModal key={open.id} guest={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function GuestModal({ guest, onClose }: { guest: Guest; onClose: () => void }) {
  const { data, newReservation, openReservation } = useHotel();
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ ...guest, document_id: guest.document_id ?? '' });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const stays = data.reservations.filter((r) => r.guest_id === guest.id).reverse();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const { id, name, document_id, email, phone, country, tag, notes } = form;
    if (await run(() => api('PUT', `/hotel/guests/${id}`, { name, document_id, email: email.trim(), phone, country, tag, notes }), 'Ficha guardada')) onClose();
  };

  return (
    <Modal title={guest.name} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre completo"><input className="input" required maxLength={120} value={form.name} onChange={set('name')} /></Field>
          <Field label="Documento o pasaporte"><input className="input" maxLength={60} value={form.document_id} onChange={set('document_id')} /></Field>
          <Field label="Teléfono"><input className="input" type="tel" value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Correo"><input className="input" type="email" value={form.email} onChange={set('email')} /></Field>
          <Field label="País"><input className="input" value={form.country} onChange={set('country')} /></Field>
        </div>
        <Choices label="Tipo de huésped" value={form.tag} onChange={(tag) => setForm({ ...form, tag })} options={TAGS} />
        <Field label="Preferencias y notas"><textarea className="input" rows={3} maxLength={2000} value={form.notes} onChange={set('notes')} /></Field>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar ficha'}</button>
          <button type="button" className="btn btn-plain" onClick={() => newReservation({ guestId: guest.id })}>Reservar de nuevo</button>
        </div>
      </form>
      {stays.length > 0 && (
        <section className="mt-7">
          <h3 className="mb-1">Reservas</h3>
          <ul className="divide-y divide-line">
            {stays.map((r) => (
              <li key={r.id}>
                <button className="flex min-h-12 w-full items-center justify-between gap-3 text-left hover:text-emerald" onClick={() => { onClose(); openReservation(r.id); }}>
                  <span>{shortDate(r.check_in)} a {shortDate(r.check_out)}, hab. {r.room_number}</span>
                  <StatusPill status={r.status} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Modal>
  );
}
