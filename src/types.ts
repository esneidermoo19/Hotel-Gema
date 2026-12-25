export type Role = 'admin' | 'receptionist';
export type Method = 'efectivo' | 'tarjeta' | 'transferencia';
export type RoomStatus = 'limpia' | 'sucia' | 'mantenimiento';
export type ReservationStatus = 'pendiente' | 'confirmada' | 'en_casa' | 'finalizada' | 'cancelada';
export type GuestTag = 'regular' | 'vip' | 'atencion';

export interface Me {
  id: string;
  name: string;
  role: Role;
}

export interface Room {
  id: string;
  number: string;
  type: string;
  floor: number;
  capacity: number;
  rate: number;
  status: RoomStatus;
  notes: string;
  active: boolean;
}

export interface Guest {
  id: string;
  name: string;
  document_id: string | null;
  email: string;
  phone: string;
  country: string;
  tag: GuestTag;
  notes: string;
}

/** Las fechas de estancia son días sueltos en formato AAAA-MM-DD. */
export interface Reservation {
  id: string;
  code: string;
  guest_id: string;
  guest_name: string;
  room_id: string;
  room_number: string;
  room_type: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  status: ReservationStatus;
  origin: string;
  notes: string;
  rate: number;
  discount_pct: number;
  tax_rate: number;
  total: number;
  charged: number;
  paid: number;
  balance: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  active: boolean;
}

export interface Charge {
  id: string;
  reservation_id: string | null;
  items: { name: string; price: number; quantity: number }[];
  subtotal: number;
  total: number;
  notes: string;
  voided: boolean;
  created_by: string;
  created_at: string;
}

export interface Payment {
  id: string;
  folio: string;
  reservation_id: string | null;
  charge_id: string | null;
  closure_id: string | null;
  concept: string;
  method: Method;
  amount: number;
  void_reason: string | null;
  created_by: string;
  created_at: string;
}

export interface Closure {
  id: string;
  closed_at: string;
  closed_by: string;
  opening_cash: number;
  cash_sales: number;
  counted_cash: number;
  next_opening_cash: number;
  difference: number;
  notes: string;
}

export interface Task {
  id: string;
  title: string;
  detail: string;
  urgent: boolean;
  done_at: string | null;
}

export interface HotelData {
  today: string;
  taxRate: number;
  timeZone: string;
  rooms: Room[];
  reservations: Reservation[];
  guests: Guest[];
  products: Product[];
  charges: Charge[];
  payments: Payment[];
  closures: Closure[];
  tasks: Task[];
}

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: Role | null;
  last_sign_in_at: string | null;
}

export interface Activity {
  id: number;
  created_at: string;
  actor: string;
  action: string;
  detail: string;
}
