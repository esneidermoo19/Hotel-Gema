import { Router } from 'express';
import { z } from 'zod';
import type { User } from '@supabase/supabase-js';
import { audit } from '../lib/audit';
import { dbError, HttpError, parse, route } from '../lib/http';
import { nameOf, roleOf } from '../lib/roles';
import { supabaseAdmin } from '../lib/supabase';
import { requireAdmin, requireAuth } from '../middleware/requireAuth';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const uuid = z.uuid('Identificador inválido.');
const password = z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.');
const role = z.enum(['admin', 'receptionist'], 'Elige un rol.');
const text = (message: string) => z.string(message).trim().min(1, message).max(120, 'Texto demasiado largo.');
const money = z.number('Escribe un importe válido.').min(0, 'El importe no puede ser negativo.').max(1e9, 'Importe demasiado alto.');

const publicUser = (u: User) => ({
  id: u.id,
  email: u.email ?? '',
  name: nameOf(u),
  role: roleOf(u),
  last_sign_in_at: u.last_sign_in_at ?? null,
});

function authError(error: { code?: string; status?: number; message: string }): HttpError {
  if (error.code === 'email_exists') return new HttpError(409, 'Ya existe una cuenta con ese correo.');
  if (error.code === 'user_not_found') return new HttpError(404, 'Ese usuario ya no existe.');
  if (error.code === 'weak_password') return new HttpError(400, 'La contraseña es demasiado débil.');
  if (error.code === 'same_password') return new HttpError(400, 'La contraseña nueva es igual a la anterior.');
  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
    return new HttpError(400, 'El correo no es válido.');
  }
  console.error('[Hotel Gema] Error de Supabase Auth:', error.code, error.message);
  return new HttpError(502, 'Supabase no pudo completar la operación.');
}

// ── Usuarios ──────────────────────────────────────────────────────────────
adminRouter.get(
  '/users',
  route(async (_req, res) => {
    const users: User[] = [];
    for (let page = 1; ; page++) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 100 });
      if (error) throw authError(error);
      users.push(...data.users);
      if (data.users.length < 100) break;
    }
    res.json(users.map(publicUser));
  })
);

adminRouter.post(
  '/users',
  route(async (req, res) => {
    const body = parse(
      z.object({ name: text('Escribe el nombre.'), email: z.email('El correo no es válido.'), password, role }),
      req.body
    );
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: body.email.toLowerCase(),
      password: body.password,
      email_confirm: true,
      user_metadata: { name: body.name },
      app_metadata: { role: body.role },
    });
    if (error) throw authError(error);
    await audit(req.staff!.name, 'Creó un usuario', `${body.name} (${body.email})`);
    res.status(201).json(publicUser(data.user));
  })
);

adminRouter.patch(
  '/users/:id',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    const body = parse(
      z.object({ name: text('Escribe el nombre.'), role, password: password.optional() }),
      req.body
    );
    if (id === req.staff!.id && body.role !== 'admin') {
      throw new HttpError(400, 'No puedes quitarte a ti mismo el rol de administrador.');
    }
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(id, {
      user_metadata: { name: body.name },
      app_metadata: { role: body.role },
      ...(body.password && { password: body.password }),
    });
    if (error) throw authError(error);
    await audit(
      req.staff!.name,
      'Editó un usuario',
      `${body.name}${body.password ? ', con contraseña nueva' : ''}`
    );
    res.json(publicUser(data.user));
  })
);

adminRouter.delete(
  '/users/:id',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    if (id === req.staff!.id) throw new HttpError(400, 'No puedes eliminar tu propia cuenta.');
    const { data } = await supabaseAdmin.auth.admin.getUserById(id);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) throw authError(error);
    await audit(req.staff!.name, 'Eliminó un usuario', data.user?.email ?? id);
    res.json({ ok: true });
  })
);

// ── Catálogo ──────────────────────────────────────────────────────────────
const roomSchema = z.object({
  number: text('Escribe el número.'),
  type: text('Escribe el tipo.'),
  floor: z.number('Escribe el piso.').int().min(-5).max(200),
  capacity: z.number('Escribe la capacidad.').int().min(1, 'La capacidad mínima es 1.').max(20, 'La capacidad máxima es 20.'),
  rate: money,
  active: z.boolean(),
});
const productSchema = z.object({
  name: text('Escribe el nombre.'),
  category: text('Escribe la categoría.'),
  price: money,
  active: z.boolean(),
});

