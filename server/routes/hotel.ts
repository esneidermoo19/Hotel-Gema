import { Router } from 'express';
import { z } from 'zod';
import { audit } from '../lib/audit';
import { config } from '../lib/config';
import { addDays, todayIn } from '../lib/dates';
import { dbError, HttpError, parse, route } from '../lib/http';
import { supabaseAdmin } from '../lib/supabase';
import { requireAuth } from '../middleware/requireAuth';

export const hotelRouter = Router();
hotelRouter.use(requireAuth);

const uuid = z.uuid('Identificador inválido.');
const date = z.iso.date('Elige una fecha válida.');
const method = z.enum(['efectivo', 'tarjeta', 'transferencia'], 'Elige cómo se paga.');
const amount = z.number('Escribe un importe válido.').min(0, 'El importe no puede ser negativo.').max(1e9);
const optional = z.string().trim().max(500, 'Texto demasiado largo.').default('');

interface Page {
  data: unknown[] | null;
  error: { code?: string; message: string } | null;
}

/** Supabase devuelve como máximo 1000 filas por consulta; esto las trae todas. */
async function all(query: (from: number, to: number) => PromiseLike<Page>): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (;;) {
    const { data, error } = await query(rows.length, rows.length + 999);
    if (error) throw dbError(error);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

async function call(name: string, args: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await supabaseAdmin.rpc(name, args);
  if (error) throw dbError(error);
  return data;
}

// ── Estado completo de la operación ───────────────────────────────────────
hotelRouter.get(
  '/',
  route(async (_req, res) => {
    const today = todayIn(config.timeZone);
    const yearAgo = addDays(today, -400);
    const db = supabaseAdmin;

    const [rooms, reservations, guests, products, charges, payments, closures, tasks] = await Promise.all([
      all((a, b) => db.from('rooms').select('*').order('number').range(a, b)),
      all((a, b) =>
        db.from('reservation_accounts').select('*')
          .or(`check_out.gte.${yearAgo},status.in.(pendiente,confirmada,en_casa)`)
          .order('check_in').order('id').range(a, b)
      ),
      all((a, b) => db.from('guests').select('*').order('name').order('id').range(a, b)),
      all((a, b) => db.from('products').select('*').order('category').order('name').order('id').range(a, b)),
      all((a, b) =>
        db.from('charges').select('*').gte('created_at', yearAgo)
          .order('created_at', { ascending: false }).order('id').range(a, b)
      ),
      all((a, b) =>
        db.from('payments').select('*').gte('created_at', yearAgo)
          .order('created_at', { ascending: false }).order('id').range(a, b)
      ),
      all((a, b) =>
        db.from('shift_closures').select('*').gte('closed_at', yearAgo)
          .order('closed_at', { ascending: false }).range(a, b)
      ),
      all((a, b) =>
        db.from('tasks').select('*').or(`done_at.is.null,done_at.gte.${addDays(today, -1)}`)
          .order('created_at', { ascending: false }).range(a, b)
      ),
    ]);

    res.json({
      today,
      taxRate: config.taxRate,
      timeZone: config.timeZone,
      rooms, reservations, guests, products, charges, payments, closures, tasks,
    });
  })
);

// ── Reservas ──────────────────────────────────────────────────────────────
const reservationSchema = z
  .object({
    guest_id: uuid.nullable(),
    guest: z.object({
      name: z.string().trim().max(120, 'Nombre demasiado largo.').default(''),
      document_id: optional,
      email: z.union([z.literal(''), z.email('El correo no es válido.')]).default(''),
      phone: optional,
      country: optional,
    }),
    room_id: uuid,
    check_in: date,
    check_out: date,
    adults: z.number().int().min(1, 'Debe haber al menos un adulto.').max(20),
    children: z.number().int().min(0).max(20),
    origin: z.string().trim().min(1).max(60),
    status: z.enum(['pendiente', 'confirmada']),
    notes: optional,
    deposit: amount,
    deposit_method: method.nullable(),
  })
  .refine((r) => r.check_out > r.check_in, 'La salida debe ser posterior a la llegada.')
  .refine((r) => r.guest_id || r.guest.name, 'Escribe el nombre del huésped.')
  .refine((r) => r.deposit === 0 || r.deposit_method, 'Elige cómo se pagó el anticipo.');

hotelRouter.post(
  '/reservations',
  route(async (req, res) => {
    const r = parse(reservationSchema, req.body);
    if (r.check_in < todayIn(config.timeZone)) throw new HttpError(400, 'La llegada no puede ser anterior a hoy.');
    const id = await call('create_reservation', {
      p_guest_id: r.guest_id, p_guest: r.guest, p_room_id: r.room_id,
      p_check_in: r.check_in, p_check_out: r.check_out, p_adults: r.adults, p_children: r.children,
      p_origin: r.origin, p_status: r.status, p_notes: r.notes, p_tax_rate: config.taxRate,
      p_deposit: r.deposit, p_deposit_method: r.deposit_method, p_actor: req.staff!.name,
    });
    res.status(201).json({ id });
  })
);

/** Cambia el estado solo si la reserva está en uno de los estados de partida. */
async function transition(id: string, from: string[], to: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('reservations').update({ status: to }).eq('id', id).in('status', from).select('code');
  if (error) throw dbError(error);
  if (!data.length) throw new HttpError(409, 'La reserva cambió mientras tanto. Revisa su estado actual.');
  return data[0].code;
}

hotelRouter.post('/reservations/:id/confirm', route(async (req, res) => {
  await transition(parse(uuid, req.params.id), ['pendiente'], 'confirmada');
  res.json({ ok: true });
}));

hotelRouter.post('/reservations/:id/cancel', route(async (req, res) => {
  const code = await transition(parse(uuid, req.params.id), ['pendiente', 'confirmada'], 'cancelada');
  await audit(req.staff!.name, 'Canceló una reserva', code);
  res.json({ ok: true });
}));

hotelRouter.post('/reservations/:id/check-in', route(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const { data, error } = await supabaseAdmin.from('reservations').select('check_in').eq('id', id).maybeSingle();
  if (error) throw dbError(error);
  if (data && data.check_in > todayIn(config.timeZone)) {
    throw new HttpError(409, 'La llegada es otro día. Cambia las fechas de la reserva para adelantarla.');
  }
  await call('check_in', { p_id: id });
  res.json({ ok: true });
}));

