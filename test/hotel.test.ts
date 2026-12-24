import assert from 'node:assert/strict';
import { test } from 'node:test';
import { todayIn } from '../server/lib/dates';
import { roleOf } from '../server/lib/roles';
import { addDays, money, nightsBetween } from '../src/lib/format';
import { isRoomFree, monthStats, nextMonth, stayTotal, toCsv } from '../src/lib/hotel';
import type { Reservation, Room } from '../src/types';

const stay = (check_in: string, check_out: string, extra: Partial<Reservation> = {}) =>
  ({ id: 'r1', room_id: 'a', check_in, check_out, status: 'confirmada', rate: 100, discount_pct: 0, ...extra }) as Reservation;

test('una habitación queda libre desde la noche de salida', () => {
  const taken = [stay('2027-01-10', '2027-01-12')];
  assert.equal(isRoomFree('a', '2027-01-12', '2027-01-13', taken), true);
  assert.equal(isRoomFree('a', '2027-01-08', '2027-01-10', taken), true);
  assert.equal(isRoomFree('a', '2027-01-11', '2027-01-13', taken), false);
  assert.equal(isRoomFree('a', '2027-01-11', '2027-01-13', taken, 'r1'), true);
  assert.equal(isRoomFree('a', '2027-01-11', '2027-01-13', [{ ...taken[0], status: 'cancelada' }]), true);
});

test('las fechas cruzan meses y años', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(nightsBetween('2026-12-30', '2027-01-02'), 3);
  assert.equal(nextMonth('2026-12-01'), '2027-01-01');
});

test('el total aplica descuento antes del impuesto', () => {
  assert.equal(stayTotal(120, 4, 0.1), 528);
  assert.equal(stayTotal(120, 4, 0.1, 25), 396);
  assert.equal(stayTotal(120, 4, 0.1, 100), 0);
});

test('las estadísticas reparten las noches entre meses', () => {
  const data = { rooms: [{ active: true }] as Room[], reservations: [stay('2027-01-30', '2027-02-03')] };
  assert.equal(monthStats('2027-01-01', data).nights, 2);
  assert.equal(monthStats('2027-02-01', data).nights, 2);
  assert.equal(monthStats('2027-02-01', data).adr, 100);
  assert.equal(monthStats('2027-03-01', data).nights, 0);
});

test('hoy depende de la zona horaria del hotel', () => {
  const night = new Date('2027-01-01T03:00:00Z');
  assert.equal(todayIn('America/Bogota', night), '2026-12-31');
  assert.equal(todayIn('Europe/Madrid', night), '2027-01-01');
});

test('una cuenta sin rol asignado no recibe acceso', () => {
  process.env.VITE_ADMIN_EMAIL = 'Jefe@hotel.com';
  assert.equal(roleOf({ email: 'jefe@hotel.com', app_metadata: {} }), 'admin');
  assert.equal(roleOf({ email: 'ana@hotel.com', app_metadata: { role: 'receptionist' } }), 'receptionist');
  assert.equal(roleOf({ email: 'intruso@correo.com', app_metadata: {} }), null);
});

test('el CSV escapa separadores y fórmulas', () => {
  assert.equal(toCsv([['a;b', '=1+1', -5]]), `"a;b";'=1+1;-5`);
});

test('los importes muestran decimales solo si los hay', () => {
  assert.equal(money(1155), '$1.155');
  assert.equal(money(18.5), '$18,50');
  assert.equal(money(-20), '-$20');
});
