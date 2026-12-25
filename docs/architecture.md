# ◆ Architecture

**English** | [Español](architecture.es.md)

```text
Browser (React) ──► Express ──► Supabase
session and token    /api       Auth and Postgres
```

The browser never reads the tables. It only uses Supabase to store and renew the session; everything else goes through the API, which checks the token and the role on every request.

## Folders

| Path | Contents |
|---|---|
| `server/index.ts` | Checks the variables and starts the server |
| `server/app.ts` | Headers, API routes and frontend files |
| `server/routes/` | `auth` (session), `hotel` (daily operation) and `admin` (administration only) |
| `server/middleware/` | Authentication, permissions and environment variables |
| `server/lib/` | Roles, dates, errors, activity log and Supabase client |
| `src/App.tsx` | Session, data loading and screen selection |
| `src/screens/` | One screen per file |
| `src/components/` | Navigation, reservation details and shared pieces |
| `src/lib/` | Price and availability rules, formats, routes and API calls |
| `supabase/migrations/` | Tables, view, functions and permissions |
| `test/` | Unit tests |

## Data

| Table | What it stores |
|---|---|
| `rooms` | Rooms, rate and cleaning state |
| `guests` | Guest records. The ID document is unique |
| `reservations` | Reservations, with the rate and tax of the day they were created |
| `products` | Catalogue of extras |
| `charges` | Extras charged to a reservation or sold directly |
| `payments` | Payments. A negative amount is a refund |
| `shift_closures` | Shift closings |
| `tasks` | Shift tasks |
| `audit_log` | Sensitive actions |

The `reservation_accounts` view adds the guest, the room and the balance to each reservation:

```text
balance = stay (0 if cancelled) + extras not voided − payments not voided
```

"Occupied" is not stored as a room state: it is deduced from the room having an `en_casa` reservation.

### Database functions

Operations that must not be left half done are Postgres functions: `create_reservation`, `check_in`, `check_out`, `add_payment`, `register_sale`, `void_payment`, `void_charge` and `close_shift`.

## Rules worth not breaking

- **No double bookings.** This is guaranteed by the `reservations_no_overlap` constraint, not by the screen. The departure night is free.
- **Prices come from the database.** The browser sends products and quantities, never sale amounts.
- **The discount is applied before tax**, and only to the stay.
- **"Today" is the hotel's day**, according to `HOTEL_TIMEZONE`, not the server's.
- **A payment from a closed shift is not voided.**

`stayTotal` and `isRoomFree`, in `src/lib/hotel.ts`, repeat the database rules to show the result before saving. If you change one, change the other too.

## Security

- The tables have RLS enabled with no policies and no permissions for `anon` or `authenticated`. Only `service_role` gets in, from the server.
- The role is decided on the server: first `VITE_ADMIN_EMAIL`, then the role assigned in `app_metadata` (which the user cannot change) and finally `VITE_RECEPTIONIST_EMAIL`. An account with no role cannot get in.
- Each sign-in uses a new Supabase client. Sharing it would make later queries run with the permissions of the last user.
- Sign-in is blocked for 15 minutes after 10 failed attempts from the same IP.

## Design

- Greens and white only. The colours are defined at the top of `src/index.css`.
- Each state is told apart by intensity, outline or pattern, and comes with a legend or its text.
- Corners are chamfered (`cut`), like an emerald cut.
- Jost for the whole interface and Federo only for the hotel's name.

## Changing the database

Add a new file in `supabase/migrations`, with the date at the start of the name. Do not edit one that has already been run in the hotel.