hotelRouter.post('/reservations/:id/check-out', route(async (req, res) => {
  const body = parse(z.object({ method: method.nullable() }), req.body);
  await call('check_out', { p_id: parse(uuid, req.params.id), p_method: body.method, p_actor: req.staff!.name });
  res.json({ ok: true });
}));

hotelRouter.post('/reservations/:id/payments', route(async (req, res) => {
  const body = parse(z.object({ amount: amount.gt(0, 'Escribe un importe mayor que cero.'), method }), req.body);
  await call('add_payment', {
    p_id: parse(uuid, req.params.id), p_amount: body.amount, p_method: body.method, p_actor: req.staff!.name,
  });
  res.json({ ok: true });
}));

hotelRouter.patch('/reservations/:id', route(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const body = parse(
    z.object({ room_id: uuid, check_in: date, check_out: date })
      .refine((r) => r.check_out > r.check_in, 'La salida debe ser posterior a la llegada.'),
    req.body
  );
  const { data: current, error: readError } = await supabaseAdmin
    .from('reservations').select('code,status,room_id,check_in,adults,children').eq('id', id).maybeSingle();
  if (readError) throw dbError(readError);
  if (!current) throw new HttpError(404, 'La reserva no existe.');

  const staying = current.status === 'en_casa';
  if (!staying && current.status !== 'pendiente' && current.status !== 'confirmada') {
    throw new HttpError(409, 'La reserva ya está cerrada.');
  }
  if (staying && (body.room_id !== current.room_id || body.check_in !== current.check_in)) {
    throw new HttpError(409, 'Con el huésped alojado solo se puede cambiar la fecha de salida.');
  }
  if (!staying && body.check_in !== current.check_in && body.check_in < todayIn(config.timeZone)) {
    throw new HttpError(400, 'La llegada no puede ser anterior a hoy.');
  }

  const changes: Record<string, unknown> = { ...body };
  if (body.room_id !== current.room_id) {
    const { data: room, error } = await supabaseAdmin
      .from('rooms').select('rate,capacity,number').eq('id', body.room_id).eq('active', true).maybeSingle();
    if (error) throw dbError(error);
    if (!room) throw new HttpError(409, 'Esa habitación ya no está disponible.');
    if (current.adults + current.children > room.capacity) {
      throw new HttpError(409, `La habitación ${room.number} tiene capacidad para ${room.capacity}.`);
    }
    changes.rate = room.rate;
  }
  const { data, error } = await supabaseAdmin
    .from('reservations').update(changes).eq('id', id).eq('status', current.status).select('id');
  if (error) throw dbError(error);
  if (!data.length) throw new HttpError(409, 'La reserva cambió mientras tanto. Revisa su estado actual.');
  await audit(req.staff!.name, 'Cambió una reserva', `${current.code}: ${body.check_in} a ${body.check_out}`);
  res.json({ ok: true });
}));

