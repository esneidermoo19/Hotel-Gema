-- OPCIONAL: datos ficticios para ver la app con movimiento. No ejecutar en el hotel real.
insert into public.guests (name, document_id, email, phone, country, tag, notes) values
  ('Alexander Sterling','GB8829104','a.sterling@example.com','+44 20 7946 0912','Reino Unido','vip','Prefiere piso alto y almohada de pluma.'),
  ('Maria Rossi','IT994102','m.rossi@example.com','+39 02 555 3190','Italia','regular',''),
  ('Eleanor Shellstrop','US120934','eleanor@example.com','+1 415 555 0184','Estados Unidos','regular',''),
  ('Carlos Mendoza','ES8729104','carlos@example.com','+34 612 345 678','España','regular','Viaja con dos niños.'),
  ('Elena Petrova','BG55120','elena@example.com','+359 2 555 0134','Bulgaria','atencion','Se quejó del ruido en el piso 1.'),
  ('James Taylor','US778120','james@example.com','+1 212 555 0101','Estados Unidos','regular','');

insert into public.reservations (guest_id, room_id, check_in, check_out, adults, children, status, origin, rate, tax_rate, created_by)
select g.id, r.id, current_date + v.i, current_date + v.o, v.a, v.c, v.s, v.org, r.rate, 0.10, 'demo'
from (values
  ('GB8829104','301',-2, 2,2,0,'en_casa','Directo'),
  ('US120934','203',-3, 0,1,0,'en_casa','Página web'),
  ('ES8729104','214', 0, 4,2,2,'confirmada','Booking.com'),
  ('IT994102','102', 0, 3,1,1,'confirmada','Booking.com'),
  ('US778120','302', 2, 7,2,0,'pendiente','Directo'),
  ('BG55120','401', 4, 6,1,0,'confirmada','Expedia'),
  ('GB8829104','401',-40,-35,2,0,'finalizada','Directo'),
  ('IT994102','201',-33,-29,2,0,'finalizada','Booking.com'),
  ('ES8729104','214',-65,-58,2,1,'finalizada','Página web'),
  ('US778120','101',-12,-8,2,0,'finalizada','Expedia'),
  ('BG55120','101',-7,-5,1,0,'cancelada','Expedia')
) as v(doc, num, i, o, a, c, s, org)
join public.guests g on g.document_id = v.doc join public.rooms r on r.number = v.num;

insert into public.payments (reservation_id, concept, method, amount, created_by, created_at)
select id, 'Saldo ' || code, 'tarjeta', total, 'demo', check_out::timestamptz from public.reservations where status = 'finalizada';
insert into public.shift_closures (closed_by, opening_cash, cash_sales, counted_cash, next_opening_cash, notes)
values ('demo', 200, 0, 200, 200, 'Cierre de ejemplo');
update public.payments set closure_id = (select id from public.shift_closures limit 1);
insert into public.payments (reservation_id, concept, method, amount, created_by)
select id, 'Anticipo ' || code, 'efectivo', 150, 'demo' from public.reservations where status = 'en_casa';
insert into public.charges (reservation_id, items, subtotal, total, created_by)
select id, '[{"name":"Desayuno continental","price":25,"quantity":2}]', 50, 55, 'demo' from public.reservations where status = 'en_casa';
update public.rooms set status = 'sucia' where number in ('102','205');
update public.rooms set status = 'mantenimiento', notes = 'Aire acondicionado en revisión' where number = '202';
insert into public.tasks (title, detail, urgent) values
  ('Preparar cuna en la 214','Llega hoy la familia Mendoza', true),
  ('Confirmar traslado al aeropuerto','Eleanor Shellstrop, 203', false);
