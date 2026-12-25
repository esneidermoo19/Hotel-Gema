import type { HotelData, Reservation, Room } from '../types';
import { addDays, nightsBetween } from './format';

const ACTIVE = new Set(['pendiente', 'confirmada', 'en_casa']);
export const isActive = (r: Reservation) => ACTIVE.has(r.status);

export type RoomState = 'ocupada' | 'mantenimiento' | 'sucia' | 'libre';

export function roomState(room: Room, reservations: Reservation[]): RoomState {
  if (reservations.some((r) => r.room_id === room.id && r.status === 'en_casa')) return 'ocupada';
  return room.status === 'limpia' ? 'libre' : room.status;
}

/** Misma regla que la base de datos: la noche de salida queda libre. */
export function isRoomFree(
  roomId: string, checkIn: string, checkOut: string, reservations: Reservation[], ignoreId?: string
): boolean {
  return !reservations.some(
    (r) => r.id !== ignoreId && r.room_id === roomId && isActive(r) && r.check_in < checkOut && r.check_out > checkIn
  );
}

export const stayTotal = (rate: number, nights: number, taxRate: number, discountPct = 0) =>
  Math.round(nights * rate * (1 - discountPct / 100) * (1 + taxRate) * 100) / 100;

export function dayLists({ reservations, today }: Pick<HotelData, 'reservations' | 'today'>) {
  return {
    // Incluye llegadas y salidas atrasadas: siguen pendientes de resolver.
    arrivals: reservations.filter((r) => (r.status === 'confirmada' || r.status === 'pendiente') && r.check_in <= today),
    departures: reservations.filter((r) => r.status === 'en_casa' && r.check_out <= today),
    staying: reservations.filter((r) => r.status === 'en_casa'),
  };
}

export interface MonthStats {
  month: string; // primer día, AAAA-MM-01
  nights: number;
  available: number;
  lodging: number;
  occupancy: number;
  adr: number;
  revpar: number;
}

/** Ocupación e ingresos por alojamiento (sin impuestos) de un mes. */
export function monthStats(month: string, data: Pick<HotelData, 'reservations' | 'rooms'>): MonthStats {
  const end = nextMonth(month);
  const available = data.rooms.filter((r) => r.active).length * nightsBetween(month, end);
  let nights = 0;
  let lodging = 0;
  for (const r of data.reservations) {
    if (r.status === 'cancelada' || r.status === 'pendiente') continue;
    const from = r.check_in > month ? r.check_in : month;
    const to = r.check_out < end ? r.check_out : end;
    const inMonth = Math.max(0, nightsBetween(from, to));
    nights += inMonth;
    lodging += inMonth * r.rate * (1 - r.discount_pct / 100);
  }
  return {
    month, nights, available, lodging,
    occupancy: available ? nights / available : 0,
    adr: nights ? lodging / nights : 0,
    revpar: available ? lodging / available : 0,
  };
}

export const monthOf = (date: string) => `${date.slice(0, 7)}-01`;
export const nextMonth = (month: string) => monthOf(addDays(month, 32));
export const previousMonth = (month: string) => monthOf(addDays(month, -1));

export function toCsv(rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    let text = String(value);
    // Evita que Excel ejecute como fórmula un texto escrito por un huésped.
    if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+([.,]\d+)?$/.test(text)) text = `'${text}`;
    return /[",;\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(';')).join('\r\n');
}
