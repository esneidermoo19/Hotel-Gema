import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Choices, Empty, ErrorNote, Field, Modal, PageHeader, Pill, RoomTag } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { dateTime, money, parseAmount, plural } from '../lib/format';
import type { Activity, Product, Role, Room, StaffUser } from '../types';

type Tab = 'usuarios' | 'habitaciones' | 'productos' | 'actividad';

export function AjustesScreen() {
  const [tab, setTab] = useState<Tab>('usuarios');
  return (
    <>
      <PageHeader title="Ajustes" />
      <div className="mb-6">
        <Choices
          label="Sección" value={tab} onChange={setTab}
          options={[{ value: 'usuarios', label: 'Usuarios' }, { value: 'habitaciones', label: 'Habitaciones y tarifas' }, { value: 'productos', label: 'Productos' }, { value: 'actividad', label: 'Actividad' }]}
        />
      </div>
      {tab === 'usuarios' && <Users />}
      {tab === 'habitaciones' && <Rooms />}
      {tab === 'productos' && <Products />}
      {tab === 'actividad' && <ActivityLog />}
    </>
  );
}

function Section({ intro, action, onAction, children }: { intro: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-muted">{intro}</p>
        {action && <button className="btn btn-primary" onClick={onAction}><Plus size={18} aria-hidden /> {action}</button>}
      </div>
      <div className="panel overflow-hidden">{children}</div>
    </section>
  );
}

function useList<T>(path: string) {
  const [list, setList] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setList(await api<T[]>('GET', path));
      setError(null);
    } catch (e) {
      setError(messageOf(e));
    }
  }, [path]);
  useEffect(() => void load(), [load]);
  return { list, error, load };
}

const Row = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <li><button onClick={onClick} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-ground">{children}</button></li>
);
const Inactive = () => <Pill className="bg-ground text-muted">Desactivada</Pill>;

function ActiveBox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-11 items-center gap-3 font-semibold">
      <input type="checkbox" className="size-5 accent-emerald" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );
}

// ── Usuarios ──────────────────────────────────────────────────────────────
const ROLES: { value: Role; label: string }[] = [{ value: 'receptionist', label: 'Recepción' }, { value: 'admin', label: 'Administración' }];

function Users() {
  const { me, data } = useHotel();
  const { list, error, load } = useList<StaffUser>('/admin/users');
  const [editing, setEditing] = useState<StaffUser | 'new' | null>(null);
  return (
    <Section intro="Quién puede entrar. Recepción no ve Ajustes ni puede dar descuentos o anular cobros." action="Agregar usuario" onAction={() => setEditing('new')}>
      {error ? <ErrorNote>{error}</ErrorNote> : !list ? <Empty>Cargando…</Empty> : (
        <ul className="divide-y divide-line">
          {list.map((u) => (
            <Row key={u.id} onClick={() => setEditing(u)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{u.name}{u.id === me.id && ' (tú)'}</span>
                <span className="block truncate text-sm text-muted">{u.email}</span>
              </span>
              <span className="text-right">
                <span className={`block ${u.role ? '' : 'font-semibold text-ruby'}`}>{ROLES.find((r) => r.value === u.role)?.label ?? 'Sin acceso'}</span>
                <span className="text-sm text-muted">{u.last_sign_in_at ? `Entró ${dateTime(u.last_sign_in_at, data.timeZone)}` : 'Nunca ha entrado'}</span>
              </span>
            </Row>
          ))}
        </ul>
      )}
      {editing && <UserForm user={editing === 'new' ? null : editing} isMe={editing !== 'new' && editing.id === me.id} reloadUsers={load} onClose={() => setEditing(null)} />}
    </Section>
  );
}

function UserForm({ user, isMe, reloadUsers, onClose }: { user: StaffUser | null; isMe: boolean; reloadUsers: () => Promise<void>; onClose: () => void }) {
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? ('receptionist' as Role), password: '' });
  const [confirming, setConfirming] = useState(false);
  const save = async (action: () => Promise<unknown>, message: string) => {
    if (await run(async () => { await action(); await reloadUsers(); }, message)) onClose();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { name, email, role, password } = form;
    void (user
      ? save(() => api('PATCH', `/admin/users/${user.id}`, { name, role, ...(password && { password }) }), 'Usuario actualizado')
      : save(() => api('POST', '/admin/users', { name, email: email.trim(), role, password }), 'Usuario creado'));
  };
  return (
    <Modal title={user ? user.name : 'Agregar usuario'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Nombre"><input className="input" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Correo">
          <input className="input" type="email" required disabled={Boolean(user)} autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        {isMe ? <p className="text-muted">No puedes cambiar tu propio rol.</p>
          : <Choices label="Rol" value={form.role} onChange={(role) => setForm({ ...form, role })} options={ROLES} />}
        <Field label={user ? 'Contraseña nueva (déjala vacía para no cambiarla)' : 'Contraseña'} hint="Mínimo 8 caracteres.">
          <input className="input" type="password" minLength={8} required={!user} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : user ? 'Guardar cambios' : 'Crear usuario'}</button>
          {user && !isMe && (confirming ? (
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => save(() => api('DELETE', `/admin/users/${user.id}`), 'Usuario eliminado')}>Sí, eliminar para siempre</button>
          ) : (
            <button type="button" className="btn text-ruby hover:bg-ruby-wash" onClick={() => setConfirming(true)}>Eliminar usuario</button>
          ))}
        </div>
      </form>
    </Modal>
  );
}

