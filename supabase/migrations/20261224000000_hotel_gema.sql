-- Hotel Gema: esquema de operación.
-- Todo el acceso pasa por el servidor (service_role). El navegador no lee estas tablas.

create extension if not exists btree_gist with schema extensions;

-- ── Tablas ────────────────────────────────────────────────────────────────
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  number text not null unique check (number <> ''),
  type text not null check (type <> ''),
  floor int not null,
  capacity int not null check (capacity between 1 and 20),
  rate numeric(12,2) not null check (rate >= 0),
  status text not null default 'limpia' check (status in ('limpia','sucia','mantenimiento')),
  notes text not null default '',
  active boolean not null default true
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  document_id text,
  email text not null default '',
  phone text not null default '',
  country text not null default '',
  tag text not null default 'regular' check (tag in ('regular','vip','atencion')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create unique index guests_document_key on public.guests (lower(document_id)) where document_id is not null;

create sequence public.reservation_code_seq start 1001;

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default 'R-' || nextval('public.reservation_code_seq'),
  guest_id uuid not null references public.guests(id),
  room_id uuid not null references public.rooms(id),
  check_in date not null,
  check_out date not null,
  adults int not null check (adults >= 1),
  children int not null default 0 check (children >= 0),
  status text not null default 'confirmada'
    check (status in ('pendiente','confirmada','en_casa','finalizada','cancelada')),
  origin text not null default 'Directo',
  notes text not null default '',
  rate numeric(12,2) not null check (rate >= 0),
  discount_pct numeric(5,2) not null default 0 check (discount_pct between 0 and 100),
  tax_rate numeric(5,4) not null check (tax_rate between 0 and 1),
  total numeric(12,2) not null generated always as
    (round((check_out - check_in) * rate * (1 - discount_pct / 100) * (1 + tax_rate), 2)) stored,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  check (check_out > check_in),
  -- Impide vender dos veces la misma habitación en noches que se cruzan.
  constraint reservations_no_overlap exclude using gist (
    room_id with =, daterange(check_in, check_out) with &&
  ) where (status in ('pendiente','confirmada','en_casa'))
);
create index reservations_guest_idx on public.reservations (guest_id);
create index reservations_check_out_idx on public.reservations (check_out);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  category text not null check (category <> ''),
  price numeric(12,2) not null check (price >= 0),
  active boolean not null default true
);

create table public.shift_closures (
  id uuid primary key default gen_random_uuid(),
  closed_at timestamptz not null default now(),
  closed_by text not null,
  opening_cash numeric(12,2) not null,
  cash_sales numeric(12,2) not null,
  counted_cash numeric(12,2) not null check (counted_cash >= 0),
  next_opening_cash numeric(12,2) not null check (next_opening_cash >= 0),
  difference numeric(12,2) not null generated always as (counted_cash - opening_cash - cash_sales) stored,
  notes text not null default ''
);

-- Consumos: cargados a una reserva o vendidos directamente (reservation_id nulo).
create table public.charges (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid references public.reservations(id),
  items jsonb not null,
  subtotal numeric(12,2) not null,
  total numeric(12,2) not null check (total >= 0),
  notes text not null default '',
  voided boolean not null default false,
  created_by text not null,
  created_at timestamptz not null default now()
);
create index charges_reservation_idx on public.charges (reservation_id);

create sequence public.payment_folio_seq start 1001;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique default 'P-' || nextval('public.payment_folio_seq'),
  reservation_id uuid references public.reservations(id),
  charge_id uuid references public.charges(id),
  closure_id uuid references public.shift_closures(id),
  concept text not null,
  method text not null check (method in ('efectivo','tarjeta','transferencia')),
  amount numeric(12,2) not null check (amount <> 0), -- negativo = devolución
  void_reason text,
  created_by text not null,
  created_at timestamptz not null default now()
);
create index payments_reservation_idx on public.payments (reservation_id);
create index payments_created_idx on public.payments (created_at);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (title <> ''),
  detail text not null default '',
  urgent boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor text not null,
  action text not null,
  detail text not null default ''
);

-- ── Vista de reservas con su cuenta ───────────────────────────────────────
create view public.reservation_accounts with (security_invoker = true) as
select r.*,
       g.name as guest_name,
       rm.number as room_number,
       rm.type as room_type,
       coalesce(c.charged, 0) as charged,
       coalesce(p.paid, 0) as paid,
       case when r.status = 'cancelada' then 0 else r.total end
         + coalesce(c.charged, 0) - coalesce(p.paid, 0) as balance
from public.reservations r
join public.guests g on g.id = r.guest_id
join public.rooms rm on rm.id = r.room_id
left join lateral (select sum(total) charged from public.charges
                   where reservation_id = r.id and not voided) c on true
left join lateral (select sum(amount) paid from public.payments
                   where reservation_id = r.id and void_reason is null) p on true;

