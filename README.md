# ◆ Hotel Gema

**English** | [Español](README.es.md)

An app for running a hotel day to day: reservations, rooms, guests, extras and cash. It works on phones and computers.

![The Hoy (Today) screen with rooms by floor, arrivals, departures and tasks](docs/img/hoy.png)

The data in the image is fictitious. The app's interface is in Spanish, so this documentation gives button and screen names in Spanish, with their meaning in English.

## Documentation

| Document | Who it is for |
|---|---|
| [User guide](docs/user-guide.md) | Front desk and administration: how to book, check guests in and out, take payments and close the shift |
| [Deployment](docs/deployment.md) | Whoever publishes the app: Supabase, Coolify, variables and troubleshooting |
| [Architecture](docs/architecture.md) | Whoever works on the code: structure, database, rules and security |
| [API](docs/api.md) | Whoever works on the code: routes, permissions and errors |

## What it does

- **Hoy (Today):** the state of every room by floor, arrivals, departures and shift tasks.
- **Calendario and Reservas (Calendar and Reservations):** 14 days at a glance. The database prevents the same room from being booked twice on overlapping nights.
- **Habitaciones (Rooms):** ready, occupied, to be cleaned or under maintenance.
- **Huéspedes (Guests):** a record with contact details, preferences and reservation history.
- **Consumos (Extras):** charged to the room or paid on the spot.
- **Caja (Cash):** shift payments, expected cash and closing with the difference.
- **Reportes (Reports):** occupancy, revenue, average daily rate (ADR) and RevPAR by month.
- **Ajustes (Settings):** users, rooms, rates, products and the activity log. Administration only.

## Local setup

You need Node.js 22 or later and a [Supabase](https://supabase.com) project for testing.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. In Supabase, open *SQL Editor*, paste [`supabase/migrations/20261224000000_hotel_gema.sql`](supabase/migrations/20261224000000_hotel_gema.sql) and run it once only. If you want fictitious data to try the app, run [`supabase/demo.sql`](supabase/demo.sql) afterwards.
3. Copy `.env.example` to `.env` and fill it in. Each variable is explained in [Deployment](docs/deployment.md#environment-variables).
4. In Supabase Auth, create the user with the email you set in `VITE_ADMIN_EMAIL`.
5. Start the app and open http://localhost:3000:

   ```bash
   npm run dev
   ```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Frontend on port 3000 and API on port 4000, with automatic reload |
| `npm run build` | Builds the frontend into `dist/` |
| `npm start` | Serves the API and the built frontend on port 4000 |
| `npm run lint` | Checks the types |
| `npm test` | Tests for dates, prices, availability, reports, roles and export |

## Technology

React 19, Vite 6 and Tailwind CSS 4 in the browser. Express 4 and TypeScript on the server. Supabase for the database (Postgres) and the accounts.