// ── Habitaciones ──────────────────────────────────────────────────────────
function Rooms() {
  const { data } = useHotel();
  const [editing, setEditing] = useState<Room | 'new' | null>(null);
  return (
    <Section intro="Un cambio de tarifa se aplica a las reservas nuevas; las ya creadas conservan su precio." action="Agregar habitación" onAction={() => setEditing('new')}>
      {data.rooms.length === 0 ? <Empty>Agrega tu primera habitación para empezar a reservar.</Empty> : (
        <ul className="divide-y divide-line">
          {data.rooms.map((r) => (
            <Row key={r.id} onClick={() => setEditing(r)}>
              <RoomTag number={r.number} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{r.type}</span>
                <span className="text-sm text-muted">Piso {r.floor}, hasta {plural(r.capacity, 'persona', 'personas')}</span>
              </span>
              {!r.active && <Inactive />}
              <span className="font-semibold tabular-nums">{money(r.rate)}</span>
            </Row>
          ))}
        </ul>
      )}
      {editing && <RoomForm room={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Section>
  );
}

function RoomForm({ room, onClose }: { room: Room | null; onClose: () => void }) {
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = useState({
    number: room?.number ?? '', type: room?.type ?? '', floor: String(room?.floor ?? 1), capacity: String(room?.capacity ?? 2),
    rate: room ? String(room.rate) : '', active: room?.active ?? true,
  });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = { ...form, floor: Number(form.floor), capacity: Number(form.capacity), rate: parseAmount(form.rate) };
    if (!(body.rate >= 0)) return setError('Escribe una tarifa válida.');
    const ok = await run(() => (room ? api('PUT', `/admin/rooms/${room.id}`, body) : api('POST', '/admin/rooms', body)), room ? 'Habitación actualizada' : 'Habitación agregada');
    if (ok) onClose();
  };
  return (
    <Modal title={room ? `Habitación ${room.number}` : 'Agregar habitación'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Número"><input className="input" required maxLength={5} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></Field>
          <Field label="Piso"><input className="input" type="number" required value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} /></Field>
          <Field label="Tipo" className="col-span-2"><input className="input" required maxLength={120} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} /></Field>
          <Field label="Capacidad"><input className="input" type="number" min={1} max={20} required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
          <Field label="Tarifa por noche"><input className="input" inputMode="decimal" required value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></Field>
        </div>
        <ActiveBox checked={form.active} onChange={(active) => setForm({ ...form, active })} label="Se puede reservar" />
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar habitación'}</button>
      </form>
    </Modal>
  );
}

// ── Productos ─────────────────────────────────────────────────────────────
function Products() {
  const { data } = useHotel();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  return (
    <Section intro="Lo que se vende en Consumos. Los precios van sin impuestos." action="Agregar producto" onAction={() => setEditing('new')}>
      {data.products.length === 0 ? <Empty>Todavía no hay productos.</Empty> : (
        <ul className="divide-y divide-line">
          {data.products.map((p) => (
            <Row key={p.id} onClick={() => setEditing(p)}>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="text-sm text-muted">{p.category}</span></span>
              {!p.active && <Pill className="bg-ground text-muted">No se vende</Pill>}
              <span className="font-semibold tabular-nums">{money(p.price)}</span>
            </Row>
          ))}
        </ul>
      )}
      {editing && <ProductForm product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Section>
  );
}

function ProductForm({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { data } = useHotel();
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = useState({ name: product?.name ?? '', category: product?.category ?? '', price: product ? String(product.price) : '', active: product?.active ?? true });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = { ...form, price: parseAmount(form.price) };
    if (!(body.price >= 0)) return setError('Escribe un precio válido.');
    const ok = await run(() => (product ? api('PUT', `/admin/products/${product.id}`, body) : api('POST', '/admin/products', body)), product ? 'Producto actualizado' : 'Producto agregado');
    if (ok) onClose();
  };
  return (
    <Modal title={product ? product.name : 'Agregar producto'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Nombre"><input className="input" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Categoría">
          <input className="input" required maxLength={120} list="categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        </Field>
        <datalist id="categories">{[...new Set(data.products.map((p) => p.category))].map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Precio"><input className="input" inputMode="decimal" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
        <ActiveBox checked={form.active} onChange={(active) => setForm({ ...form, active })} label="A la venta" />
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar producto'}</button>
      </form>
    </Modal>
  );
}

// ── Actividad ─────────────────────────────────────────────────────────────
function ActivityLog() {
  const { data } = useHotel();
  const { list, error } = useList<Activity>('/admin/activity');
  return (
    <Section intro="Últimas 200 acciones sensibles: descuentos, anulaciones, cancelaciones, tarifas, usuarios y cierres.">
      {error ? <ErrorNote>{error}</ErrorNote> : !list ? <Empty>Cargando…</Empty> : list.length === 0 ? <Empty>Todavía no hay actividad.</Empty> : (
        <ul className="divide-y divide-line">
          {list.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-x-4 px-5 py-3">
              <p><strong>{a.action}</strong>{a.detail && ` (${a.detail})`}</p>
              <p className="text-sm text-muted">{a.actor}, {dateTime(a.created_at, data.timeZone)}</p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
