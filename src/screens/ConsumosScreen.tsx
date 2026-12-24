import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Choices, Empty, ErrorNote, Field, METHODS, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useHotel } from '../lib/context';
import { money } from '../lib/format';
import { dayLists } from '../lib/hotel';
import type { Method } from '../types';

export function ConsumosScreen() {
  const { data, isAdmin } = useHotel();
  const { busy, error, setError, run } = useAction();
  const { staying } = dayLists(data);
  const products = data.products.filter((p) => p.active);
  const categories = [...new Set(products.map((p) => p.category))];

  const [category, setCategory] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [target, setTarget] = useState(''); // id de reserva, 'directa' o sin elegir
  const [method, setMethod] = useState<Method>('efectivo');
  const [notes, setNotes] = useState('');

  const lines = products.filter((p) => cart[p.id]).map((p) => ({ ...p, quantity: cart[p.id] }));
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const total = Math.round(subtotal * (1 + data.taxRate) * 100) / 100;
  const add = (id: string, delta: number) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }));
  const guest = staying.find((r) => r.id === target);

  const charge = async () => {
    if (!target) return setError('Elige a quién se le cobra.');
    const ok = await run(
      () => api('POST', '/hotel/sales', {
        items: lines.map((l) => ({ product_id: l.id, quantity: l.quantity })),
        reservation_id: guest?.id ?? null, method: guest ? null : method, notes,
      }),
      guest ? `${money(total)} cargados a la ${guest.room_number}` : `Venta de ${money(total)} registrada`
    );
    if (ok) {
      setCart({});
      setNotes('');
      setTarget('');
    }
  };

  return (
    <>
      <PageHeader title="Consumos" subtitle="Restaurante, minibar y servicios" />
      {products.length === 0 ? (
        <div className="panel"><Empty>
          No hay productos a la venta. {isAdmin ? <a className="btn-link" href="#/ajustes">Agregar productos</a> : 'Pide a un administrador que los agregue.'}
        </Empty></div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <div>
            {categories.length > 1 && (
              <div className="mb-4">
                <Choices label="Categoría" value={category} onChange={setCategory} options={[{ value: '', label: 'Todo' }, ...categories.map((c) => ({ value: c, label: c }))]} />
              </div>
            )}
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {products.filter((p) => !category || p.category === category).map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => add(p.id, 1)}
                    className={`cut flex h-full min-h-32 w-full flex-col justify-between gap-3 p-5 text-left ${cart[p.id] ? 'bg-pine-deep text-white [&_.text-muted]:text-mint' : 'bg-white hover:bg-emerald-wash'}`}
                  >
                    <span className="font-display text-2xl leading-tight">{p.name}</span>
                    <span className="flex w-full items-center justify-between">
                      <span className="text-muted tabular-nums">{money(p.price)}</span>
                      {cart[p.id] ? <span className="cut grid size-8 place-items-center bg-mint font-semibold text-pine-deep">{cart[p.id]}</span>
                        : <Plus size={20} className="text-emerald" aria-hidden />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <section id="cuenta" className="panel scroll-mt-20 p-5 lg:sticky lg:top-6">
            <h2 className="mb-3 text-3xl">Cuenta</h2>
            {lines.length === 0 ? <p className="text-muted">Toca un producto para agregarlo.</p> : (
              <div className="space-y-5">
                <ul className="divide-y divide-line border-y border-line">
                  {lines.map((l) => (
                    <li key={l.id} className="flex items-center gap-2 py-2">
                      <span className="min-w-0 flex-1">{l.name}</span>
                      <button aria-label={`Quitar un ${l.name}`} className="grid size-10 place-items-center hover:bg-emerald-wash" onClick={() => add(l.id, -1)}><Minus size={18} aria-hidden /></button>
                      <span className="w-5 text-center font-medium tabular-nums">{l.quantity}</span>
                      <button aria-label={`Agregar un ${l.name}`} className="grid size-10 place-items-center hover:bg-emerald-wash" onClick={() => add(l.id, 1)}><Plus size={18} aria-hidden /></button>
                      <span className="w-20 text-right tabular-nums">{money(l.price * l.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div>
                  <p className="flex justify-between text-muted"><span>Impuestos</span><span className="tabular-nums">{money(total - subtotal)}</span></p>
                  <p className="flex justify-between text-xl font-bold"><span>Total</span><span className="tabular-nums">{money(total)}</span></p>
                </div>
                <Field label="Se cobra a">
                  <select className="input" value={target} onChange={(e) => { setTarget(e.target.value); setError(null); }}>
                    <option value="" disabled>Elige una opción</option>
                    <option value="directa">Venta directa, paga ahora</option>
                    {staying.map((r) => <option key={r.id} value={r.id}>Hab. {r.room_number}, {r.guest_name}</option>)}
                  </select>
                </Field>
                {target === 'directa' && <Choices label="Método" value={method} onChange={setMethod} options={METHODS} />}
                <Field label="Nota (opcional)"><input className="input" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
                <ErrorNote>{error}</ErrorNote>
                <button className="btn btn-primary w-full" disabled={busy} onClick={charge}>
                  {busy ? 'Guardando…' : guest ? `Cargar a la ${guest.room_number}` : `Cobrar ${money(total)}`}
                </button>
              </div>
            )}
          </section>
          {lines.length > 0 && (
            // En el móvil la cuenta queda debajo de los productos: este botón lleva hasta ella.
            <button
              className="btn btn-primary fixed right-4 bottom-20 z-10 mb-[env(safe-area-inset-bottom)] shadow-lg lg:hidden"
              onClick={() => document.getElementById('cuenta')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Ver cuenta, {money(total)}
            </button>
          )}
        </div>
      )}
    </>
  );
}
