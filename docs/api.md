# ◆ API

**English** | [Español](api.es.md)

All routes start with `/api` and use JSON. Except for `/health` and `/auth/login`, they require the `Authorization: Bearer <access_token>` header.

Dates are sent as `YYYY-MM-DD` and amounts as numbers. `method` is `efectivo` (cash), `tarjeta` (card) or `transferencia` (bank transfer). Values and error messages are in Spanish.

## Session

| Method | Route | What it does |
|---|---|---|
| GET | `/health` | Confirms that the server is running |
| POST | `/auth/login` | Takes `email` and `password`; returns `access_token` and `refresh_token` |
| POST | `/auth/logout` | Closes the session on this device |
| GET | `/auth/me` | Returns `id`, `name` and `role` |

## Daily operation

For front desk and administration.

| Method | Route | Body |
|---|---|---|
| GET | `/hotel` | Returns the whole state: rooms, reservations, guests, products, extras, payments, closings and tasks |
| POST | `/hotel/reservations` | `guest_id` or `null`, `guest`, `room_id`, `check_in`, `check_out`, `adults`, `children`, `origin`, `status`, `notes`, `deposit`, `deposit_method` |
| PATCH | `/hotel/reservations/:id` | `room_id`, `check_in`, `check_out` |
| POST | `/hotel/reservations/:id/confirm` | |
| POST | `/hotel/reservations/:id/cancel` | |
| POST | `/hotel/reservations/:id/check-in` | |
| POST | `/hotel/reservations/:id/check-out` | `method`, or `null` if there is no balance |
| POST | `/hotel/reservations/:id/payments` | `amount`, `method` |
| PATCH | `/hotel/rooms/:id/status` | `status` (`limpia`, `sucia` or `mantenimiento`: clean, dirty or maintenance), `notes` |
| PUT | `/hotel/guests/:id` | `name`, `document_id`, `email`, `phone`, `country`, `tag` (`regular`, `vip` or `atencion`: regular, VIP or needs attention), `notes` |
| POST | `/hotel/tasks` | `title`, `detail`, `urgent` |
| PATCH | `/hotel/tasks/:id` | `done` |
| POST | `/hotel/sales` | `items` (`product_id`, `quantity`), `reservation_id` or `null`, `method` or `null`, `notes` |
| POST | `/hotel/shift/close` | `counted`, `next_opening`, `notes` |

## Administration

With any other role they respond `403`.

| Method | Route | Body |
|---|---|---|
| GET | `/admin/users` | |
| POST | `/admin/users` | `name`, `email`, `password`, `role` (`admin` or `receptionist`) |
| PATCH | `/admin/users/:id` | `name`, `role` and, if it changes, `password` |
| DELETE | `/admin/users/:id` | |
| POST | `/admin/rooms` | `number`, `type`, `floor`, `capacity`, `rate`, `active` |
| PUT | `/admin/rooms/:id` | Same as when creating |
| POST | `/admin/products` | `name`, `category`, `price`, `active` |
| PUT | `/admin/products/:id` | Same as when creating |
| GET | `/admin/activity` | Returns the last 200 actions |
| POST | `/admin/reservations/:id/discount` | `percent`, between 0 and 100 |
| POST | `/admin/payments/:id/void` | `reason` |
| POST | `/admin/charges/:id/void` | |

## Errors

They always have the form `{ "error": "Message for the user" }`.

| Code | When |
|---|---|
| 400 | Something is missing or not valid |
| 401 | There is no session, it expired or the credentials are wrong |
| 403 | The account has no role or no permission |
| 404 | The route or the item does not exist |
| 409 | The operation conflicts with the current state, for example a room that is already booked |
| 429 | Too many sign-in attempts |
| 500 | Unexpected error; the detail is in the server logs |
| 502 | Supabase Auth could not complete the operation |
| 503 | Supabase is not responding or the tables are missing |
