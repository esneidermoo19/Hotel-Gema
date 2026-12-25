# ◆ API

[English](api.md) | **Español**

Todas las rutas empiezan por `/api` y usan JSON. Salvo `/health` y `/auth/login`, exigen la cabecera `Authorization: Bearer <access_token>`.

Las fechas van como `AAAA-MM-DD` y los importes como números. `method` es `efectivo`, `tarjeta` o `transferencia`.

## Sesión

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/health` | Confirma que el servidor está encendido |
| POST | `/auth/login` | Recibe `email` y `password`; devuelve `access_token` y `refresh_token` |
| POST | `/auth/logout` | Cierra la sesión de este dispositivo |
| GET | `/auth/me` | Devuelve `id`, `name` y `role` |

## Operación diaria

Para recepción y administración.

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `/hotel` | Devuelve todo el estado: habitaciones, reservas, huéspedes, productos, consumos, pagos, cierres y tareas |
| POST | `/hotel/reservations` | `guest_id` o `null`, `guest`, `room_id`, `check_in`, `check_out`, `adults`, `children`, `origin`, `status`, `notes`, `deposit`, `deposit_method` |
| PATCH | `/hotel/reservations/:id` | `room_id`, `check_in`, `check_out` |
| POST | `/hotel/reservations/:id/confirm` | |
| POST | `/hotel/reservations/:id/cancel` | |
| POST | `/hotel/reservations/:id/check-in` | |
| POST | `/hotel/reservations/:id/check-out` | `method`, o `null` si no hay saldo |
| POST | `/hotel/reservations/:id/payments` | `amount`, `method` |
| PATCH | `/hotel/rooms/:id/status` | `status` (`limpia`, `sucia` o `mantenimiento`), `notes` |
| PUT | `/hotel/guests/:id` | `name`, `document_id`, `email`, `phone`, `country`, `tag` (`regular`, `vip` o `atencion`), `notes` |
| POST | `/hotel/tasks` | `title`, `detail`, `urgent` |
| PATCH | `/hotel/tasks/:id` | `done` |
| POST | `/hotel/sales` | `items` (`product_id`, `quantity`), `reservation_id` o `null`, `method` o `null`, `notes` |
| POST | `/hotel/shift/close` | `counted`, `next_opening`, `notes` |

## Administración

Con otro rol responden `403`.

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `/admin/users` | |
| POST | `/admin/users` | `name`, `email`, `password`, `role` (`admin` o `receptionist`) |
| PATCH | `/admin/users/:id` | `name`, `role` y, si se cambia, `password` |
| DELETE | `/admin/users/:id` | |
| POST | `/admin/rooms` | `number`, `type`, `floor`, `capacity`, `rate`, `active` |
| PUT | `/admin/rooms/:id` | Igual que al crear |
| POST | `/admin/products` | `name`, `category`, `price`, `active` |
| PUT | `/admin/products/:id` | Igual que al crear |
| GET | `/admin/activity` | Devuelve las últimas 200 acciones |
| POST | `/admin/reservations/:id/discount` | `percent`, entre 0 y 100 |
| POST | `/admin/payments/:id/void` | `reason` |
| POST | `/admin/charges/:id/void` | |

## Errores

Siempre tienen la forma `{ "error": "Mensaje para el usuario" }`.

| Código | Cuándo |
|---|---|
| 400 | Falta un dato o no es válido |
| 401 | No hay sesión, expiró o las credenciales son incorrectas |
| 403 | La cuenta no tiene rol o no tiene permiso |
| 404 | La ruta o el elemento no existe |
| 409 | La operación choca con el estado actual, por ejemplo una habitación ya reservada |
| 429 | Demasiados intentos de acceso |
| 500 | Error inesperado; el detalle queda en los registros del servidor |
| 502 | Supabase Auth no pudo completar la operación |
| 503 | Supabase no responde o faltan las tablas |