async function assertRoomIsFree(id: string): Promise<void> {
  const { count, error } = await supabaseAdmin
    .from('reservations')
    .select('id', { count: 'exact', head: true })
    .eq('room_id', id)
    .in('status', ['pendiente', 'confirmada', 'en_casa']);
  if (error) throw dbError(error);
  if (count) throw new HttpError(409, 'La habitación tiene reservas activas. Muévelas o cancélalas primero.');
}

adminRouter.post(
  '/rooms',
  route(async (req, res) => {
    const body = parse(roomSchema, req.body);
    const { error } = await supabaseAdmin.from('rooms').insert(body);
    if (error) throw error.code === '23505' ? new HttpError(409, `Ya existe la habitación ${body.number}.`) : dbError(error);
    await audit(req.staff!.name, 'Creó una habitación', body.number);
    res.status(201).json({ ok: true });
  })
);

adminRouter.put(
  '/rooms/:id',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    const body = parse(roomSchema, req.body);
    if (!body.active) await assertRoomIsFree(id);
    const { data: before } = await supabaseAdmin.from('rooms').select('rate').eq('id', id).maybeSingle();
    const { error } = await supabaseAdmin.from('rooms').update(body).eq('id', id);
    if (error) throw error.code === '23505' ? new HttpError(409, `Ya existe la habitación ${body.number}.`) : dbError(error);
    await audit(
      req.staff!.name,
      'Editó una habitación',
      before && before.rate !== body.rate ? `${body.number}, tarifa de ${before.rate} a ${body.rate}` : body.number
    );
    res.json({ ok: true });
  })
);

adminRouter.post(
  '/products',
  route(async (req, res) => {
    const body = parse(productSchema, req.body);
    const { error } = await supabaseAdmin.from('products').insert(body);
    if (error) throw dbError(error);
    await audit(req.staff!.name, 'Creó un producto', body.name);
    res.status(201).json({ ok: true });
  })
);

adminRouter.put(
  '/products/:id',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    const body = parse(productSchema, req.body);
    const { error } = await supabaseAdmin.from('products').update(body).eq('id', id);
    if (error) throw dbError(error);
    await audit(req.staff!.name, 'Editó un producto', `${body.name}, ${body.price}`);
    res.json({ ok: true });
  })
);

adminRouter.get(
  '/activity',
  route(async (_req, res) => {
    const { data, error } = await supabaseAdmin
      .from('audit_log')
      .select('*')
      .order('id', { ascending: false })
      .limit(200);
    if (error) throw dbError(error);
    res.json(data);
  })
);

// ── Acciones de gerencia sobre la operación ───────────────────────────────
adminRouter.post(
  '/reservations/:id/discount',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    const { percent } = parse(z.object({ percent: z.number().min(0).max(100) }), req.body);
    const { data, error } = await supabaseAdmin
      .from('reservations')
      .update({ discount_pct: percent })
      .eq('id', id)
      .in('status', ['pendiente', 'confirmada', 'en_casa'])
      .select('code');
    if (error) throw dbError(error);
    if (!data.length) throw new HttpError(409, 'La reserva ya está cerrada.');
    await audit(req.staff!.name, 'Cambió un descuento', `${data[0].code}, ${percent} %`);
    res.json({ ok: true });
  })
);

adminRouter.post(
  '/payments/:id/void',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    const { reason } = parse(z.object({ reason: text('Escribe el motivo.') }), req.body);
    const { data, error } = await supabaseAdmin.rpc('void_payment', { p_id: id, p_reason: reason });
    if (error) throw dbError(error);
    await audit(req.staff!.name, 'Anuló un pago', `${data}: ${reason}`);
    res.json({ ok: true });
  })
);

adminRouter.post(
  '/charges/:id/void',
  route(async (req, res) => {
    const id = parse(uuid, req.params.id);
    const { error } = await supabaseAdmin.rpc('void_charge', { p_id: id });
    if (error) throw dbError(error);
    await audit(req.staff!.name, 'Anuló un consumo');
    res.json({ ok: true });
  })
);