-- ── Operaciones que deben ocurrir completas o no ocurrir ──────────────────
create function public.create_reservation(
  p_guest_id uuid, p_guest jsonb, p_room_id uuid, p_check_in date, p_check_out date,
  p_adults int, p_children int, p_origin text, p_status text, p_notes text,
  p_tax_rate numeric, p_deposit numeric, p_deposit_method text, p_actor text
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_room public.rooms; v_guest uuid := p_guest_id; v_res public.reservations;
begin
  select * into v_room from public.rooms where id = p_room_id and active for share;
  if not found then raise exception 'La habitación no existe o está desactivada.'; end if;
  if p_adults + p_children > v_room.capacity then
    raise exception 'La habitación % tiene capacidad para %.', v_room.number, v_room.capacity;
  end if;

  if v_guest is null then
    select id into v_guest from public.guests
      where lower(document_id) = lower(nullif(trim(p_guest->>'document_id'), ''));
  end if;
  if v_guest is null then
    insert into public.guests (name, document_id, email, phone, country)
    values (trim(p_guest->>'name'), nullif(trim(p_guest->>'document_id'), ''),
            coalesce(trim(p_guest->>'email'), ''), coalesce(trim(p_guest->>'phone'), ''),
            coalesce(trim(p_guest->>'country'), ''))
    returning id into v_guest;
  end if;

  insert into public.reservations (guest_id, room_id, check_in, check_out, adults, children,
                                   origin, status, notes, rate, tax_rate, created_by)
  values (v_guest, p_room_id, p_check_in, p_check_out, p_adults, p_children,
          p_origin, p_status, p_notes, v_room.rate, p_tax_rate, p_actor)
  returning * into v_res;

  if p_deposit > 0 then
    if p_deposit > v_res.total then raise exception 'El anticipo no puede superar el total.'; end if;
    insert into public.payments (reservation_id, concept, method, amount, created_by)
    values (v_res.id, 'Anticipo ' || v_res.code, p_deposit_method, p_deposit, p_actor);
  end if;
  return v_res.id;
end $$;

create function public.check_in(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare v_status text; v_room public.rooms;
begin
  select status into v_status from public.reservations where id = p_id for update;
  if v_status is distinct from 'confirmada' then
    raise exception 'Solo se puede registrar la entrada de una reserva confirmada.';
  end if;
  select rm.* into v_room from public.rooms rm
    join public.reservations r on r.room_id = rm.id where r.id = p_id;
  if v_room.status <> 'limpia' then
    raise exception 'La habitación % no está limpia. Actualiza su estado antes de la entrada.', v_room.number;
  end if;
  if exists (select 1 from public.reservations where room_id = v_room.id and status = 'en_casa') then
    raise exception 'La habitación % sigue ocupada. Registra primero la salida.', v_room.number;
  end if;
  update public.reservations set status = 'en_casa' where id = p_id;
end $$;

-- Registra la salida. Si queda saldo (o devolución), exige un método y lo liquida.
create function public.check_out(p_id uuid, p_method text, p_actor text) returns numeric
language plpgsql set search_path = '' as $$
declare v_res public.reservations; v_balance numeric;
begin
  select * into v_res from public.reservations where id = p_id for update;
  if v_res.status is distinct from 'en_casa' then
    raise exception 'Solo se puede registrar la salida de un huésped alojado.';
  end if;
  select balance into v_balance from public.reservation_accounts where id = p_id;
  if v_balance <> 0 then
    if p_method is null then raise exception 'Queda un saldo pendiente. Elige cómo se liquida.'; end if;
    insert into public.payments (reservation_id, concept, method, amount, created_by)
    values (p_id, case when v_balance > 0 then 'Saldo ' else 'Devolución ' end || v_res.code, p_method, v_balance, p_actor);
  end if;
  update public.reservations set status = 'finalizada' where id = p_id;
  update public.rooms set status = 'sucia' where id = v_res.room_id and status = 'limpia';
  return v_balance;
end $$;

-- Abona al saldo; si el saldo es a favor del huésped, registra una devolución.
create function public.add_payment(p_id uuid, p_amount numeric, p_method text, p_actor text) returns void
language plpgsql set search_path = '' as $$
declare v_code text; v_balance numeric;
begin
  select code into v_code from public.reservations where id = p_id for update;
  if not found then raise exception 'La reserva no existe.'; end if;
  select balance into v_balance from public.reservation_accounts where id = p_id;
  if p_amount > abs(v_balance) then raise exception 'El importe supera el saldo.'; end if;
  insert into public.payments (reservation_id, concept, method, amount, created_by)
  values (p_id, case when v_balance > 0 then 'Abono ' else 'Devolución ' end || v_code,
          p_method, sign(v_balance) * p_amount, p_actor);
end $$;

-- Los precios se leen del catálogo, nunca del navegador.
create function public.register_sale(
  p_items jsonb, p_reservation_id uuid, p_method text, p_notes text, p_tax_rate numeric, p_actor text
) returns numeric language plpgsql set search_path = '' as $$
declare v_items jsonb; v_subtotal numeric; v_total numeric; v_charge uuid; v_count int; v_status text;
begin
  select jsonb_agg(jsonb_build_object('name', p.name, 'price', p.price, 'quantity', i.quantity)),
         sum(p.price * i.quantity), count(*)
    into v_items, v_subtotal, v_count
    from jsonb_to_recordset(p_items) as i(product_id uuid, quantity int)
    join public.products p on p.id = i.product_id and p.active
   where i.quantity between 1 and 999;
  if v_count = 0 or v_count <> jsonb_array_length(p_items) then
    raise exception 'Algún producto ya no está disponible. Actualiza la página.';
  end if;
  v_total := round(v_subtotal * (1 + p_tax_rate), 2);

  if p_reservation_id is not null then
    select status into v_status from public.reservations where id = p_reservation_id for update;
    if v_status is distinct from 'en_casa' then
      raise exception 'Solo se puede cargar a huéspedes alojados.';
    end if;
  elsif p_method is null then
    raise exception 'Elige cómo se paga la venta.';
  end if;

  insert into public.charges (reservation_id, items, subtotal, total, notes, created_by)
  values (p_reservation_id, v_items, v_subtotal, v_total, p_notes, p_actor) returning id into v_charge;
  if p_reservation_id is null and v_total > 0 then
    insert into public.payments (charge_id, concept, method, amount, created_by)
    values (v_charge, 'Venta directa', p_method, v_total, p_actor);
  end if;
  return v_total;
end $$;

create function public.void_payment(p_id uuid, p_reason text) returns text
language plpgsql set search_path = '' as $$
declare v_pay public.payments;
begin
  select * into v_pay from public.payments where id = p_id for update;
  if not found then raise exception 'El pago no existe.'; end if;
  if v_pay.void_reason is not null then raise exception 'Este pago ya estaba anulado.'; end if;
  if v_pay.closure_id is not null then
    raise exception 'Este pago pertenece a un turno cerrado y ya no se puede anular.';
  end if;
  update public.payments set void_reason = p_reason where id = p_id;
  update public.charges set voided = true where id = v_pay.charge_id;
  return v_pay.folio;
end $$;

create function public.void_charge(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare v_charge public.charges; v_status text;
begin
  select * into v_charge from public.charges where id = p_id for update;
  if not found or v_charge.voided then raise exception 'El consumo no existe o ya estaba anulado.'; end if;
  select status into v_status from public.reservations where id = v_charge.reservation_id for update;
  if v_status is distinct from 'en_casa' then
    raise exception 'Solo se pueden anular consumos de huéspedes alojados.';
  end if;
  update public.charges set voided = true where id = p_id;
end $$;

create function public.close_shift(
  p_counted numeric, p_next_opening numeric, p_notes text, p_actor text
) returns uuid language plpgsql set search_path = '' as $$
declare v_opening numeric; v_cash numeric; v_id uuid;
begin
  if p_next_opening > p_counted then
    raise exception 'No puedes dejar en caja más efectivo del contado.';
  end if;
  lock table public.shift_closures in exclusive mode;
  lock table public.payments in share row exclusive mode;
  select next_opening_cash into v_opening from public.shift_closures order by closed_at desc limit 1;
  select coalesce(sum(amount), 0) into v_cash from public.payments
    where closure_id is null and void_reason is null and method = 'efectivo';
  insert into public.shift_closures (closed_by, opening_cash, cash_sales, counted_cash, next_opening_cash, notes)
  values (p_actor, coalesce(v_opening, 0), v_cash, p_counted, p_next_opening, p_notes) returning id into v_id;
  update public.payments set closure_id = v_id where closure_id is null;
  return v_id;
end $$;

-- ── Permisos: solo service_role ───────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['rooms','guests','reservations','products','shift_closures',
                           'charges','payments','tasks','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
revoke all on public.reservation_accounts from anon, authenticated;
grant select on public.reservation_accounts to service_role;
revoke all on sequence public.reservation_code_seq, public.payment_folio_seq from anon, authenticated;
grant usage on sequence public.reservation_code_seq, public.payment_folio_seq to service_role;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('create_reservation','check_in','check_out',
             'add_payment','register_sale','void_payment','void_charge','close_shift') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ── Catálogo inicial (el que ya traía la app; se edita en Ajustes) ────────
insert into public.rooms (number, type, floor, capacity, rate) values
  ('101','Deluxe King',1,2,140), ('102','Standard Double',1,2,110), ('103','Suite Ejecutiva',1,2,165),
  ('201','Deluxe King',2,2,145), ('202','Standard King',2,2,120), ('203','Superior Queen',2,2,130),
  ('205','Standard Twin',2,2,115), ('214','Doble Superior',2,4,120), ('301','Deluxe King',3,2,155),
  ('302','Ocean Suite',3,2,210), ('305','Ejecutiva Simple',3,1,95), ('401','Suite Presidencial',4,2,180);

insert into public.products (name, category, price) values
  ('Desayuno continental','Restaurante',25), ('Club sándwich','Restaurante',18.5),
  ('Cena de tres tiempos','Restaurante',52), ('Agua mineral','Minibar',6),
  ('Vino tinto reserva','Minibar',45), ('Masaje relajante 60 min','Spa',75);