// ── Habitaciones, huéspedes y tareas ──────────────────────────────────────
hotelRouter.patch('/rooms/:id/status', route(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const body = parse(z.object({ status: z.enum(['limpia', 'sucia', 'mantenimiento']), notes: optional }), req.body);
  const { error } = await supabaseAdmin.from('rooms').update(body).eq('id', id);
  if (error) throw dbError(error);
  res.json({ ok: true });
}));

hotelRouter.put('/guests/:id', route(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const body = parse(
    z.object({
      name: z.string().trim().min(1, 'Escribe el nombre.').max(120, 'Nombre demasiado largo.'),
      document_id: z.string().trim().max(60).transform((v) => v || null),
      email: z.union([z.literal(''), z.email('El correo no es válido.')]),
      phone: optional, country: optional,
      tag: z.enum(['regular', 'vip', 'atencion']),
      notes: z.string().trim().max(2000, 'La nota es demasiado larga.'),
    }),
    req.body
  );
  const { error } = await supabaseAdmin.from('guests').update(body).eq('id', id);
  if (error) throw error.code === '23505' ? new HttpError(409, 'Otro huésped ya tiene ese documento.') : dbError(error);
  res.json({ ok: true });
}));

hotelRouter.post('/tasks', route(async (req, res) => {
  const body = parse(
    z.object({ title: z.string().trim().min(1, 'Escribe la tarea.').max(200), detail: optional, urgent: z.boolean() }),
    req.body
  );
  const { error } = await supabaseAdmin.from('tasks').insert(body);
  if (error) throw dbError(error);
  res.status(201).json({ ok: true });
}));

hotelRouter.patch('/tasks/:id', route(async (req, res) => {
  const { done } = parse(z.object({ done: z.boolean() }), req.body);
  const { error } = await supabaseAdmin
    .from('tasks').update({ done_at: done ? new Date().toISOString() : null }).eq('id', parse(uuid, req.params.id));
  if (error) throw dbError(error);
  res.json({ ok: true });
}));

// ── Consumos y caja ───────────────────────────────────────────────────────
hotelRouter.post('/sales', route(async (req, res) => {
  const body = parse(
    z.object({
      items: z.array(z.object({ product_id: uuid, quantity: z.number().int().min(1).max(999) })).min(1, 'Agrega algún producto.'),
      reservation_id: uuid.nullable(),
      method: method.nullable(),
      notes: optional,
    }),
    req.body
  );
  const total = await call('register_sale', {
    p_items: body.items, p_reservation_id: body.reservation_id, p_method: body.method,
    p_notes: body.notes, p_tax_rate: config.taxRate, p_actor: req.staff!.name,
  });
  res.status(201).json({ total });
}));

hotelRouter.post('/shift/close', route(async (req, res) => {
  const body = parse(z.object({ counted: amount, next_opening: amount, notes: optional }), req.body);
  await call('close_shift', {
    p_counted: body.counted, p_next_opening: body.next_opening, p_notes: body.notes, p_actor: req.staff!.name,
  });
  await audit(req.staff!.name, 'Cerró el turno de caja', `Contado ${body.counted}`);
  res.status(201).json({ ok: true });
}));
